/* U5 Mocks Revision app — multi-page site.
   Pages: index.html, timetable.html, subjects.html, subject.html,
   planner.html, exam-day.html, strategies.html, contacts.html.
   Each page loads data.js + this file; functions below only run when
   their target elements exist on the page. */
(function () {
  "use strict";
  var DATA = window.REVISION_DATA;
  var LS_KEY = "u5-revision-v1";
  var state = { done: {}, rag: {}, revisit: {}, plan: [] };
  try { var saved = JSON.parse(localStorage.getItem(LS_KEY) || "{}"); if (saved && typeof saved === "object") state = Object.assign(state, saved); } catch (e) {}
  if (!state.revisit || typeof state.revisit !== "object") state.revisit = {};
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
    var total = flatTopics(subject).length, done = 0, revisit = 0, rag = { R: 0, A: 0, G: 0 };
    for (var i = 0; i < total; i++) {
      var k = topicKey(subject.id, i);
      if (state.done[k]) done++;
      if (state.done[k] && state.revisit[k]) revisit++;
      if (state.rag[k]) rag[state.rag[k]]++;
    }
    return { total: total, done: done, revisit: revisit, rag: rag };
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
    var all = allExams();
    var exams = all.filter(function (e) { return !filterId || e.subjectId === filterId; });
    var countEl = $("ttCount");
    if (countEl) countEl.textContent = "Showing " + exams.length + " of " + all.length + " exams · 6–18 Jan 2027";
    if (!exams.length) { wrap.innerHTML = '<p class="empty-note">No exams for this filter.</p>'; return; }
    var now = new Date();
    var lastDate = null;
    var rows = exams.map(function (e) {
      var isFirstOfDay = e.date !== lastDate;
      lastDate = e.date;
      var parts = e.dateLabel.split(" "); // "Wed 6 Jan 2027"
      var shortDate = parts[1] + " " + parts[2];
      var d = daysUntilExam(e);
      var chipText = examDateTime(e) < now ? "done" : d === 0 ? "today" : d === 1 ? "tomorrow" : "in " + d + "d";
      var dateCell = isFirstOfDay
        ? "<strong>" + esc(shortDate) + "</strong><span>" + esc(e.weekday) + ' · <span class="tt-chip' + (examDateTime(e) < now ? " done-chip" : "") + '">' + esc(chipText) + "</span></span>"
        : '<span class="tt-date-cont" aria-hidden="true">–</span><span class="sr-only">' + esc(shortDate) + ", " + esc(e.weekday) + "</span>";
      return '<tr' + (isFirstOfDay ? ' class="is-day-start' + (examDateTime(e) < now ? " past" : "") + '"' : (examDateTime(e) < now ? ' class="past"' : "")) + ">" +
        '<td class="tt-date">' + dateCell + "</td>" +
        '<td class="tt-time">' + esc(e.time) + "</td>" +
        '<td><a class="tt-exam" href="' + subjectUrl(e.subjectId) + '" aria-label="' + esc(e.subjectName + " " + e.paper) + '"><span class="dot" style="--sc:' + esc(e.color) + '" aria-hidden="true"></span><strong>' + esc(e.subjectName) + "</strong> <span>" + esc(e.paper) + " · " + esc(e.durationLabel) + "</span></a></td>" +
        '<td class="tt-len">' + fmtDuration(e.durationMins) + "</td>" +
        '<td class="tt-venue">' + esc(e.room) + "</td></tr>";
    }).join("");
    wrap.innerHTML = '<div class="tt-wrap"><table class="tt-table"><thead><tr><th scope="col">Date</th><th scope="col">Time</th><th scope="col">Exam</th><th scope="col">Length</th><th scope="col">Venue</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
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
        '<div class="meta-row"><span>' + p.done + "/" + p.total + " topics · " + pct + '%' + (p.revisit ? ' · <span class="revisit-summary">↺ ' + p.revisit + ' to revisit</span>' : '') + '</span>' +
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
      var order = ["REVISIT", "R", "A", null, "G"];
      for (var oi = 0; oi < order.length; oi++) {
        for (var i = 0; i < topics.length; i++) {
          var k = topicKey(s.id, i);
          if (order[oi] === "REVISIT") {
            if (state.done[k] && state.revisit[k]) return { subject: s, topic: topics[i], index: i, revisit: true, exam: s.exams.slice().sort(function (x, y) { return (x.date + x.time).localeCompare(y.date + y.time); }).find(function (e) { return examDateTime(e) >= new Date(); }) || s.exams[0] };
            continue;
          }
          if (state.done[k]) continue;
          var flag = state.rag[k] || null;
          if (flag === order[oi]) return { subject: s, topic: topics[i], index: i, revisit: false, exam: s.exams.slice().sort(function (x, y) { return (x.date + x.time).localeCompare(y.date + y.time); }).find(function (e) { return examDateTime(e) >= new Date(); }) || s.exams[0] };
        }
      }
    }
    return null;
  }
  var currentSuggestion = null;
  function renderSuggestion() {
    var box = $("suggestionBox");
    if (!box) return;
    var sid = $("planSubject") ? $("planSubject").value || "" : "";
    var sug = pickSuggestion(sid);
    currentSuggestion = sug;
    if (!sug) {
      box.innerHTML = "<h3>All topics ticked off 🎉</h3><p>Every checklist item in scope is done and nothing is marked to revisit. Mark finished topics with <strong>↺ Revisit</strong> on a subject page if they still feel shaky, do timed past papers, or reset flags if your confidence changed.</p>";
      if (typeof updateTimerTopicPreview === "function") updateTimerTopicPreview();
      return;
    }
    var flag = state.rag[topicKey(sug.subject.id, sug.index)];
    var flagLabel = sug.revisit ? "↺ Marked to revisit — covered once already, so test it from memory first, then fill the gaps." : flag === "R" ? "Red — Danger Zone: spend your 80% here." : flag === "A" ? "Amber — almost there." : flag === "G" ? "Green — quick confidence check." : "Not flagged yet — flag it R/A/G on the subject page after this block.";
    box.innerHTML =
      "<p class=\"eyebrow\" style=\"color:var(--amber-d)\">" + (sug.revisit ? "↺ Marked to revisit" : "Suggested block") + "</p>" +
      "<h3>" + esc(sug.topic) + "</h3>" +
      "<p><strong>" + esc(sug.subject.name) + "</strong> · exam " + esc(sug.exam.dateLabel) + " " + esc(sug.exam.time) + " (" + esc(sug.exam.paper) + ") · " + flagLabel + "</p>" +
      "<p>Work through it for one focus block (20 min by default), then take the break. Test yourself from memory before re-reading (blurting), then check — then press Start on the timer below.</p>" +
      '<button class="btn btn-primary" id="startSuggestBtn" type="button">▶ Start timer for this block</button> ' +
      '<button class="btn btn-ghost-dark" id="addBlockBtn" type="button">Add to today\u2019s plan</button> ' +
      '<a class="btn btn-ghost-dark" href="' + subjectUrl(sug.subject.id) + '">Open subject page</a>';
    var startBtn = $("startSuggestBtn");
    if (startBtn) startBtn.addEventListener("click", function () { startTimerForSuggestion(sug); });
    var btn = $("addBlockBtn");
    if (btn) btn.addEventListener("click", function () {
      state.plan.push({ subjectId: sug.subject.id, topic: sug.topic, at: new Date().toISOString() });
      save(); renderPlan();
    });
    if (typeof updateTimerTopicPreview === "function") updateTimerTopicPreview();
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

  /* ---------- Focus timer (planner page): work / break cycles ---------- */
  var TIMER_KEY = "u5-timer-v1";
  var timer = { phase: "work", running: false, started: false, totalSecs: 20 * 60, remainingSecs: 20 * 60, endAt: 0, workMins: 20, breakMins: 5, cycles: 0, topic: "" };
  var timerInt = null, audioCtx = null, originalTitle = null;
  function fmtClock(secs) {
    secs = Math.max(0, Math.round(secs));
    var h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return h > 0 ? h + ":" + pad(m) + ":" + pad(s) : m + ":" + pad(s);
  }
  function clampMins(v, min, max, fb) { var n = parseInt(v, 10); if (isNaN(n)) return fb; return Math.min(max, Math.max(min, n)); }
  function readDurations() {
    var wEl = $("timerWorkMin"), bEl = $("timerBreakMin");
    var w = clampMins(wEl ? wEl.value : timer.workMins, 1, 240, 20);
    var b = clampMins(bEl ? bEl.value : timer.breakMins, 0, 60, 5);
    if (wEl) wEl.value = w;
    if (bEl) bEl.value = b;
    return { work: w, brk: b };
  }
  function saveTimer() {
    try { localStorage.setItem(TIMER_KEY, JSON.stringify({ phase: timer.phase, totalSecs: timer.totalSecs, remainingSecs: timer.remainingSecs, endAt: timer.running ? timer.endAt : 0, started: timer.started, workMins: timer.workMins, breakMins: timer.breakMins, cycles: timer.cycles, topic: timer.topic })); } catch (e) {}
  }
  function loadTimer() {
    try {
      var s = JSON.parse(localStorage.getItem(TIMER_KEY) || "null");
      if (!s || typeof s !== "object") return null;
      if (s.phase === "work" || s.phase === "break") timer.phase = s.phase;
      if (s.totalSecs > 0) timer.totalSecs = s.totalSecs;
      if (s.remainingSecs >= 0) timer.remainingSecs = s.remainingSecs;
      if (s.endAt) timer.endAt = s.endAt;
      if (s.started) timer.started = true;
      if (s.workMins) timer.workMins = s.workMins;
      if (s.breakMins >= 0) timer.breakMins = s.breakMins;
      if (s.cycles >= 0) timer.cycles = s.cycles;
      if (s.topic) timer.topic = s.topic;
      return s;
    } catch (e) { return null; }
  }
  function setTimerStatus(msg) { var el = $("timerStatus"); if (el) el.textContent = msg; }
  function ensureAudio() {
    try {
      if (!audioCtx) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) {}
  }
  function beep() {
    var box = $("timerSound");
    if (box && !box.checked) return;
    try {
      ensureAudio();
      if (!audioCtx) return;
      var t0 = audioCtx.currentTime;
      [0, 0.22].forEach(function (off) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sine"; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, t0 + off);
        g.gain.exponentialRampToValueAtTime(0.18, t0 + off + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.18);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t0 + off); o.stop(t0 + off + 0.2);
      });
    } catch (e) {}
  }
  function stopTimerInterval() { if (timerInt) { clearInterval(timerInt); timerInt = null; } }
  function startTimerInterval() { stopTimerInterval(); timerInt = setInterval(tickTimer, 200); }
  function renderTimer() {
    var disp = $("timerDisplay");
    if (!disp) return;
    var rem = Math.max(0, Math.ceil(timer.remainingSecs));
    disp.textContent = fmtClock(rem);
    disp.setAttribute("aria-label", fmtClock(rem) + " remaining");
    var card = $("timerCard");
    if (card) card.setAttribute("data-phase", timer.phase);
    var label = $("timerPhaseLabel");
    if (label) label.textContent = timer.phase === "work" ? "Work block" : "Break — recharge";
    var bar = $("timerBar"), wrap = $("timerBarWrap");
    var fracRemain = (timer.running && timer.endAt) ? Math.max(0, (timer.endAt - Date.now()) / 1000) : rem;
    var pct = timer.totalSecs > 0 ? Math.round((1 - fracRemain / timer.totalSecs) * 100) : 0;
    pct = Math.min(100, Math.max(0, pct));
    if (bar) bar.style.width = pct + "%";
    if (wrap) wrap.setAttribute("aria-valuenow", pct);
    var elapsedEl = $("timerElapsed");
    if (elapsedEl) {
      var elapsedSecs = Math.max(0, Math.floor(timer.totalSecs - fracRemain));
      elapsedEl.textContent = "Elapsed " + fmtClock(elapsedSecs) + " of " + fmtClock(timer.totalSecs) + " · " + fmtClock(rem) + " left";
    }
    var cyc = $("timerCycles");
    if (cyc) cyc.textContent = timer.cycles;
    var topicEl = $("timerTopicLabel");
    if (topicEl) {
      if (timer.topic) topicEl.textContent = (timer.phase === "work" ? "Block: " : "Break after: ") + timer.topic;
      else if (currentSuggestion) topicEl.textContent = "Up next: " + currentSuggestion.topic + " — " + currentSuggestion.subject.name + ". Press Start.";
      else topicEl.textContent = "Suggest a block above, then press Start.";
    }
    var startBtn = $("timerStartBtn"), pauseBtn = $("timerPauseBtn");
    if (startBtn) {
      startBtn.disabled = timer.running;
      startBtn.textContent = timer.running ? "Running…" : (timer.started ? "▶ Resume" : "▶ Start");
    }
    if (pauseBtn) pauseBtn.disabled = !timer.running;
    document.querySelectorAll(".timer-preset, .timer-custom input, #timerApplyBtn").forEach(function (el) { el.disabled = timer.running; });
    if (timer.running && originalTitle) document.title = "(" + fmtClock(rem) + ") " + (timer.phase === "work" ? "Work" : "Break") + " — U5 Mocks Revision";
    else if (originalTitle) document.title = originalTitle;
  }
  function updateTimerTopicPreview() { if ($("timerDisplay") && !timer.topic) renderTimer(); }
  function tickTimer() {
    var rem = Math.ceil((timer.endAt - Date.now()) / 1000);
    if (rem <= 0) { timer.remainingSecs = 0; phaseComplete(false); return; }
    timer.remainingSecs = rem;
    renderTimer();
  }
  function phaseComplete(skipped) {
    var was = timer.phase;
    stopTimerInterval();
    timer.running = false; timer.endAt = 0;
    beep();
    if (was === "work") {
      timer.cycles++;
      if (timer.breakMins > 0) {
        timer.phase = "break";
        timer.totalSecs = timer.breakMins * 60;
        timer.remainingSecs = timer.totalSecs;
        timer.endAt = Date.now() + timer.remainingSecs * 1000;
        timer.running = true; timer.started = true;
        startTimerInterval();
        setTimerStatus(skipped ? "⏭ Work block skipped — break started (" + timer.breakMins + " min). Stretch, water, look away from the screen."
          : "✅ Work block done" + (timer.topic ? " — " + timer.topic : "") + ". Break started (" + timer.breakMins + " min): stretch, water, look away from the screen.");
      } else {
        timer.phase = "work";
        timer.totalSecs = timer.workMins * 60;
        timer.remainingSecs = timer.totalSecs;
        timer.topic = ""; timer.started = false;
        setTimerStatus("✅ Work block done. Break length is 0 min — suggest your next block above, then press Start.");
      }
    } else {
      timer.phase = "work";
      timer.totalSecs = timer.workMins * 60;
      timer.remainingSecs = timer.totalSecs;
      timer.topic = ""; timer.started = false;
      setTimerStatus(skipped ? "⏭ Break skipped — press Start to begin the next work block."
        : "⏰ Break over — press Start to begin the next work block (suggest one above if you need a new topic).");
    }
    saveTimer();
    renderTimer();
  }
  function startTimer() {
    if (timer.running) return;
    ensureAudio();
    if (!timer.topic && timer.phase === "work" && currentSuggestion) {
      timer.topic = currentSuggestion.topic + " (" + currentSuggestion.subject.name + ")";
    }
    timer.endAt = Date.now() + Math.max(1, Math.ceil(timer.remainingSecs)) * 1000;
    timer.running = true; timer.started = true;
    startTimerInterval();
    saveTimer();
    renderTimer();
    setTimerStatus(timer.phase === "work"
      ? (timer.remainingSecs < timer.totalSecs ? "Resumed — keep going." : "Focusing" + (timer.topic ? ": " + timer.topic : "") + ". Test yourself from memory, then check.")
      : "Break running — recharge, then press Start for the next block when you're ready.");
  }
  function pauseTimer() {
    if (!timer.running) return;
    timer.remainingSecs = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
    timer.running = false; timer.endAt = 0;
    stopTimerInterval();
    saveTimer();
    renderTimer();
    setTimerStatus("Paused at " + fmtClock(timer.remainingSecs) + " — press Resume to continue.");
  }
  function skipTimer() {
    if (!timer.running && !timer.started) {
      // Idle at full length: just flip to the other phase, ready to start.
      timer.phase = timer.phase === "work" ? "break" : "work";
      timer.started = false;
      if (timer.phase === "work") timer.topic = "";
      timer.totalSecs = (timer.phase === "work" ? timer.workMins : timer.breakMins) * 60;
      timer.remainingSecs = timer.totalSecs;
      saveTimer(); renderTimer();
      setTimerStatus("Skipped to " + (timer.phase === "work" ? "work" : "break") + " — press Start when ready.");
      return;
    }
    phaseComplete(true);
  }
  function resetTimer() {
    stopTimerInterval();
    var d = readDurations();
    timer.workMins = d.work; timer.breakMins = d.brk;
    timer.phase = "work"; timer.running = false; timer.endAt = 0;
    timer.totalSecs = timer.workMins * 60; timer.remainingSecs = timer.totalSecs;
    timer.cycles = 0; timer.topic = ""; timer.started = false;
    saveTimer(); renderTimer();
    setTimerStatus("Reset — ready. Suggest a block above, then press Start (" + timer.workMins + " min work / " + timer.breakMins + " min break).");
  }
  function applyDurations() {
    if (timer.running) return;
    var d = readDurations();
    timer.workMins = d.work; timer.breakMins = d.brk;
    timer.phase = "work";
    timer.totalSecs = timer.workMins * 60;
    timer.remainingSecs = timer.totalSecs;
    timer.topic = ""; timer.started = false;
    saveTimer(); renderTimer();
    setTimerStatus("Timer set to " + timer.workMins + " min work / " + timer.breakMins + " min break. Press Start when ready.");
  }
  function startTimerForSuggestion(sug) {
    if (!$("timerDisplay") || !sug) return;
    // Bind a fresh work block to this suggestion (keeps the cycle count).
    stopTimerInterval();
    var d = readDurations();
    timer.workMins = d.work; timer.breakMins = d.brk;
    timer.phase = "work"; timer.running = false; timer.endAt = 0; timer.started = false;
    timer.totalSecs = timer.workMins * 60; timer.remainingSecs = timer.totalSecs;
    timer.topic = sug.topic + " (" + sug.subject.name + ")";
    startTimer();
    var card = $("timerCard");
    if (card && card.scrollIntoView) { try { card.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {} }
  }
  function initTimer() {
    if (!$("timerDisplay")) return;
    originalTitle = document.title;
    var saved = loadTimer();
    var wEl = $("timerWorkMin"), bEl = $("timerBreakMin");
    if (wEl) wEl.value = timer.workMins;
    if (bEl) bEl.value = timer.breakMins;
    if (saved && saved.endAt) {
      var rem = Math.ceil((saved.endAt - Date.now()) / 1000);
      if (rem > 0) {
        timer.remainingSecs = rem; timer.totalSecs = saved.totalSecs || timer.totalSecs;
        timer.running = true; timer.endAt = saved.endAt; timer.started = true;
        startTimerInterval();
        setTimerStatus("Welcome back — your timer resumed where it left off.");
      } else {
        var was = timer.phase;
        if (was === "work") timer.cycles++;
        timer.phase = was === "work" ? "break" : "work";
        if (timer.phase === "work") timer.topic = "";
        timer.totalSecs = (timer.phase === "work" ? timer.workMins : timer.breakMins) * 60;
        timer.remainingSecs = timer.totalSecs;
        timer.running = false; timer.endAt = 0; timer.started = false;
        setTimerStatus("A " + (was === "work" ? "work block" : "break") + " finished while you were away — " + (timer.phase === "break" ? "your break is ready to start." : "press Start for the next work block."));
      }
    }
    // Mark the preset matching the loaded durations, if any.
    document.querySelectorAll(".timer-preset").forEach(function (btn) {
      if (Number(btn.getAttribute("data-work")) === timer.workMins && Number(btn.getAttribute("data-break")) === timer.breakMins) btn.classList.add("active");
      btn.addEventListener("click", function () {
        if (timer.running) return;
        if (wEl) wEl.value = btn.getAttribute("data-work");
        if (bEl) bEl.value = btn.getAttribute("data-break");
        document.querySelectorAll(".timer-preset").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        applyDurations();
      });
    });
    var applyBtn = $("timerApplyBtn");
    if (applyBtn) applyBtn.addEventListener("click", function () {
      document.querySelectorAll(".timer-preset").forEach(function (b) { b.classList.remove("active"); });
      applyDurations();
    });
    var startBtn = $("timerStartBtn"), pauseBtn = $("timerPauseBtn"), skipBtn = $("timerSkipBtn"), resetBtn = $("timerResetBtn");
    if (startBtn) startBtn.addEventListener("click", startTimer);
    if (pauseBtn) pauseBtn.addEventListener("click", pauseTimer);
    if (skipBtn) skipBtn.addEventListener("click", skipTimer);
    if (resetBtn) resetBtn.addEventListener("click", resetTimer);
    document.addEventListener("visibilitychange", function () { if (timer.running && document.visibilityState === "visible") tickTimer(); });
    saveTimer();
    renderTimer();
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
      }).join("") + '<span class="badge" id="subjectProgressChip">' + p.done + "/" + p.total + " topics · " + pct + "%" + (p.revisit ? " · ↺ " + p.revisit + " to revisit" : "") + "</span></div></div>";

    var examsHtml = '<div class="panel"><h2>Exams</h2><p class="panel-note">' + esc(s.board) + "</p>" +
      (s.paperNotes.length ? "<ul>" + s.paperNotes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" : "") +
      '<div class="mini-exam">' + s.exams.map(function (e) {
        var d = daysUntilExam(e);
        var when = examDateTime(e) < new Date() ? "done" : d === 0 ? "today" : d === 1 ? "tomorrow" : "in " + d + " days";
        return "<div><strong>" + esc(e.paper) + "</strong><span>" + esc(e.dateLabel) + " · " + esc(e.time) + " · " + esc(when) + "</span><span>" + esc(e.durationLabel) + "</span><span>" + esc(e.room) + "</span></div>";
      }).join("") + "</div></div>";

    var idx = 0;
    var topicsHtml = '<div class="panel"><h2>Topic checklist</h2><p class="panel-note">Tick when you can answer from memory. Flag <strong>R</strong> = Danger Zone, <strong>A</strong> = almost there, <strong>G</strong> = can do — tap again to clear. Finished a topic but it still feels shaky? Tap <strong>↺ Revisit</strong> to mark it — it stays ticked off, and marked topics come back into your planner rotation. Tap it again once you’ve revisited it to clear the mark. Saved on this device.</p>' +
      s.topicGroups.map(function (g) {
        var rows = g.items.map(function (t) {
          var myIdx = idx++; var k = topicKey(s.id, myIdx);
          var done = !!state.done[k], flag = state.rag[k] || "", needsRevisit = !!(done && state.revisit[k]);
          return '<div class="topic-row' + (done ? " done" : "") + (needsRevisit ? " needs-revisit" : "") + '" data-row="' + k + '">' +
            '<input type="checkbox" id="cb-' + esc(k.replace(":", "-")) + '" data-done="' + esc(k) + '"' + (done ? " checked" : "") + ' aria-label="Mark done: ' + esc(t) + '">' +
            '<label for="cb-' + esc(k.replace(":", "-")) + '">' + esc(t) + "</label>" +
            '<button type="button" class="revisit-btn' + (needsRevisit ? " marked" : "") + '" data-revisit="' + esc(k) + '" aria-pressed="' + needsRevisit + '" title="' + (needsRevisit ? "Marked: needs revisiting — tap to clear the mark (topic stays ticked off)" : "Mark this finished topic as needing a revisit (it stays ticked off)") + '" aria-label="' + (needsRevisit ? "Clear revisit mark: " : "Mark for revisit: ") + esc(t) + '">' + (needsRevisit ? "\u21BA To revisit \u2713" : "\u21BA Revisit") + '</button>' +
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

    $("subjectDetail").querySelectorAll(".topic-row").forEach(function (row) {
      row.addEventListener("click", function (ev) {
        if (ev.target.closest("button, input, label, a")) return;
        var cb = row.querySelector("[data-done]");
        if (!cb) return;
        cb.checked = !cb.checked;
        cb.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
    $("subjectDetail").querySelectorAll("[data-done]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var k = cb.getAttribute("data-done");
        if (cb.checked) state.done[k] = true; else { delete state.done[k]; delete state.revisit[k]; }
        save();
        var row = cb.closest(".topic-row");
        if (row) {
          row.classList.toggle("done", cb.checked);
          if (!cb.checked) {
            row.classList.remove("needs-revisit");
            var rb = row.querySelector("[data-revisit]");
            if (rb) {
              var lbl = row.querySelector("label");
              rb.classList.remove("marked");
              rb.setAttribute("aria-pressed", "false");
              rb.textContent = "\u21BA Revisit";
              rb.title = "Mark this finished topic as needing a revisit (it stays ticked off)";
              rb.setAttribute("aria-label", "Mark for revisit: " + (lbl ? lbl.textContent : ""));
            }
          }
        }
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
    $("subjectDetail").querySelectorAll("[data-revisit]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var k = btn.getAttribute("data-revisit");
        var row = btn.closest(".topic-row");
        // A revisit mark only makes sense on a topic you've already covered:
        // it flags the topic for another pass without un-ticking it.
        if (!state.done[k]) return;
        if (state.revisit[k]) delete state.revisit[k]; else state.revisit[k] = true;
        save();
        var marked = !!state.revisit[k];
        if (row) row.classList.toggle("needs-revisit", marked);
        btn.classList.toggle("marked", marked);
        btn.setAttribute("aria-pressed", marked ? "true" : "false");
        btn.textContent = marked ? "\u21BA To revisit \u2713" : "\u21BA Revisit";
        btn.title = marked ? "Marked: needs revisiting — tap to clear the mark (topic stays ticked off)" : "Mark this finished topic as needing a revisit (it stays ticked off)";
        var lbl = row ? row.querySelector("label") : null;
        btn.setAttribute("aria-label", (marked ? "Clear revisit mark: " : "Mark for revisit: ") + (lbl ? lbl.textContent : ""));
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
    chip.textContent = p.done + "/" + p.total + " topics · " + pct + "%" + (p.revisit ? " · ↺ " + p.revisit + " to revisit" : "");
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
  initTimer();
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
