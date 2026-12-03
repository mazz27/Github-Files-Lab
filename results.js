/* Builds the student's results as text and as a Word (.docx) file, entirely in the browser. */
(function (root) {
  "use strict";
  var FGL = root.FGL = root.FGL || {};
  var MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  var DAY_NAMES = { 1: "Day 1: Files, folders, and your first repository", 2: "Day 2: Pull, undo, and Unity on your own", 3: "Day 3: Working in a group" };

  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  FGL.stamp = function (ms) {
    var d = ms ? new Date(ms) : new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  };

  // A short code that ties a results file to its numbers. A casual check against edited files, not security.
  FGL.completionCode = function (name, period, score, doneCount, date) {
    var s = ["fgl1", String(name).trim().toLowerCase(), String(period).trim().toLowerCase(), score, doneCount, date].join("|");
    var a = 0x811c9dc5, b = 0x9747b28c;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      a ^= c; a = Math.imul(a, 16777619) >>> 0;
      b ^= c; b = Math.imul(b, 2246822519) >>> 0; b = ((b << 13) | (b >>> 19)) >>> 0;
    }
    function four(n) { var t = n.toString(36).toUpperCase(); while (t.length < 4) t = "0" + t; return t.slice(-4); }
    return four(a) + "-" + four(b);
  };

  FGL.summary = function () {
    var rows = [], tScore = 0, tMax = 0;
    FGL.activities.forEach(function (a) {
      var rec = FGL.store.get(a.id);
      var done = !!(rec && rec.done);
      var score = done ? rec.score : (rec && rec.partial ? rec.partial : 0);
      var status = done ? "Done" : (rec && rec.partial ? "In progress" : "Not started");
      rows.push({ day: a.day, title: a.title, status: status, score: score, max: a.max, done: done, finished: done && rec.at ? FGL.stamp(rec.at) : "" });
      if (done) { tScore += score; }
      tMax += a.max;
    });
    var doneCount = rows.filter(function (r) { return r.done; }).length;
    return { rows: rows, score: tScore, max: tMax, doneCount: doneCount, count: rows.length, complete: doneCount === rows.length };
  };

  FGL.summaryText = function () {
    var d = FGL.store.data, s = FGL.summary(), date = FGL.stamp();
    var lines = ["FILES AND GITHUB LAB: MY COMPLETION FILE", "Name: " + d.name, "Class period: " + d.period,
      "Status: " + (s.complete ? "COMPLETE" : "NOT COMPLETE YET"), "Activities finished: " + s.doneCount + " of " + s.count, "Points: " + s.score + " of " + s.max,
      "Created: " + date, "Completion code: " + FGL.completionCode(d.name, d.period, s.score, s.doneCount, date), ""];
    var day = 0;
    s.rows.forEach(function (r) {
      if (r.day !== day) { day = r.day; lines.push(DAY_NAMES[day]); }
      lines.push("  " + r.title + ": " + r.status + (r.done ? " (" + r.score + " of " + r.max + ", finished " + r.finished + ")" : ""));
    });
    return lines.join("\n");
  };

  // ---- minimal ZIP writer (stored, no compression)
  var CRC = (function () {
    var t = [], c, n, k;
    for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function makeZip(files) {
    var enc = new TextEncoder(), chunks = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = f.data, crc = crc32(data), size = data.length;
      var local = new Uint8Array(30 + name.length), lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true); lv.setUint16(10, 0, true); lv.setUint16(12, 0x21, true);
      lv.setUint32(14, crc, true); lv.setUint32(18, size, true); lv.setUint32(22, size, true);
      lv.setUint16(26, name.length, true); lv.setUint16(28, 0, true);
      local.set(name, 30);
      chunks.push(local, data);
      var cen = new Uint8Array(46 + name.length), cv = new DataView(cen.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true); cv.setUint16(14, 0x21, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, size, true); cv.setUint32(24, size, true);
      cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true);
      cen.set(name, 46);
      central.push(cen);
      offset += local.length + size;
    });
    var cenSize = 0;
    central.forEach(function (c) { cenSize += c.length; });
    var end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, cenSize, true); ev.setUint32(16, offset, true);
    return new Blob(chunks.concat(central, [end]), { type: MIME });
  }

  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function runs(text, o) {
    o = o || {};
    var rpr = "<w:rPr>" + (o.bold ? "<w:b/>" : "") + "<w:sz w:val=\"" + (o.size || 22) + "\"/>" + (o.color ? "<w:color w:val=\"" + o.color + "\"/>" : "") + "</w:rPr>";
    return String(text).split(/\r?\n/).map(function (l, i) {
      return "<w:r>" + rpr + (i ? "<w:br/>" : "") + "<w:t xml:space=\"preserve\">" + esc(l) + "</w:t></w:r>";
    }).join("");
  }
  function para(text, o) { o = o || {}; return "<w:p><w:pPr><w:spacing w:before=\"" + (o.before || 0) + "\" w:after=\"" + (o.after === undefined ? 80 : o.after) + "\"/></w:pPr>" + runs(text, o) + "</w:p>"; }
  function cell(w, text, o) {
    o = o || {};
    return "<w:tc><w:tcPr><w:tcW w:w=\"" + w + "\" w:type=\"dxa\"/>" + (o.fill ? "<w:shd w:val=\"clear\" w:color=\"auto\" w:fill=\"" + o.fill + "\"/>" : "") +
      "</w:tcPr><w:p><w:pPr><w:spacing w:before=\"40\" w:after=\"40\"/></w:pPr>" + runs(text, o) + "</w:p></w:tc>";
  }
  function table(widths, rows, headerRow) {
    var border = ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (n) { return "<w:" + n + " w:val=\"single\" w:sz=\"4\" w:space=\"0\" w:color=\"999999\"/>"; }).join("");
    var total = widths.reduce(function (a, b) { return a + b; }, 0);
    var x = "<w:tbl><w:tblPr><w:tblW w:w=\"" + total + "\" w:type=\"dxa\"/><w:tblBorders>" + border + "</w:tblBorders><w:tblLayout w:type=\"fixed\"/></w:tblPr><w:tblGrid>" +
      widths.map(function (w) { return "<w:gridCol w:w=\"" + w + "\"/>"; }).join("") + "</w:tblGrid>";
    rows.forEach(function (r, ri) {
      var head = headerRow && ri === 0;
      x += "<w:tr>" + r.map(function (c, ci) { return cell(widths[ci], c, { bold: head, fill: head ? "E8E4D8" : null, size: 21 }); }).join("") + "</w:tr>";
    });
    return x + "</w:tbl>";
  }

  FGL.buildResultsDocx = function () {
    var d = FGL.store.data, s = FGL.summary(), enc = new TextEncoder(), date = FGL.stamp();
    var code = FGL.completionCode(d.name, d.period, s.score, s.doneCount, date);
    var body = para("Files and GitHub Lab: My Completion File", { bold: true, size: 40, after: 60 }) +
      para("Name: " + d.name + "     Class period: " + d.period, { size: 24, color: "4A516A", after: 40 }) +
      para((s.complete ? "Status: COMPLETE" : "Status: NOT COMPLETE YET") + " (" + s.doneCount + " of " + s.count + " activities)", { bold: true, size: 28, color: s.complete ? "17803D" : "B3261E", after: 40 }) +
      para("Points: " + s.score + " of " + s.max + "     Created: " + date, { size: 24, color: "4A516A", after: 200 });
    var rows = [["Part", "Activity", "Status", "Score", "Finished"]];
    s.rows.forEach(function (r) {
      rows.push(["Day " + r.day, r.title, r.status, r.done ? r.score + " of " + r.max : "-", r.finished || "-"]);
    });
    body += table([1000, 3800, 1400, 1260, 1900], rows, true);
    var br = d.branches || {};
    if ((br.day1 || br.day2 || br.day3 || "").toString().trim() || [br.day1, br.day2, br.day3].some(function (x) { return (x || "").trim(); })) {
      body += para("My branches", { bold: true, size: 28, before: 300, after: 100 });
      body += table([3000, 6360], [["Day 1 branch", br.day1 || "-"], ["Day 2 branch", br.day2 || "-"], ["Day 3 branch", br.day3 || "-"]], false);
    }
    var ag = d.agreement || {}, labels = [
      ["integrator", "Integrator for the main scene"], ["folders", "Folder ownership"], ["style", "Commit message style"],
      ["push", "When we push"], ["never", "What we never commit"], ["conflict", "If we get a conflict"]];
    var ex = d.explain || {}, exIds = Object.keys(FGL.explainPrompts || {});
    if (exIds.some(function (id) { return (ex[id] || []).some(function (t) { return (t || "").trim(); }); })) {
      body += para("My written explanations", { bold: true, size: 28, before: 300, after: 100 });
      exIds.forEach(function (id) {
        var arr = ex[id] || [];
        FGL.explainPrompts[id].forEach(function (p, i) {
          if (!(arr[i] || "").trim()) return;
          body += para(p, { bold: true, size: 21, after: 40 }) + para(arr[i], { size: 21, after: 160 });
        });
      });
    }
    if (labels.some(function (l) { return (ag[l[0]] || "").trim(); })) {
      body += para("Team repo agreement", { bold: true, size: 28, before: 300, after: 100 });
      body += table([3000, 6360], labels.map(function (l) { return [l[1], ag[l[0]] || ""]; }), false);
    }
    body += para("Completion code: " + code, { bold: true, size: 26, before: 300, after: 40 });
    body += para("Your teacher can check this code on the lab's Verify page. If anything above is edited, the code will not match.", { size: 20, color: "4A516A", after: 120 });
    body += para("Turn this file in on Google Classroom.", { color: "4A516A" });
    body += "<w:sectPr><w:pgSz w:w=\"12240\" w:h=\"15840\"/><w:pgMar w:top=\"1080\" w:right=\"1440\" w:bottom=\"1080\" w:left=\"1440\" w:header=\"720\" w:footer=\"720\" w:gutter=\"0\"/></w:sectPr>";
    var documentXml = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body>" + body + "</w:body></w:document>";
    var types = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/><Default Extension=\"xml\" ContentType=\"application/xml\"/><Override PartName=\"/word/document.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml\"/></Types>";
    var rels = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"word/document.xml\"/></Relationships>";
    return makeZip([
      { name: "[Content_Types].xml", data: enc.encode(types) },
      { name: "_rels/.rels", data: enc.encode(rels) },
      { name: "word/document.xml", data: enc.encode(documentXml) }
    ]);
  };

  FGL.downloadResults = function () {
    var d = FGL.store.data;
    var safe = (d.name || "student").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "student";
    var url = URL.createObjectURL(FGL.buildResultsDocx());
    var a = document.createElement("a");
    a.href = url; a.download = safe + "-files-github-lab-completion.docx";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    return a.download;
  };
})(typeof window !== "undefined" ? window : globalThis);
