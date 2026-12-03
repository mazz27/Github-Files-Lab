(function (root) {
  "use strict";
  var FGL = root.FGL, h = FGL.h;
  var main, navEl, chip;

  var GOALS = {
    1: ["Read and write a file path, and organize a project folder in File Explorer", "Explain local files, cloud files, and GitHub, and what could go wrong with each", "Make a branch for the day, commit files separately with clear messages, discard a change, publish, and push"],
    2: ["Get a change from GitHub, undo a commit, and merge work that changed different files", "Say which parts of a Unity project to commit and which to ignore", "Make your Day 2 branch, then save, commit, publish, push, rename, and recover in a Unity project"],
    3: ["Work on your own branch, merge it into main, follow the team cycle, and fix a conflict", "Make good decisions in a week of team work, and write a team repo agreement", "Diagnose common problems, and explain your reasoning in writing"]
  };
  var NOTES = {
    1: "The windows below are practice copies of File Explorer, GitHub Desktop, and github.com. Nothing here touches your real files. Then do the same steps for real with your teacher. Take your time: the written answers and the missions are the point.",
    2: "The windows below are practice copies of GitHub Desktop and a pretend Unity project. Then do the same steps for real with your own project. Read every message GitHub Desktop shows, since each one teaches something.",
    3: "Your teammates in this practice are pretend. In class you will do the same steps with your real team. The decisions in A week with your team each have one best answer, so think before you click."
  };

  function status(id) {
    var r = FGL.store.get(id);
    if (r && r.done) return { cls: "done", text: "Done: " + r.score + " of " + FGL.activities.filter(function (a) { return a.id === id; })[0].max };
    if (r && r.partial) return { cls: "part", text: "In progress: " + r.partial + " of " + r.total };
    return { cls: "none", text: "Not started" };
  }

  function counts() {
    var done = FGL.activities.filter(function (a) { var r = FGL.store.get(a.id); return r && r.done; }).length;
    return { done: done, total: FGL.activities.length };
  }
  FGL.refreshNav = function () {
    var c = counts();
    if (chip) chip.textContent = c.done + " of " + c.total + " activities done";
  };

  function activityCard(a) {
    var body = h("div", { class: "act-body" });
    var badge = h("span", { class: "badge" });
    function paint() { var s = status(a.id); badge.className = "badge " + s.cls; badge.textContent = s.text; }
    var api = {
      done: function (score, max) {
        FGL.store.setActivity(a.id, { done: true, score: score, max: max, at: Date.now() });
        paint(); FGL.refreshNav();
      },
      partial: function (d, t) {
        var cur = FGL.store.get(a.id);
        if (cur && cur.done) return;
        FGL.store.setActivity(a.id, { done: false, partial: d, total: t });
        paint(); FGL.refreshNav();
      }
    };
    paint();
    var card = h("section", { class: "card", "aria-labelledby": "t-" + a.id },
      h("div", { class: "card-head" }, h("h2", { id: "t-" + a.id, text: a.title }), badge),
      h("p", { class: "card-intro", text: a.intro }),
      body);
    a.mount(body, api);
    return card;
  }

  function pageHeader(title, blurb, cls) {
    return h("div", { class: "page-head " + (cls || "") }, h("h1", { id: "page-title", tabindex: "-1", text: title }), blurb ? h("p", { text: blurb }) : null);
  }

  function renderHome() {
    var c = counts();
    var cards = h("ul", { class: "day-cards" });
    FGL.days.forEach(function (d) {
      var acts = FGL.activities.filter(function (a) { return a.day === d.n; });
      var done = acts.filter(function (a) { var r = FGL.store.get(a.id); return r && r.done; }).length;
      cards.appendChild(h("li", { class: "day-card " + d.accent },
        h("small", { text: "Day " + d.n }),
        h("h3", {}, h("a", { href: "#/" + d.slug, text: d.title })),
        h("p", { text: d.blurb }),
        h("p", { class: "day-prog", text: done + " of " + acts.length + " activities done" }),
        h("a", { class: "btn", href: "#/" + d.slug, text: done === acts.length ? "Review" : done ? "Keep going" : "Start" })));
    });
    return [
      h("section", { class: "hero" },
        h("div", {},
          h("p", { class: "eyebrow", text: "Game Design with Unity" }),
          h("h1", { id: "page-title", tabindex: "-1" }, "Files and ", h("span", { text: "GitHub" }), " Lab"),
          h("p", { class: "lede", text: "Three days of practice: how files really work, how GitHub Desktop keeps your game safe on your own, and how to work with a team. Nothing here can break your real files." }),
          h("a", { class: "btn big yellow", href: "#/day1", text: c.done ? "Keep going" : "Start Day 1" })),
        h("ol", { class: "steps", "aria-label": "The big idea" },
          h("li", {}, h("b", { text: "Save" }), h("span", { text: "the app writes the file to your folder." })),
          h("li", {}, h("b", { text: "Commit" }), h("span", { text: "GitHub Desktop takes a labeled snapshot on your computer." })),
          h("li", {}, h("b", { text: "Push" }), h("span", { text: "your snapshot goes to GitHub for your team." })),
          h("li", {}, h("b", { text: "Pull" }), h("span", { text: "your teammates' work comes to you." })))),
      h("section", { class: "picker" },
        h("h2", { text: "Your three days" }),
        cards,
        h("p", { class: "small", text: "Your progress is saved on this computer, in this browser. On a shared computer, use Start over on the My results page when you are done." }))
    ];
  }

  function renderDay(slug) {
    var d = FGL.days.filter(function (x) { return x.slug === slug; })[0];
    if (!d) return renderHome();
    var acts = FGL.activities.filter(function (a) { return a.day === d.n; });
    var goals = h("ul", { class: "goals" }, GOALS[d.n].map(function (g) { return h("li", { text: g }); }));
    var out = [
      pageHeader("Day " + d.n + ": " + d.title, d.blurb, d.accent),
      h("div", { class: "page-body" },
        h("div", { class: "goal-box" }, h("h2", { text: "You will" }), goals, h("p", { class: "note", text: NOTES[d.n] })))
    ];
    var wrap = h("div", { class: "page-body acts" });
    acts.forEach(function (a) { wrap.appendChild(activityCard(a)); });
    out.push(wrap);
    var next = FGL.days[d.n];
    out.push(h("div", { class: "page-body pager" },
      d.n > 1 ? h("a", { class: "btn", href: "#/" + FGL.days[d.n - 2].slug, text: "\u2190 " + FGL.days[d.n - 2].title }) : null,
      next ? h("a", { class: "btn primary", href: "#/" + next.slug, text: next.title + " \u2192" }) : h("a", { class: "btn primary", href: "#/results", text: "See my results \u2192" })));
    return out;
  }

  function renderResults() {
    var d = FGL.store.data, s = FGL.summary();
    var msg = h("p", { class: "quiz-result", role: "status", "aria-live": "polite" });
    var name = h("input", { type: "text", id: "r-name", value: d.name, autocomplete: "off" });
    var period = h("input", { type: "text", id: "r-period", value: d.period, autocomplete: "off" });
    name.addEventListener("input", function () { FGL.store.data.name = name.value; FGL.store.save(); });
    period.addEventListener("input", function () { FGL.store.data.period = period.value; FGL.store.save(); });
    var table = h("table", { class: "results" }, h("thead", {}, h("tr", {}, h("th", { text: "Part" }), h("th", { text: "Activity" }), h("th", { text: "Status" }), h("th", { text: "Score" }))));
    var tb = h("tbody");
    s.rows.forEach(function (r) {
      tb.appendChild(h("tr", { class: r.done ? "done" : "" },
        h("td", { text: "Day " + r.day }), h("td", { text: r.title }), h("td", { text: r.status }), h("td", { text: r.done ? r.score + " of " + r.max : "-" })));
    });
    table.appendChild(tb);
    var brFields = [["1", "Day 1 branch"], ["2", "Day 2 branch"], ["3", "Day 3 branch"]].map(function (b) {
      var inp = h("input", { type: "text", id: "r-branch-" + b[0], value: (FGL.store.data.branches || {})["day" + b[0]] || "", autocomplete: "off", placeholder: "day" + b[0] + "-yourname" });
      inp.addEventListener("input", function () { FGL.store.data.branches = FGL.store.data.branches || {}; FGL.store.data.branches["day" + b[0]] = inp.value; FGL.store.save(); });
      return h("div", { class: "field" }, h("label", { for: "r-branch-" + b[0], text: b[1] }), inp);
    });
    function need() {
      if (!FGL.store.data.name.trim()) { msg.className = "quiz-result error"; msg.textContent = "Type your name first."; name.focus(); return false; }
      if (!FGL.store.data.period.trim()) { msg.className = "quiz-result error"; msg.textContent = "Type your class period first."; period.focus(); return false; }
      return true;
    }
    var left = s.rows.filter(function (r) { return !r.done; });
    var statusBox = s.complete
      ? h("div", { class: "status-box complete", role: "status" }, h("strong", { text: "Complete" }), h("span", { text: " All " + s.count + " activities are done. Your file will say COMPLETE." }))
      : h("div", { class: "status-box incomplete", role: "status" },
          h("strong", { text: "Not complete yet" }),
          h("span", { text: " " + left.length + " of " + s.count + " activities are left. A file you download now will say NOT COMPLETE YET." }),
          h("ul", {}, [1, 2, 3].map(function (n) {
            var k = left.filter(function (r) { return r.day === n; }).length;
            return k ? h("li", {}, h("a", { href: "#/day" + n, text: "Day " + n + ": " + k + " activit" + (k === 1 ? "y" : "ies") + " left" })) : null;
          })));
    var dlBtn = h("button", { type: "button", class: "primary", text: "Download my completion file (Word)", onclick: function () {
      if (!need()) return;
      var f = FGL.downloadResults();
      msg.className = "quiz-result good";
      msg.textContent = "Downloaded " + f + ". Next, open Google Classroom (step 2) and attach that file.";
    } });
    return [
      pageHeader("My results", "Check what you have finished, then download your completion file and turn it in on Google Classroom.", "d3"),
      h("div", { class: "page-body" },
        statusBox,
        h("div", { class: "results-top" },
          h("div", { class: "field" }, h("label", { for: "r-name", text: "Your name" }), name),
          h("div", { class: "field" }, h("label", { for: "r-period", text: "Class period" }), period),
          h("p", { class: "big-score", text: s.doneCount + " of " + s.count + " activities done \u00b7 " + s.score + " of " + s.max + " points" })),
        h("section", { class: "branch-names", "aria-labelledby": "branch-h" },
          h("h2", { id: "branch-h", text: "Your branches" }),
          h("p", { text: "Each day you make a branch for that day's work in your real repository. Type the names you used. Your teacher can look for them on GitHub." }),
          h("div", { class: "results-top" }, brFields)),
        h("section", { class: "turnin", "aria-labelledby": "turnin-h" },
          h("h2", { id: "turnin-h", text: "Turn it in on Google Classroom" }),
          h("ol", {},
            h("li", {}, h("div", {}, h("strong", { text: "Download your completion file. " }), "It is a Word file with your name, your class period, your score, the date, and a completion code."), h("div", { class: "row-actions" }, dlBtn)),
            h("li", {}, h("div", {}, h("strong", { text: "Open Google Classroom " }), "and open the assignment for this lab."), h("div", { class: "row-actions" }, h("a", { class: "btn", href: "https://classroom.google.com", target: "_blank", rel: "noopener", text: "Open Google Classroom" }))),
            h("li", {}, h("div", {}, h("strong", { text: "Attach the file and turn in. " }), "In the assignment, choose Add or create, then File. Pick the file you just downloaded (it ends in -completion.docx), then click Turn in.")))),
        h("h2", { class: "sub", text: "Your progress" }),
        h("div", { class: "table-wrap" }, table),
        h("div", { class: "row-actions" },
          h("button", { type: "button", text: "Copy my results", onclick: function () {
            if (!need()) return;
            var t = FGL.summaryText();
            var done = function () { msg.className = "quiz-result good"; msg.textContent = "Copied. You can paste it into Google Classroom, but your teacher wants the Word file."; };
            var fail = function () { msg.className = "quiz-result error"; msg.textContent = "Copy was blocked. Use Download instead."; };
            if (navigator.clipboard && root.isSecureContext) navigator.clipboard.writeText(t).then(done, fail); else fail();
          } }),
          h("button", { type: "button", class: "quiet", text: "Start over", onclick: function () {
            if (!root.confirm("Erase all of your progress on this computer and start over?")) return;
            FGL.store.reset(); route();
          } })),
        msg)
    ];
  }

  // Teacher tool: re-computes the completion code printed in a student's file.
  function renderVerify() {
    var out = h("div", { class: "verify-out", role: "status", "aria-live": "polite" });
    function field(id, label, hint, ph) {
      return h("div", { class: "field" }, h("label", { for: id, text: label }), hint ? h("span", { class: "hint", text: hint }) : null, h("input", { type: "text", id: id, placeholder: ph || "", autocomplete: "off" }));
    }
    var form = h("div", { class: "verify" },
      field("v-name", "Student name", "Exactly as it appears in the file", ""),
      field("v-period", "Class period", "", ""),
      field("v-done", "Activities finished", "The number before \"of\" in the file, for example 25", "25"),
      field("v-score", "Points", "The number before \"of\" after Points, for example 103", "103"),
      field("v-date", "Created date", "Year-month-day, for example 2026-12-01", "2026-12-01"),
      field("v-code", "Completion code", "From the bottom of the file, for example 7K2P-9QX1", ""),
      h("div", { class: "row-actions" }, h("button", { type: "button", class: "primary", text: "Check the code", onclick: function () {
        var v = function (id) { return document.getElementById(id).value.trim(); };
        if (!v("v-name") || !v("v-period") || !v("v-done") || !v("v-score") || !v("v-date") || !v("v-code")) { out.className = "verify-out bad"; out.textContent = "Fill in every box first."; return; }
        var done = Number(v("v-done")), score = Number(v("v-score"));
        var want = FGL.completionCode(v("v-name"), v("v-period"), score, done, v("v-date"));
        var got = v("v-code").toUpperCase();
        if (want === got) { out.className = "verify-out good"; out.textContent = "Match. These numbers go with that code."; }
        else { out.className = "verify-out bad"; out.textContent = "No match. Something in the file may have been changed, or a value was typed differently (check spelling, the date, and the numbers)."; }
      } })),
      out);
    return [
      pageHeader("Teacher: verify a completion file", "Type the details printed in a student's Word file. If the code matches, the numbers were not edited.", "d5"),
      h("div", { class: "page-body" },
        h("p", { class: "lead", text: "This is a quick check against casual edits. The code is made by this page's own code, so it is not a security feature. Class code and the time the file was turned in on Google Classroom are still your best evidence." }),
        form)
    ];
  }

  function route() {
    var hash = (root.location.hash || "#/").replace(/^#\/?/, "");
    var content;
    if (hash === "" || hash === "home") content = renderHome();
    else if (hash === "results") content = renderResults();
    else if (hash === "verify") content = renderVerify();
    else content = renderDay(hash);
    FGL.clear(main);
    FGL.add(main, content);
    Array.prototype.forEach.call(navEl.querySelectorAll("a"), function (a) {
      var on = a.getAttribute("href") === "#/" + hash || (hash === "" && a.getAttribute("href") === "#/");
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    FGL.refreshNav();
    root.scrollTo(0, 0);
    var t = document.getElementById("page-title");
    if (t) t.focus({ preventScroll: true });
  }

  function init() {
    FGL.store.load();
    main = document.getElementById("app");
    navEl = document.getElementById("nav");
    chip = document.getElementById("progress-chip");
    var links = [["#/", "Home"], ["#/day1", "Day 1"], ["#/day2", "Day 2"], ["#/day3", "Day 3"], ["#/results", "My results"]];
    links.forEach(function (l) { navEl.appendChild(h("a", { href: l[0], text: l[1] })); });
    root.addEventListener("hashchange", route);
    route();
  }
  document.addEventListener("DOMContentLoaded", init);
})(window);
