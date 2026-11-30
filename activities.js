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

  // ---------------------------------------------------------------- Day 2: Commit Detective
  function detectiveBody(body, api) {
    var commits = [
      { id: "a1c4e90", msg: "Add README", files: { "README.md": "# Story project" } },
      { id: "b72d3f1", msg: "Add story.txt", files: { "README.md": "# Story project", "story.txt": "The Lost Key\nA girl finds a key.\nShe hides it." } },
      { id: "c05e8a2", msg: "Add characters.txt", files: { "README.md": "# Story project", "story.txt": "The Lost Key\nA girl finds a key.\nShe hides it.", "characters.txt": "Mara\nOren" } },
      { id: "d9b1c77", msg: "Change story title", files: { "README.md": "# Story project", "story.txt": "The Hidden Key\nA girl finds a key.\nShe hides it.", "characters.txt": "Mara\nOren" } },
      { id: "e3f6a58", msg: "Clean up", files: { "README.md": "# Story project", "story.txt": "The Hidden Key\nA girl finds a key.\nShe hides it." } }
    ];
    var sel = commits.length - 1;
    var list = h("ul", { class: "gd-commits det-list" });
    var detail = h("div", { class: "gd-detail" });
    function draw() {
      FGL.clear(list);
      commits.slice().reverse().forEach(function (c, ri) {
        var i = commits.length - 1 - ri;
        list.appendChild(h("li", { class: sel === i ? "sel" : "" }, h("button", { type: "button", onclick: function () { sel = i; draw(); } },
          h("span", { class: "gc-msg", text: c.msg }), h("span", { class: "gc-meta", text: "Alex \u00b7 " + c.id }))));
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
    body.appendChild(h("p", { class: "lead", text: "This repository has five commits. Click each one, read what changed, then answer the questions." }));
    body.appendChild(h("div", { class: "det" }, list, detail));
    draw();
    quizBody(body, api, [
      { q: "Which commit added characters.txt?", options: ["Add README", "Add story.txt", "Add characters.txt", "Clean up"], answer: 2, explain: "Its message says so, and its changes show characters.txt as a new file." },
      { q: "What was the story's original title?", options: ["The Hidden Key", "The Lost Key", "Story project", "Mara"], answer: 1, explain: "Commit 2 added \"The Lost Key\". Commit 4 changed it." },
      { q: "Which commit deleted a file, and how could you bring that file back?", options: ["\"Change story title\", by editing story.txt", "\"Clean up\", by reverting that commit", "\"Add README\", by pushing", "No commit deleted anything"], answer: 1, explain: "\"Clean up\" removed characters.txt. Reverting it in History adds a new commit that brings the file back." },
      { q: "Which commit message is the least helpful?", options: ["Add README", "Add story.txt", "Change story title", "Clean up"], answer: 3, explain: "\"Clean up\" does not say what was cleaned up. It deleted a file nobody expected. A better message: \"Remove characters.txt\"." }
    ], { id: "det" });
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

  // Day 1: create, commit, commit again, publish
  function simFirstRepoConfig() {
    return {
      repoName: "notes-practice",
      rootLabel: "C:\\GameDesign\\notes-practice",
      strictMessages: true,
      winText: "All missions complete. You created a repository, committed twice, and published it.",
      explorer: { canCreate: true, canEdit: true, canDelete: true, newHint: "todo.txt" },
      build: function (sim) {
        sim.seedLocal({ "README.md": "# notes-practice" }, "Initial commit", "You");
      },
      missions: [
        { title: "Make a file", text: "In File Explorer, type todo.txt and click New file. Write at least two lines in Notepad.", hint: "Type the name in the box under File Explorer, then press New file. Notepad opens below it.",
          check: function (s) { return "todo.txt" in s.files && s.files["todo.txt"].trim() !== ""; } },
        { title: "Commit it", text: "In GitHub Desktop, write a clear summary such as \"Add todo list\" and click Commit to main.", hint: "The summary box is under the changed files. Start with a verb and say what changed.",
          check: function (s) { return s.history().some(function (c) { return c.parents.length && c.files["todo.txt"] !== undefined; }); } },
        { title: "Change it and commit again", text: "Edit todo.txt in Notepad (change a line or add one). Look at the red and green lines, then commit again.", hint: "Click todo.txt in File Explorer to open it. The red line is what was removed, and the green line is what was added.",
          check: function (s) { return s.history().filter(function (c) { return c.parents.length && c.files["todo.txt"] !== undefined && s.commitChanges(c.id).some(function (x) { return x.path === "todo.txt"; }); }).length >= 2; } },
        { title: "Publish", text: "Click Publish repository to put the repository on GitHub. Then look at the github.com panel.", hint: "It is the button in the top bar.",
          check: function (s) { return s.published; } }
      ]
    };
  }

  // Day 2: pull a change from GitHub, undo a commit, push
  function simPullUndoConfig() {
    return {
      repoName: "notes-practice",
      rootLabel: "C:\\GameDesign\\notes-practice",
      strictMessages: true,
      winText: "All missions complete. You pulled a change, undid a commit, and pushed.",
      explorer: { canCreate: false, canEdit: true, canDelete: false },
      actionsTitle: "On github.com (pretend)",
      actions: [webEditAction()],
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
        { title: "Get a change from GitHub", text: "Click \"Edit todo.txt on github.com\". Then click Fetch origin, then Pull origin. Open todo.txt to see the new line.", hint: "After Fetch origin, the top button changes to Pull origin.",
          check: function (s) { return s.did("pull:ff") && (s.files["todo.txt"] || "").indexOf("Line added on github.com") !== -1; } },
        { title: "Undo a commit", text: "Open the History tab, select the newest commit, and click Revert changes in commit. Notice that the old commit stays in History.", hint: "Reverting adds a new commit that undoes the old one. It does not erase anything.",
          check: function (s) { return s.did("revert"); } },
        { title: "Change it and push", text: "Edit todo.txt in Notepad, commit it with a clear summary, and click Push origin.", hint: "The top button shows how many commits are waiting to be pushed.",
          check: function (s) { return s.did("commit") && s.did("push") && s.ahead() === 0; } }
      ]
    };
  }

  function simUnityConfig() {
    var unity;
    function save(s) { s.files[SCENE] = unity.objects.join("\n"); s.emit(); }
    return {
      repoName: "MyGame",
      rootLabel: "C:\\GameDesign\\MyGame",
      strictMessages: true,
      emptyChanges: "No local changes. In Unity, make a change and save the scene with Ctrl+S.",
      winText: "All missions complete. You can commit Unity work, push it, and recover from a mistake.",
      ignore: function (p) { return UNITY_IGNORED.test(p); },
      explorer: { canCreate: false, canEdit: false },
      actionsTitle: "Unity (pretend)",
      actionsStatus: function () {
        var unsaved = unity.objects.join("|") !== unity.savedObjects.join("|");
        return "Scene objects: " + unity.objects.join(", ") + (unsaved ? ". UNSAVED: press Save scene." : ". Saved.");
      },
      actions: [
        { label: "Add a Cube to the scene", enabled: function () { return unity.objects.indexOf("Cube") === -1; },
          run: function (s) { unity.objects.push("Cube"); s.emit(); } },
        { label: "Save scene (Ctrl+S)", run: function (s, api) { unity.savedObjects = unity.objects.slice(); save(s); api.banner("info", "Scene saved to Assets/Scenes/SampleScene.unity."); } },
        { label: "Create a script named Spin", enabled: function (s) { return !("Assets/Scripts/Spin.cs" in s.files); },
          run: function (s) {
            s.files["Assets/Scripts/Spin.cs"] = "using UnityEngine;\npublic class Spin : MonoBehaviour { }";
            s.files["Assets/Scripts/Spin.cs.meta"] = "guid: 9f8e7d6c";
            s.emit();
          } },
        { label: "Oops: delete the Cube and save", note: "Pretend you did this by accident.", enabled: function () { return unity.objects.indexOf("Cube") !== -1; },
          run: function (s, api) {
            unity.objects = unity.objects.filter(function (o) { return o !== "Cube"; });
            unity.savedObjects = unity.objects.slice();
            unity.deletedOnce = true;
            save(s);
            api.banner("error", "The Cube is gone from the saved scene. Look at the Changes tab.");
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
          check: function (s) { var f = s.headFiles(); return "Assets/Scripts/Spin.cs" in f && "Assets/Scripts/Spin.cs.meta" in f; } },
        { title: "Push", text: "Click Push origin to send your commits to GitHub.", hint: "The button shows how many commits are waiting.",
          check: function (s) { return s.did("push") && s.ahead() === 0 && "Assets/Scripts/Spin.cs" in s.remoteFiles(); } },
        { title: "Recover from a mistake", text: "Click \"Oops: delete the Cube and save\". Then in Changes, select the scene and click Discard changes. The Cube comes back.", hint: "Discard changes puts the file back to your last commit. It cannot be undone, so use it carefully.",
          check: function (s) { return unity.deletedOnce && s.did("discard") && (s.files[SCENE] || "").indexOf("Cube") !== -1; } }
      ]
    };
  }

  function simTeamConfig() {
    var NOTES = "Game idea: TBD\nRoles: TBD\nNext meeting: Friday";
    return {
      repoName: "team-game",
      rootLabel: "C:\\GameDesign\\team-game",
      strictMessages: true,
      winText: "All missions complete. You pulled, merged, fixed a conflict, and pushed.",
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
          check: function (s) { return s.did("conflict-resolved") && s.ahead() === 0 && s.remoteHead === s.localHead; } }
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
      { q: "A friend says \"My project is in the cloud, so it is safe.\" What could still go wrong?", type: "multi", options: ["Deleting a file syncs to every copy", "Two people can overwrite each other", "There is no labeled history of changes", "The files turn into a different file type"], answer: [0, 1, 2], explain: "Sync copies mistakes as well as good work, and it does not keep labeled save points. Files do not change type." },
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
  Q.day1all = Q.day1.concat([Q.day2[0], Q.day2[1], Q.day2[2]]);
  Q.day2all = [Q.day2[3]].concat(Q.day3);

  var ACTIVITIES = [
    { id: "d1-explore", day: 1, title: "File Explorer practice", max: 3, intro: "Find files by following the address bar.", mount: explorerBody },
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
    { id: "d1-sim", day: 1, title: "GitHub Desktop practice: your first repository", max: 4, intro: "Four missions in a practice copy of GitHub Desktop.", mount: simBody(simFirstRepoConfig) },
    { id: "d1-quiz", day: 1, title: "Exit ticket", max: 6, intro: "Paths, cloud files, and commits.", mount: function (b, a) { quizBody(b, a, Q.day1all, { id: "d1q" }); } },

    { id: "d2-sim", day: 2, title: "GitHub Desktop practice: pull and undo", max: 3, intro: "Three missions in a practice copy of GitHub Desktop.", mount: simBody(simPullUndoConfig) },
    { id: "d2-detective", day: 2, title: "Commit Detective", max: 4, intro: "Read a history and answer questions.", mount: detectiveBody },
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
    { id: "d2-setup", day: 2, title: "Create the Unity repository", max: 1, intro: "Pick the right Git ignore.", mount: setupBody },
    { id: "d2-unity", day: 2, title: "GitHub Desktop practice: Unity", max: 6, intro: "Six missions with a pretend Unity project.", mount: simBody(simUnityConfig) },
    { id: "d2-quiz", day: 2, title: "Exit ticket", max: 5, intro: "Pull, push, and Unity.", mount: function (b, a) { quizBody(b, a, Q.day2all, { id: "d2q" }); } },

    { id: "d3-sim", day: 3, title: "Team practice: pull, push, and a conflict", max: 7, intro: "Work with pretend teammates.", mount: simBody(simTeamConfig) },
    { id: "d3-owner", day: 3, title: "Who owns what?", max: 6, intro: "Folder and scene ownership.", mount: ownershipBody },
    { id: "d3-agree", day: 3, title: "Team repo agreement", max: 1, intro: "Write your team's rules.", mount: agreementBody },
    { id: "d3-rescue", day: 3, title: "Repo Rescue", max: 9, intro: "Nine problems. Pick the best fix for each. Your teacher may ask for just five or six.", mount: function (b, a) { quizBody(b, a, RESCUE, { id: "resc" }); } },
    { id: "d3-quiz", day: 3, title: "Exit ticket", max: 4, intro: "Working in a group.", mount: function (b, a) { quizBody(b, a, Q.day4, { id: "d3q" }); } }
  ];

  FGL.activities = ACTIVITIES;
  FGL.days = [
    { n: 1, slug: "day1", title: "Files, folders, and your first repository", blurb: "File Explorer, paths, local and cloud files, then create, commit, and publish in GitHub Desktop. About 90 minutes.", accent: "d1" },
    { n: 2, slug: "day2", title: "Pull, undo, and Unity on your own", blurb: "Get changes from GitHub, undo a commit, then put a Unity project into GitHub Desktop. About 90 minutes.", accent: "d2" },
    { n: 3, slug: "day3", title: "Working in a group", blurb: "The team cycle, a conflict, folder and scene ownership, and Repo Rescue. About 90 minutes.", accent: "d3" }
  ];
})(typeof window !== "undefined" ? window : globalThis);
