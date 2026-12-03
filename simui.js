/* Interactive mock of GitHub Desktop + File Explorer + github.com, driven by FGL.GitSim. */
(function (root) {
  "use strict";
  var FGL = root.FGL = root.FGL || {};
  var h = FGL.h;

  var BAD_MESSAGES = /^(stuff|asdf+|test|update|updates|change|changes|commit|fix|done|a+|\.+|misc|things)$/i;
  function messageProblem(msg) {
    var m = (msg || "").trim();
    if (!m) return "Write a summary first. It tells your team what changed.";
    if (m.length < 8 || !/\s/.test(m) || BAD_MESSAGES.test(m)) {
      return "That message will not help anyone later. Start with a verb and say what changed, like \"Add todo list\".";
    }
    return "";
  }
  FGL.messageProblem = messageProblem;

  FGL.mountSim = function (container, cfg) {
    var sim, ui, els = {};
    var total = cfg.missions.length;
    var history = [], cur = null, lastKind = "", restoring = false;
    var UI_KEYS = ["tab", "summary", "unchecked", "selChange", "selCommit", "openFile", "newName", "conflictText", "mission"];

    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    function snapshot() {
      var data = {};
      Object.keys(sim).forEach(function (k) { if (k !== "_subs" && k !== "ignore" && typeof sim[k] !== "function") data[k] = sim[k]; });
      var u = {};
      UI_KEYS.forEach(function (k) { u[k] = ui[k]; });
      var snap = { sim: data, ui: u, ext: cfg.getState ? cfg.getState() : null };
      return clone(snap);
    }
    function sigOf(snap) { return JSON.stringify({ s: snap.sim, e: snap.ext }); }
    function restore(snap) {
      var c = clone(snap);
      Object.keys(c.sim).forEach(function (k) { sim[k] = c.sim[k]; });
      UI_KEYS.forEach(function (k) { ui[k] = c.ui[k]; });
      if (cfg.setState) cfg.setState(c.ext);
    }
    function undo() {
      if (!history.length) return;
      var snap = history.pop();
      restoring = true;
      restore(snap);
      restoring = false;
      cur = snapshot();
      lastKind = "";
      banner("info", "Undid your last step. Everything else you did is still here.");
      evaluate();
      renderAll(true);
    }
    function track() {
      var now = snapshot();
      if (!cur) { cur = now; return; }
      if (sigOf(now) === sigOf(cur)) { cur.ui = now.ui; return; }
      var acted = now.sim.log.length !== cur.sim.log.length || JSON.stringify(now.ext) !== JSON.stringify(cur.ext);
      var kind = acted ? "act" : "edit";
      if (!(kind === "edit" && lastKind === "edit")) { history.push(cur); if (history.length > 60) history.shift(); }
      lastKind = kind;
      cur = now;
    }

    function start() {
      sim = new FGL.GitSim({ ignore: cfg.ignore });
      cfg.build(sim);
      history = []; cur = null; lastKind = "";
      ui = {
        tab: "changes", summary: "", unchecked: {}, selChange: null, selCommit: null,
        openFile: null, banner: null, showHint: false, newName: "", conflictText: {}, mission: 0
      };
      sim.on(onSimChange);
      buildShell();
      evaluate();
      cur = snapshot();
      renderAll(true);
    }

    function banner(kind, text) { ui.banner = { kind: kind, text: text }; }

    function evaluate() {
      var before = ui.mission;
      while (ui.mission < total && cfg.missions[ui.mission].check(sim)) ui.mission++;
      if (ui.mission !== before && cfg.onProgress) cfg.onProgress(ui.mission, total);
    }

    function onSimChange() {
      if (restoring) return;
      track();
      evaluate();
      renderAll(false);
    }

    function renderAll(withNotepad) {
      renderMissions();
      renderDesktop();
      renderExplorer();
      renderActions();
      renderGithub();
      var ta = els.notepad.querySelector("textarea");
      if (withNotepad || !ta || document.activeElement !== ta) renderNotepad();
    }

    // ------------------------------------------------------------ shell
    function buildShell() {
      FGL.clear(container);
      els.missions = h("section", { class: "sim-missions", "aria-label": "Missions" });
      els.desktop = h("section", { class: "sim-desktop", "aria-label": "GitHub Desktop (practice copy)" });
      els.explorer = h("section", { class: "sim-panel sim-explorer", "aria-label": "File Explorer (practice copy)" });
      els.notepad = h("div", { class: "sim-notepad" });
      els.actions = h("section", { class: "sim-panel sim-actions", "aria-label": cfg.actionsTitle || "Actions" });
      els.github = h("section", { class: "sim-panel sim-github", "aria-label": "github.com (practice copy)" });
      container.appendChild(h("div", { class: "sim" },
        els.missions,
        h("div", { class: "sim-grid" },
          els.desktop,
          h("div", { class: "sim-side" }, els.explorer, els.notepad, els.actions, els.github))));
    }

    // ------------------------------------------------------------ missions
    function renderMissions() {
      var box = FGL.clear(els.missions);
      var done = ui.mission;
      var head = h("div", { class: "sim-missions-head" },
        h("h3", { text: "Missions: " + done + " of " + total + " done" }),
        h("span", { class: "sim-missions-btns" },
          h("button", { class: "undo-btn", id: "sim-undo", type: "button", disabled: history.length ? null : "disabled", onclick: function () { undo(); }, text: "\u21B6 Undo last step" }),
          h("button", { class: "quiet", type: "button", onclick: function () { if (window.confirm("Start this practice over from the beginning? Use Undo last step if you only made one mistake.")) start(); }, text: "Restart practice" })));
      var list = h("ol", { class: "mission-list" });
      cfg.missions.forEach(function (m, i) {
        var cls = i < done ? "done" : i === done ? "current" : "todo";
        list.appendChild(h("li", { class: cls, "aria-current": i === done ? "step" : null },
          h("span", { class: "mission-mark", "aria-hidden": "true", text: i < done ? "\u2713" : String(i + 1) }),
          h("span", { text: m.title }),
          i < done ? h("span", { class: "sr-only", text: " (done)" }) : null));
      });
      box.appendChild(head);
      box.appendChild(list);
      if (done < total) {
        var m = cfg.missions[done];
        box.appendChild(h("div", { class: "mission-now" },
          h("p", { class: "mission-text" }, h("strong", { text: "Now: " }), m.text),
          m.hint ? h("button", { class: "quiet", type: "button", onclick: function () { ui.showHint = !ui.showHint; renderMissions(); }, text: ui.showHint ? "Hide hint" : "Show hint" }) : null,
          ui.showHint && m.hint ? h("p", { class: "mission-hint", text: m.hint }) : null));
      } else {
        box.appendChild(h("p", { class: "mission-win", role: "status", text: cfg.winText || "All missions complete. Nice work." }));
      }
    }

    // ------------------------------------------------------------ desktop
    function repoOnGitHub() {
      return sim.published || sim.branchNames().some(function (n) { return n !== sim.branch && sim.states[n] && sim.states[n].published; });
    }
    function mainButtonState() {
      var ahead = sim.ahead(), behind = sim.behind();
      if (!sim.published) return { label: repoOnGitHub() ? "Publish branch" : "Publish repository", kind: "publish", enabled: !!sim.localHead };
      if (behind > 0) return { label: "Pull origin", kind: "pull", badge: "\u2193" + behind + (ahead ? " \u2191" + ahead : "") };
      if (ahead > 0) return { label: "Push origin", kind: "push", badge: "\u2191" + ahead };
      return { label: "Fetch origin", kind: "fetch" };
    }

    function doMain() {
      var s = mainButtonState();
      if (s.kind === "publish") {
        var wasOnGitHub = repoOnGitHub();
        var r = sim.publish();
        banner(r.ok ? "ok" : "error", r.ok ? (!wasOnGitHub ? "Published. Your repository is now on GitHub." : "Published. Your branch \"" + sim.branch + "\" is now on GitHub.") : "Make a commit first, then publish.");
      } else if (s.kind === "pull") doPull();
      else if (s.kind === "push") doPush();
      else doFetch();
      renderDesktop();
    }
    function doFetch() {
      var r = sim.fetch();
      if (!r.ok) { banner("error", "Publish the repository first."); return; }
      banner("info", r.behind > 0 ? "Fetched. GitHub has " + r.behind + " new commit" + (r.behind > 1 ? "s" : "") + " you do not have yet. Click Pull origin." : "Fetched. There is nothing new on GitHub.");
    }
    function doPush() {
      var r = sim.push();
      if (r.ok) banner("ok", "Pushed. Your commits are now on GitHub.");
      else if (r.reason === "rejected") banner("error", "Push rejected. GitHub has work you do not have on your computer. Click Fetch origin, then Pull origin, then push again.");
      else banner("error", "Publish the repository first.");
    }
    function doPull() {
      var r = sim.pull();
      if (!r.ok) {
        if (r.reason === "blocked") banner("error", "You have uncommitted changes to " + r.paths.join(", ") + ". Commit them or choose Discard changes, then pull.");
        else if (r.reason === "conflict-open") banner("error", "Resolve the conflict first.");
        else banner("error", "Publish the repository first.");
        return;
      }
      if (r.status === "up-to-date") banner("info", "Already up to date.");
      else if (r.status === "fast-forward") banner("ok", "Pulled. The new work from GitHub is now in your folder.");
      else if (r.status === "merged") banner("ok", "Pulled and merged. GitHub Desktop combined your work and your teammates' work automatically.");
      else banner("error", "Conflicts found in " + r.paths.join(", ") + ". GitHub Desktop cannot guess which version to keep. Resolve it below.");
    }

    function renderDesktop() {
      var box = FGL.clear(els.desktop);
      var s = mainButtonState();
      var changes = sim.changes();
      box.appendChild(h("div", { class: "gd-bar" },
        h("div", { class: "gd-pick" }, h("small", { text: "Current repository" }), h("b", { text: cfg.repoName })),
        cfg.branches
          ? h("button", { type: "button", class: "gd-pick gd-branchbtn", id: "gd-branch-btn", "aria-expanded": ui.branchOpen ? "true" : "false", onclick: function () { ui.branchOpen = !ui.branchOpen; renderDesktop(); } },
              h("small", { text: "Current branch" }), h("b", { text: sim.branch + " \u25be" }))
          : h("div", { class: "gd-pick" }, h("small", { text: "Current branch" }), h("b", { text: sim.branch })),
        h("button", { class: "gd-main gd-" + s.kind, type: "button", disabled: s.enabled === false, onclick: doMain },
          h("span", { text: s.label }), s.badge ? h("span", { class: "gd-badge", text: s.badge }) : null),
        sim.published && s.kind !== "fetch" ? h("button", { class: "gd-fetch", type: "button", onclick: function () { doFetch(); renderDesktop(); }, text: "Fetch origin" }) : null));
      if (cfg.branches && ui.branchOpen) box.appendChild(renderBranchPanel());
      var live = h("div", { class: "gd-banner", role: "status", "aria-live": "polite" });
      if (ui.banner) { live.className += " " + ui.banner.kind; live.textContent = ui.banner.text; }
      box.appendChild(live);

      if (sim.conflict) { box.appendChild(renderConflict()); return; }

      box.appendChild(h("div", { class: "gd-tabs", role: "tablist" },
        h("button", { type: "button", role: "tab", "aria-selected": ui.tab === "changes" ? "true" : "false", class: ui.tab === "changes" ? "on" : "", onclick: function () { ui.tab = "changes"; renderDesktop(); }, text: "Changes (" + changes.length + ")" }),
        h("button", { type: "button", role: "tab", "aria-selected": ui.tab === "history" ? "true" : "false", class: ui.tab === "history" ? "on" : "", onclick: function () { ui.tab = "history"; renderDesktop(); }, text: "History" })));
      box.appendChild(ui.tab === "changes" ? renderChanges(changes) : renderHistory());
    }


    function renderBranchPanel() {
      var panel = h("div", { class: "gd-branches", role: "region", "aria-label": "Branches" });
      var list = h("ul", { class: "gd-branchlist" });
      sim.branchNames().forEach(function (n) {
        var cur = n === sim.branch;
        list.appendChild(h("li", { class: cur ? "cur" : "" },
          h("button", { type: "button", class: "gd-brpick", disabled: cur, onclick: function () {
            var r = sim.switchBranch(n);
            if (r.ok) { ui.branchOpen = false; ui.unchecked = {}; banner("ok", "Switched to \"" + n + "\". Your folder now shows the files from this branch."); }
            else if (r.reason === "dirty") banner("error", "You have uncommitted changes. Commit them or choose Discard changes before you switch branches.");
            else banner("error", "Finish the conflict first.");
            renderDesktop();
          }, text: (cur ? "\u2713 " : "") + n + (cur ? " (current)" : "") })));
      });
      panel.appendChild(h("p", { class: "gd-brhead", text: "Branches in this repository" }));
      panel.appendChild(list);
      var nm = h("input", { type: "text", id: "br-name", class: "gd-summary", placeholder: "Name your new branch, for example day1-yourname", "aria-label": "Name for the new branch", value: ui.branchName || "" });
      nm.addEventListener("input", function () { ui.branchName = nm.value; });
      panel.appendChild(h("div", { class: "gd-brnew" }, nm,
        h("button", { type: "button", id: "br-create", class: "gd-commit", onclick: function () {
          var r = sim.newBranch(ui.branchName);
          if (r.ok) { ui.branchName = ""; ui.branchOpen = false; banner("ok", "Created the branch \"" + r.name + "\" and switched to it. Commits you make now go on this branch, not on main."); }
          else if (r.reason === "empty") banner("error", "Type a name for the branch first.");
          else if (r.reason === "exists") banner("error", "A branch named \"" + r.name + "\" already exists. Choose another name.");
          else banner("error", "Finish the conflict first.");
          renderDesktop();
        }, text: "Create branch" })));
      var others = sim.branchNames().filter(function (n) { return n !== sim.branch; });
      if (others.length) {
        var mg = h("div", { class: "gd-brmerge" }, h("p", { class: "gd-brhead", text: "Merge into the current branch (" + sim.branch + ")" }));
        others.forEach(function (n) {
          mg.appendChild(h("button", { type: "button", class: "quiet gd-brmergebtn", onclick: function () {
            var r = sim.mergeBranch(n);
            if (r.ok) {
              ui.branchOpen = false;
              banner("ok", r.status === "up-to-date" ? "Already up to date. \"" + sim.branch + "\" already has everything from \"" + n + "\"." : "Merged \"" + n + "\" into \"" + sim.branch + "\". The work from that branch is now here.");
            } else if (r.reason === "dirty") banner("error", "You have uncommitted changes. Commit or discard them, then merge.");
            else banner("error", "These branches changed the same files in different ways, so they cannot be merged automatically.");
            renderDesktop();
          }, text: "Merge \"" + n + "\" into \"" + sim.branch + "\"" }));
        });
        panel.appendChild(mg);
      }
      return panel;
    }

    function renderChanges(changes) {
      var wrap = h("div", { class: "gd-body" });
      if (!changes.length) {
        wrap.appendChild(h("p", { class: "gd-empty", text: cfg.emptyChanges || "No local changes. Make a change in File Explorer, then come back here." }));
      } else {
        if (!ui.selChange || !changes.some(function (c) { return c.path === ui.selChange; })) ui.selChange = changes[0].path;
        var list = h("ul", { class: "gd-files" });
        changes.forEach(function (c) {
          var id = "chk-" + c.path.replace(/[^a-z0-9]/gi, "_");
          list.appendChild(h("li", { class: ui.selChange === c.path ? "sel" : "" },
            h("input", { type: "checkbox", id: id, checked: !ui.unchecked[c.path], "aria-label": "Include " + c.path, onchange: function (e) { if (e.target.checked) delete ui.unchecked[c.path]; else ui.unchecked[c.path] = true; renderDesktop(); } }),
            h("button", { type: "button", class: "gd-filebtn", onclick: function () { ui.selChange = c.path; renderDesktop(); } },
              h("span", { class: "gd-st " + c.status, title: FGL.statusWord(c.status), text: FGL.statusIcon(c.status) }),
              h("span", { class: "gd-path", text: c.path }))));
        });
        wrap.appendChild(list);
        var sel = changes.filter(function (c) { return c.path === ui.selChange; })[0];
        wrap.appendChild(renderDiff(sel));
      }
      var msg = h("input", { type: "text", class: "gd-summary", id: "summary-" + cfg.repoName, placeholder: "Summary (required)", value: ui.summary, "aria-label": "Commit summary" });
      var picked = changes.filter(function (c) { return !ui.unchecked[c.path]; });
      var btn = h("button", { type: "button", class: "gd-commit", disabled: !picked.length, onclick: function () {
        var problem = cfg.strictMessages === false ? "" : messageProblem(ui.summary);
        if (problem) { banner("error", problem); renderDesktop(); return; }
        var text = ui.summary.trim();
        sim.commit(text, picked.map(function (c) { return c.path; }));
        ui.summary = "";
        ui.unchecked = {};
        banner("ok", "Committed \"" + text + "\". A commit stays on your computer until you push." );
        renderDesktop();
      }, text: "Commit to " + sim.branch + (picked.length ? " (" + picked.length + " file" + (picked.length > 1 ? "s" : "") + ")" : "") });
      msg.addEventListener("input", function () { ui.summary = msg.value; });
      wrap.appendChild(h("div", { class: "gd-commitbox" }, h("label", { for: msg.id, class: "sr-only", text: "Summary" }), msg, btn));
      return wrap;
    }

    function renderDiff(c) {
      var head = sim.headFiles()[c.path], now = sim.files[c.path];
      var lines = FGL.diffLines(c.status === "added" ? undefined : head, c.status === "deleted" ? undefined : now);
      var pre = h("div", { class: "gd-diff", role: "region", "aria-label": "Changes in " + c.path });
      lines.forEach(function (l) {
        pre.appendChild(h("div", { class: "dl " + l.t },
          h("span", { class: "dm", "aria-hidden": "true", text: l.t === "add" ? "+" : l.t === "del" ? "\u2212" : " " }),
          h("span", { text: l.s === "" ? " " : l.s }),
          l.t === "add" ? h("span", { class: "sr-only", text: " (added)" }) : l.t === "del" ? h("span", { class: "sr-only", text: " (removed)" }) : null));
      });
      return h("div", { class: "gd-diffwrap" },
        h("div", { class: "gd-diffhead" },
          h("b", { text: c.path }),
          h("button", { type: "button", class: "quiet", onclick: function () { sim.discard(c.path); banner("info", "Discarded the changes to " + c.path + ". The file went back to the last commit."); renderDesktop(); }, text: "Discard changes" })),
        pre);
    }

    function renderHistory() {
      var wrap = h("div", { class: "gd-body" });
      var hist = sim.history();
      if (!hist.length) { wrap.appendChild(h("p", { class: "gd-empty", text: "No commits yet. Commit your files first." })); return wrap; }
      if (!ui.selCommit || !sim.commits[ui.selCommit]) ui.selCommit = hist[0].id;
      var list = h("ul", { class: "gd-commits" });
      hist.forEach(function (c) {
        list.appendChild(h("li", { class: ui.selCommit === c.id ? "sel" : "" },
          h("button", { type: "button", onclick: function () { ui.selCommit = c.id; renderDesktop(); } },
            h("span", { class: "gc-msg", text: c.msg }),
            h("span", { class: "gc-meta", text: c.author + " \u00b7 " + c.id }),
            sim.published && sim.isUnpushed(c.id) ? h("span", { class: "gd-badge small", text: "not pushed" }) : null)));
      });
      wrap.appendChild(list);
      var c = sim.commits[ui.selCommit], chs = sim.commitChanges(c.id);
      var detail = h("div", { class: "gd-detail" },
        h("h4", { text: c.msg }),
        h("p", { class: "gc-meta", text: c.author + " \u00b7 " + c.id + (c.parents.length > 1 ? " \u00b7 merge commit" : "") }));
      if (chs.length) {
        var fl = h("ul", { class: "gd-files plain" });
        chs.forEach(function (x) {
          fl.appendChild(h("li", {}, h("span", { class: "gd-st " + x.status, text: FGL.statusIcon(x.status) }), h("span", { class: "gd-path", text: x.path + " (" + FGL.statusWord(x.status).toLowerCase() + ")" })));
        });
        detail.appendChild(fl);
      }
      if (c.parents.length === 1) {
        detail.appendChild(h("button", { type: "button", class: "gd-revert", onclick: function () {
          var r = sim.revert(c.id);
          if (r.ok) banner("ok", "Reverted. GitHub Desktop added a new commit that undoes \"" + c.msg + "\". The old commit is still in History.");
          else banner("error", r.reason === "blocked" ? "You have uncommitted changes to " + r.paths.join(", ") + ". Commit or discard them first." : r.reason === "later-changes" ? "A newer commit also changed " + r.paths.join(", ") + ". Revert the newest commit first." : "That commit cannot be reverted.");
          ui.selCommit = null;
          renderDesktop();
        }, text: "Revert changes in commit" }));
      } else if (c.parents.length === 0) {
        detail.appendChild(h("p", { class: "gc-meta", text: "This is the first commit, so there is nothing before it to go back to." }));
      }
      wrap.appendChild(detail);
      return wrap;
    }

    function renderConflict() {
      var wrap = h("div", { class: "gd-body gd-conflict" },
        h("h4", { text: "Resolve conflicts before merging" }),
        h("p", { text: "You and a teammate changed the same lines. Edit the text below so it holds the version you want. Delete the three marker lines (<<<<<<<, =======, >>>>>>>), then commit the merge." }));
      Object.keys(sim.conflict.files).forEach(function (p) {
        if (ui.conflictText[p] === undefined) ui.conflictText[p] = sim.conflict.files[p];
        var ta = h("textarea", { class: "gd-conflict-text", rows: 7, "aria-label": "Conflict in " + p, spellcheck: "false", value: ui.conflictText[p] });
        ta.addEventListener("input", function () { ui.conflictText[p] = ta.value; });
        wrap.appendChild(h("div", { class: "gd-conflict-file" }, h("b", { text: p }), ta));
      });
      wrap.appendChild(h("button", { type: "button", class: "gd-commit", onclick: function () {
        var r = sim.resolveConflict(ui.conflictText);
        if (r.ok) { ui.conflictText = {}; banner("ok", "Merge committed. Your commit now has both histories. Push to share it."); }
        else banner("error", "There are still conflict markers in " + r.path + ". Remove the <<<<<<<, =======, and >>>>>>> lines and keep the text you want.");
        renderDesktop();
      }, text: "Commit merge" }));
      return wrap;
    }

    // ------------------------------------------------------------ explorer, notepad
    function canEdit(path) {
      var e = cfg.explorer || {};
      if (typeof e.canEdit === "function") return e.canEdit(path);
      return !!e.canEdit;
    }

    function renderExplorer() {
      var e = cfg.explorer || {};
      var box = FGL.clear(els.explorer);
      box.appendChild(h("div", { class: "sim-title" }, h("b", { text: "File Explorer" }), h("span", { class: "sim-path", text: cfg.rootLabel })));
      var paths = Object.keys(sim.files).sort();
      var list = h("ul", { class: "fe-list" });
      if (!paths.length) list.appendChild(h("li", { class: "fe-empty", text: "This folder is empty." }));
      paths.forEach(function (p) {
        var ignored = sim.ignore(p);
        var open = canEdit(p);
        var label = h("span", { class: "fe-name", text: p });
        list.appendChild(h("li", { class: ui.openFile === p ? "sel" : "" },
          open ? h("button", { type: "button", class: "fe-btn", onclick: function () { ui.openFile = p; renderExplorer(); renderNotepad(); } }, label)
               : h("span", { class: "fe-btn static" }, label),
          ignored ? h("span", { class: "fe-tag", text: "ignored by Git" }) : null));
      });
      box.appendChild(list);
      if (e.canCreate) {
        var inp = h("input", { type: "text", class: "fe-new", placeholder: e.newHint || "newfile.txt", value: ui.newName, "aria-label": "Name for a new file" });
        inp.addEventListener("input", function () { ui.newName = inp.value; });
        var make = function () {
          var name = ui.newName.trim();
          if (!name) return;
          if (sim.files[name] !== undefined) { ui.openFile = name; renderExplorer(); renderNotepad(); return; }
          ui.newName = "";
          sim.files[name] = "";
          ui.openFile = name;
          sim.emit();
          renderNotepad();
        };
        inp.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); make(); } });
        box.appendChild(h("div", { class: "fe-create" }, h("label", { class: "sr-only", for: "fe-new-" + cfg.repoName, text: "New file name" }), inp, h("button", { type: "button", onclick: make, text: "New file" })));
        inp.id = "fe-new-" + cfg.repoName;
      }
    }

    function renderNotepad() {
      var box = FGL.clear(els.notepad);
      var p = ui.openFile;
      if (!p || sim.files[p] === undefined) { ui.openFile = null; return; }
      var e = cfg.explorer || {};
      var ta = h("textarea", { class: "np-text", rows: 6, spellcheck: "false", "aria-label": "Contents of " + p, value: sim.files[p] });
      ta.addEventListener("input", function () { sim.files[p] = ta.value; sim.emit(); });
      box.appendChild(h("div", { class: "sim-panel" },
        h("div", { class: "sim-title" }, h("b", { text: "Notepad" }), h("span", { class: "sim-path", text: p })),
        ta,
        h("div", { class: "np-actions" },
          h("span", { class: "np-hint", text: "Typing here saves to the file right away, like Ctrl+S." }),
          e.canDelete ? h("button", { type: "button", class: "quiet", onclick: function () { sim.deleteFile(p); ui.openFile = null; renderNotepad(); }, text: "Delete this file" }) : null)));
    }

    // ------------------------------------------------------------ actions, github.com
    var apiObj = {
      banner: function (k, t) { banner(k, t); },
      open: function (p) { ui.openFile = p; renderNotepad(); }
    };
    function renderActions() {
      var box = FGL.clear(els.actions);
      if (!cfg.actions || !cfg.actions.length) { els.actions.style.display = "none"; return; }
      els.actions.style.display = "";
      box.appendChild(h("div", { class: "sim-title" }, h("b", { text: cfg.actionsTitle || "Actions" })));
      if (cfg.actionsStatus) box.appendChild(h("p", { class: "act-status", role: "status", "aria-live": "polite", text: cfg.actionsStatus(sim) }));
      cfg.actions.forEach(function (a) {
        var ok = a.enabled ? a.enabled(sim) : true;
        box.appendChild(h("div", { class: "act" },
          h("button", { type: "button", disabled: !ok, onclick: function () { a.run(sim, apiObj); renderDesktop(); }, text: a.label }),
          a.note ? h("span", { class: "act-note", text: a.note }) : null));
      });
    }

    function renderGithub() {
      var box = FGL.clear(els.github);
      box.appendChild(h("div", { class: "sim-title" }, h("b", { text: "github.com" }), h("span", { class: "sim-path", text: "you/" + cfg.repoName })));
      if (!sim.published) { box.appendChild(h("p", { class: "gh-empty", text: "Nothing is on GitHub yet. Publish your repository to put it here." })); return; }
      var files = Object.keys(sim.remoteFiles()).sort();
      var fl = h("ul", { class: "fe-list" });
      files.forEach(function (p) { fl.appendChild(h("li", {}, h("span", { class: "fe-btn static" }, h("span", { class: "fe-name", text: p })))); });
      box.appendChild(fl);
      var rh = sim.remoteHistory().slice(0, 4);
      var cl = h("ul", { class: "gh-commits" });
      rh.forEach(function (c) { cl.appendChild(h("li", {}, h("span", { text: c.msg }), h("small", { text: " " + c.author + " \u00b7 " + c.id }))); });
      box.appendChild(h("h4", { text: "Latest commits on GitHub" }));
      box.appendChild(cl);
    }

    start();
    return { restart: start, get sim() { return sim; } };
  };
})(typeof window !== "undefined" ? window : globalThis);
