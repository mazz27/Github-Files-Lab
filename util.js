(function (root) {
  "use strict";
  var FGL = root.FGL = root.FGL || {};

  // Build a DOM element: h("div", {class:"x", onclick:fn}, child, [children], "text")
  FGL.h = function (tag, attrs) {
    var el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k === "value") el.value = v;
      else if (k === "checked") el.checked = !!v;
      else if (k === "disabled") el.disabled = !!v;
      else if (k === "selected") el.selected = !!v;
      else if (k.indexOf("on") === 0 && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) FGL.add(el, arguments[i]);
    return el;
  };
  FGL.add = function (el, kid) {
    if (kid === null || kid === undefined || kid === false) return;
    if (Array.isArray(kid)) { kid.forEach(function (k) { FGL.add(el, k); }); return; }
    if (typeof kid === "string" || typeof kid === "number") el.appendChild(document.createTextNode(String(kid)));
    else el.appendChild(kid);
  };
  FGL.clear = function (el) { while (el.firstChild) el.removeChild(el.firstChild); return el; };

  // Saved progress. Same key forever, and unknown fields are kept, so updates never wipe progress.
  var KEY = "fgl:v1";
  var store = FGL.store = {
    data: { name: "", period: "", activities: {}, agreement: {}, explain: {} },
    load: function () {
      try {
        var raw = root.localStorage.getItem(KEY);
        if (raw) {
          var d = JSON.parse(raw);
          if (d && typeof d === "object") {
            store.data = Object.assign({ name: "", period: "", activities: {}, agreement: {}, explain: {} }, d);
            store.data.activities = store.data.activities || {};
            store.data.agreement = store.data.agreement || {};
            store.data.explain = store.data.explain || {};
            store.data.branches = store.data.branches || {};
          }
        }
      } catch (e) { /* storage blocked or corrupt: start fresh */ }
    },
    save: function () {
      try { root.localStorage.setItem(KEY, JSON.stringify(store.data)); } catch (e) { /* ignore */ }
    },
    get: function (id) { return store.data.activities[id] || null; },
    setActivity: function (id, obj) { store.data.activities[id] = obj; store.save(); },
    reset: function () {
      store.data = { name: "", period: "", activities: {}, agreement: {}, explain: {} };
      try { root.localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    }
  };

  // Line diff for the tiny files in this lab: returns [{t:"same"|"add"|"del", s:string}]
  FGL.diffLines = function (a, b) {
    var x = a === undefined ? [] : String(a).split("\n");
    var y = b === undefined ? [] : String(b).split("\n");
    var n = x.length, m = y.length, i, j;
    var dp = [];
    for (i = 0; i <= n; i++) { dp.push([]); for (j = 0; j <= m; j++) dp[i].push(0); }
    for (i = n - 1; i >= 0; i--) {
      for (j = m - 1; j >= 0; j--) {
        dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    var out = []; i = 0; j = 0;
    while (i < n && j < m) {
      if (x[i] === y[j]) { out.push({ t: "same", s: x[i] }); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push({ t: "del", s: x[i] }); i++; }
      else { out.push({ t: "add", s: y[j] }); j++; }
    }
    while (i < n) { out.push({ t: "del", s: x[i++] }); }
    while (j < m) { out.push({ t: "add", s: y[j++] }); }
    return out;
  };

  FGL.statusIcon = function (s) { return s === "added" ? "+" : s === "deleted" ? "\u2212" : "~"; };
  FGL.statusWord = function (s) { return s === "added" ? "Added" : s === "deleted" ? "Deleted" : "Modified"; };
})(typeof window !== "undefined" ? window : globalThis);
