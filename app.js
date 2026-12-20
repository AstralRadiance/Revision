/* U5 Mocks Revision app — multi-page site.
   Pages: index.html, timetable.html, subjects.html, subject.html,
   planner.html, exam-day.html, strategies.html, contacts.html.
   Each page loads data.js + this file; functions below only run when
   their target elements exist on the page. */
(function () {
  "use strict";
  var DATA = window.REVISION_DATA;
  var LS_KEY = "u5-revision-v1";
  var state = { done: {}, rag: {}, plan: [] };
  try { var saved = JSON.parse(localStorage.getItem(LS_KEY) || "{}"); if (saved && typeof saved === "object") state = Object.assign(state, saved); } catch (e) {}
  function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {} }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function subjectUrl(id) { return "subject.html?subject=" + encodeURIComponent(id); }
  function subjectById(id) { return DATA.subjects.find(function (s) { return s.id === id; }); }
  function allExams() {
    var out = [];
    DATA.subjects.forEach(function (s) { s.exams.forEach(function (e) { out.push(Object.assign({}, e, { subjectId: s.id, subjectName: s.name, color: s.color, tint: s.tint })); }); });
    out.sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    return out;
  }
  function examDateTime(e) { return new Date(e.date + "T" + e.time + ":00"); }
  function fmtDuration(mins) {
    if (mins % 60 === 0) return (mins / 60) + "h";
    var h = Math.floor(mins / 60), m = mins % 60;
    return (h ? h + "h " : "") + m + "m";
  }
  function flatTopics(subject) {
    var items = [];
    subject.topicGroups.forEach(function (g) { g.items.forEach(function (t) { items.push(t); }); });
    return items;
  }
  function topicKey(subjectId, idx) { return subjectId + ":" + idx; }
  function subjectProgress(subject) {
    var total = flatTopics(subject).length, done = 0, rag = { R: 0, A: 0, G: 0 };
    for (var i = 0; i < total; i++) {
      var k = topicKey(subject.id, i);
      if (state.done[k]) done++;
      if (state.rag[k]) rag[state.rag[k]]++;
    }
    return { total: total, done: done, rag: rag };
  }
  function overallProgress() {
    var total = 0, done = 0;
    DATA.subjects.forEach(function (s) { var p = subjectProgress(s); total += p.total; done += p.done; });
    return { total: total, done: done, pct: total ? Math.round(done / total * 100) : 0 };
  }
  function daysUntilExam(e) {
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var d = new Date(e.date + "T00:00:00"); d.setHours(0, 0, 0, 0);
    return Math.round((d - now) / 86400000);
  }
  function listHtml(items) { return "<ul>" + items.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>"; }

  /* ---------- Nav active state ---------- */
  function initNav() {
    var page = document.body.getAttribute("data-page") || "home";
    var key = page === "subject" ? "subjects" : page;
    document.querySelectorAll(".topnav a[data-nav]").forEach(function (a) {
      if (a.getAttribute("data-nav") === key) a.setAttribute("aria-current", "page");
    });
  }

  /* ---------- Theme (dark by default; toggle saved on this device) ---------- */
  function initTheme() {
    var btn = $("themeToggle");
    if (!btn) return;
    function sync() {
      var dark = document.documentElement.getAttribute("data-theme") !== "light";
      btn.textContent = dark ? "\u2600 Light" : "\u263E Dark";
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.title = dark ? "Switch to light theme" : "Switch to dark theme";
    }
    sync();
    btn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("u5-theme", next); } catch (e) {}
      sync();
    });
  }

  /* ---------- Select options shared by timetable/planner pages ---------- */
  function populateSelects() {
    ["ttFilter", "planSubject"].forEach(function (id) {
      var sel = $(id);
      if (!sel) return;
      DATA.subjects.forEach(function (s) {
        var o = document.createElement("option"); o.value = s.id; o.textContent = s.name; sel.appendChild(o);
      });
    });
    var ex = $("excludedList");
    if (ex) ex.innerHTML = DATA.excludedFromGuide.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("");
  }

  /* ---------- Home: hero ---------- */
  function renderHero() {
    if (!$("heroStats")) return;
    var exams = allExams();
    $("studyLeave").innerHTML = "Study leave: <strong>" + esc(DATA.examSeries.studyLeave) + "</strong>.";
    $("heroStats").innerHTML =
      stat(DATA.subjects.length, "subjects<br>" + DATA.excludedFromGuide.length + " guide subjects omitted") +
      stat(exams.length, "exam papers<br>6–18 Jan 2027") +
      stat(overallProgress().total, "topic checklist<br>items to flag R/A/G");
    function stat(n, label) { return '<div class="stat"><strong>' + n + '</strong><span>' + label + '</span></div>'; }
  }

  function renderCountdown() {
    if (!$("nextExamBox")) return;
    var exams = allExams();
    var now = new Date();
    var next = exams.find(function (e) { return examDateTime(e) > now; }) || exams[exams.length - 1];
    var isPast = examDateTime(next) <= now;
    $("nextExamBox").innerHTML =
      "<h2>" + esc(next.subjectName) + "</h2>" +
      "<p class=\"next-meta\">" + esc(next.paper) + "<br><strong>" + esc(next.dateLabel) + " · " + esc(next.time) + "</strong> · " + esc(next.durationLabel) +
      "<br>" + esc(next.room) + "</p>" +
      '<p><a href="' + subjectUrl(next.subjectId) + '">Open ' + esc(next.subjectName) + " revision →</a></p>";
    var target = examDateTime(next);
    function tick() {
      var diff = target - new Date();
      if (diff <= 0 && !isPast) { renderCountdown(); return; }
      if (diff < 0) diff = 0;
      var d = Math.floor(diff / 86400000), h = Math.floor(diff % 86400000 / 3600000), m = Math.floor(diff % 3600000 / 60000), sec = Math.floor(diff % 60000 / 1000);
      $("cdD").textContent = d; $("cdH").textContent = h; $("cdM").textContent = m; $("cdS").textContent = sec;
      var first = exams[0];
      $("cdNote").textContent = isPast ? "Exam series finished — well done." :
        (next === first ? "First exam of the series." : "First exam was " + first.dateLabel + " (" + first.subjectName + ").");
    }
    tick();
    if (window.__cdTimer) clearInterval(window.__cdTimer);
    window.__cdTimer = setInterval(tick, 1000);
    renderOverall();
  }
  function renderOverall() {
    if (!$("overallPct")) return;
    var o = overallProgress();
    $("overallPct").textContent = o.pct + "%";
    $("overallBar").style.width = o.pct + "%";
    $("overallBarWrap").setAttribute("aria-valuenow", o.pct);
    $("overallCounts").textContent = o.done + " of " + o.total + " topics ticked off — saved on this device only.";
  }

  /* ---------- Timetable page ---------- */
  function renderTimetable(filterId) {
    var wrap = $("timetableList");
    if (!wrap) return;
    var exams = allExams().filter(function (e) { return !filterId || e.subjectId === filterId; });
    var byDay = {};
    exams.forEach(function (e) { (byDay[e.date] = byDay[e.date] || []).push(e); });
    var now = new Date();
    wrap.innerHTML = Object.keys(byDay).sort().map(function (date) {
      var dayExams = byDay[date];
      var label = dayExams[0].dateLabel;
      var d = daysUntilExam(dayExams[0]);
      var chip = examDateTime(dayExams[0]) < now ? '<span class="countdown-chip done-chip">done</span>'
        : d === 0 ? '<span class="countdown-chip">today</span>'
        : d === 1 ? '<span class="countdown-chip">tomorrow</span>'
        : '<span class="countdown-chip">in ' + d + ' days</span>';
      var rows = dayExams.map(function (e) {
        var past = examDateTime(e) < now;
        return '<a class="exam-row' + (past ? " past" : "") + '" href="' + subjectUrl(e.subjectId) + '" aria-label="' + esc(e.subjectName + " " + e.paper) + '">' +
          '<div class="exam-time"><strong>' + esc(e.time) + '</strong><span>' + fmtDuration(e.durationMins) + '</span></div>' +
          '<div class="exam-main"><strong>' + esc(e.subjectName) + '</strong><span class="paper">' + esc(e.paper) + ' · ' + esc(e.durationLabel) + '</span></div>' +
          '<div class="exam-badges">' +
          '<span class="badge"><span class="dot" style="--sc:' + esc(e.color) + '"></span>' + esc(e.subjectName) + '</span>' +
          '<span class="badge">' + esc(e.room) + '</span></div></a>';
      }).join("");
      return '<div class="day-block"><div class="day-head"><h3>' + esc(label) + '</h3>' + chip + "</div>" + rows + "</div>";
    }).join("") || '<p class="empty-note">No exams for this filter.</p>';
  }

  /* ---------- Subjects grid (home + subjects page) ---------- */
  function renderSubjects(query) {
    var grid = $("subjectGrid");
    if (!grid) return;
    var q = (query || "").toLowerCase();
    var list = DATA.subjects.filter(function (s) {
      return !q || (s.name + " " + s.short).toLowerCase().indexOf(q) !== -1;
    });
    grid.innerHTML = list.map(function (s) {
      var p = subjectProgress(s);
      var nextExam = s.exams.slice().sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); })
        .find(function (e) { return examDateTime(e) >= new Date(); }) || s.exams[s.exams.length - 1];
      var pct = p.total ? Math.round(p.done / p.total * 100) : 0;
      return '<a class="subject-card" href="' + subjectUrl(s.id) + '" style="--sc:' + esc(s.color) + '">' +
        '<div class="avatar" aria-hidden="true">' + esc(s.initials) + "</div>" +
        "<h3>" + esc(s.name) + "</h3>" +
        '<p class="nextline">' + s.exams.length + (s.exams.length === 1 ? " paper" : " papers") + "<br>Next: " + esc(nextExam.dateLabel) + " · " + esc(nextExam.time) + "</p>" +
        '<div class="meta-row"><span>' + p.done + "/" + p.total + " topics · " + pct + '%</span>' +
        '<span class="rag-summary"><span class="r">R ' + p.rag.R + '</span><span class="a">A ' + p.rag.A + '</span><span class="g">G ' + p.rag.G + "</span></span></div>" +
        '<div class="bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + pct + '%"></span></div>' +
        "</a>";
    }).join("") || '<p class="empty-note">No subjects match that search.</p>';
  }

  /* ---------- Planner page ---------- */
  function pickSuggestion(subjectId) {
    var subjects = subjectId ? [subjectById(subjectId)] : DATA.subjects.slice();
    subjects = subjects.filter(Boolean).sort(function (a, b) {
      var ae = a.exams.slice().sort(function (x, y) { return (x.date + x.time).localeCompare(y.date + y.time); })[0];
      var be = b.exams.slice().sort(function (x, y) { return (x.date + x.time).localeCompare(y.date + y.time); })[0];
      return (ae.date + ae.time).localeCompare(be.date + be.time);
    });
    for (var si = 0; si < subjects.length; si++) {
      var s = subjects[si], topics = flatTopics(s);
      var order = ["R", "A", null, "G"];
      for (var oi = 0; oi < order.length; oi++) {
        for (var i = 0; i < topics.length; i++) {
          var k = topicKey(s.id, i);
          if (state.done[k]) continue;
          var flag = state.rag[k] || null;
          if (flag === order[oi]) return { subject: s, topic: topics[i], index: i, exam: s.exams.slice().sort(function (x, y) { return (x.date + x.time).localeCompare(y.date + y.time); }).find(function (e) { return examDateTime(e) >= new Date(); }) || s.exams[0] };
        }
      }
    }
    return null;
  }
  function renderSuggestion() {
    var box = $("suggestionBox");
    if (!box) return;
    var sid = $("planSubject") ? $("planSubject").value || "" : "";
    var sug = pickSuggestion(sid);
    if (!sug) {
      box.innerHTML = "<h3>All topics ticked off 🎉</h3><p>Every checklist item in scope is done. Revisit Red/Amber topics, do timed past papers, or reset flags on a subject page if your confidence changed.</p>";
      return;
    }
    var flag = state.rag[topicKey(sug.subject.id, sug.index)];
    var flagLabel = flag === "R" ? "Red — Danger Zone: spend your 80% here." : flag === "A" ? "Amber — almost there." : flag === "G" ? "Green — quick confidence check." : "Not flagged yet — flag it R/A/G on the subject page after this block.";
    box.innerHTML =
      "<p class=\"eyebrow\" style=\"color:var(--amber-d)\">Suggested 20-minute block</p>" +
      "<h3>" + esc(sug.topic) + "</h3>" +
      "<p><strong>" + esc(sug.subject.name) + "</strong> · exam " + esc(sug.exam.dateLabel) + " " + esc(sug.exam.time) + " (" + esc(sug.exam.paper) + ") · " + flagLabel + "</p>" +
      "<p>20 min focused work → 5–10 min break. Test yourself from memory before re-reading (blurting), then check.</p>" +
      '<button class="btn btn-primary" id="addBlockBtn" type="button">Add to today\u2019s plan</button> ' +
      '<a class="btn btn-ghost-dark" href="' + subjectUrl(sug.subject.id) + '">Open subject page</a>';
    var btn = $("addBlockBtn");
    if (btn) btn.addEventListener("click", function () {
      state.plan.push({ subjectId: sug.subject.id, topic: sug.topic, at: new Date().toISOString() });
      save(); renderPlan();
    });
  }
  function renderPlan() {
    var el = $("todayPlan");
    if (!el) return;
    if (!state.plan.length) { el.innerHTML = '<li class="empty-note">Nothing yet — add a suggested block above.</li>'; return; }
    el.innerHTML = state.plan.map(function (p, i) {
      var s = subjectById(p.subjectId);
      return "<li><strong>" + esc(p.topic) + "</strong> — " + esc(s ? s.name : p.subjectId) +
        ' <button class="rm" type="button" data-rm="' + i + '" aria-label="Remove block">remove</button></li>';
    }).join("");
    el.querySelectorAll("[data-rm]").forEach(function (b) {
      b.addEventListener("click", function () { state.plan.splice(Number(b.getAttribute("data-rm")), 1); save(); renderPlan(); });
    });
  }

  /* ---------- Exam day / strategies / contacts pages ---------- */
  function renderExamDay() {
    var grid = $("examDayGrid");
    if (!grid) return;
    var ed = DATA.general.examDay;
    var cards = [
      { t: "Signing in & out", items: ed.signIn },
      { t: "Venues & session times", items: ed.venues },
      { t: "Bring — clear pencil case", items: ed.bring },
      { t: "Not allowed", items: ed.notAllowed, cls: "warn" },
      { t: "During the exam", items: ed.during },
      { t: "Illness & lateness", items: ed.illness },
    ];
    grid.innerHTML = cards.map(function (c) {
      return '<article class="info-card"><h3>' + esc(c.t) + '</h3><div' + (c.cls ? ' class="' + c.cls + '"' : "") + '>' + listHtml(c.items) + "</div></article>";
    }).join("") + '<article class="info-card"><h3>⚠ Malpractice (unfair practice)</h3><div class="warn">' + listHtml(ed.malpractice) + "</div></article>";
  }
  function renderStrategies() {
    if (!$("planningBox")) return;
    var g = DATA.general;
    $("planningBox").innerHTML = "<h3>Planning your revision (guide p.6)</h3><ul>" + g.planning.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>";
    $("strategyGrid").innerHTML = g.strategies.map(function (s) {
      return '<article class="info-card"><h3>' + esc(s.heading) + "</h3>" + listHtml(s.items) + "</article>";
    }).join("");
    $("topTips").innerHTML = g.topTips.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
  }
  function renderContacts() {
    if (!$("contactsGrid")) return;
    $("contactsGrid").innerHTML = DATA.general.contacts.map(function (c) {
      return '<div class="contact-card"><span>' + esc(c.label) + "</span><strong>" + esc(c.value) + "</strong></div>";
    }).join("");
    $("welcomeQuote").textContent = DATA.general.welcome;
  }

  /* ---------- Subject page ---------- */
  function renderSubjectPage() {
    var hero = $("subjectHero");
    if (!hero) return;
    var id = new URLSearchParams(window.location.search).get("subject") || "";
    var s = subjectById(id);
    if (!s) { window.location.replace("subjects.html"); return; }
    var p = subjectProgress(s);
    var pct = p.total ? Math.round(p.done / p.total * 100) : 0;

    hero.style.setProperty("--sc", s.color);
    hero.innerHTML =
      '<div class="wrap"><p class="eyebrow">' + esc(s.board) + "</p>" +
      "<h1>" + esc(s.name) + "</h1>" +
      (s.tierNote ? '<p class="board">' + esc(s.tierNote) + "</p>" : "") +
      '<div class="hero-exam-chips">' + s.exams.map(function (e) {
        return '<span class="badge">' + esc(e.dateLabel) + " · " + esc(e.time) + " · " + esc(e.durationLabel) + "</span>" +
          '<span class="badge">' + esc(e.room) + "</span>";
      }).join("") + '<span class="badge" id="subjectProgressChip">' + p.done + "/" + p.total + " topics · " + pct + "%</span></div></div>";

    var examsHtml = '<div class="panel"><h2>Exams</h2><p class="panel-note">' + esc(s.board) + "</p>" +
      (s.paperNotes.length ? "<ul>" + s.paperNotes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" : "") +
      '<div class="mini-exam">' + s.exams.map(function (e) {
        var d = daysUntilExam(e);
        var when = examDateTime(e) < new Date() ? "done" : d === 0 ? "today" : d === 1 ? "tomorrow" : "in " + d + " days";
        return "<div><strong>" + esc(e.paper) + "</strong><span>" + esc(e.dateLabel) + " · " + esc(e.time) + " · " + esc(when) + "</span><span>" + esc(e.durationLabel) + "</span><span>" + esc(e.room) + "</span></div>";
      }).join("") + "</div></div>";

    var idx = 0;
    var topicsHtml = '<div class="panel"><h2>Topic checklist</h2><p class="panel-note">Tick when you can answer from memory. Flag <strong>R</strong> = Danger Zone, <strong>A</strong> = almost there, <strong>G</strong> = can do — tap again to clear. Saved on this device.</p>' +
      s.topicGroups.map(function (g) {
        var rows = g.items.map(function (t) {
          var myIdx = idx++; var k = topicKey(s.id, myIdx);
          var done = !!state.done[k], flag = state.rag[k] || "";
          return '<div class="topic-row' + (done ? " done" : "") + '" data-row="' + k + '">' +
            '<input type="checkbox" id="cb-' + esc(k.replace(":", "-")) + '" data-done="' + esc(k) + '"' + (done ? " checked" : "") + ' aria-label="Mark done: ' + esc(t) + '">' +
            '<label for="cb-' + esc(k.replace(":", "-")) + '">' + esc(t) + "</label>" +
            '<span class="rag-btns" role="group" aria-label="Confidence for: ' + esc(t) + '">' +
              ["R", "A", "G"].map(function (f) {
                return '<button type="button" data-rag="' + f + '" data-key="' + esc(k) + '" aria-pressed="' + (flag === f) + '" title="' + (f === "R" ? "Red — Danger Zone" : f === "A" ? "Amber — almost there" : "Green — can do") + '">' + f + "</button>";
              }).join("") + "</span></div>";
        }).join("");
        return '<div class="topic-group"><h3>' + esc(g.heading) + "</h3>" + rows + "</div>";
      }).join("") + "</div>";

    var resourcesHtml = '<div class="panel"><h2>Revision resources</h2><p class="panel-note">From the guide’s “Revision Resource Links” for this subject. Shared-drive / Teams items need your usual login.</p><ul class="resource-links">' +
      s.resources.map(function (r) {
        return r.url ? '<li><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.label) + "</a></li>"
                     : "<li><span>" + esc(r.label) + "</span></li>";
      }).join("") + "</ul></div>";

    function grouped(list, cls) {
      var items = (list || []).filter(function (g) { return g.items && g.items.length; });
      if (!items.length) return '<p class="empty-note">The guide gives no separate list here — see Tips.</p>';
      return items.map(function (g) {
        return '<div class="' + cls + '">' + (g.heading ? "<h3>" + esc(g.heading) + "</h3>" : "") + listHtml(g.items) + "</div>";
      }).join("");
    }
    var tipsHtml = '<div class="panel"><h2>Revision tips</h2>' + grouped(s.tips, "tip-group") + "</div>";
    var mistakesHtml = '<div class="panel mistakes"><h2>Common mistakes to watch out for</h2>' + grouped(s.mistakes, "mistake-group") + "</div>";

    $("subjectDetail").innerHTML = '<div class="detail-stack">' + examsHtml + topicsHtml + resourcesHtml + tipsHtml + mistakesHtml + "</div>";

    $("subjectDetail").querySelectorAll("[data-done]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var k = cb.getAttribute("data-done");
        if (cb.checked) state.done[k] = true; else delete state.done[k];
        save();
        var row = cb.closest(".topic-row"); if (row) row.classList.toggle("done", cb.checked);
        refreshSubjectChip(s);
      });
    });
    $("subjectDetail").querySelectorAll("[data-rag]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-key"), f = b.getAttribute("data-rag");
        if (state.rag[k] === f) delete state.rag[k]; else state.rag[k] = f;
        save();
        b.closest(".rag-btns").querySelectorAll("button").forEach(function (x) {
          x.setAttribute("aria-pressed", state.rag[k] === x.getAttribute("data-rag") ? "true" : "false");
        });
        refreshSubjectChip(s);
      });
    });
    document.title = s.name + " — U5 Mocks Revision";
  }
  function refreshSubjectChip(subject) {
    var chip = $("subjectProgressChip");
    if (!chip) return;
    var p = subjectProgress(subject);
    var pct = p.total ? Math.round(p.done / p.total * 100) : 0;
    chip.textContent = p.done + "/" + p.total + " topics · " + pct + "%";
  }

  /* ---------- Wire up (per page, guarded) ---------- */
  initNav();
  initTheme();
  populateSelects();
  renderHero();
  renderCountdown();
  renderTimetable("");
  renderSubjects("");
  renderSuggestion();
  renderPlan();
  renderExamDay();
  renderStrategies();
  renderContacts();
  renderSubjectPage();

  var ttFilter = $("ttFilter");
  if (ttFilter) ttFilter.addEventListener("change", function () { renderTimetable(this.value); });
  var search = $("subjectSearch");
  if (search) search.addEventListener("input", function () { renderSubjects(this.value); });
  var suggestBtn = $("suggestBtn");
  if (suggestBtn) suggestBtn.addEventListener("click", renderSuggestion);
  var clearBtn = $("clearPlanBtn");
  if (clearBtn) clearBtn.addEventListener("click", function () { state.plan = []; save(); renderPlan(); });
  var printBtn = $("printBtn");
  if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
})();
