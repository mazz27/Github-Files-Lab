/* A tiny, simplified Git simulator for teaching. No network, no real Git.
   It models: working folder, commits, a "GitHub" remote, fetch/pull/push,
   automatic merges, line-level conflicts, discard, and revert. */
(function (root) {
  "use strict";
  var FGL = root.FGL = root.FGL || {};

  function copy(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }
  function keys(o) { return Object.keys(o); }
  function union() {
    var seen = {}, out = [];
    for (var i = 0; i < arguments.length; i++) {
      arguments[i].forEach(function (k) { if (!seen[k]) { seen[k] = true; out.push(k); } });
    }
    return out;
  }
  function hash7(n) {
    var x = ((n * 97 + 13) * 2654435761) >>> 0;
    var s = x.toString(16);
    while (s.length < 8) s = "0" + s;
    return s.slice(0, 7);
  }

  var MARK_A = "<<<<<<< HEAD", MARK_B = "=======", MARK_C = ">>>>>>> origin/main";

  // Three-way merge of one file. undefined means "file does not exist".
  function merge3(b, l, r) {
    if (l === r) return { text: l };
    if (l === b) return { text: r };
    if (r === b) return { text: l };
    if (l === undefined || r === undefined) return { text: l === undefined ? r : l };
    if (b === undefined) b = "";
    var bl = b.split("\n"), ll = l.split("\n"), rl = r.split("\n");
    if (bl.length === ll.length && ll.length === rl.length) {
      var out = [], conflict = false;
      for (var i = 0; i < bl.length; i++) {
        if (ll[i] === rl[i]) out.push(ll[i]);
        else if (ll[i] === bl[i]) out.push(rl[i]);
        else if (rl[i] === bl[i]) out.push(ll[i]);
        else { conflict = true; out.push(MARK_A, ll[i], MARK_B, rl[i], MARK_C); }
      }
      return { text: out.join("\n"), conflict: conflict };
    }
    return { text: [MARK_A, l, MARK_B, r, MARK_C].join("\n"), conflict: true };
  }

  function hasMarkers(text) {
    return /^(<{7}|={7}|>{7})/m.test(text || "");
  }

  function GitSim(opts) {
    opts = opts || {};
    this.commits = {};
    this.n = 0;
    this.localHead = null;
    this.remoteHead = null;
    this.fetchedHead = null;
    this.published = false;
    this.files = {};
    this.conflict = null;
    this.log = [];
    this.ignore = opts.ignore || function () { return false; };
    this.me = opts.me || "You";
    this.branch = "main";
    this.states = {};
    this._subs = [];
  }
  var P = GitSim.prototype;

  P.on = function (fn) { this._subs.push(fn); };
  P.emit = function () { this._subs.forEach(function (fn) { fn(); }); };
  P.note = function (tag) { this.log.push(tag); };
  P.did = function (tag) { return this.log.indexOf(tag) !== -1; };
  P.count = function (tag) { return this.log.filter(function (t) { return t === tag; }).length; };

  P._make = function (msg, author, files, parents) {
    this.n++;
    var id = hash7(this.n);
    var c = { id: id, msg: msg, author: author, files: files, parents: parents || [], order: this.n };
    this.commits[id] = c;
    return c;
  };

  P.seedLocal = function (files, msg, author) {
    var c = this._make(msg, author || this.me, copy(files), []);
    this.localHead = c.id;
    this.files = copy(files);
    return c;
  };
  P.seedShared = function (files, msg, author) {
    var c = this.seedLocal(files, msg, author);
    this.remoteHead = c.id;
    this.fetchedHead = c.id;
    this.published = true;
    return c;
  };

  P.headFiles = function () { return this.localHead ? this.commits[this.localHead].files : {}; };
  P.remoteFiles = function () { return this.remoteHead ? this.commits[this.remoteHead].files : {}; };

  P.reach = function (id) {
    var out = {}, self = this;
    (function walk(x) {
      if (!x || out[x]) return;
      out[x] = true;
      self.commits[x].parents.forEach(walk);
    })(id);
    return out;
  };

  P.ahead = function () {
    if (!this.localHead) return 0;
    var l = this.reach(this.localHead), f = this.fetchedHead ? this.reach(this.fetchedHead) : {};
    return keys(l).filter(function (id) { return !f[id]; }).length;
  };
  P.behind = function () {
    if (!this.fetchedHead) return 0;
    var l = this.localHead ? this.reach(this.localHead) : {}, f = this.reach(this.fetchedHead);
    return keys(f).filter(function (id) { return !l[id]; }).length;
  };

  P.history = function () {
    var r = this.localHead ? this.reach(this.localHead) : {}, self = this;
    return keys(r).map(function (id) { return self.commits[id]; }).sort(function (a, b) { return b.order - a.order; });
  };
  P.remoteHistory = function () {
    var r = this.remoteHead ? this.reach(this.remoteHead) : {}, self = this;
    return keys(r).map(function (id) { return self.commits[id]; }).sort(function (a, b) { return b.order - a.order; });
  };
  P.isUnpushed = function (id) {
    var f = this.fetchedHead ? this.reach(this.fetchedHead) : {};
    return !f[id];
  };

  // Files a commit changed compared with its first parent.
  P.commitChanges = function (id) {
    var c = this.commits[id], pf = c.parents.length ? this.commits[c.parents[0]].files : {}, out = [];
    union(keys(pf), keys(c.files)).forEach(function (p) {
      if (!(p in pf)) out.push({ path: p, status: "added" });
      else if (!(p in c.files)) out.push({ path: p, status: "deleted" });
      else if (pf[p] !== c.files[p]) out.push({ path: p, status: "modified" });
    });
    out.sort(function (a, b) { return a.path < b.path ? -1 : 1; });
    return out;
  };

  P.changes = function () {
    var head = this.headFiles(), w = this.files, self = this, out = [];
    keys(w).forEach(function (p) {
      if (self.ignore(p)) return;
      if (!(p in head)) out.push({ path: p, status: "added" });
      else if (head[p] !== w[p]) out.push({ path: p, status: "modified" });
    });
    keys(head).forEach(function (p) { if (!(p in w)) out.push({ path: p, status: "deleted" }); });
    out.sort(function (a, b) { return a.path < b.path ? -1 : 1; });
    return out;
  };

  P.setFile = function (p, text) { this.files[p] = text; this.emit(); };
  P.deleteFile = function (p) { delete this.files[p]; this.emit(); };

  P.commit = function (msg, paths) {
    var head = copy(this.headFiles()), w = this.files;
    this.changes().forEach(function (c) {
      if (paths.indexOf(c.path) === -1) return;
      if (c.status === "deleted") delete head[c.path]; else head[c.path] = w[c.path];
    });
    var c = this._make(msg, this.me, head, this.localHead ? [this.localHead] : []);
    this.localHead = c.id;
    this.note("commit");
    this.emit();
    return c;
  };

  P.publish = function () {
    if (!this.localHead) return { ok: false, reason: "no-commits" };
    this.remoteHead = this.localHead;
    this.fetchedHead = this.localHead;
    this.published = true;
    this.note("publish");
    this.emit();
    return { ok: true };
  };

  P.fetch = function () {
    if (!this.published) return { ok: false, reason: "not-published" };
    this.fetchedHead = this.remoteHead;
    this.note("fetch");
    this.emit();
    return { ok: true, behind: this.behind() };
  };

  P.push = function () {
    if (!this.published) return { ok: false, reason: "not-published" };
    var r = this.reach(this.remoteHead), l = this.reach(this.localHead);
    for (var id in r) {
      if (!l[id]) { this.note("push-rejected"); this.emit(); return { ok: false, reason: "rejected" }; }
    }
    this.remoteHead = this.localHead;
    this.fetchedHead = this.remoteHead;
    this.note("push");
    this.emit();
    return { ok: true };
  };

  P._mergeBase = function (lReach, rReach) {
    var best = null, self = this;
    keys(lReach).forEach(function (id) {
      if (rReach[id] && (!best || self.commits[id].order > self.commits[best].order)) best = id;
    });
    return best;
  };

  // Update working files after the head moved: untouched files follow the new head.
  P._syncWorking = function (oldFiles, newFiles) {
    var self = this;
    union(keys(oldFiles), keys(newFiles)).forEach(function (p) {
      if (self.files[p] === oldFiles[p]) {
        if (p in newFiles) self.files[p] = newFiles[p]; else delete self.files[p];
      }
    });
  };

  P.pull = function () {
    if (!this.published) return { ok: false, reason: "not-published" };
    if (this.conflict) return { ok: false, reason: "conflict-open" };
    var rh = this.remoteHead, lh = this.localHead;
    var lReach = this.reach(lh), rReach = this.reach(rh);
    if (lReach[rh]) {
      this.fetchedHead = rh;
      this.note("pull:up-to-date");
      this.emit();
      return { ok: true, status: "up-to-date" };
    }
    var cur = this.headFiles(), incoming = this.commits[rh].files, self = this;
    var base = this._mergeBase(lReach, rReach);
    var baseFiles = base ? this.commits[base].files : {};
    var blocked = [];
    union(keys(baseFiles), keys(incoming)).forEach(function (p) {
      if (incoming[p] !== baseFiles[p] && self.files[p] !== cur[p]) blocked.push(p);
    });
    if (blocked.length) {
      this.note("pull-blocked");
      this.emit();
      return { ok: false, reason: "blocked", paths: blocked };
    }
    this.fetchedHead = rh;
    if (rReach[lh]) {
      this.localHead = rh;
      this._syncWorking(cur, incoming);
      this.note("pull:ff");
      this.emit();
      return { ok: true, status: "fast-forward" };
    }
    var merged = {}, conflicts = {};
    union(keys(baseFiles), keys(cur), keys(incoming)).forEach(function (p) {
      var r = merge3(baseFiles[p], cur[p], incoming[p]);
      if (r.conflict) conflicts[p] = r.text;
      else if (r.text !== undefined) merged[p] = r.text;
    });
    if (keys(conflicts).length) {
      this.conflict = { files: conflicts, merged: merged, remote: rh };
      this.note("pull:conflict");
      this.emit();
      return { ok: true, status: "conflict", paths: keys(conflicts) };
    }
    var c = this._make("Merge branch 'main' of origin", this.me, merged, [lh, rh]);
    this.localHead = c.id;
    this._syncWorking(cur, merged);
    this.note("pull:merge");
    this.emit();
    return { ok: true, status: "merged" };
  };

  P.resolveConflict = function (resolved) {
    if (!this.conflict) return { ok: false, reason: "no-conflict" };
    var paths = keys(this.conflict.files);
    for (var i = 0; i < paths.length; i++) {
      var t = resolved[paths[i]];
      if (t === undefined || hasMarkers(t)) return { ok: false, reason: "markers", path: paths[i] };
    }
    var merged = copy(this.conflict.merged), cur = this.headFiles();
    paths.forEach(function (p) { merged[p] = resolved[p]; });
    var c = this._make("Merge branch 'main' of origin", this.me, merged, [this.localHead, this.conflict.remote]);
    this.localHead = c.id;
    var self = this;
    union(keys(cur), keys(merged)).forEach(function (p) {
      if (p in merged) self.files[p] = merged[p]; else delete self.files[p];
    });
    this.conflict = null;
    this.note("conflict-resolved");
    this.emit();
    return { ok: true };
  };

  // ---- Branches. Each branch keeps its own local head and its own GitHub copy,
  // so publish, fetch, pull, and push work on whichever branch is current.
  P.branchNames = function () {
    var n = [this.branch].concat(keys(this.states));
    n.sort(function (a, b) { return a === "main" ? -1 : b === "main" ? 1 : a < b ? -1 : 1; });
    return n;
  };
  P._stash = function () {
    return { localHead: this.localHead, remoteHead: this.remoteHead, fetchedHead: this.fetchedHead, published: this.published };
  };
  P._load = function (st) {
    this.localHead = st.localHead; this.remoteHead = st.remoteHead;
    this.fetchedHead = st.fetchedHead; this.published = st.published;
  };
  P.cleanBranchName = function (raw) {
    return String(raw || "").trim().replace(/\s+/g, "-").replace(/[~^:?*\[\\]/g, "").replace(/^-+|-+$/g, "");
  };
  P.newBranch = function (raw) {
    var name = this.cleanBranchName(raw);
    if (!name) return { ok: false, reason: "empty" };
    if (name === this.branch || this.states[name]) return { ok: false, reason: "exists", name: name };
    if (this.conflict) return { ok: false, reason: "conflict-open" };
    this.states[this.branch] = this._stash();
    this._load({ localHead: this.localHead, remoteHead: null, fetchedHead: null, published: false });
    this.branch = name;
    this.note("branch:new");
    this.emit();
    return { ok: true, name: name };
  };
  P.switchBranch = function (name) {
    if (name === this.branch || !this.states[name]) return { ok: false, reason: "missing" };
    if (this.conflict) return { ok: false, reason: "conflict-open" };
    if (this.changes().length) return { ok: false, reason: "dirty" };
    this.states[this.branch] = this._stash();
    this._load(this.states[name]);
    delete this.states[name];
    this.branch = name;
    this.files = copy(this.headFiles());
    this.note("branch:switch");
    this.emit();
    return { ok: true };
  };
  P.mergeBranch = function (name) {
    var st = this.states[name];
    if (!st) return { ok: false, reason: "missing" };
    if (this.changes().length) return { ok: false, reason: "dirty" };
    var th = st.localHead, lh = this.localHead;
    var lReach = this.reach(lh), tReach = this.reach(th);
    if (lReach[th]) { this.note("branch:merge-uptodate"); this.emit(); return { ok: true, status: "up-to-date" }; }
    var cur = this.headFiles(), incoming = this.commits[th].files;
    if (tReach[lh]) {
      this.localHead = th;
      this._syncWorking(cur, incoming);
      this.note("branch:merge");
      this.emit();
      return { ok: true, status: "fast-forward" };
    }
    var base = this._mergeBase(lReach, tReach), baseFiles = base ? this.commits[base].files : {}, merged = {}, bad = false;
    union(keys(baseFiles), keys(cur), keys(incoming)).forEach(function (p) {
      var r = merge3(baseFiles[p], cur[p], incoming[p]);
      if (r.conflict) bad = true; else if (r.text !== undefined) merged[p] = r.text;
    });
    if (bad) return { ok: false, reason: "diverged" };
    var c = this._make("Merge branch '" + name + "' into " + this.branch, this.me, merged, [lh, th]);
    this.localHead = c.id;
    this._syncWorking(cur, merged);
    this.note("branch:merge");
    this.emit();
    return { ok: true, status: "merged" };
  };

  P.discard = function (p) {
    var head = this.headFiles();
    if (p in head) this.files[p] = head[p]; else delete this.files[p];
    this.note("discard");
    this.emit();
  };

  P.revert = function (id) {
    var c = this.commits[id];
    if (!c || c.parents.length !== 1) return { ok: false, reason: "cannot-revert" };
    var pf = this.commits[c.parents[0]].files, cf = c.files, cur = this.headFiles(), self = this;
    var next = copy(cur), changed = [];
    union(keys(pf), keys(cf)).forEach(function (p) {
      if (pf[p] !== cf[p]) changed.push(p);
    });
    var later = changed.filter(function (p) { return cur[p] !== cf[p]; });
    if (later.length) { this.note("revert-refused"); return { ok: false, reason: "later-changes", paths: later }; }
    var blocked = changed.filter(function (p) { return self.files[p] !== cur[p]; });
    if (blocked.length) return { ok: false, reason: "blocked", paths: blocked };
    changed.forEach(function (p) { if (pf[p] === undefined) delete next[p]; else next[p] = pf[p]; });
    var n = this._make("Revert \"" + c.msg + "\"", this.me, next, [this.localHead]);
    this.localHead = n.id;
    this._syncWorking(cur, next);
    this.note("revert");
    this.emit();
    return { ok: true };
  };

  // A teammate (or you, on github.com) commits straight to GitHub.
  P.remoteCommit = function (author, msg, changes) {
    var files = copy(this.remoteFiles());
    keys(changes).forEach(function (p) { if (changes[p] === null) delete files[p]; else files[p] = changes[p]; });
    var c = this._make(msg, author, files, this.remoteHead ? [this.remoteHead] : []);
    this.remoteHead = c.id;
    this.note("remote-commit");
    this.emit();
    return c;
  };

  FGL.GitSim = GitSim;
  FGL.merge3 = merge3;
  FGL.hasMarkers = hasMarkers;
  FGL.copyObj = copy;
  FGL.union = union;
  if (typeof module !== "undefined" && module.exports) module.exports = FGL;
})(typeof window !== "undefined" ? window : globalThis);
