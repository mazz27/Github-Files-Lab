/* Activities for the Files and GitHub Lab. Each activity: {id, day, title, intro, max, mount(body, api)}.
   api.done(score, max) records progress. */
(function (root) {
  "use strict";
  var FGL = root.FGL = root.FGL || {};
  var h = FGL.h;

  // ---------------------------------------------------------------- generic: quiz
  function quizBody(body, api, questions, opts) {
    opts = opts || {};
    var form = h("div", { class: "quiz" });
    var result = h("div", { class: "quiz-result", role: "status", "aria-live": "polite" });
    var inputs = [];
    questions.forEach(function (q, qi) {
      var multi = q.type === "multi";
      var name = (opts.id || "q") + "-" + qi;
      var fs = h("fieldset", { class: "q" }, h("legend", { text: (qi + 1) + ". " + q.q }));
      if (multi) fs.appendChild(h("p", { class: "q-hint", text: "Choose all that apply." }));
      var row = [];
      q.options.forEach(function (o, oi) {
        var id = name + "-" + oi;
        var inp = h("input", { type: multi ? "checkbox" : "radio", name: name, id: id, value: String(oi) });
        row.push(inp);
        fs.appendChild(h("div", { class: "opt" }, inp, h("label", { for: id, text: o })));
      });
      var fb = h("p", { class: "q-fb", hidden: true });
      fs.appendChild(fb);
      inputs.push({ q: q, row: row, fb: fb, fs: fs });
      form.appendChild(fs);
    });
    var check = h("button", { type: "button", class: "primary", text: "Check my answers", onclick: function () {
      var score = 0, answered = true;
      inputs.forEach(function (it) {
        var picked = [];
        it.row.forEach(function (inp, i) { if (inp.checked) picked.push(i); });
        if (!picked.length) answered = false;
      });
      if (!answered) { result.textContent = "Answer every question first."; result.className = "quiz-result error"; return; }
      inputs.forEach(function (it) {
        var picked = [];
        it.row.forEach(function (inp, i) { if (inp.checked) picked.push(i); });
        var ans = Array.isArray(it.q.answer) ? it.q.answer : [it.q.answer];
        var ok = picked.length === ans.length && picked.every(function (p) { return ans.indexOf(p) !== -1; });
        if (ok) score++;
        it.fb.hidden = false;
        it.fb.className = "q-fb " + (ok ? "good" : "bad");
        it.fb.textContent = (ok ? "Correct. " : "Not quite. ") + it.q.explain;
      });
      result.className = "quiz-result" + (score === questions.length ? " good" : "");
      result.textContent = "You got " + score + " of " + questions.length + ".";
      api.done(score, questions.length);
    } });
    var again = h("button", { type: "button", class: "quiet", text: "Clear and try again", onclick: function () {
      inputs.forEach(function (it) { it.row.forEach(function (i) { i.checked = false; }); it.fb.hidden = true; });
      result.textContent = ""; result.className = "quiz-result";
    } });
    body.appendChild(form);
    body.appendChild(h("div", { class: "row-actions" }, check, again));
    body.appendChild(result);
  }

  // ---------------------------------------------------------------- generic: sort with selects
  function sortBody(body, api, items, options, opts) {
    opts = opts || {};
    var table = h("table", { class: "sort" },
      h("thead", {}, h("tr", {}, h("th", { text: opts.itemHead || "Item" }), h("th", { text: opts.pickHead || "Your choice" }), h("th", { text: "Check" }))));
    var tb = h("tbody");
    var rows = [];
    items.forEach(function (it, i) {
      var id = (opts.id || "s") + "-" + i;
      var sel = h("select", { id: id, "aria-label": "Choice for: " + it.text },
        h("option", { value: "", text: "Choose..." }),
        options.map(function (o, oi) { return h("option", { value: String(oi), text: o }); }));
      var fb = h("td", { class: "sort-fb" });
      rows.push({ sel: sel, fb: fb, it: it });
      tb.appendChild(h("tr", {}, h("th", { scope: "row", text: it.text }), h("td", {}, sel), fb));
    });
    table.appendChild(tb);
    var result = h("div", { class: "quiz-result", role: "status", "aria-live": "polite" });
    var check = h("button", { type: "button", class: "primary", text: "Check my sorting", onclick: function () {
      if (rows.some(function (r) { return r.sel.value === ""; })) { result.textContent = "Choose an answer for every row first."; result.className = "quiz-result error"; return; }
      var score = 0;
      rows.forEach(function (r) {
        var ok = Number(r.sel.value) === r.it.answer;
        if (ok) score++;
        r.fb.className = "sort-fb " + (ok ? "good" : "bad");
        r.fb.textContent = (ok ? "\u2713 " : "\u2717 ") + r.it.explain;
      });
      result.className = "quiz-result" + (score === rows.length ? " good" : "");
      result.textContent = "You got " + score + " of " + rows.length + ".";
      api.done(score, rows.length);
    } });
    body.appendChild(h("div", { class: "table-wrap" }, table));
    body.appendChild(h("div", { class: "row-actions" }, check));
    body.appendChild(result);
  }

  // ---------------------------------------------------------------- Day 1: File Explorer practice
  var TREE = { name: "C:", kids: [
    { name: "GameDesign", kids: [
      { name: "Day1-Hunt", kids: [
        { name: "Level1", kids: [
          { file: "notes.txt" },
          { name: "Level2", kids: [
            { file: "clue.txt" },
            { name: "Level3", kids: [{ file: "treasure.txt" }, { file: "map.png" }] }
          ] }
        ] },
        { name: "Archive", kids: [{ file: "old-homework.docx" }, { file: "clue-old.txt" }, { file: "photo.png" }] }
      ] }
    ] },
    { name: "Users", kids: [{ name: "student", kids: [
      { name: "Downloads", kids: [{ file: "unity-installer.zip" }] },
      { name: "Desktop", kids: [] },
      { name: "Documents", kids: [] }
    ] }] }
  ] };

  function explorerBody(body, api) {
    var path = [], showExt = false, selected = null;
    var tasks = { ext: false, clue: false, path: false };
    var view = h("div", { class: "fx" });
    var taskBox = h("ol", { class: "fx-tasks" });
    var pathMsg = h("p", { class: "quiz-result", role: "status", "aria-live": "polite" });
    var typed = h("input", { type: "text", id: "fx-typed", placeholder: "C:\\...", spellcheck: "false", "aria-label": "Full path of treasure.txt" });
    var checked = false;

    function nodeAt(p) {
      var n = TREE;
      p.forEach(function (name) { n = n.kids.filter(function (k) { return k.name === name; })[0]; });
      return n;
    }
    function address(p) { return "C:\\" + p.join("\\"); }
    function maybeDone() {
      if (tasks.ext && tasks.clue && tasks.path && !checked) { checked = true; api.done(3, 3); }
    }
    function drawTasks() {
      FGL.clear(taskBox);
      [["ext", "Turn on Show file name extensions (the checkbox)."],
       ["clue", "Find clue.txt by clicking through the folders. Do not guess: follow the address bar."],
       ["path", "Type the full path of treasure.txt below and check it."]].forEach(function (t) {
        taskBox.appendChild(h("li", { class: tasks[t[0]] ? "done" : "" }, h("span", { "aria-hidden": "true", text: tasks[t[0]] ? "\u2713 " : "\u25cb " }), t[1], tasks[t[0]] ? h("span", { class: "sr-only", text: " (done)" }) : null));
      });
    }
    function draw() {
      FGL.clear(view);
      var node = nodeAt(path);
      var up = h("button", { type: "button", disabled: !path.length, onclick: function () { path.pop(); selected = null; draw(); }, text: "\u2191 Up" });
      var ext = h("input", { type: "checkbox", id: "fx-ext", checked: showExt, onchange: function (e) { showExt = e.target.checked; if (showExt) tasks.ext = true; draw(); drawTasks(); maybeDone(); } });
      view.appendChild(h("div", { class: "fx-bar" }, up, h("div", { class: "fx-address", "aria-label": "Address bar" }, h("span", { class: "sr-only", text: "Address bar: " }), address(path)),
        h("div", { class: "fx-ext" }, ext, h("label", { for: "fx-ext", text: "Show file name extensions" }))));
      var list = h("ul", { class: "fx-list" });
      if (!node.kids.length) list.appendChild(h("li", { class: "fx-empty", text: "This folder is empty." }));
      node.kids.filter(function (k) { return k.name; }).forEach(function (k) {
        list.appendChild(h("li", {}, h("button", { type: "button", class: "fx-item folder", onclick: function () { path.push(k.name); selected = null; draw(); } }, h("span", { "aria-hidden": "true", text: "\ud83d\udcc1 " }), k.name, h("span", { class: "sr-only", text: " folder" }))));
      });
      node.kids.filter(function (k) { return k.file; }).forEach(function (k) {
        var label = showExt ? k.file : k.file.replace(/\.[^.]+$/, "");
        list.appendChild(h("li", {}, h("button", { type: "button", class: "fx-item file" + (selected === k.file ? " sel" : ""), onclick: function () {
          selected = k.file;
          if (k.file === "clue.txt" && path.join("\\") === "GameDesign\\Day1-Hunt\\Level1\\Level2") { tasks.clue = true; drawTasks(); maybeDone(); }
          draw();
        } }, h("span", { "aria-hidden": "true", text: "\ud83d\udcc4 " }), label, h("span", { class: "sr-only", text: " file" }))));
      });
      view.appendChild(list);
      if (selected) {
        view.appendChild(h("p", { class: "fx-sel", role: "status" }, "Selected: ", h("code", { text: address(path) + "\\" + selected })));
      }
    }
    var checkBtn = h("button", { type: "button", class: "primary", text: "Check my path", onclick: function () {
      var want = "c:\\gamedesign\\day1-hunt\\level1\\level2\\level3\\treasure.txt";
      var got = typed.value.trim().replace(/\//g, "\\").toLowerCase();
      if (got === want) {
        tasks.path = true; pathMsg.className = "quiz-result good"; pathMsg.textContent = "Correct. Every folder name and backslash is in the right order."; drawTasks(); maybeDone();
        return;
      }
      var a = got.split("\\"), b = want.split("\\"), i = 0;
      while (i < a.length && i < b.length && a[i] === b[i]) i++;
      pathMsg.className = "quiz-result error";
      pathMsg.textContent = got === "" ? "Type a path first." :
        i === 0 ? "A full path starts with the drive, like C:\\ . Then the folders, then the file name." :
        i >= b.length ? "That goes past the file. A path ends with the file name." :
        "The first " + i + " part" + (i > 1 ? "s are" : " is") + " right. Look closely at part " + (i + 1) + ". Open the folders and read the address bar.";
    } });
    typed.addEventListener("keydown", function (e) { if (e.key === "Enter") checkBtn.click(); });
    body.appendChild(h("p", { class: "lead", text: "This is a practice copy of File Explorer. Do all three tasks." }));
    drawTasks();
    body.appendChild(taskBox);
    draw();
    body.appendChild(view);
    body.appendChild(h("div", { class: "fx-type" }, h("label", { for: "fx-typed", text: "Full path of treasure.txt" }), typed, checkBtn));
    body.appendChild(pathMsg);
  }

  // ---------------------------------------------------------------- Day 1: organize a project in File Explorer
  function fsBody(body, api) {
    function dir(kids) { return { dir: true, kids: kids || {} }; }
    function fileNode() { return { dir: false }; }
    var root, cwd, sel, bin, flags, msg, finished = false;
    var wrap = h("div", { class: "fs-wrap" });
    function init() {
      root = dir({
        Users: dir({ student: dir({
          Downloads: dir({ "PlayerMove.cs": fileNode(), "hero.png": fileNode(), "sketch.png": fileNode(), "music.mp3": fileNode(), "notes.docx": fileNode(), "lecture.pdf": fileNode(), "README.txt": fileNode(), "build.zip": fileNode() }),
          Desktop: dir(), Documents: dir()
        }) }),
        GameDesign: dir()
      });
      cwd = ["Users", "student", "Downloads"]; sel = null; bin = []; flags = { deleted: false, copied: false }; msg = null;
    }
    function nodeAt(p) { var n = root; for (var i = 0; i < p.length; i++) { n = n.kids[p[i]]; if (!n) return null; } return n; }
    function pstr(p) { return "C:\\" + p.join("\\"); }
    function allDirs(node, prefix, out) {
      out.push(prefix);
      Object.keys(node.kids).sort().forEach(function (k) { if (node.kids[k].dir) allDirs(node.kids[k], prefix.concat([k]), out); });
      return out;
    }
    function clone(n) {
      if (!n.dir) return fileNode();
      var k = {}; Object.keys(n.kids).forEach(function (name) { k[name] = clone(n.kids[name]); });
      return dir(k);
    }
    function exists(p) { return !!nodeAt(p); }
    function isFile(p) { var n = nodeAt(p); return !!n && !n.dir; }
    var MG = ["GameDesign", "MyGame"], DL = ["Users", "student", "Downloads"];
    var tasks = [
      { t: "Make the folder C:\\GameDesign\\MyGame", ok: function () { return exists(MG); } },
      { t: "Inside MyGame make Docs and Assets. Inside Assets make Scripts, Art, and Audio.", ok: function () { return exists(MG.concat(["Docs"])) && exists(MG.concat(["Assets", "Scripts"])) && exists(MG.concat(["Assets", "Art"])) && exists(MG.concat(["Assets", "Audio"])); } },
      { t: "Move the downloads where they belong: PlayerMove.cs to Scripts, both .png files to Art, music.mp3 to Audio, notes.docx and lecture.pdf to Docs. (Move, not copy.)", ok: function () {
        var A = MG.concat(["Assets"]);
        return isFile(A.concat(["Scripts", "PlayerMove.cs"])) && isFile(A.concat(["Art", "hero.png"])) && isFile(A.concat(["Art", "sketch.png"])) && isFile(A.concat(["Audio", "music.mp3"])) &&
          isFile(MG.concat(["Docs", "notes.docx"])) && isFile(MG.concat(["Docs", "lecture.pdf"])) &&
          !isFile(DL.concat(["PlayerMove.cs"])) && !isFile(DL.concat(["hero.png"])) && !isFile(DL.concat(["sketch.png"])) && !isFile(DL.concat(["music.mp3"])) && !isFile(DL.concat(["notes.docx"])) && !isFile(DL.concat(["lecture.pdf"]));
      } },
      { t: "Copy README.txt into MyGame. The original must stay in Downloads.", ok: function () { return flags.copied && isFile(DL.concat(["README.txt"])); } },
      { t: "Rename the copy in MyGame to README.md", ok: function () { return isFile(MG.concat(["README.md"])) && !isFile(MG.concat(["README.txt"])) && isFile(DL.concat(["README.txt"])); } },
      { t: "Delete build.zip, then bring it back from the Recycle Bin.", ok: function () { return flags.deleted && isFile(DL.concat(["build.zip"])); } }
    ];
    function say(kind, text) { msg = { kind: kind, text: text }; }
    function badName(n) { return !n || /[\\\/:*?"<>|]/.test(n) || n === "." || n === ".."; }
    var inputs = { folder: "", rename: "" }, destIndex = 0;

    function draw() {
      FGL.clear(wrap);
      var node = nodeAt(cwd);
      var dirs = allDirs(root, [], []);
      var addr = h("div", { class: "fx-address", "aria-label": "Address bar" }, h("span", { class: "sr-only", text: "Address bar: " }), pstr(cwd));
      var up = h("button", { type: "button", disabled: !cwd.length, onclick: function () { cwd.pop(); sel = null; msg = null; draw(); }, text: "\u2191 Up" });
      var list = h("ul", { class: "fs-list" });
      var names = Object.keys(node.kids).sort(function (a, b) { var da = node.kids[a].dir, db = node.kids[b].dir; return da === db ? (a < b ? -1 : 1) : (da ? -1 : 1); });
      if (!names.length) list.appendChild(h("li", { class: "fx-empty", text: "This folder is empty." }));
      names.forEach(function (n) {
        var id = "fs-" + n.replace(/[^a-z0-9]/gi, "_");
        var isDir = node.kids[n].dir;
        list.appendChild(h("li", { class: sel === n ? "sel" : "" },
          h("input", { type: "radio", name: "fs-sel", id: id, checked: sel === n, onchange: function () { sel = n; draw(); } }),
          h("label", { for: id }, h("span", { "aria-hidden": "true", text: isDir ? "\ud83d\udcc1 " : "\ud83d\udcc4 " }), n, h("span", { class: "sr-only", text: isDir ? " folder" : " file" })),
          isDir ? h("button", { type: "button", class: "quiet", onclick: function () { cwd.push(n); sel = null; msg = null; draw(); }, text: "Open" }) : null));
      });
      var nf = h("input", { type: "text", id: "fs-newfolder", value: inputs.folder, placeholder: "New folder name", "aria-label": "New folder name" });
      nf.addEventListener("input", function () { inputs.folder = nf.value; });
      var rn = h("input", { type: "text", id: "fs-rename", value: inputs.rename, placeholder: "New name for the selected item", "aria-label": "New name for the selected item" });
      rn.addEventListener("input", function () { inputs.rename = rn.value; });
      var dest = h("select", { id: "fs-dest", "aria-label": "Destination folder" }, dirs.map(function (d, i) { return h("option", { value: String(i), selected: i === destIndex, text: pstr(d) }); }));
      dest.addEventListener("change", function () { destIndex = Number(dest.value); });
      function needSel() { if (!sel) { say("error", "Select a file or folder first."); draw(); return false; } return true; }
      function place(copy) {
        if (!needSel()) return;
        var dp = dirs[destIndex], target = nodeAt(dp), src = node.kids[sel];
        if (target.kids[sel]) { say("error", "A file or folder named " + sel + " is already in " + pstr(dp) + "."); draw(); return; }
        if (src.dir && dp.join("\\").indexOf(cwd.concat([sel]).join("\\")) === 0) { say("error", "A folder cannot go inside itself."); draw(); return; }
        if (!copy && dp.join("\\") === cwd.join("\\")) { say("info", sel + " is already in this folder."); draw(); return; }
        target.kids[sel] = copy ? clone(src) : src;
        if (!copy) delete node.kids[sel];
        if (copy && sel === "README.txt" && dp.join("\\") === MG.join("\\")) flags.copied = true;
        say("ok", (copy ? "Copied " : "Moved ") + sel + " to " + pstr(dp) + ".");
        var keep = sel; sel = copy ? keep : null; draw(); update();
      }
      var ops = h("div", { class: "fs-ops" },
        h("div", { class: "fs-op" }, h("label", { for: "fs-newfolder", class: "sr-only", text: "New folder" }), nf, h("button", { type: "button", onclick: function () {
          var n = inputs.folder.trim();
          if (badName(n)) { say("error", "Type a folder name. These characters are not allowed: \\ / : * ? \" < > |"); draw(); return; }
          if (node.kids[n]) { say("error", "Something named " + n + " is already here."); draw(); return; }
          node.kids[n] = dir(); inputs.folder = ""; say("ok", "Made the folder " + n + "."); draw(); update();
        }, text: "New folder" })),
        h("div", { class: "fs-op" }, h("label", { for: "fs-rename", class: "sr-only", text: "Rename" }), rn, h("button", { type: "button", onclick: function () {
          if (!needSel()) return;
          var n = inputs.rename.trim();
          if (badName(n)) { say("error", "Type a new name first."); draw(); return; }
          if (node.kids[n]) { say("error", "Something named " + n + " is already here."); draw(); return; }
          node.kids[n] = node.kids[sel]; delete node.kids[sel]; sel = n; inputs.rename = ""; say("ok", "Renamed to " + n + "."); draw(); update();
        }, text: "Rename" })),
        h("div", { class: "fs-op" }, h("label", { for: "fs-dest", class: "sr-only", text: "Destination" }), dest,
          h("button", { type: "button", onclick: function () { place(false); }, text: "Move here" }),
          h("button", { type: "button", onclick: function () { place(true); }, text: "Copy here" })),
        h("div", { class: "fs-op" }, h("button", { type: "button", onclick: function () {
          if (!needSel()) return;
          bin.push({ name: sel, node: node.kids[sel], from: cwd.slice() });
          delete node.kids[sel];
          if (sel === "build.zip") flags.deleted = true;
          say("ok", "Moved " + sel + " to the Recycle Bin."); sel = null; draw(); update();
        }, text: "Delete (to Recycle Bin)" })));
      var binList = h("ul", { class: "fs-bin" });
      if (!bin.length) binList.appendChild(h("li", { class: "fx-empty", text: "The Recycle Bin is empty." }));
      bin.forEach(function (b, i) {
        binList.appendChild(h("li", {}, h("span", { class: "fe-name", text: b.name }), h("button", { type: "button", class: "quiet", onclick: function () {
          var p = nodeAt(b.from);
          if (!p) { say("error", "The folder this came from is gone."); draw(); return; }
          if (p.kids[b.name]) { say("error", "Something with that name is already there."); draw(); return; }
          p.kids[b.name] = b.node; bin.splice(i, 1); say("ok", "Restored " + b.name + " to " + pstr(b.from) + "."); draw(); update();
        }, text: "Restore" })));
      });
      var count = tasks.filter(function (t) { return t.ok(); }).length;
      var taskList = h("ol", { class: "fx-tasks" }, tasks.map(function (t) {
        var ok = t.ok();
        return h("li", { class: ok ? "done" : "" }, h("span", { "aria-hidden": "true", text: ok ? "\u2713 " : "\u25cb " }), t.t, ok ? h("span", { class: "sr-only", text: " (done)" }) : null);
      }));
      var banner = h("div", { class: "gd-banner " + (msg ? msg.kind : ""), role: "status", "aria-live": "polite", text: msg ? msg.text : "" });
      wrap.appendChild(h("div", { class: "fs-grid" },
        h("div", {},
          h("p", { class: "fs-count", text: "Tasks done: " + count + " of " + tasks.length }),
          taskList),
        h("div", {},
          h("div", { class: "fx" }, h("div", { class: "fx-bar" }, up, addr), banner, list, ops),
          h("div", { class: "fx fs-binbox" }, h("div", { class: "sim-title" }, h("b", { text: "Recycle Bin" })), binList),
          h("div", { class: "row-actions" }, h("button", { type: "button", class: "quiet", onclick: function () { init(); draw(); }, text: "Start over" })))));
    }
    function update() {
      var count = tasks.filter(function (t) { return t.ok(); }).length;
      if (count === tasks.length && !finished) { finished = true; api.done(tasks.length, tasks.length); }
      else if (count < tasks.length) api.partial(count, tasks.length);
    }
    init();
    body.appendChild(h("p", { class: "lead", text: "A messy Downloads folder is open in this practice copy of File Explorer. Turn it into a real project folder. Use the controls under the file list." }));
    body.appendChild(wrap);
    draw();
  }

  // ---------------------------------------------------------------- Day 2: Changes list audit
  function auditBody(body, api, scenarios) {
    var best = 0;
    var result = h("div", { class: "quiz-result", role: "status", "aria-live": "polite" });
    var groups = [];
    scenarios.forEach(function (sc, si) {
      var rows = [];
      var list = h("ul", { class: "gd-files audit-list" });
      sc.files.forEach(function (f, fi) {
        var id = "au-" + si + "-" + fi;
        var cb = h("input", { type: "checkbox", id: id, checked: true });
        var fb = h("span", { class: "audit-fb" });
        rows.push({ cb: cb, fb: fb, f: f });
        list.appendChild(h("li", {}, cb, h("label", { for: id }, h("span", { class: "gd-path", text: f.path })), fb));
      });
      groups.push(rows);
      body.appendChild(h("section", { class: "audit" },
        h("h3", { text: sc.title }),
        h("p", { text: sc.intro }),
        list));
    });
    body.appendChild(h("div", { class: "row-actions" }, h("button", { type: "button", class: "primary", text: "Check my commits", onclick: function () {
      var perfect = 0;
      groups.forEach(function (rows) {
        var all = true;
        rows.forEach(function (r) {
          var ok = r.cb.checked === r.f.commit;
          if (!ok) all = false;
          r.fb.className = "audit-fb " + (ok ? "good" : "bad");
          r.fb.textContent = (ok ? "\u2713 " : "\u2717 ") + r.f.why;
        });
        if (all) perfect++;
      });
      best = Math.max(best, perfect);
      result.className = "quiz-result" + (perfect === groups.length ? " good" : "");
      result.textContent = "Lists with every file right: " + perfect + " of " + groups.length + "." + (perfect < groups.length ? " Read the notes, fix your boxes, and check again." : "");
      api.done(best, groups.length);
    } })));
    body.appendChild(result);
    body.insertBefore(h("p", { class: "lead", text: "Each list is a Changes tab in GitHub Desktop. A tick means the file will be committed. Untick the files that should not be committed." }), body.firstChild);
  }

  // ---------------------------------------------------------------- written explanations
  FGL.explainPrompts = {};
  function explainFactory(id, prompts) {
    FGL.explainPrompts[id] = prompts;
    return function (body, api) {
      var data = FGL.store.data;
      data.explain = data.explain || {};
      var saved = data.explain[id] || [];
      var areas = [], counters = [];
      var result = h("div", { class: "quiz-result", role: "status", "aria-live": "polite" });
      function words(t) { return t.trim().split(/\s+/).filter(Boolean).length; }
      body.appendChild(h("p", { class: "lead", text: "Answer in your own words, in at least 20 words each. Your teacher reads these in your results file." }));
      prompts.forEach(function (p, i) {
        var tid = "ex-" + id + "-" + i;
        var ta = h("textarea", { id: tid, rows: 4, value: saved[i] || "" });
        var ct = h("span", { class: "hint count" });
        function upd() { var n = words(ta.value); ct.textContent = n + " word" + (n === 1 ? "" : "s") + (n >= 20 ? "" : " (20 needed)"); }
        ta.addEventListener("input", function () {
          FGL.store.data.explain = FGL.store.data.explain || {};
          var arr = (FGL.store.data.explain[id] || []).slice();
          arr[i] = ta.value; FGL.store.data.explain[id] = arr; FGL.store.save(); upd();
        });
        areas.push(ta); counters.push(ct);
        upd();
        body.appendChild(h("div", { class: "field" }, h("label", { for: tid, text: (i + 1) + ". " + p }), ta, ct));
      });
      body.appendChild(h("div", { class: "row-actions" }, h("button", { type: "button", class: "primary", text: "Save my answers", onclick: function () {
        var short = areas.filter(function (a) { return words(a.value) < 20; }).length;
        if (short) { result.className = "quiz-result error"; result.textContent = short + " answer" + (short > 1 ? "s need" : " needs") + " at least 20 words."; return; }
        result.className = "quiz-result good"; result.textContent = "Saved. These go into your results file.";
        api.done(prompts.length, prompts.length);
      } })));
      body.appendChild(result);
    };
  }

  // ---------------------------------------------------------------- scenario: a decision at a time
  function scenarioBody(body, api, intro, steps) {
    var i = 0, score = 0, finished = false;
    var box = h("div", { class: "scn" });
    function draw() {
      FGL.clear(box);
      if (i >= steps.length) {
        box.appendChild(h("p", { class: "quiz-result" + (score === steps.length ? " good" : ""), role: "status", text: "You made the best choice " + score + " of " + steps.length + " times." }));
        box.appendChild(h("div", { class: "row-actions" }, h("button", { type: "button", class: "quiet", onclick: function () { i = 0; score = 0; draw(); }, text: "Play again" })));
        if (!finished) { finished = true; api.done(score, steps.length); }
        else api.done(score, steps.length);
        return;
      }
      var s = steps[i], picked = null;
      box.appendChild(h("p", { class: "scn-step", text: "Decision " + (i + 1) + " of " + steps.length }));
      box.appendChild(h("p", { class: "scn-text", text: s.text }));
      var fb = h("div", { class: "scn-fb", role: "status", "aria-live": "polite" });
      var opts = h("div", { class: "scn-opts" });
      s.options.forEach(function (o, oi) {
        opts.appendChild(h("button", { type: "button", class: "scn-opt", onclick: function () {
          if (picked !== null) return;
          picked = oi;
          var ok = oi === s.answer;
          if (ok) score++;
          Array.prototype.forEach.call(opts.children, function (b, bi) { b.disabled = true; if (bi === s.answer) b.className += " right"; else if (bi === oi) b.className += " wrong"; });
          fb.className = "scn-fb " + (ok ? "good" : "bad");
          fb.textContent = (ok ? "Good call. " : "Not the best choice. ") + s.explain;
          fb.appendChild(h("div", { class: "row-actions" }, h("button", { type: "button", class: "primary", onclick: function () { i++; draw(); }, text: i + 1 < steps.length ? "Next decision" : "See my result" })));
        }, text: o }));
      });
      box.appendChild(opts);
      box.appendChild(fb);
    }
    body.appendChild(h("p", { class: "lead", text: intro }));
    body.appendChild(box);
    draw();
  }

  // ---------------------------------------------------------------- put steps in order
  function orderBody(body, api, sets) {
    var results = sets.map(function () { return null; });
    var msg = h("div", { class: "quiz-result", role: "status", "aria-live": "polite" });
    sets.forEach(function (set, si) {
      var order = set.steps.map(function (t, i) { return { t: t, pos: i }; });
      var shuffled = set.shuffle.map(function (i) { return order[i]; });
      var sels = [], fbs = [];
      var tb = h("tbody");
      shuffled.forEach(function (o, i) {
        var sel = h("select", { id: "ord-" + si + "-" + i, "aria-label": "Step number for: " + o.t },
          h("option", { value: "", text: "Step..." }), set.steps.map(function (_, k) { return h("option", { value: String(k), text: String(k + 1) }); }));
        var fb = h("td", { class: "sort-fb" });
        sels.push(sel); fbs.push(fb);
        tb.appendChild(h("tr", {}, h("th", { scope: "row", text: o.t }), h("td", {}, sel), fb));
      });
      body.appendChild(h("h3", { class: "sub", text: set.title }));
      body.appendChild(h("div", { class: "table-wrap" }, h("table", { class: "sort" }, h("thead", {}, h("tr", {}, h("th", { text: "Step" }), h("th", { text: "Order" }), h("th", { text: "Check" }))), tb)));
      body.appendChild(h("div", { class: "row-actions" }, h("button", { type: "button", class: "primary", text: "Check this order", onclick: function () {
        if (sels.some(function (s) { return s.value === ""; })) { msg.className = "quiz-result error"; msg.textContent = "Number every step first."; return; }
        var used = {}, dup = false;
        sels.forEach(function (s) { if (used[s.value]) dup = true; used[s.value] = true; });
        if (dup) { msg.className = "quiz-result error"; msg.textContent = "Each number can be used only once."; return; }
        var right = 0;
        sels.forEach(function (s, i) {
          var ok = Number(s.value) === shuffled[i].pos;
          if (ok) right++;
          fbs[i].className = "sort-fb " + (ok ? "good" : "bad");
          fbs[i].textContent = ok ? "\u2713 Right place." : "\u2717 This is step " + (shuffled[i].pos + 1) + ".";
        });
        results[si] = right === shuffled.length ? 1 : 0;
        msg.className = "quiz-result" + (right === shuffled.length ? " good" : "");
        msg.textContent = right === shuffled.length ? "That order is right." : right + " of " + shuffled.length + " steps are in the right place. Fix the others and check again.";
        var got = results.reduce(function (a, b) { return a + (b || 0); }, 0);
        if (results.every(function (r) { return r !== null; })) api.done(got, sets.length);
        if (right === shuffled.length && results.every(function (r) { return r === 1; })) api.done(sets.length, sets.length);
      } })));
    });
    body.appendChild(msg);
  }

  // ---------------------------------------------------------------- Commit Detective (any history)
  function detectiveFactory(cfg) {
    return function (body, api) {
      var commits = cfg.commits;
      var sel = commits.length - 1;
      var list = h("ul", { class: "gd-commits det-list" });
      var detail = h("div", { class: "gd-detail" });
      function draw() {
        FGL.clear(list);
        commits.slice().reverse().forEach(function (c, ri) {
          var i = commits.length - 1 - ri;
          list.appendChild(h("li", { class: sel === i ? "sel" : "" }, h("button", { type: "button", onclick: function () { sel = i; draw(); } },
            h("span", { class: "gc-msg", text: c.msg }), h("span", { class: "gc-meta", text: c.who + " \u00b7 " + c.id }))));
        });
        FGL.clear(detail);
        var c = commits[sel], prev = sel > 0 ? commits[sel - 1].files : {};
        detail.appendChild(h("h4", { text: c.msg }));
        var paths = FGL.union(Object.keys(prev), Object.keys(c.files)).sort();
        var any = false;
        paths.forEach(function (p) {
          if (prev[p] === c.files[p]) return;
          any = true;
          var lines = FGL.diffLines(prev[p], c.files[p]);
          var status = !(p in prev) ? "added" : !(p in c.files) ? "deleted" : "modified";
          var pre = h("div", { class: "gd-diff" });
          lines.forEach(function (l) {
            pre.appendChild(h("div", { class: "dl " + l.t }, h("span", { class: "dm", "aria-hidden": "true", text: l.t === "add" ? "+" : l.t === "del" ? "\u2212" : " " }), h("span", { text: l.s || " " }),
              l.t === "add" ? h("span", { class: "sr-only", text: " (added)" }) : l.t === "del" ? h("span", { class: "sr-only", text: " (removed)" }) : null));
          });
          detail.appendChild(h("div", { class: "gd-diffwrap" }, h("div", { class: "gd-diffhead" }, h("b", { text: p + " (" + status + ")" })), pre));
        });
        if (!any) detail.appendChild(h("p", { text: "No files changed." }));
      }
      body.appendChild(h("p", { class: "lead", text: cfg.intro }));
      body.appendChild(h("div", { class: "det" }, list, detail));
      draw();
      quizBody(body, api, cfg.questions, { id: cfg.id });
    };
  }

  // ---------------------------------------------------------------- Day 3: create the Unity repo
  function setupBody(body, api) {
    var tries = 0, finished = false;
    var sel = h("select", { id: "ign", "aria-label": "Git ignore" },
      h("option", { value: "none", text: "None" }), h("option", { value: "vs", text: "VisualStudio" }), h("option", { value: "unity", text: "Unity" }));
    var preview = h("div", { class: "setup-preview", role: "status", "aria-live": "polite" });
    var msg = h("p", { class: "quiz-result", role: "status", "aria-live": "polite" });
    function show() {
      FGL.clear(preview);
      var v = sel.value;
      if (v === "unity") {
        preview.appendChild(h("p", {}, h("b", { text: "The Changes tab would show about 150 files:" })));
        preview.appendChild(h("ul", { class: "plain-list" }, ["Assets (your scenes, scripts, art)", "Packages", "ProjectSettings", ".gitignore"].map(function (t) { return h("li", { text: t }); })));
        preview.appendChild(h("p", { class: "q-hint", text: "Library, Temp, Logs, obj, and Builds are left out because Unity rebuilds them." }));
      } else {
        preview.appendChild(h("p", {}, h("b", { text: "The Changes tab would show more than 41,000 files:" })));
        preview.appendChild(h("ul", { class: "plain-list" }, ["Assets", "Packages", "ProjectSettings", "Library (tens of thousands of cached files)", "Temp", "Logs"].map(function (t) { return h("li", { text: t }); })));
        preview.appendChild(h("p", { class: "q-hint", text: "Library holds Unity's cache. It is huge, it changes constantly, and Unity rebuilds it, so it should not be in your repository." }));
      }
    }
    sel.addEventListener("change", show);
    var create = h("button", { type: "button", class: "primary", text: "Create repository", onclick: function () {
      tries++;
      if (sel.value === "unity") {
        msg.className = "quiz-result good";
        msg.textContent = "Repository created with the Unity .gitignore. The next activity starts from here.";
        if (!finished) { finished = true; api.done(1, 1); }
      } else {
        msg.className = "quiz-result error";
        msg.textContent = "Look at the preview: thousands of files that Unity can rebuild would be committed, including Library. Choose Unity as the Git ignore and try again.";
      }
    } });
    body.appendChild(h("p", { class: "lead", text: "You made a Unity project called MyGame and you are adding it to GitHub Desktop (File > Add local repository, then \"create a repository\"). The Git ignore setting decides which files Git skips. Choose it, read the preview, then create the repository." }));
    body.appendChild(h("div", { class: "setup" },
      h("div", { class: "setup-form" },
        h("div", { class: "field" }, h("label", { for: "repo-name", text: "Name" }), h("input", { id: "repo-name", type: "text", value: "MyGame", disabled: true })),
        h("div", { class: "field" }, h("label", { for: "ign", text: "Git ignore" }), sel),
        create),
      preview));
    body.appendChild(msg);
    show();
  }

  // ---------------------------------------------------------------- simulations
  var UNITY_IGNORED = /^(Library|Temp|Logs|obj|Builds)\//;
  var SCENE = "Assets/Scenes/SampleScene.unity";

  function webEditAction() {
    return {
      label: "Edit todo.txt on github.com",
      note: "Adds a line to todo.txt on GitHub, the way a teammate would.",
      enabled: function (s) { return s.published && !s.did("act:web-edit"); },
      run: function (s, api) {
        var cur = s.remoteFiles()["todo.txt"] || "";
        s.note("act:web-edit");
        s.remoteCommit("You (github.com)", "Update todo.txt", { "todo.txt": cur + (cur ? "\n" : "") + "Line added on github.com" });
        api.banner("info", "todo.txt was edited on github.com. Your computer does not know yet. Use Fetch origin.");
      }
    };
  }
  function webIdeasAction() {
    return {
      label: "Add ideas.txt on github.com",
      note: "A teammate adds a new file on GitHub.",
      enabled: function (s) { return s.published && !s.did("act:web-ideas"); },
      run: function (s, api) {
        s.note("act:web-ideas");
        s.remoteCommit("Sam (github.com)", "Add ideas.txt", { "ideas.txt": "Boss fight idea\nSecret level idea" });
        api.banner("info", "Sam added ideas.txt on github.com. Your computer does not know yet.");
      }
    };
  }

  // Day 1: two files, commit one at a time, discard, publish, push
  function simFirstRepoConfig() {
    return {
      repoName: "notes-practice",
      rootLabel: "C:\\GameDesign\\notes-practice",
      strictMessages: true,
      winText: "All missions complete. You committed files separately, threw away a change, published, and pushed.",
      explorer: { canCreate: true, canEdit: true, canDelete: true, newHint: "todo.txt" },
      build: function (sim) {
        sim.seedLocal({ "README.md": "# notes-practice" }, "Initial commit", "You");
      },
      missions: [
        { title: "Make two files", text: "In File Explorer, make todo.txt and ideas.txt. Write at least two lines in each.", hint: "Type a name in the box under File Explorer, press New file, then type in Notepad. Do this twice.",
          check: function (s) { return (s.files["todo.txt"] || "").trim() !== "" && (s.files["ideas.txt"] || "").trim() !== ""; } },
        { title: "Commit just one", text: "In Changes, untick ideas.txt. Commit only todo.txt with a clear summary such as \"Add todo list\".", hint: "A tick means the file goes into the commit. If you committed both files together, press Restart practice and try again.",
          check: function (s) { return s.history().some(function (c) { return c.parents.length && "todo.txt" in c.files && !("ideas.txt" in c.files); }); } },
        { title: "Commit the other", text: "Now commit ideas.txt by itself, with its own clear summary.", hint: "It is the only change left in the list.",
          check: function (s) { return "ideas.txt" in s.headFiles() && s.count("commit") >= 2; } },
        { title: "Change and commit again", text: "Edit todo.txt (change a line or add one). Read the red and green lines, then commit it.", hint: "Red is what was removed. Green is what was added.",
          check: function (s) { return s.history().some(function (c) { return c.parents.length && s.commitChanges(c.id).some(function (x) { return x.path === "todo.txt" && x.status === "modified"; }); }); } },
        { title: "Throw away a change", text: "Edit ideas.txt and type some junk. Then, in Changes, select the file and click Discard changes. The junk disappears.", hint: "Discard changes puts the file back to your last commit. It cannot be undone, so use it only on purpose.",
          check: function (s) { return s.did("discard") && s.files["ideas.txt"] === s.headFiles()["ideas.txt"]; } },
        { title: "Publish", text: "Click Publish repository to put the repository on GitHub. Then look at the github.com panel.", hint: "It is the button in the top bar.",
          check: function (s) { return s.published; } },
        { title: "Commit and push", text: "Edit todo.txt again and commit it. In History, notice the \"not pushed\" label. Then click Push origin.", hint: "A commit stays on your computer until you push it.",
          check: function (s) { return s.did("push") && s.ahead() === 0 && s.count("commit") >= 4; } }
      ]
    };
  }

  // Day 2: fetch, pull, revert, refused revert, automatic merge, push
  function simPullUndoConfig() {
    return {
      repoName: "notes-practice",
      rootLabel: "C:\\GameDesign\\notes-practice",
      strictMessages: true,
      winText: "All missions complete. You fetched, pulled, undid a commit, merged different files, and pushed.",
      explorer: { canCreate: false, canEdit: true, canDelete: false },
      actionsTitle: "On github.com (pretend)",
      actions: [webEditAction(), webIdeasAction()],
      build: function (sim) {
        sim.seedShared({ "README.md": "# notes-practice" }, "Initial commit", "You");
        sim.setFile("todo.txt", "Buy milk\nWrite story");
        sim.commit("Add todo list", ["todo.txt"]);
        sim.setFile("todo.txt", "Buy milk\nWrite story\nPlay Unity tutorial");
        sim.commit("Add a third item", ["todo.txt"]);
        sim.publish();
        sim.log = [];
      },
      missions: [
        { title: "Spot the news", text: "Click \"Edit todo.txt on github.com\". Then click Fetch origin. Read the top button: it now says Pull origin with a down arrow.", hint: "Fetch only checks GitHub. It does not change your files.",
          check: function (s) { return s.did("act:web-edit") && s.did("fetch"); } },
        { title: "Pull", text: "Click Pull origin. Open todo.txt to see the new line.", hint: "Pull brings the new work into your folder.",
          check: function (s) { return s.did("pull:ff") && (s.files["todo.txt"] || "").indexOf("Line added on github.com") !== -1; } },
        { title: "Try an older commit", text: "Open the History tab, select \"Add a third item\", and click Revert changes in commit. Read what GitHub Desktop says.", hint: "A newer commit changed the same file, so the old one cannot be undone on its own.",
          check: function (s) { return s.did("revert-refused"); } },
        { title: "Undo the newest commit", text: "Now select the newest commit and click Revert changes in commit. Notice that the old commit stays in History.", hint: "Reverting adds a new commit that undoes the old one. It does not erase anything.",
          check: function (s) { return s.did("revert"); } },
        { title: "Merge different files", text: "Click \"Add ideas.txt on github.com\" and do not fetch yet. Edit todo.txt in Notepad and commit it. Then Fetch origin and Pull origin. You changed different files, so GitHub Desktop merges them for you.", hint: "Both of you have new commits, so GitHub Desktop makes one merge commit that holds both.",
          check: function (s) { return s.did("pull:merge"); } },
        { title: "Push", text: "Click Push origin to send everything back to GitHub.", hint: "The button shows how many commits are waiting.",
          check: function (s) { return s.did("push") && s.ahead() === 0; } }
      ]
    };
  }

  function simUnityConfig() {
    var unity;
    var SPIN = "Assets/Scripts/Spin.cs", ROT = "Assets/Scripts/Rotate.cs";
    function save(s) { s.files[SCENE] = unity.objects.join("\n"); s.emit(); }
    function scriptPath(s) { return SPIN in s.files ? SPIN : ROT in s.files ? ROT : null; }
    return {
      repoName: "MyGame",
      rootLabel: "C:\\GameDesign\\MyGame",
      strictMessages: true,
      emptyChanges: "No local changes. In Unity, make a change and save the scene with Ctrl+S.",
      winText: "All missions complete. You can commit Unity work, ignore builds, rename scripts, push, and recover from a mistake.",
      ignore: function (p) { return UNITY_IGNORED.test(p); },
      explorer: { canCreate: false, canEdit: false },
      actionsTitle: "Unity (pretend)",
      actionsStatus: function () {
        var unsaved = unity.objects.join("|") !== unity.savedObjects.join("|");
        return "Scene objects: " + unity.objects.join(", ") + (unsaved ? ". UNSAVED: press Save scene." : ". Saved.");
      },
      actions: [
        { label: "Add a Cube to the scene", enabled: function () { return unity.objects.indexOf("Cube") === -1 && !unity.deletedOnce; },
          run: function (s) { unity.objects.push("Cube"); s.emit(); } },
        { label: "Save scene (Ctrl+S)", run: function (s, api) { unity.savedObjects = unity.objects.slice(); save(s); api.banner("info", "Scene saved to Assets/Scenes/SampleScene.unity."); } },
        { label: "Create a script named Spin", enabled: function (s) { return !scriptPath(s); },
          run: function (s) {
            s.files[SPIN] = "using UnityEngine;\npublic class Spin : MonoBehaviour { public float speed = 30; }";
            s.files[SPIN + ".meta"] = "guid: 9f8e7d6c";
            s.emit();
          } },
        { label: "Oops: delete the Cube and save", note: "Pretend you did this by accident.", enabled: function () { return unity.objects.indexOf("Cube") !== -1; },
          run: function (s, api) {
            unity.objects = unity.objects.filter(function (o) { return o !== "Cube"; });
            unity.savedObjects = unity.objects.slice();
            unity.deletedOnce = true;
            save(s);
            api.banner("error", "The Cube is gone from the saved scene. Look at the Changes tab.");
          } },
        { label: "Build the game", note: "Unity writes a build and fills caches.", enabled: function (s) { return !("Builds/Game.exe" in s.files); },
          run: function (s, api) {
            s.files["Builds/Game.exe"] = "(game build)";
            s.files["Library/Bee/artifacts.bin"] = "(more cache)";
            s.emit();
            api.banner("info", "Unity made a build. Check the Changes tab: is anything from Builds or Library listed?");
          } },
        { label: "Make a second scene (Level2)", enabled: function (s) { return !("Assets/Scenes/Level2.unity" in s.files); },
          run: function (s) {
            s.files["Assets/Scenes/Level2.unity"] = "Main Camera\nDirectional Light\nPlatform";
            s.files["Assets/Scenes/Level2.unity.meta"] = "guid: 55aa77bb";
            s.emit();
          } },
        { label: "Edit the script: change the speed", note: "Changes one line in the script.", enabled: function (s) { var p = scriptPath(s); return !!p && s.files[p].indexOf("speed = 90") === -1; },
          run: function (s) { var p = scriptPath(s); s.files[p] = s.files[p].replace(/speed = \d+/, "speed = 90"); s.emit(); } },
        { label: "Rename the script Spin to Rotate", note: "Unity renames the script and its .meta file.", enabled: function (s) { return SPIN in s.files; },
          run: function (s) {
            var text = s.files[SPIN].replace(/class Spin/, "class Rotate");
            delete s.files[SPIN]; delete s.files[SPIN + ".meta"];
            s.files[ROT] = text; s.files[ROT + ".meta"] = "guid: 9f8e7d6c";
            s.emit();
          } }
      ],
      build: function (sim) {
        unity = { objects: ["Main Camera", "Directional Light"], savedObjects: ["Main Camera", "Directional Light"], deletedOnce: false };
        sim.files = {
          ".gitignore": "Library/\nTemp/\nLogs/\nobj/\nBuilds/",
          "Assets/Scenes/SampleScene.unity": "Main Camera\nDirectional Light",
          "Assets/Scenes/SampleScene.unity.meta": "guid: 1a2b3c4d",
          "Packages/manifest.json": "{ \"dependencies\": {} }",
          "ProjectSettings/ProjectSettings.asset": "productName: MyGame",
          "Library/ShaderCache.bin": "(Unity's cache)",
          "Temp/UnityLockfile": "(lock)",
          "Logs/Editor.log": "(log)"
        };
      },
      missions: [
        { title: "First commit", text: "Notice that Library, Temp, and Logs are not in Changes. Commit everything that is listed with the summary \"Create Unity project\".", hint: "Type the summary and click Commit to main.",
          check: function (s) { return s.history().length >= 1; } },
        { title: "Publish", text: "Click Publish repository.", hint: "It is the button in the top bar.", check: function (s) { return s.published; } },
        { title: "Cube: save, then commit", text: "In the Unity panel, add a Cube. Look at Changes: nothing yet. Now press Save scene, and commit the scene with a clear summary.", hint: "GitHub Desktop only sees files on disk. Unity writes the scene file when you save.",
          check: function (s) { return s.history().some(function (c) { return c.parents.length && (c.files[SCENE] || "").indexOf("Cube") !== -1; }); } },
        { title: "Script and its meta file", text: "Create a script named Spin. Changes shows two files. Commit both.", hint: "Every Unity asset has a .meta file beside it. Keep them together.",
          check: function (s) { var f = s.headFiles(); return SPIN in f && (SPIN + ".meta") in f; } },
        { title: "Push", text: "Click Push origin to send your commits to GitHub.", hint: "The button shows how many commits are waiting.",
          check: function (s) { return s.did("push") && s.ahead() === 0 && SPIN in s.remoteFiles(); } },
        { title: "Recover from a mistake", text: "Click \"Oops: delete the Cube and save\". Then in Changes, select the scene and click Discard changes. The Cube comes back.", hint: "Discard changes puts the file back to your last commit. It cannot be undone, so use it carefully.",
          check: function (s) { return unity.deletedOnce && s.did("discard") && (s.files[SCENE] || "").indexOf("Cube") !== -1; } },
        { title: "Build the game", text: "Click Build the game. Look at Changes: nothing from Builds or Library shows up, because they are ignored.", hint: "The Unity Git ignore keeps build output and caches out of Changes.",
          check: function (s) { return "Builds/Game.exe" in s.files && !s.changes().some(function (c) { return /^(Builds|Library)\//.test(c.path); }); } },
        { title: "A second scene", text: "Make the Level2 scene. Commit both Level2.unity and Level2.unity.meta.", hint: "A scene and its .meta file travel together.",
          check: function (s) { var f = s.headFiles(); return "Assets/Scenes/Level2.unity" in f && "Assets/Scenes/Level2.unity.meta" in f; } },
        { title: "Change the script", text: "Click \"Edit the script: change the speed\". Commit it with a summary that says what changed.", hint: "Something like \"Change Spin speed to 90\" tells your team what happened.",
          check: function (s) { return s.history().some(function (c) { return c.parents.length && s.commitChanges(c.id).some(function (x) { return /^Assets\/Scripts\/[^/]+\.cs$/.test(x.path) && x.status === "modified"; }); }); } },
        { title: "Rename a script", text: "Click \"Rename the script Spin to Rotate\". Changes shows the old files deleted and the new ones added. Commit all four.", hint: "Four files changed: Spin.cs and its .meta are deleted, Rotate.cs and its .meta are added.",
          check: function (s) { var f = s.headFiles(); return ROT in f && (ROT + ".meta") in f && !(SPIN in f) && !((SPIN + ".meta") in f); } },
        { title: "Push it all", text: "Click Push origin so GitHub has everything.", hint: "The top button shows how many commits are waiting.",
          check: function (s) { return s.ahead() === 0 && s.did("push") && ROT in s.remoteFiles(); } }
      ]
    };
  }

  function simTeamConfig() {
    var NOTES = "Game idea: TBD\nRoles: TBD\nNext meeting: Friday";
    return {
      repoName: "team-game",
      rootLabel: "C:\\GameDesign\\team-game",
      strictMessages: true,
      winText: "All missions complete. You pulled, merged, fixed a conflict, handled a blocked pull, and pushed.",
      explorer: { canCreate: true, canEdit: function (p) { return /\.(txt|cs|md)$/.test(p); }, canDelete: false, newHint: "Assets/Scripts/PlayerMove.cs" },
      actionsTitle: "Your teammates (pretend)",
      actions: [
        { label: "Sam pushes a new sprite", note: "Sam adds Assets/Art/hero.png on GitHub.",
          enabled: function (s) { return s.published && !s.did("act:sam"); },
          run: function (s, api) { s.note("act:sam"); s.remoteCommit("Sam", "Add hero sprite", { "Assets/Art/hero.png": "(image)" }); api.banner("info", "Sam pushed to GitHub while you were working. Your computer does not know yet."); } },
        { label: "Alex edits line 1 of team-notes.txt", note: "Alex changes the game idea on GitHub.",
          enabled: function (s) { return s.published && !s.did("act:alex"); },
          run: function (s, api) {
            var cur = s.remoteFiles()["team-notes.txt"].split("\n");
            cur[0] = "Game idea: space platformer";
            s.note("act:alex");
            s.remoteCommit("Alex", "Update game idea", { "team-notes.txt": cur.join("\n") });
            api.banner("info", "Alex pushed a change to line 1 of team-notes.txt.");
          } },
        { label: "Alex changes line 3 of team-notes.txt", note: "A different line, on GitHub.",
          enabled: function (s) { return s.published && !s.did("act:alex2"); },
          run: function (s, api) {
            var cur = s.remoteFiles()["team-notes.txt"].split("\n");
            cur[2] = "Next meeting: Monday";
            s.note("act:alex2");
            s.remoteCommit("Alex", "Move meeting to Monday", { "team-notes.txt": cur.join("\n") });
            api.banner("info", "Alex pushed a change to line 3 of team-notes.txt.");
          } }
      ],
      build: function (sim) {
        sim.seedShared({
          "README.md": "# team-game",
          "team-notes.txt": NOTES,
          "Assets/Art/readme.txt": "Art goes here",
          "Assets/Scripts/readme.txt": "Scripts go here",
          "Assets/Scenes/Main.unity": "Main Camera"
        }, "Start team project", "Teacher");
      },
      missions: [
        { title: "Add your own file and commit it", text: "Type Assets/Scripts/PlayerMove.cs in the box and click New file. Write a line of code. Then commit it with a clear summary. This is your folder, so nobody else touches it.", hint: "Name the file with the folder path, then commit.",
          check: function (s) { return "Assets/Scripts/PlayerMove.cs" in s.headFiles(); } },
        { title: "A teammate pushes first", text: "Click \"Sam pushes a new sprite\". Then click Push origin and read what happens.", hint: "Your push is rejected because Sam's work is not on your computer. If you fetch and pull first, that is also fine.",
          check: function (s) { return s.did("push-rejected") || s.did("pull:merge"); } },
        { title: "Pull, then push", text: "Click Fetch origin, then Pull origin. GitHub Desktop combines your work with Sam's. Then click Push origin.", hint: "After Fetch origin, the top button changes to Pull origin. Pull, then push.",
          check: function (s) { return s.did("pull:merge") && s.ahead() === 0 && s.remoteHead === s.localHead; } },
        { title: "Change line 1 and commit", text: "Open team-notes.txt, change line 1 to your own game idea, and commit.", hint: "Replace the word TBD on line 1, then commit with a clear summary.",
          check: function (s) { return (s.headFiles()["team-notes.txt"] || "").split("\n")[0] !== "Game idea: TBD" && s.headFiles()["team-notes.txt"].split("\n")[0].indexOf("<<<<") === -1; } },
        { title: "Make a conflict on purpose", text: "Click \"Alex edits line 1 of team-notes.txt\". Click Fetch origin, then Pull origin. GitHub Desktop cannot choose between your line 1 and Alex's line 1.", hint: "Both of you changed the same line, so GitHub Desktop asks a person to decide.",
          check: function (s) { return s.did("pull:conflict"); } },
        { title: "Fix the conflict", text: "In the conflict box, keep the text you want (for example both ideas on one line) and delete the three marker lines. Then click Commit merge.", hint: "Markers are <<<<<<< HEAD, =======, and >>>>>>> origin/main. All three lines must go.",
          check: function (s) { return s.did("conflict-resolved"); } },
        { title: "Push the merge", text: "Click Push origin so the whole team gets the fixed file.", hint: "The button shows the commit waiting to go.",
          check: function (s) { return s.did("conflict-resolved") && s.ahead() === 0 && s.remoteHead === s.localHead; } },
        { title: "A blocked pull", text: "Open team-notes.txt and change line 2 (Roles), but do not commit yet. Click \"Alex changes line 3 of team-notes.txt\", then Fetch origin and Pull origin. Read the message.", hint: "GitHub Desktop will not pull over a file you have changed but not committed.",
          check: function (s) { return s.did("pull-blocked"); } },
        { title: "Different lines merge", text: "Commit your line 2 change with a clear summary. Then pull again. You changed different lines, so GitHub Desktop merges them with no conflict.", hint: "Fetch origin first if the button does not say Pull origin.",
          check: function (s) { return s.count("pull:merge") >= 2; } },
        { title: "Push again", text: "Click Push origin to finish.", hint: "The top button shows the commit waiting to go.",
          check: function (s) { return s.count("pull:merge") >= 2 && s.ahead() === 0 && s.remoteHead === s.localHead; } }
      ]
    };
  }

  function simBody(cfgFn, id) {
    return function (body, api) {
      var wrap = h("div", { class: "sim-wrap" });
      body.appendChild(wrap);
      var cfg = cfgFn();
      cfg.onProgress = function (done, total) {
        if (done === total) api.done(total, total);
        else api.partial(done, total);
      };
      FGL.mountSim(wrap, cfg);
    };
  }

  // ---------------------------------------------------------------- Day 4 ownership + agreement
  function ownershipBody(body, api) {
    var roles = ["Designer", "Programmer", "Writer", "Project manager", "The integrator (one person)", "The teammate whose scene it is"];
    sortBody(body, api, [
      { text: "Assets/Art", answer: 0, explain: "Art belongs to the designer." },
      { text: "Assets/Scripts", answer: 1, explain: "Scripts belong to the programmer." },
      { text: "Assets/Story", answer: 2, explain: "Story text belongs to the writer." },
      { text: "Docs (task list, team rules)", answer: 3, explain: "The project manager keeps the plan and the documents." },
      { text: "Assets/Scenes/Main.unity (the main scene)", answer: 4, explain: "Only one person edits the main scene, so two people never collide there." },
      { text: "Assets/Scenes/Sam_Scene.unity", answer: 5, explain: "Everybody builds in their own scene. The integrator combines them later." }
    ], roles, { id: "own", itemHead: "Folder or file", pickHead: "Who owns it?" });
  }

  function agreementBody(body, api) {
    var fields = [
      ["integrator", "Who is our integrator for the main scene?"],
      ["folders", "Which folders does each person own?"],
      ["style", "What is our commit message style? (for example, start with a verb)"],
      ["push", "When do we push? (at least at the end of every class)"],
      ["never", "What do we never commit?"],
      ["conflict", "If we get a conflict, who do we ask, and what do we never do?"]
    ];
    var ag = FGL.store.data.agreement;
    var inputs = {};
    var result = h("div", { class: "quiz-result", role: "status", "aria-live": "polite" });
    body.appendChild(h("p", { class: "lead", text: "Fill this in with your team. It is saved on this computer and goes into your results file." }));
    fields.forEach(function (f) {
      var id = "ag-" + f[0];
      var ta = h("textarea", { id: id, rows: 2, value: ag[f[0]] || "" });
      ta.addEventListener("input", function () { FGL.store.data.agreement[f[0]] = ta.value; FGL.store.save(); });
      inputs[f[0]] = ta;
      body.appendChild(h("div", { class: "field" }, h("label", { for: id, text: f[1] }), ta));
    });
    body.appendChild(h("div", { class: "row-actions" }, h("button", { type: "button", class: "primary", text: "Save my team agreement", onclick: function () {
      var empty = fields.filter(function (f) { return inputs[f[0]].value.trim().length < 3; });
      if (empty.length) { result.className = "quiz-result error"; result.textContent = "Answer every question: " + empty.length + " left."; return; }
      result.className = "quiz-result good"; result.textContent = "Saved.";
      api.done(1, 1);
    } })));
    body.appendChild(result);
  }

  // ---------------------------------------------------------------- content: quizzes
  var Q = {
    day1: [
      { q: "A file notes.txt is in the folder Docs, inside MyGame, inside GameDesign, on the C: drive. What is its path?", options: ["C:\\GameDesign\\MyGame\\Docs\\notes.txt", "C:\\Docs\\MyGame\\GameDesign\\notes.txt", "GameDesign/Docs/notes.txt", "notes.txt\\Docs\\MyGame\\GameDesign"], answer: 0, explain: "A path starts at the drive and goes from the outside folder inward, ending with the file name." },
      { q: "Where is the Downloads folder?", options: ["On the internet", "In your Google Drive", "A folder on this computer's drive", "On GitHub"], answer: 2, explain: "Downloads is an ordinary folder on this computer, usually inside your user folder. It is not an online place." }
    ],
    day2: [
      { q: "In your own words, what is a commit?", options: ["A labeled save point of the folder's files", "Sending files to GitHub", "Closing GitHub Desktop", "A copy of the repository on a teammate's computer"], answer: 0, explain: "A commit is a labeled snapshot on your computer. Pushing is a separate step." },
      { q: "You edit a file and save it in Notepad. Is it committed?", options: ["Yes, saving commits it", "No. You still have to commit it in GitHub Desktop", "Yes, but only on GitHub", "Only if you push"], answer: 1, explain: "Saving changes the file. Committing takes a snapshot of it." },
      { q: "You commit but do not push. Can your teammate see it on GitHub?", options: ["Yes", "No", "Only after they clone", "Only if they use Windows"], answer: 1, explain: "Commits stay on your computer until you push them." },
      { q: "Which pair is right? ______ gets changes from GitHub onto your computer, and ______ sends your commits to GitHub.", options: ["Push, pull", "Pull, push", "Clone, commit", "Commit, fetch"], answer: 1, explain: "Pull brings new work in. Push sends your work out." }
    ],
    day3: [
      { q: "Which parts of a Unity project do you commit, and why do you ignore Library?", options: ["Commit Library only", "Commit Assets, Packages, ProjectSettings, and .meta files. Library is rebuilt by Unity and can be huge", "Commit nothing, Unity saves online", "Commit everything, including Temp"], answer: 1, explain: "Commit what you made. Ignore what Unity can rebuild." },
      { q: "You create a script and see two new files in Changes. Why?", options: ["A mistake", "The script and its .meta file", "Unity made a backup", "GitHub Desktop copied it"], answer: 1, explain: "Every Unity asset has a .meta file beside it, and the two travel together." },
      { q: "You changed the scene in Unity but GitHub Desktop shows no changes. What do you check first?", options: ["Reinstall Unity", "Whether you saved the scene, and whether the right repository is selected", "Click Push", "Delete the repository"], answer: 1, explain: "GitHub Desktop only sees what is saved on disk. Press Ctrl+S in Unity." },
      { q: "GitHub Desktop shows thousands of files in Changes. What most likely happened?", options: ["You made thousands of changes", "The Unity .gitignore was missing or was added after the first commit", "GitHub is down", "Unity is out of date"], answer: 1, explain: "Without the Unity .gitignore, Library and other rebuilt folders are included." }
    ],
    day4: [
      { q: "GitHub Desktop will not let you push and says to pull first. What happened?", options: ["Your computer is broken", "A teammate pushed first. Fetch or pull their work, fix any conflict, then push", "You pushed twice", "GitHub is full"], answer: 1, explain: "GitHub Desktop protects your teammate's work by making you combine it with yours first." },
      { q: "Why do we pull again right before we push?", options: ["To delete teammates' work", "To catch teammates' newest changes while they are small, which prevents conflicts", "Because pushing is slow", "It is a school rule only"], answer: 1, explain: "The smaller the gap between your work and theirs, the easier it is to combine." },
      { q: "Two teammates both need to change the main scene. How do you avoid a conflict?", options: ["Both edit it and sort it out later", "Take turns, with one owner at a time, or each build in your own scene and let the integrator combine them", "Discard the other person's changes", "Rename the scene"], answer: 1, explain: "Unity scenes are very hard to merge by hand, so avoid editing the same one at the same time." },
      { q: "What do the lines <<<<<<<, =======, and >>>>>>> mean?", options: ["GitHub Desktop is finished", "They mark the two versions in a conflict. You choose what to keep and delete the markers", "They are comments for Unity", "The file is corrupt"], answer: 1, explain: "They show your version and your teammate's version. Fix the text and remove all three lines." }
    ]
  };

  var RESCUE = [
    { q: "\"I saved my script, but GitHub Desktop shows no changes.\"", options: ["Reinstall GitHub Desktop", "Check the file is inside the repository folder (Repository > Show in Explorer) and save the scene in Unity", "Click Push", "Delete the repository"], answer: 1, explain: "GitHub Desktop only sees files inside the repository folder that are saved on disk. Prevention: always save inside the project folder." },
    { q: "\"I clicked Commit, but my teammate cannot see my work on GitHub.\"", options: ["Commit again", "You committed but did not push. Click Push origin", "Ask your teammate to restart", "Click Fetch origin"], answer: 1, explain: "A commit stays on your computer until you push. Prevention: push at the end of every class." },
    { q: "\"GitHub Desktop shows 40,000 changed files.\"", options: ["Commit them all", "The Unity .gitignore was missing or added too late. Re-create the repository with Unity as the Git ignore", "Push anyway", "Delete Library in File Explorer later"], answer: 1, explain: "Library should never be committed. Prevention: choose the .gitignore before the first commit." },
    { q: "\"My push was rejected.\"", options: ["Force the push", "A teammate pushed first. Fetch or pull, fix any conflict, then push", "Delete your commit", "Wait a day"], answer: 1, explain: "Prevention: pull again right before pushing." },
    { q: "\"I deleted a folder by accident and have not committed.\"", options: ["Revert changes in commit", "Right-click the deleted files in Changes and choose Discard changes", "Push", "Clone the repository"], answer: 1, explain: "Discard changes restores the last committed version of the files. Prevention: commit small and often." },
    { q: "\"I pushed a commit yesterday that broke the project.\"", options: ["Discard changes", "In History, Revert changes in commit, then push", "Delete the repository", "Hide the commit"], answer: 1, explain: "Reverting adds a new commit that undoes the old one. Prevention: test before you push." },
    { q: "\"Unity wants to upgrade the project when I open my teammate's work.\"", options: ["Click Upgrade for the whole team", "The Unity versions do not match. Install the team's agreed version and do not upgrade without agreement", "Delete ProjectSettings", "Ignore the message and save"], answer: 1, explain: "Prevention: write the Unity version in the team rules." },
    { q: "\"My project is in OneDrive and Unity keeps freezing and GitHub Desktop shows errors.\"", options: ["Turn on more syncing", "A synced folder is fighting with GitHub Desktop and Unity. Move the project to a folder that is not synced and point GitHub Desktop at its new location", "Restart the computer every hour", "Make the project smaller"], answer: 1, explain: "Prevention: use the agreed project folder, which is not synced." },
    { q: "\"My teammate and I both changed the main scene and now there is a conflict.\"", options: ["Merge it by hand line by line, quickly", "Stop. Agree on one person's version, and have the other redo their changes in their own scene", "Discard your teammate's work", "Commit with the markers still in the file"], answer: 1, explain: "Prevention: scene ownership, with one integrator." }
  ];

  // ---------------------------------------------------------------- registry
  Q.day1all = Q.day1.concat([Q.day2[0], Q.day2[1], Q.day2[2]]).filter(function (q) { return q.q.indexOf("project is in the cloud") === -1; });
  Q.day2all = [Q.day2[3]].concat(Q.day3);
  Q.scen = [
    { q: "You sit down at a different lab computer tomorrow. Which of your files will be there?", options: ["Everything in C:\\GameDesign on yesterday's computer", "Only the files you pushed to GitHub or kept in a cloud drive", "Everything in the Downloads folder", "Nothing, ever"], answer: 1, explain: "A local drive stays with that computer. Cloud drives and GitHub are the places that follow you." },
    { q: "Windows says it cannot find C:\\GameDesign\\MyGame\\Asset\\Scripts\\Move.cs, but the folder is really named Assets. What is wrong?", options: ["Windows is broken", "The path has a typo, and every folder name must match exactly", "The file is in the cloud", "Backslashes should be forward slashes"], answer: 1, explain: "A path has to match every folder name letter for letter. One missing s and the address does not exist." },
    { q: "You rename a file to notes.txt, but File Explorer now shows notes.txt.txt. What most likely happened?", options: ["The file name extensions were hidden, so the real name was already notes.txt", "Windows added it to be helpful", "The file is corrupt", "The file moved to the cloud"], answer: 0, explain: "With extensions hidden you only see \"notes\", so typing \"notes.txt\" adds a second .txt. Turn on file name extensions." },
    { q: "You and a teammate both edit the same file in a shared cloud-drive folder while offline. What happens when you reconnect?", options: ["The drive always keeps the better version", "The drive tells you who is right", "The drive keeps copies matching, and may keep one version or make a conflict copy without telling you which is right", "The drive merges the lines carefully, like GitHub Desktop"], answer: 2, explain: "Sync is not a team tool. GitHub Desktop makes you look at the conflict and choose." },
    { q: "Where is the safest place for a Unity project you work on every day?", options: ["On the Desktop, which OneDrive syncs", "In a local folder that is not synced, pushed to GitHub regularly", "In Downloads", "Only in an email to yourself"], answer: 1, explain: "Unity and Git do not get along with a syncing folder. A normal local folder plus pushes to GitHub is the safe combination." },
    { q: "You deleted a file from your OneDrive folder yesterday. Today it is gone on your phone too. Why?", options: ["The phone is broken", "Sync copies deletions to every copy", "OneDrive was hacked", "Files delete themselves after 24 hours"], answer: 1, explain: "Sync copies everything, including mistakes. That is one reason history (commits) matters." }
  ];
  RESCUE.push(
    { q: "\"I pulled and now Unity shows pink materials and missing scripts.\"", options: ["Delete the project and start over", "Wait for Unity to finish importing. If it persists, check that the .meta files are in the repository and that your Unity version matches the team's", "Push right away", "Commit the Library folder"], answer: 1, explain: "Unity imports new files after a pull. Missing .meta files or a version mismatch are the usual causes if it does not clear. Prevention: wait for the import, and commit .meta files." },
    { q: "\"I pushed a bad commit yesterday and I want it gone from history.\"", options: ["Delete the repository on GitHub", "Use Revert changes in commit, then push. It adds a new commit that undoes the bad one", "Discard changes", "Ask GitHub to delete the commit"], answer: 1, explain: "Teams do not erase history. Revert adds a new commit that undoes the old one. Prevention: test before you push." },
    { q: "\"I clicked Pull, and GitHub Desktop says I have changes to todo.txt that would be overwritten.\"", options: ["Delete todo.txt", "Commit your changes, or choose Discard changes if you do not need them, then pull again", "Click Push", "Restart the computer"], answer: 1, explain: "GitHub Desktop will not pull over a file you changed but have not committed. Prevention: commit often." },
    { q: "\"My push failed because a video file is over 100 MB.\"", options: ["Push again until it works", "Take the large file out of the project and out of the commit, and keep huge files somewhere else", "Rename the file", "Delete the repository"], answer: 1, explain: "GitHub rejects single files over 100 MB. Prevention: keep very large assets out of the repository." },
    { q: "\"I made a repository inside the folder of another repository, and GitHub Desktop is confused about which one I am in.\"", options: ["Keep both and hope", "Delete the inner repository and make a new one in a separate folder", "Put a third repository inside", "Rename GitHub Desktop"], answer: 1, explain: "A repository inside a repository causes confusion about which history belongs to which. Prevention: one project folder, one repository." }
  );

  var DETECT1 = { id: "det", intro: "This repository has five commits. Click each one, read what changed, then answer the questions.",
    commits: [
      { id: "a1c4e90", who: "Alex", msg: "Add README", files: { "README.md": "# Story project" } },
      { id: "b72d3f1", who: "Alex", msg: "Add story.txt", files: { "README.md": "# Story project", "story.txt": "The Lost Key\nA girl finds a key.\nShe hides it." } },
      { id: "c05e8a2", who: "Alex", msg: "Add characters.txt", files: { "README.md": "# Story project", "story.txt": "The Lost Key\nA girl finds a key.\nShe hides it.", "characters.txt": "Mara\nOren" } },
      { id: "d9b1c77", who: "Alex", msg: "Change story title", files: { "README.md": "# Story project", "story.txt": "The Hidden Key\nA girl finds a key.\nShe hides it.", "characters.txt": "Mara\nOren" } },
      { id: "e3f6a58", who: "Alex", msg: "Clean up", files: { "README.md": "# Story project", "story.txt": "The Hidden Key\nA girl finds a key.\nShe hides it." } }
    ],
    questions: [
      { q: "Which commit added characters.txt?", options: ["Add README", "Add story.txt", "Add characters.txt", "Clean up"], answer: 2, explain: "Its message says so, and its changes show characters.txt as a new file." },
      { q: "What was the story's original title?", options: ["The Hidden Key", "The Lost Key", "Story project", "Mara"], answer: 1, explain: "Commit 2 added \"The Lost Key\". Commit 4 changed it." },
      { q: "Which commit deleted a file, and how could you bring that file back?", options: ["\"Change story title\", by editing story.txt", "\"Clean up\", by reverting that commit", "\"Add README\", by pushing", "No commit deleted anything"], answer: 1, explain: "\"Clean up\" removed characters.txt. Reverting it in History adds a new commit that brings the file back." },
      { q: "Which commit message is the least helpful?", options: ["Add README", "Add story.txt", "Change story title", "Clean up"], answer: 3, explain: "\"Clean up\" does not say what was cleaned up. It deleted a file nobody expected. A better message: \"Remove characters.txt\"." }
    ] };
  var DETECT2 = { id: "det2", intro: "A two-person team made seven commits on a Unity project. Read the history like a detective, then answer.",
    commits: [
      { id: "f10a2b1", who: "Sam", msg: "Create Unity project", files: { ".gitignore": "Library/\nTemp/", "Assets/Scenes/SampleScene.unity": "Main Camera", "ProjectSettings/ProjectSettings.asset": "productName: MyGame" } },
      { id: "a22c4d9", who: "Alex", msg: "Add player script", files: { ".gitignore": "Library/\nTemp/", "Assets/Scenes/SampleScene.unity": "Main Camera", "ProjectSettings/ProjectSettings.asset": "productName: MyGame", "Assets/Scripts/Player.cs": "speed = 5\njump = 0" } },
      { id: "b31e5f0", who: "Sam", msg: "Add enemy sprite", files: { ".gitignore": "Library/\nTemp/", "Assets/Scenes/SampleScene.unity": "Main Camera", "ProjectSettings/ProjectSettings.asset": "productName: MyGame", "Assets/Scripts/Player.cs": "speed = 5\njump = 0", "Assets/Art/enemy.png": "(image)" } },
      { id: "c40f6a3", who: "Alex", msg: "Fix jump bug", files: { ".gitignore": "Library/\nTemp/", "Assets/Scenes/SampleScene.unity": "Main Camera", "ProjectSettings/ProjectSettings.asset": "productName: MyGame", "Assets/Scripts/Player.cs": "speed = 5\njump = 10", "Assets/Art/enemy.png": "(image)" } },
      { id: "d5a17b4", who: "Alex", msg: "Make the player faster", files: { ".gitignore": "Library/\nTemp/", "Assets/Scenes/SampleScene.unity": "Main Camera", "ProjectSettings/ProjectSettings.asset": "productName: MyGame", "Assets/Scripts/Player.cs": "speed = 8\njump = 10", "Assets/Art/enemy.png": "(image)" } },
      { id: "e6b28c5", who: "Sam", msg: "Add level 2 scene", files: { ".gitignore": "Library/\nTemp/", "Assets/Scenes/SampleScene.unity": "Main Camera", "ProjectSettings/ProjectSettings.asset": "productName: MyGame", "Assets/Scripts/Player.cs": "speed = 8\njump = 10", "Assets/Art/enemy.png": "(image)", "Assets/Scenes/Level2.unity": "Main Camera\nPlatform" } },
      { id: "f7c39d6", who: "Alex", msg: "Update", files: { ".gitignore": "Library/\nTemp/", "Assets/Scenes/SampleScene.unity": "Main Camera", "ProjectSettings/ProjectSettings.asset": "productName: MyGame", "Assets/Scripts/Player.cs": "speed = 80\njump = 10", "Assets/Art/enemy.png": "(image)", "Assets/Scenes/Level2.unity": "Main Camera\nPlatform" } }
    ],
    questions: [
      { q: "Which commit first made the player's speed 8?", options: ["Add player script", "Fix jump bug", "Make the player faster", "Update"], answer: 2, explain: "Open each commit and read the Player.cs lines. \"Make the player faster\" changed speed from 5 to 8." },
      { q: "Which commit message is the least helpful, and what did that commit really do?", options: ["\"Fix jump bug\": it fixed jumping", "\"Update\": it changed the speed from 8 to 80, which looks like a typo", "\"Add level 2 scene\": it added a scene", "\"Create Unity project\": it made the project"], answer: 1, explain: "\"Update\" hides an important change. A better message would have said what changed, and a teammate might have caught the typo." },
      { q: "You revert only the newest commit. What is the player's speed afterward?", options: ["5", "8", "10", "80"], answer: 1, explain: "Reverting \"Update\" puts Player.cs back to how it was before that commit, with speed = 8." },
      { q: "How many commits changed Player.cs?", options: ["2", "3", "4", "5"], answer: 2, explain: "Add player script, Fix jump bug, Make the player faster, and Update. That is four." },
      { q: "Who added the Level 2 scene?", options: ["Alex", "Sam", "The teacher", "Nobody"], answer: 1, explain: "History shows the author of every commit. Sam made \"Add level 2 scene\"." }
    ] };

  var AUDIT = [
    { title: "A new Unity project with no Git ignore", intro: "You skipped the Git ignore setting. Here are some of the thousands of files in Changes.", files: [
      { path: "Assets/Scenes/SampleScene.unity", commit: true, why: "Your scene. Commit it." },
      { path: "Assets/Scenes/SampleScene.unity.meta", commit: true, why: "A .meta file always goes with its asset." },
      { path: "Packages/manifest.json", commit: true, why: "The list of packages the project uses." },
      { path: "ProjectSettings/ProjectSettings.asset", commit: true, why: "Your project settings." },
      { path: "Library/ShaderCache.bin", commit: false, why: "Library is Unity's cache. Unity rebuilds it." },
      { path: "Library/PackageCache/com.unity.ugui/Runtime.dll", commit: false, why: "More Library cache." },
      { path: "Temp/UnityLockfile", commit: false, why: "Temp files are made and deleted by Unity." },
      { path: "Logs/Editor.log", commit: false, why: "A log is output, not your work." }] },
    { title: "After a work session", intro: "You wrote a script, added art, built the game, and wrote notes for your team.", files: [
      { path: "Assets/Scripts/Player.cs", commit: true, why: "Your script." },
      { path: "Assets/Scripts/Player.cs.meta", commit: true, why: "Its .meta file travels with it." },
      { path: "Assets/Art/hero.png", commit: true, why: "Your art." },
      { path: "Assets/Art/hero.png.meta", commit: true, why: "Its .meta file." },
      { path: "Docs/design-notes.txt", commit: true, why: "Notes your team needs belong in the repository." },
      { path: "Builds/Game.exe", commit: false, why: "A build is output you can rebuild, and it is large." },
      { path: "obj/Debug/Assembly.dll", commit: false, why: "Build output that is rebuilt every time." }] },
    { title: "Before you push on a team project", intro: "You are about to commit. Look at every file.", files: [
      { path: "Assets/Scripts/Enemy.cs", commit: true, why: "Your script, in your folder." },
      { path: "Assets/Scripts/Enemy.cs.meta", commit: true, why: "Keep the .meta file with it." },
      { path: "Assets/Audio/theme.wav", commit: true, why: "A small audio file belongs in the project." },
      { path: "Intro-video-4K.mp4 (310 MB)", commit: false, why: "GitHub rejects files over 100 MB. Keep huge files out of the repository." },
      { path: "Assets/Scenes/Main.unity (you only changed it by accident)", commit: false, why: "Only the integrator edits the main scene. Discard your accidental change." },
      { path: "Thumbs.db", commit: false, why: "A system file that is not part of the game." }] }
  ];

  var WEEK_STEPS = [
    { text: "Monday. You clone the team repository and open it in Unity. Unity asks whether to upgrade the project to a newer Unity version. What do you do?", options: ["Click Upgrade for everyone", "Do not upgrade. Install the version the team agreed on", "Delete the project and make a new one", "Ignore the message and save"], answer: 1, explain: "A version mismatch can change files for the whole team. Install the agreed version." },
    { text: "You sit down to start work. Before you change anything, what do you do in GitHub Desktop?", options: ["Commit", "Fetch origin and, if it offers, Pull origin to get the latest team work", "Push", "Discard changes"], answer: 1, explain: "Step 1 of the team cycle is to pull, so you start from what your teammates already did." },
    { text: "You add an enemy script. Changes lists Enemy.cs and Enemy.cs.meta. What do you commit?", options: ["Only Enemy.cs", "Both files, with a clear summary", "Neither until Friday", "Everything in the repository"], answer: 1, explain: "A script and its .meta file always travel together, with a summary that says what you added." },
    { text: "While testing you accidentally changed Main.unity, which the integrator owns. It appears in Changes. What do you do?", options: ["Commit it too", "Select Main.unity and Discard changes", "Push and tell nobody", "Ask a teammate to fix it later"], answer: 1, explain: "Scene ownership means only the integrator edits the main scene. Discard your accidental change before you commit." },
    { text: "You click Push origin and it says the push was rejected.", options: ["Force the push", "Fetch origin, Pull origin, fix any conflict, then push", "Delete your commit", "Wait until Monday"], answer: 1, explain: "A teammate pushed first. Combine their work with yours, then push." },
    { text: "After pulling, GitHub Desktop reports a conflict in TEAM-RULES.md because you and Sam changed the same line.", options: ["Discard Sam's version", "Open the file, keep the text the team wants, delete the three marker lines, save, and commit the merge", "Delete the file", "Push with the markers still in it"], answer: 1, explain: "A person has to decide. Remove <<<<<<<, =======, and >>>>>>>, then commit the merge." },
    { text: "Friday. You have five minutes left and your work is half done. The lab computers reset when you log out.", options: ["Leave it uncommitted", "Make sure the project still opens, commit with a clear summary, and push before you leave", "Delete it", "Push without committing"], answer: 1, explain: "Push at the end of every class. Work you did not push may be gone after the reset." },
    { text: "The next Monday a teammate says, \"My scene is gone since I pulled!\" Where do you look first?", options: ["Blame the teammate", "History in GitHub Desktop or on github.com, to see which commit changed it, and revert it if it was a mistake", "Recreate the scene from memory", "Delete the repository"], answer: 1, explain: "History shows who changed what and when. If a commit was a mistake, revert it." }
  ];

  var ORDER = [
    { title: "The team cycle", steps: ["Pull to get your team's work", "Work in Unity, then save", "Commit with a clear summary", "Pull again to catch new changes", "Push to share your work"], shuffle: [3, 0, 4, 2, 1] },
    { title: "Fix a merge conflict", steps: ["Pull and see the conflict message", "Open the conflicted file", "Keep the text you want and delete the three marker lines", "Save the file", "Commit the merge", "Push to share the fixed file"], shuffle: [4, 1, 5, 0, 3, 2] },
    { title: "Put a Unity project on GitHub", steps: ["Make the Unity project in a folder that is not synced", "Add it to GitHub Desktop and choose the Unity Git ignore", "Commit with a clear summary", "Publish the repository", "Open github.com and check that Library is not there"], shuffle: [2, 4, 0, 3, 1] }
  ];

  var ACTIVITIES = [
    { id: "d1-explore", day: 1, title: "File Explorer practice", max: 3, intro: "Find files by following the address bar.", mount: explorerBody },
    { id: "d1-organize", day: 1, title: "Organize a project folder", max: 6, intro: "Clean up a messy Downloads folder: new folders, move, copy, rename, delete, and restore.", mount: fsBody },
    { id: "d1-places", day: 1, title: "Three Places sort", max: 7, intro: "Where does each thing live?", mount: function (body, api) {
      sortBody(body, api, [
        { text: "A Google Doc you are typing in your browser", answer: 1, explain: "It lives online. Only a browser view is on your computer." },
        { text: "A Unity project folder on this computer's C: drive", answer: 0, explain: "It is only on this computer unless you do something more." },
        { text: "A file inside your OneDrive or Google Drive for Desktop folder", answer: 2, explain: "There is a local copy and a cloud copy, kept in sync." },
        { text: "A zip file you just downloaded", answer: 0, explain: "Downloads is a folder on this computer." },
        { text: "The complete change history of a game project, shared with teammates", answer: 3, explain: "That is what a GitHub repository holds, with a copy on each teammate's computer." },
        { text: "A file you delete from a synced folder", answer: 2, explain: "Sync copies deletions too, so it is deleted in both places." },
        { text: "A screenshot saved in Pictures", answer: 0, explain: "Local, unless your school syncs Pictures." }
      ], ["Local only", "Cloud only", "Both (synced)", "GitHub"], { id: "places", itemHead: "Card", pickHead: "Where does it live?" });
    } },
    { id: "d1-scenarios", day: 1, title: "What would happen?", max: 6, intro: "Six real situations about paths, extensions, and cloud drives.", mount: function (b, a) { quizBody(b, a, Q.scen, { id: "d1s" }); } },
    { id: "d1-sim", day: 1, title: "GitHub Desktop practice: your first repository", max: 7, intro: "Seven missions in a practice copy of GitHub Desktop.", mount: simBody(simFirstRepoConfig) },
    { id: "d1-messages", day: 1, title: "Which commit messages help?", max: 10, intro: "Rate ten summaries a team might write.", mount: function (body, api) {
      sortBody(body, api, [
        { text: "Add enemy spawn script", answer: 0, explain: "Starts with a verb and says what changed." },
        { text: "stuff", answer: 1, explain: "Tells nobody anything." },
        { text: "Fix jump bug when landing", answer: 0, explain: "Specific: what was fixed and where." },
        { text: "final version 2 REAL", answer: 1, explain: "Says nothing about what changed." },
        { text: "Update", answer: 1, explain: "Everything is an update. Say what." },
        { text: "Add level 2 scene and its .meta file", answer: 0, explain: "Clear, and it names both files." },
        { text: "asdf", answer: 1, explain: "Random keys are not a summary." },
        { text: "Change player speed to 8", answer: 0, explain: "A teammate reading History knows exactly what happened." },
        { text: "Changed things", answer: 1, explain: "Too vague to help later." },
        { text: "Remove broken door sprite", answer: 0, explain: "Clear action, clear object." }
      ], ["Helps the team", "Needs work"], { id: "msgs", itemHead: "Commit summary", pickHead: "Your rating" });
    } },
    { id: "d1-explain", day: 1, title: "Explain it in your own words", max: 2, intro: "Two short written answers. Your teacher reads them.", mount: explainFactory("d1-explain", ["In your own words, explain the difference between saving a file, committing it, and pushing it. Use an example from a game project.", "A classmate says, \"I keep my project in Google Drive, so I do not need GitHub.\" Explain what a cloud drive does and does not do for a team."]) },
    { id: "d1-quiz", day: 1, title: "Exit ticket", max: 5, intro: "Paths, downloads, and commits.", mount: function (b, a) { quizBody(b, a, Q.day1all, { id: "d1q" }); } },

    { id: "d2-sim", day: 2, title: "GitHub Desktop practice: pull, undo, and merge", max: 6, intro: "Six missions in a practice copy of GitHub Desktop.", mount: simBody(simPullUndoConfig) },
    { id: "d2-detective", day: 2, title: "Commit Detective: the story project", max: 4, intro: "Read a history and answer questions.", mount: detectiveFactory(DETECT1) },
    { id: "d2-detective2", day: 2, title: "Commit Detective: the Unity team", max: 5, intro: "A harder history with two authors and a hidden typo.", mount: detectiveFactory(DETECT2) },
    { id: "d2-anatomy", day: 2, title: "Commit it or ignore it?", max: 8, intro: "Sort the parts of a Unity project.", mount: function (body, api) {
      sortBody(body, api, [
        { text: "Assets", answer: 0, explain: "Your scenes, scripts, and art." },
        { text: "Packages", answer: 0, explain: "The list of packages the project uses." },
        { text: "ProjectSettings", answer: 0, explain: "The project's settings." },
        { text: "Assets/Scripts/Spin.cs.meta", answer: 0, explain: "A .meta file always travels with its asset. If it is lost, links between assets break." },
        { text: "Library", answer: 1, explain: "Unity's cache. It can be huge and Unity rebuilds it." },
        { text: "Temp", answer: 1, explain: "Temporary files that Unity makes and deletes." },
        { text: "Logs", answer: 1, explain: "Log files from the Editor." },
        { text: "Builds", answer: 1, explain: "Game builds are output. They are large and can be rebuilt." }
      ], ["Commit it", "Ignore it"], { id: "anat", itemHead: "Folder or file", pickHead: "Commit or ignore?" });
    } },
    { id: "d2-audit", day: 2, title: "Audit the Changes tab", max: 3, intro: "Three real-looking Changes lists. Untick what should not be committed.", mount: function (b, a) { auditBody(b, a, AUDIT); } },
    { id: "d2-setup", day: 2, title: "Create the Unity repository", max: 1, intro: "Pick the right Git ignore.", mount: setupBody },
    { id: "d2-unity", day: 2, title: "GitHub Desktop practice: Unity", max: 11, intro: "Eleven missions with a pretend Unity project.", mount: simBody(simUnityConfig) },
    { id: "d2-explain", day: 2, title: "Explain it in your own words", max: 2, intro: "Two short written answers. Your teacher reads them.", mount: explainFactory("d2-explain", ["Explain what the Library folder in a Unity project is, why it is not committed, and what could go wrong if it were.", "Explain the difference between Discard changes and Revert changes in commit. Give one situation for each."]) },
    { id: "d2-quiz", day: 2, title: "Exit ticket", max: 5, intro: "Pull, push, and Unity.", mount: function (b, a) { quizBody(b, a, Q.day2all, { id: "d2q" }); } },

    { id: "d3-sim", day: 3, title: "Team practice: pull, push, conflicts, and blocked pulls", max: 10, intro: "Ten missions with pretend teammates.", mount: simBody(simTeamConfig) },
    { id: "d3-owner", day: 3, title: "Who owns what?", max: 6, intro: "Folder and scene ownership.", mount: ownershipBody },
    { id: "d3-order", day: 3, title: "Put the steps in order", max: 3, intro: "Three routines your team will repeat. Number the steps.", mount: function (b, a) { orderBody(b, a, ORDER); } },
    { id: "d3-agree", day: 3, title: "Team repo agreement", max: 1, intro: "Write your team's rules.", mount: agreementBody },
    { id: "d3-week", day: 3, title: "A week with your team", max: 8, intro: "Eight decisions, one at a time. Each one has a best answer.", mount: function (b, a) { scenarioBody(b, a, "You are on a four-person Unity team. Make the call at each moment.", WEEK_STEPS); } },
    { id: "d3-rescue", day: 3, title: "Repo Rescue", max: 14, intro: "Fourteen problems. Pick the best fix for each. Your teacher may ask for just a few.", mount: function (b, a) { quizBody(b, a, RESCUE, { id: "resc" }); } },
    { id: "d3-explain", day: 3, title: "Explain it in your own words", max: 2, intro: "Two short written answers. Your teacher reads them.", mount: explainFactory("d3-explain", ["A teammate says, \"Pulling is scary, so I will just push.\" Explain why a team pulls again before pushing, and what GitHub Desktop does when you skip it.", "Describe how your team will avoid two people editing the same Unity scene. Who decides, and what do you do if it happens anyway?"]) },
    { id: "d3-quiz", day: 3, title: "Exit ticket", max: 4, intro: "Working in a group.", mount: function (b, a) { quizBody(b, a, Q.day4, { id: "d3q" }); } }
  ];

  FGL.activities = ACTIVITIES;
  FGL.days = [
    { n: 1, slug: "day1", title: "Files, folders, and your first repository", blurb: "File Explorer, paths, local and cloud files, then create, commit, and publish in GitHub Desktop. Plan about 45 minutes.", accent: "d1" },
    { n: 2, slug: "day2", title: "Pull, undo, and Unity on your own", blurb: "Get changes from GitHub, undo a commit, then put a Unity project into GitHub Desktop. Plan about 55 minutes.", accent: "d2" },
    { n: 3, slug: "day3", title: "Working in a group", blurb: "The team cycle, conflicts, blocked pulls, folder and scene ownership, and Repo Rescue. Plan about 55 minutes.", accent: "d3" }
  ];
})(typeof window !== "undefined" ? window : globalThis);
