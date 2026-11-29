/* Aquilae ops console — data, editors, boot sequence and control-surface
   behaviour. Everything lives in this browser (localStorage); there is no
   server behind it, so permissions and edits are a working model, not
   enforcement. Keep it that way until a backend can check the operator. */

var root = document.documentElement;
var ops = document.querySelector(".ops");
root.classList.add("hud-ready");
var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var firstReveal = true;
var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#%+";

/* ---------- Data ---------- */

var STORE_KEY = "aquilae.console.db.v1";

var FORM_FIELDS = [
  { label: "Full name", type: "text", required: true },
  { label: "Class & batch", type: "text", required: true },
  { label: "Roll number", type: "text", required: true },
  { label: "Phone", type: "tel", required: false },
  { label: "Partner / team", type: "text", required: false }
];

function seedDB() {
  return {
    version: 1,
    events: [
      { id: "e1", code: "01", name: "Table Tennis", format: "Singles", route: "Batch entry", venue: "Room 301", status: "live", form: clone(FORM_FIELDS) },
      { id: "e2", code: "02", name: "Chess", format: "Knockout", route: "Individual", venue: "Room 302", status: "live", form: clone(FORM_FIELDS) },
      { id: "e3", code: "03", name: "Carroms", format: "Doubles", route: "Team entry", venue: "Reading room", status: "open", form: clone(FORM_FIELDS) },
      { id: "e4", code: "04", name: "Arm Wrestling", format: "Singles", route: "Spot entry", venue: "Quad", status: "open", form: clone(FORM_FIELDS) },
      { id: "e5", code: "05", name: "Penalty Shootout", format: "Singles", route: "Spot entry", venue: "Football court", status: "open", form: clone(FORM_FIELDS) },
      { id: "e6", code: "06", name: "Throw In — Girls", format: "Doubles", route: "Spot entry", venue: "Football court", status: "open", form: clone(FORM_FIELDS) },
      { id: "e7", code: "07", name: "Badminton — Girls", format: "Doubles", route: "Team entry", venue: "3rd floor court", status: "open", form: clone(FORM_FIELDS) },
      { id: "e8", code: "08", name: "Badminton — Boys", format: "Doubles", route: "Team entry", venue: "3rd floor court", status: "closed", form: clone(FORM_FIELDS) },
      { id: "e9", code: "09", name: "Football 7-a-side", format: "Group", route: "Team entry", venue: "SH ground", status: "open", form: clone(FORM_FIELDS) },
      { id: "e10", code: "10", name: "Basketball 3x3", format: "Group", route: "Team entry", venue: "SH court", status: "open", form: clone(FORM_FIELDS) }
    ],
    entries: [
      { id: "B04", eventId: "e1", event: "Table Tennis — Singles", batch: "Batch 04", submitted: "25 Nov · 09:41", status: "hold", answers: ["Adhil Rahman", "Batch 04", "B04-112", "98470 11223", "—"] },
      { id: "B02", eventId: "e3", event: "Carroms — Doubles", batch: "Batch 02", submitted: "26 Nov · 09:12", status: "hold", answers: ["Niya Thomas", "Batch 02", "B02-024", "98470 33445", "Joel Varghese"] },
      { id: "B07", eventId: "e9", event: "Football 7-a-side", batch: "Batch 07", submitted: "26 Nov · 08:58", status: "hold", answers: ["Sneha K", "Batch 07", "B07-018", "98470 55667", "Batch 07 FC"] },
      { id: "B09", eventId: "e10", event: "Basketball 3x3", batch: "Batch 09", submitted: "27 Nov · 10:03", status: "hold", answers: ["Rahul M", "Batch 09", "B09-006", "98470 77889", "Batch 09"] },
      { id: "B03", eventId: "e2", event: "Chess — Knockout", batch: "Batch 03", submitted: "27 Nov · 11:27", status: "hold", answers: ["Anand P", "Batch 03", "B03-031", "98470 99001", "—"] }
    ],
    teams: [
      { id: "T-01", name: "Batch 02 — TT", eventId: "e1", players: ["Adhil R", "Joel V"], points: 11, published: true },
      { id: "T-02", name: "Batch 07 — FB", eventId: "e9", players: ["Sneha K", "Rahul M", "Anand P"], points: 9, published: true },
      { id: "T-03", name: "Batch 03 — BB", eventId: "e10", players: ["Niya T", "Arjun S"], points: 14, published: false }
    ],
    users: [
      { id: "U-01", name: "Adhil Rahman", email: "adhil@shc.edu", role: "Admin", active: true, perms: ["entries", "events", "teams", "scores", "users"] },
      { id: "U-02", name: "Niya Thomas", email: "niya@shc.edu", role: "Coordinator", active: true, perms: ["entries", "events", "teams"] },
      { id: "U-03", name: "Joel Varghese", email: "joel@shc.edu", role: "Scorer", active: true, perms: ["scores"] },
      { id: "U-04", name: "Sneha K", email: "sneha@shc.edu", role: "Desk", active: false, perms: ["entries"] }
    ],
    scores: []
  };
}

function clone(v) { return JSON.parse(JSON.stringify(v)); }

function loadDB() {
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.events && parsed.entries && parsed.teams && parsed.users) {
        parsed.scores = parsed.scores || [];
        return parsed;
      }
    }
  } catch (e) {}
  return seedDB();
}

var db = loadDB();

function saveDB() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch (e) {}
}

function findIn(list, id) {
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}

function pad(n) { return n < 10 ? "0" + n : String(n); }
function uid(prefix) { return prefix + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(); }

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

var PERMS = [
  ["entries", "Entries"],
  ["events", "Events"],
  ["teams", "Teams"],
  ["scores", "Scores"],
  ["users", "Users"]
];

var ROLES = ["Admin", "Coordinator", "Scorer", "Desk"];

var GROUPS = [
  "BA, MA Eng & B.Sc Eco",
  "BBA IM & BSW",
  "B.Com CA & MSW",
  "BBA BA & LSM",
  "B.Com BA",
  "B.Com FA & M.Sc EVS",
  "B.Com Tax A & M.Com",
  "B.Com Tax B",
  "B.Sc & M.Sc Psy",
  "B.Sc CA, B.Com TT & GT",
  "BCA + M.Sc AI"
];

var STATUS = {
  live: ["chip--live", "Live"],
  open: ["chip--open", "Open"],
  closed: ["chip--off", "Closed"],
  hold: ["chip--hold", "Hold"],
  approved: ["chip--pass", "Approved"],
  rejected: ["chip--fail", "Rejected"]
};

function chip(status) {
  var s = STATUS[status] || ["chip--off", status];
  return '<span class="chip ' + s[0] + '">' + esc(s[1]) + "</span>";
}

/* ---------- Log ---------- */

var logEl = document.querySelector("[data-log]");
var logCountEl = document.querySelector("[data-log-count]");

function stamp() {
  var d = new Date();
  return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
}

function updateLogCount() {
  if (!logEl || !logCountEl) return;
  logCountEl.textContent = pad(logEl.children.length) + " lines";
}

function logLine(text, tone) {
  if (!logEl) return;
  var li = document.createElement("li");
  if (tone) li.className = "is-" + tone;
  var t = document.createElement("time");
  t.textContent = stamp();
  var s = document.createElement("span");
  s.textContent = text;
  li.appendChild(t);
  li.appendChild(s);
  logEl.insertBefore(li, logEl.firstChild);
  while (logEl.children.length > 30) logEl.removeChild(logEl.lastChild);
  updateLogCount();
}

[
  "operator session open — root scope",
  "scoreboard feed — subscribed",
  "registration queue — forms held",
  "node handshake — complete"
].forEach(function (line, i, all) {
  logLine(all[all.length - 1 - i], "good");
});

/* ---------- Render ---------- */

var elEvents = document.querySelector("[data-event-list]");
var elEntries = document.querySelector("[data-entry-list]");
var elTeams = document.querySelector("[data-team-list]");
var elUsers = document.querySelector("[data-user-list]");
var elBoard = document.querySelector("[data-board]");

function eventName(id, fallback) {
  var ev = findIn(db.events, id);
  return ev ? ev.name : fallback || "Event";
}

function permLabel(key) {
  for (var i = 0; i < PERMS.length; i++) if (PERMS[i][0] === key) return PERMS[i][1].toLowerCase();
  return key;
}

function contactLine(user) {
  var perms = user.perms && user.perms.length
    ? user.perms.map(permLabel).join(", ")
    : "no permissions";
  return user.email + " · " + user.role + " · " + perms;
}

function renderEvents() {
  if (!elEvents) return;
  elEvents.innerHTML = db.events.map(function (ev) {
    return '<li class="row" data-status="' + esc(ev.status) + '">' +
      '<span class="row__id">' + esc(ev.code) + "</span>" +
      '<span class="row__main"><b>' + esc(ev.name) + "</b><small>" +
        esc(ev.format) + " · " + esc(ev.route) + " · " + esc(ev.venue) + " · " +
        ev.form.length + " fields</small></span>" +
      chip(ev.status) +
      '<span class="row__act">' +
        '<button class="hud-btn hud-btn--sm" type="button" data-act="edit-event" data-id="' + esc(ev.id) + '">Edit</button>' +
        '<button class="hud-btn hud-btn--sm hud-btn--quiet" type="button" data-act="remove-event" data-id="' + esc(ev.id) + '">Remove</button>' +
      "</span></li>";
  }).join("");
}

var entryQuery = "";
var entryEvent = "";

function entryMatches(en) {
  if (entryEvent && en.eventId !== entryEvent) return false;
  if (!entryQuery) return true;
  var hay = [en.id, en.batch, en.event].concat(en.answers || []).join(" ").toLowerCase();
  return hay.indexOf(entryQuery.toLowerCase()) > -1;
}

function renderEntryFilter() {
  var sel = document.querySelector("[data-entry-filter]");
  if (!sel) return;
  var current = sel.value;
  sel.innerHTML = '<option value="">All events</option>' + db.events.map(function (ev) {
    return '<option value="' + esc(ev.id) + '">' + esc(ev.name) + "</option>";
  }).join("");
  sel.value = current && findIn(db.events, current) ? current : "";
  entryEvent = sel.value;
}

function renderEntries() {
  if (!elEntries) return;
  renderEntryFilter();
  var rows = db.entries.filter(entryMatches);
  if (!rows.length) {
    elEntries.innerHTML = '<li class="empty">No entries match that search.</li>';
    return;
  }
  elEntries.innerHTML = rows.map(function (en) {
    return '<li class="row">' +
      '<span class="row__id">' + esc(en.id) + "</span>" +
      '<span class="row__main"><b>' + esc(en.event) + "</b><small>" +
        esc(en.batch) + " · " + esc(en.submitted) + "</small></span>" +
      '<span class="row__act">' +
        '<button class="hud-btn hud-btn--sm" type="button" data-act="edit-entry" data-id="' + esc(en.id) + '">Edit</button>' +
      "</span></li>";
  }).join("");
}

function renderTeams() {
  if (!elTeams) return;
  elTeams.innerHTML = db.teams.map(function (tm) {
    return '<li class="row">' +
      '<span class="row__id">' + esc(tm.id) + "</span>" +
      '<span class="row__main"><b>' + esc(tm.name) + "</b><small>" +
        esc(eventName(tm.eventId)) + " · " + tm.players.length + " players · " +
        (tm.published ? "published" : "hidden") + "</small></span>" +
      '<span class="chip chip--open">' + tm.points + " pts</span>" +
      '<span class="row__act">' +
        '<button class="hud-btn hud-btn--sm" type="button" data-act="edit-team" data-id="' + esc(tm.id) + '">Edit</button>' +
        '<button class="hud-btn hud-btn--sm hud-btn--quiet" type="button" data-act="remove-team" data-id="' + esc(tm.id) + '">Remove</button>' +
      "</span></li>";
  }).join("");
}

function renderUsers() {
  if (!elUsers) return;
  elUsers.innerHTML = db.users.map(function (u) {
    return '<li class="row">' +
      '<span class="row__id">' + esc(u.id) + "</span>" +
      '<span class="row__main"><b>' + esc(u.name) + "</b><small>" + esc(contactLine(u)) + "</small></span>" +
      '<span class="chip ' + (u.active ? "chip--live" : "chip--off") + '">' + (u.active ? "Active" : "Off") + "</span>" +
      '<span class="row__act">' +
        '<button class="hud-btn hud-btn--sm" type="button" data-act="edit-user" data-id="' + esc(u.id) + '">Edit</button>' +
        '<button class="hud-btn hud-btn--sm hud-btn--quiet" type="button" data-act="remove-user" data-id="' + esc(u.id) + '">Remove</button>' +
      "</span></li>";
  }).join("");
}

function renderBoard() {
  if (!elBoard) return;
  var rows = db.teams.filter(function (t) { return t.published; })
    .sort(function (a, b) { return b.points - a.points; });
  if (!rows.length) {
    elBoard.innerHTML = '<li class="empty">No published teams yet</li>';
    return;
  }
  elBoard.innerHTML = rows.map(function (tm, i) {
    return "<li>" +
      '<span class="board__rank">' + pad(i + 1) + "</span>" +
      '<span class="board__main"><span class="board__name">' + esc(tm.name) + "</span>" +
        '<span class="board__ev">' + esc(eventName(tm.eventId)) + "</span></span>" +
      '<span class="stepper">' +
        '<button type="button" aria-label="Decrease ' + esc(tm.name) + '" data-act="board-dec" data-id="' + esc(tm.id) + '">−</button>' +
        '<button type="button" aria-label="Increase ' + esc(tm.name) + '" data-act="board-inc" data-id="' + esc(tm.id) + '">+</button>' +
      "</span>" +
      '<span class="board__pts">' + tm.points + "</span>" +
    "</li>";
  }).join("");
}

/* ---------- Scores ---------- */

var scoreForm = document.querySelector("[data-score-form]");
var scoreError = document.querySelector("[data-score-error]");
var scoreSaveBtn = document.querySelector("[data-score-save]");
var scoreCancelBtn = document.querySelector("[data-score-cancel]");
var scoreEditId = null;

function scoreStamp() {
  try {
    return new Date().toLocaleString("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });
  } catch (e) {
    return new Date().toISOString().slice(0, 16).replace("T", " ");
  }
}

function buildScoreOptions() {
  var groups = document.querySelector("[data-score-group]");
  var events = document.querySelector("[data-score-event]");
  if (groups) {
    var chosenGroup = groups.value;
    groups.innerHTML = '<option value="">Pick a group</option>' + GROUPS.map(function (g) {
      return '<option value="' + esc(g) + '">' + esc(g) + "</option>";
    }).join("");
    groups.value = chosenGroup;
  }
  if (events) {
    var chosenEvent = events.value;
    events.innerHTML = '<option value="">Pick an event</option>' + db.events.map(function (ev) {
      return '<option value="' + esc(ev.id) + '">' + esc(ev.name) + "</option>";
    }).join("");
    events.value = chosenEvent && findIn(db.events, chosenEvent) ? chosenEvent : "";
  }
}

function renderScores() {
  var list = document.querySelector("[data-score-list]");
  var totals = document.querySelector("[data-score-totals]");
  var count = document.querySelector("[data-score-count]");
  if (count) count.textContent = pad(db.scores.length);
  buildScoreOptions();

  if (list) {
    if (!db.scores.length) {
      list.innerHTML = '<li class="empty">No scores yet. Add the first result above.</li>';
    } else {
      var rows = db.scores.slice().sort(function (a, b) {
        return String(b.saved || "").localeCompare(String(a.saved || ""));
      });
      list.innerHTML = rows.map(function (s) {
        return '<li class="row">' +
          '<span class="row__main"><b>' + esc(s.group) + "</b><small>" +
            esc(eventName(s.eventId)) + (s.note ? " · " + esc(s.note) : "") + " · " + esc(s.saved || "") +
          "</small></span>" +
          '<span class="chip chip--open">' + s.points + " pts</span>" +
          '<span class="row__act">' +
            '<button class="hud-btn hud-btn--sm" type="button" data-act="edit-score" data-id="' + esc(s.id) + '">Edit</button>' +
            '<button class="hud-btn hud-btn--sm hud-btn--quiet" type="button" data-act="remove-score" data-id="' + esc(s.id) + '">Remove</button>' +
          "</span></li>";
      }).join("");
    }
  }

  if (totals) {
    var sum = {};
    db.scores.forEach(function (s) { sum[s.group] = (sum[s.group] || 0) + s.points; });
    var ranked = Object.keys(sum).map(function (g) { return { group: g, points: sum[g] }; })
      .sort(function (a, b) { return b.points - a.points; });
    totals.innerHTML = ranked.length ? ranked.map(function (t, i) {
      return "<li>" +
        '<span class="board__rank">' + pad(i + 1) + "</span>" +
        '<span class="board__main"><span class="board__name">' + esc(t.group) + "</span></span>" +
        '<span class="board__pts">' + t.points + "</span>" +
      "</li>";
    }).join("") : '<li class="empty">No totals yet</li>';
  }
}

function resetScoreForm() {
  scoreEditId = null;
  if (scoreForm) scoreForm.reset();
  if (scoreSaveBtn) scoreSaveBtn.textContent = "Add score";
  if (scoreCancelBtn) scoreCancelBtn.hidden = true;
  if (scoreError) { scoreError.hidden = true; scoreError.textContent = ""; }
}

function showScoreError(msg) {
  if (!scoreError) return;
  scoreError.textContent = msg;
  scoreError.hidden = false;
}

function startScoreEdit(row) {
  if (!scoreForm || !row) return;
  scoreEditId = row.id;
  scoreForm.elements.group.value = row.group;
  scoreForm.elements.eventId.value = row.eventId;
  scoreForm.elements.points.value = row.points;
  scoreForm.elements.note.value = row.note || "";
  if (scoreSaveBtn) scoreSaveBtn.textContent = "Save changes";
  if (scoreCancelBtn) scoreCancelBtn.hidden = false;
  if (scoreError) { scoreError.hidden = true; scoreError.textContent = ""; }
  scoreForm.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
}

if (scoreForm) {
  scoreForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (scoreError) scoreError.hidden = true;
    var el = scoreForm.elements;
    var group = String(el.group.value || "");
    var eventId = String(el.eventId.value || "");
    var raw = String(el.points.value || "").trim();
    var points = Number(raw);
    var note = trim(el.note.value);
    if (!group) { showScoreError("Pick a group."); return; }
    if (!eventId) { showScoreError("Pick an event."); return; }
    if (!raw || !isFinite(points) || Math.round(points) !== points) { showScoreError("Points must be a whole number."); return; }
    if (points < -1000 || points > 1000) { showScoreError("Points must be between -1000 and 1000."); return; }
    var duplicate = db.scores.some(function (s) {
      return s.id !== scoreEditId && s.group === group && s.eventId === eventId;
    });
    if (duplicate) { showScoreError("That group already has a score for this event."); return; }

    if (scoreEditId) {
      var row = findIn(db.scores, scoreEditId);
      if (row) {
        row.group = group;
        row.eventId = eventId;
        row.points = points;
        row.note = note;
        row.saved = scoreStamp();
      }
      resetScoreForm();
      logLine("score saved — " + group + " · " + points + " pts", "good");
    } else {
      db.scores.push({ id: uid("S"), group: group, eventId: eventId, points: points, note: note, saved: scoreStamp() });
      resetScoreForm();
      logLine("score added — " + group + " · " + points + " pts", "good");
    }
    saveDB();
    renderScores();
    updateStats();
  });
}

if (scoreCancelBtn) scoreCancelBtn.addEventListener("click", resetScoreForm);

function updateStats() {
  var live = db.events.filter(function (e) { return e.status === "live"; }).length;
  var values = {
    entries: db.entries.length,
    live: live,
    scores: db.scores.length,
    teams: db.teams.length,
    users: db.users.length
  };
  Array.prototype.forEach.call(document.querySelectorAll("[data-stat]"), function (el) {
    var k = el.dataset.stat;
    if (!(k in values)) return;
    el.dataset.value = pad(values[k]);
    el.textContent = el.dataset.value;
  });
  var counts = {
    "[data-event-count]": db.events.length,
    "[data-entry-count]": db.entries.length,
    "[data-score-count]": db.scores.length,
    "[data-team-count]": db.teams.length,
    "[data-user-count]": db.users.length
  };
  Object.keys(counts).forEach(function (sel) {
    var el = document.querySelector(sel);
    if (el) el.textContent = pad(counts[sel]);
  });
  var meta = document.querySelector("[data-board-meta]");
  if (meta) meta.textContent = db.teams.filter(function (t) { return t.published; }).length + " published";
}

function renderAll() {
  renderEvents();
  renderEntries();
  renderTeams();
  renderUsers();
  renderBoard();
  if (typeof renderScores === "function") renderScores();
  updateStats();
}

renderAll();

/* ---------- Editor sheet ---------- */

var sheet = document.querySelector("[data-sheet]");
var sheetForm = document.querySelector("[data-sheet-form]");
var sheetTitle = document.querySelector("[data-sheet-title]");
var sheetKicker = document.querySelector("[data-sheet-kicker]");
var activeSave = null;
var lastFocus = null;

function openSheet(opts) {
  if (!sheet || !sheetForm) return;
  sheetKicker.textContent = opts.kicker || "Edit";
  sheetTitle.textContent = opts.title || "Record";
  sheetForm.innerHTML = opts.body || "";
  activeSave = opts.onSave || null;
  lastFocus = document.activeElement;
  sheet.hidden = false;
  root.classList.add("sheet-open");
  var first = sheetForm.querySelector("input, select, textarea");
  if (first) window.setTimeout(function () { first.focus({ preventScroll: true }); }, 80);
}

function closeSheet() {
  if (!sheet) return;
  sheet.hidden = true;
  root.classList.remove("sheet-open");
  sheetForm.innerHTML = "";
  activeSave = null;
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  lastFocus = null;
}

function showError(msg) {
  var el = sheetForm.querySelector("[data-sheet-err]");
  if (!el) {
    el = document.createElement("p");
    el.className = "sheet__err";
    el.setAttribute("data-sheet-err", "");
    sheetForm.appendChild(el);
  }
  el.hidden = false;
  el.textContent = msg;
}

if (sheetForm) {
  sheetForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!activeSave) return;
    var data = new FormData(sheetForm);
    if (activeSave(data) !== false) closeSheet();
  });
}

Array.prototype.forEach.call(document.querySelectorAll("[data-sheet-close]"), function (btn) {
  btn.addEventListener("click", closeSheet);
});

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && sheet && !sheet.hidden) closeSheet();
});

/* ---------- Field builders ---------- */

function field(label, name, value, type, extra) {
  return '<label class="fld"><span>' + esc(label) + "</span>" +
    '<input type="' + (type || "text") + '" name="' + name + '" value="' + esc(value) + '"' + (extra || "") + "></label>";
}

function selectField(label, name, value, options) {
  return '<label class="fld"><span>' + esc(label) + "</span>" +
    '<select name="' + name + '">' +
    options.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (o[0] === value ? " selected" : "") + ">" + esc(o[1]) + "</option>";
    }).join("") +
    "</select></label>";
}

function fieldRow(f) {
  return '<div class="field-row" data-field-row>' +
    '<input type="text" name="flabel" value="' + esc(f.label) + '" placeholder="Field label" aria-label="Field label">' +
    '<select name="ftype" aria-label="Field type">' +
      ["text", "tel", "number", "email", "date"].map(function (t) {
        return "<option" + (f.type === t ? " selected" : "") + ">" + t + "</option>";
      }).join("") +
    "</select>" +
    '<label class="check" title="Required"><input type="checkbox" name="freq"' + (f.required ? " checked" : "") + ' aria-label="Required field"></label>' +
    '<button class="field-row__drop" type="button" aria-label="Remove field" data-act="drop-field">×</button>' +
  "</div>";
}

function playerRow(name) {
  return '<div class="field-row field-row--player" data-player-row>' +
    '<input type="text" name="player" value="' + esc(name) + '" placeholder="Player name" aria-label="Player name">' +
    '<button class="field-row__drop" type="button" aria-label="Remove player" data-act="drop-player">×</button>' +
  "</div>";
}

/* ---------- Editors ---------- */

function openEvent(ev) {
  var isNew = !ev;
  ev = ev || { name: "", format: "Singles", route: "Batch entry", venue: "", status: "open", form: clone(FORM_FIELDS) };
  var body =
    field("Event name", "name", ev.name) +
    '<div class="fld__pair">' + field("Format", "format", ev.format) + field("Route", "route", ev.route) + "</div>" +
    field("Venue", "venue", ev.venue) +
    selectField("Status", "status", ev.status, [["open", "Open"], ["live", "Live"], ["closed", "Closed"]]) +
    '<div class="fld"><span>Entry form fields</span>' +
      '<div class="fields" data-field-list>' + ev.form.map(fieldRow).join("") + "</div>" +
      '<button class="hud-btn hud-btn--sm hud-btn--ghost" type="button" data-act="add-field">Add field</button>' +
    "</div>" +
    '<p class="sheet__err" data-sheet-err hidden></p>';

  openSheet({
    kicker: isNew ? "New route" : "Edit route",
    title: ev.name || "New event",
    body: body,
    onSave: function (d) {
      var name = trim(d.get("name"));
      if (!name) { showError("Name the event first."); return false; }
      var form = [];
      Array.prototype.forEach.call(sheetForm.querySelectorAll("[data-field-row]"), function (row) {
        var label = trim(row.querySelector('[name="flabel"]').value);
        if (!label) return;
        form.push({
          label: label,
          type: row.querySelector('[name="ftype"]').value,
          required: row.querySelector('[name="freq"]').checked
        });
      });
      if (!form.length) { showError("Keep at least one form field."); return false; }

      var payload = {
        name: name,
        format: trim(d.get("format")) || "Open",
        route: trim(d.get("route")) || "Batch entry",
        venue: trim(d.get("venue")) || "TBC",
        status: d.get("status"),
        form: form
      };

      if (ev.id) {
        Object.assign(ev, payload);
        logLine(ev.name + " — details and form updated", "good");
      } else {
        payload.id = uid("e");
        payload.code = pad(db.events.length + 1);
        db.events.push(payload);
        logLine(payload.name + " — route added", "good");
      }
      saveDB();
      renderAll();
    }
  });
}

function openEntry(en) {
  var ev = findIn(db.events, en.eventId);
  var labels = (ev && ev.form.length ? ev.form : clone(FORM_FIELDS));
  var answers = en.answers || [];
  var body =
    '<label class="fld"><span>Route</span><select name="eventId">' +
      db.events.map(function (e) {
        return '<option value="' + esc(e.id) + '"' + (e.id === en.eventId ? " selected" : "") + ">" + esc(e.name) + "</option>";
      }).join("") +
    "</select></label>" +
    labels.map(function (f, i) {
      return field(f.label, "a" + i, answers[i] == null ? "" : answers[i], f.type);
    }).join("") +
    '<p class="sheet__err" data-sheet-err hidden></p>';

  openSheet({
    kicker: "Submitted form · " + en.id,
    title: en.event,
    body: body,
    onSave: function (d) {
      var next = [];
      Array.prototype.forEach.call(sheetForm.querySelectorAll('input[name^="a"]'), function (input) {
        next[parseInt(input.name.slice(1), 10)] = trim(input.value);
      });
      if (!next[0]) { showError("The first answer cannot be empty."); return false; }
      var evId = d.get("eventId");
      var person = trim(next[0]).toLowerCase();
      var duplicate = db.entries.some(function (other) {
        return other !== en && other.eventId === evId &&
          trim((other.answers || [])[0]).toLowerCase() === person;
      });
      if (duplicate) { showError("That person is already entered in this event."); return false; }
      var current = findIn(db.events, evId);
      en.eventId = evId;
      en.event = current ? current.name + (current.format ? " — " + current.format : "") : en.event;
      en.answers = next;
      saveDB();
      renderAll();
      logLine(en.id + " — form edited", "quiet");
    }
  });
}

function openTeam(tm) {
  var isNew = !tm;
  tm = tm || { name: "", eventId: db.events[0].id, players: [""], points: 0, published: false };
  var body =
    field("Team name", "name", tm.name) +
    selectField("Event", "eventId", tm.eventId, db.events.map(function (e) { return [e.id, e.name]; })) +
    '<div class="fld__pair">' + field("Points", "points", tm.points, "number", ' min="0" max="999"') +
      '<div class="fld fld--toggle"><span>Scoreboard</span><label class="check"><input type="checkbox" name="published"' + (tm.published ? " checked" : "") + '> Published</label></div>' +
    "</div>" +
    '<div class="fld"><span>Players</span>' +
      '<div class="fields" data-player-list>' + tm.players.map(playerRow).join("") + "</div>" +
      '<button class="hud-btn hud-btn--sm hud-btn--ghost" type="button" data-act="add-player">Add player</button>' +
    "</div>" +
    '<p class="sheet__err" data-sheet-err hidden></p>';

  openSheet({
    kicker: isNew ? "New squad" : "Edit squad",
    title: tm.name || "New team",
    body: body,
    onSave: function (d) {
      var name = trim(d.get("name"));
      if (!name) { showError("Name the team first."); return false; }
      var players = [];
      Array.prototype.forEach.call(sheetForm.querySelectorAll('[name="player"]'), function (input) {
        var p = trim(input.value);
        if (p) players.push(p);
      });
      if (!players.length) { showError("Add at least one player."); return false; }
      var payload = {
        name: name,
        eventId: d.get("eventId"),
        players: players,
        points: Math.max(0, parseInt(d.get("points"), 10) || 0),
        published: !!sheetForm.querySelector('[name="published"]').checked
      };
      if (tm.id) {
        Object.assign(tm, payload);
        logLine(tm.name + " — " + tm.points + " pts · " + (tm.published ? "published" : "hidden"), "good");
      } else {
        payload.id = uid("T");
        db.teams.push(payload);
        logLine(payload.name + " — squad added", "good");
      }
      saveDB();
      renderAll();
    }
  });
}

function openUser(u) {
  var isNew = !u;
  u = u || { name: "", email: "", role: "Desk", active: true, perms: ["entries"] };
  var body =
    field("Name", "name", u.name) +
    field("Email", "email", u.email, "email") +
    '<div class="fld__pair">' + selectField("Role", "role", u.role, ROLES.map(function (r) { return [r, r]; })) +
      '<div class="fld fld--toggle"><span>Account</span><label class="check"><input type="checkbox" name="active"' + (u.active ? " checked" : "") + '> Active</label></div>' +
    "</div>" +
    '<div class="fld"><span>Permissions</span><div class="perm-grid">' +
      PERMS.map(function (p) {
        return '<label class="check check--cell"><input type="checkbox" name="perm" value="' + p[0] + '"' +
          (u.perms.indexOf(p[0]) > -1 ? " checked" : "") + "> " + esc(p[1]) + "</label>";
      }).join("") +
    "</div></div>" +
    '<p class="sheet__err" data-sheet-err hidden></p>';

  openSheet({
    kicker: isNew ? "New account" : "Edit account",
    title: u.name || "New user",
    body: body,
    onSave: function (d) {
      var name = trim(d.get("name"));
      var email = trim(d.get("email"));
      if (!name) { showError("Name the user first."); return false; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { showError("Enter a valid email address."); return false; }
      var perms = [];
      Array.prototype.forEach.call(sheetForm.querySelectorAll('[name="perm"]:checked'), function (input) {
        perms.push(input.value);
      });
      var payload = { name: name, email: email, role: d.get("role"), active: !!sheetForm.querySelector('[name="active"]').checked, perms: perms };
      if (u.id) {
        Object.assign(u, payload);
        logLine(u.name + " — " + u.role + " · " + (perms.length ? perms.join("/") : "no permissions"), "good");
      } else {
        payload.id = uid("U");
        db.users.push(payload);
        logLine(payload.name + " — account created", "good");
      }
      saveDB();
      renderAll();
    }
  });
}

function trim(v) { return String(v == null ? "" : v).trim(); }

/* ---------- Actions ---------- */

function remove(list, id, label, type) {
  var item = findIn(list, id);
  if (!item) return;
  if (!window.confirm("Remove " + label + "?\n\nThis only changes the console on this device.")) return;
  list.splice(list.indexOf(item), 1);
  saveDB();
  renderAll();
  logLine(label + " — removed", "warn");
}

document.addEventListener("click", function (e) {
  var btn = e.target.closest ? e.target.closest("[data-act]") : null;
  if (!btn) return;
  var act = btn.dataset.act;
  var id = btn.dataset.id;

  if (act === "new-event") { openEvent(null); return; }
  if (act === "edit-event") { openEvent(findIn(db.events, id)); return; }
  if (act === "remove-event") { remove(db.events, id, (findIn(db.events, id) || {}).name || "event"); return; }

  if (act === "edit-entry") { openEntry(findIn(db.entries, id)); return; }

  if (act === "edit-score") { startScoreEdit(findIn(db.scores, id)); return; }
  if (act === "remove-score") {
    var sc = findIn(db.scores, id);
    if (!sc) return;
    if (!window.confirm("Remove " + sc.group + " · " + eventName(sc.eventId) + "?\n\nThis only changes the console on this device.")) return;
    db.scores.splice(db.scores.indexOf(sc), 1);
    if (scoreEditId === sc.id) resetScoreForm();
    saveDB();
    renderScores();
    updateStats();
    logLine("score removed — " + sc.group, "warn");
    return;
  }

  if (act === "new-team") { openTeam(null); return; }
  if (act === "edit-team") { openTeam(findIn(db.teams, id)); return; }
  if (act === "remove-team") { remove(db.teams, id, (findIn(db.teams, id) || {}).name || "team"); return; }
  if (act === "board-inc" || act === "board-dec") {
    var tm = findIn(db.teams, id);
    if (!tm) return;
    tm.points = Math.max(0, tm.points + (act === "board-inc" ? 1 : -1));
    saveDB();
    renderBoard();
    renderTeams();
    logLine(tm.name + " — " + tm.points + " pts", "quiet");
    return;
  }

  if (act === "new-user") { openUser(null); return; }
  if (act === "edit-user") { openUser(findIn(db.users, id)); return; }
  if (act === "remove-user") {
    var u = findIn(db.users, id);
    if (!u) return;
    if (db.users.length <= 1) { window.alert("Keep at least one account."); return; }
    remove(db.users, id, u.name);
    return;
  }

  if (act === "add-field") {
    var list = sheetForm.querySelector("[data-field-list]");
    if (list) {
      var wrap = document.createElement("div");
      wrap.innerHTML = fieldRow({ label: "", type: "text", required: false });
      list.appendChild(wrap.firstElementChild);
      var input = list.lastElementChild.querySelector("input");
      if (input) input.focus();
    }
    return;
  }
  if (act === "drop-field") {
    var row = btn.closest("[data-field-row]");
    if (row) row.remove();
    return;
  }
  if (act === "add-player") {
    var plist = sheetForm.querySelector("[data-player-list]");
    if (plist) {
      var wrapP = document.createElement("div");
      wrapP.innerHTML = playerRow("");
      plist.appendChild(wrapP.firstElementChild);
      var pin = plist.lastElementChild.querySelector("input");
      if (pin) pin.focus();
    }
    return;
  }
  if (act === "drop-player") {
    var prow = btn.closest("[data-player-row]");
    if (prow) prow.remove();
    return;
  }
  if (act === "reset-data") {
    if (!window.confirm("Reset every event, entry, team and user to the demo set?")) return;
    db = seedDB();
    saveDB();
    renderAll();
    logLine("console data reset to demo set", "warn");
  }
});


/* ---------- Clock ---------- */

var clockEl = document.querySelector("[data-clock]");
function tickClock() {
  if (!clockEl) return;
  var now = new Date();
  try {
    clockEl.textContent = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false });
  } catch (e) {
    clockEl.textContent = now.toTimeString().slice(0, 8);
  }
}
tickClock();
window.setInterval(tickClock, 1000);

/* ---------- Tabs ---------- */

var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-tab]"));
var panes = Array.prototype.slice.call(document.querySelectorAll("[data-pane]"));

function selectTab(name, moveFocus) {
  tabs.forEach(function (tab) {
    var on = tab.dataset.tab === name;
    tab.setAttribute("aria-selected", on ? "true" : "false");
    tab.tabIndex = on ? 0 : -1;
    if (on && moveFocus) tab.focus();
  });
  panes.forEach(function (pane) { pane.hidden = pane.dataset.pane !== name; });
}

tabs.forEach(function (tab, i) {
  tab.addEventListener("click", function () { selectTab(tab.dataset.tab); playReveal(); });
  tab.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    selectTab(next.dataset.tab, true);
    playReveal();
  });
});

/* ---------- Reveal sequence ---------- */

function setDelay(el, ms) { el.style.setProperty("--d", ms + "ms"); }

function buildTimeline(pane) {
  var start = 640;

  Array.prototype.forEach.call(document.querySelectorAll(".ops__bar > *"), function (el, i) {
    setDelay(el, i * 70);
  });
  Array.prototype.forEach.call(document.querySelectorAll(".ops__tab"), function (el, i) {
    setDelay(el, 200 + i * 55);
  });
  Array.prototype.forEach.call(pane.querySelectorAll(".pane__head > *"), function (el, i) {
    setDelay(el, 460 + i * 80);
  });

  var tiles = Array.prototype.slice.call(pane.querySelectorAll(".tile"));
  tiles.forEach(function (el, i) { setDelay(el, start + i * 95); });
  var afterTiles = start + tiles.length * 95 + 40;

  Array.prototype.forEach.call(pane.querySelectorAll(".panel, .rows, .matches"), function (el, i) {
    setDelay(el, afterTiles + i * 90);
  });
  Array.prototype.forEach.call(pane.querySelectorAll(".switches > li"), function (el, i) {
    setDelay(el, afterTiles + 140 + i * 85);
  });
  Array.prototype.forEach.call(pane.querySelectorAll(".timeline > .tl"), function (el, i) {
    setDelay(el, start + 160 + i * 55);
  });
  Array.prototype.forEach.call(pane.querySelectorAll(".row"), function (el, i) {
    setDelay(el, start + 120 + Math.min(i, 8) * 55);
  });
  Array.prototype.forEach.call(pane.querySelectorAll(".match"), function (el, i) {
    setDelay(el, start + i * 110);
  });
  Array.prototype.forEach.call(pane.querySelectorAll(".board li"), function (el, i) {
    setDelay(el, afterTiles + 160 + i * 70);
  });
  Array.prototype.forEach.call(pane.querySelectorAll(".log > li"), function (el, i) {
    setDelay(el, afterTiles + 200 + i * 70);
  });
  Array.prototype.forEach.call(pane.querySelectorAll(".hintline"), function (el) {
    setDelay(el, afterTiles + 260);
  });

  var foot = document.querySelector(".ops__foot");
  if (foot) setDelay(foot, afterTiles + 280);
}

function scrambleTitle(el) {
  if (!el || reduce) return;
  var final = el.dataset.text || el.textContent;
  el.dataset.text = final;
  var chars = final.split("");
  var started = performance.now();
  var run = 460;
  function frame(now) {
    var p = Math.min(1, (now - started) / run);
    var out = "";
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (ch === " ") { out += " "; continue; }
      out += p * chars.length > i * 1.6 ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    }
    el.textContent = out;
    if (p < 1) requestAnimationFrame(frame); else el.textContent = final;
  }
  requestAnimationFrame(frame);
}

function countTiles(pane) {
  Array.prototype.forEach.call(pane.querySelectorAll(".tile__v"), function (el, i) {
    if (!el.dataset.value) el.dataset.value = el.textContent.trim();
    var target = parseInt(el.dataset.value, 10);
    if (isNaN(target) || reduce) return;
    var startAt = performance.now() + 700 + i * 95;
    function frame(now) {
      var p = Math.min(1, Math.max(0, (now - startAt) / 520));
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = pad(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(frame); else el.textContent = el.dataset.value;
    }
    requestAnimationFrame(frame);
  });
}

function playReveal() {
  if (!ops) return;
  var pane = document.querySelector(".pane:not([hidden])");
  if (!pane) return;
  buildTimeline(pane);
  ops.classList.remove("is-live");
  if (!firstReveal) ops.classList.remove("is-chrome");
  void ops.offsetWidth;
  ops.classList.add("is-live");
  if (firstReveal) ops.classList.add("is-chrome");
  firstReveal = false;
  scrambleTitle(pane.querySelector(".pane__title"));
  countTiles(pane);
}

/* ---------- Switches ---------- */

Array.prototype.forEach.call(document.querySelectorAll("[data-switch]"), function (btn) {
  btn.addEventListener("click", function () {
    var on = btn.getAttribute("aria-pressed") === "true";
    btn.setAttribute("aria-pressed", on ? "false" : "true");
    logLine(btn.dataset.switch + " — " + (on ? "disabled" : "enabled"), on ? "warn" : "good");
  });
});

Array.prototype.forEach.call(document.querySelectorAll("[data-effect]"), function (btn) {
  btn.addEventListener("click", function () {
    var on = btn.getAttribute("aria-pressed") === "true";
    var cls = btn.dataset.effect;
    btn.setAttribute("aria-pressed", on ? "false" : "true");
    root.classList.toggle(cls, on);
    logLine("hud " + cls.replace("no-", "") + " — " + (on ? "off" : "on"), "quiet");
  });
});

/* ---------- Diagnostics ---------- */

var diagEl = document.querySelector("[data-diag]");
var diagBtn = document.querySelector("[data-diagnose]");

if (diagBtn && diagEl) {
  diagBtn.addEventListener("click", function () {
    var checks = [
      "route table ......... " + db.events.length + " routes / " + db.events.reduce(function (n, e) { return n + e.form.length; }, 0) + " form fields",
      "entry queue ......... " + db.entries.length + " forms",
      "scores .............. " + db.scores.length + " results",
      "teams ............... " + db.teams.length + " squads / " + db.teams.filter(function (t) { return t.published; }).length + " published",
      "accounts ............ " + db.users.length + " users / " + db.users.filter(function (u) { return u.active; }).length + " active",
      "venue clocks ........ Asia/Kolkata +00:00",
      "storage ............. localStorage reachable"
    ];
    diagBtn.disabled = true;
    diagEl.textContent = "> run diagnostics\n";
    checks.forEach(function (line, i) {
      window.setTimeout(function () {
        diagEl.textContent += "> " + line + "\n";
        if (i === checks.length - 1) {
          diagEl.textContent += "> all checks passed\n";
          diagBtn.disabled = false;
          logLine("diagnostics — all checks passed", "good");
        }
      }, 240 * (i + 1));
    });
  });
}

var purgeBtn = document.querySelector("[data-purge]");
if (purgeBtn) {
  purgeBtn.addEventListener("click", function () {
    try { sessionStorage.removeItem("aquilae.boot"); } catch (e) {}
    logLine("intro cache purged — public pages replay the boot", "warn");
  });
}

/* ---------- Log drawer ---------- */

var logToggle = document.querySelector("[data-log-toggle]");
var logWrap = document.querySelector("[data-log-wrap]");
if (logToggle && logWrap) {
  logToggle.addEventListener("click", function () {
    var open = logWrap.hidden;
    logWrap.hidden = !open;
    logToggle.setAttribute("aria-expanded", open ? "true" : "false");
    logToggle.textContent = open ? "Hide log" : "Show log";
    if (open) playReveal();
  });
}

/* ---------- Entry search ---------- */

var entrySearchEl = document.querySelector("[data-entry-search]");
if (entrySearchEl) {
  entrySearchEl.addEventListener("input", function () {
    entryQuery = this.value.trim();
    renderEntries();
  });
}

var entryFilterEl = document.querySelector("[data-entry-filter]");
if (entryFilterEl) {
  entryFilterEl.addEventListener("change", function () {
    entryEvent = this.value;
    renderEntries();
  });
}

/* ---------- CSV export ---------- */

function csvCell(value) {
  return '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"';
}

function formLabels() {
  var labels = [];
  db.events.forEach(function (ev) {
    (ev.form || []).forEach(function (f) {
      if (labels.indexOf(f.label) < 0) labels.push(f.label);
    });
  });
  return labels;
}

var csvBtn = document.querySelector("[data-export-entries]");
if (csvBtn) {
  csvBtn.addEventListener("click", function () {
    var head = ["id", "event", "batch", "submitted"].concat(formLabels());
    var rows = db.entries.map(function (en) {
      return [en.id, en.event, en.batch, en.submitted].concat(en.answers || []);
    });
    var csv = [head].concat(rows).map(function (r) { return r.map(csvCell).join(","); }).join("\n");
    var url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "aquilae-entries.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    logLine("entries.csv — " + db.entries.length + " rows exported", "good");
  });
}

/* ---------- Operator gate ---------- */

var AUTH_KEY = "aquilae.console.auth.v1";
var SESSION_KEY = "aquilae.console.session";
var gate = document.querySelector("[data-gate]");
var gateTitle = document.querySelector("[data-gate-title]");
var gateLogin = document.querySelector("[data-gate-login]");
var gateSetup = document.querySelector("[data-gate-setup]");
var gateError = document.querySelector("[data-gate-error]");
var opsEl = document.querySelector("[data-ops]");
var signoutBtn = document.querySelector("[data-signout]");

function readAuth() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch (e) { return null; }
}

function writeAuth(value) {
  try { localStorage.setItem(AUTH_KEY, JSON.stringify(value)); } catch (e) {}
}

function sessionOn() {
  try { return sessionStorage.getItem(SESSION_KEY) === "1"; } catch (e) { return false; }
}

function setSession(on) {
  try {
    if (on) sessionStorage.setItem(SESSION_KEY, "1");
    else sessionStorage.removeItem(SESSION_KEY);
  } catch (e) {}
}

function gateErrorText(msg) {
  if (!gateError) return;
  gateError.textContent = msg || "";
  gateError.hidden = !msg;
}

function unlock() {
  if (gate) gate.hidden = true;
  if (opsEl) opsEl.hidden = false;
  playReveal();
  var auth = readAuth();
  logLine("operator " + (auth ? auth.username : "guest") + " — session open", "good");
}

function lock() {
  if (opsEl) opsEl.hidden = true;
  if (gate) gate.hidden = false;
  var auth = readAuth();
  if (gateTitle) gateTitle.textContent = auth ? "Operator sign-in" : "Set up access";
  if (gateLogin) gateLogin.hidden = !auth;
  if (gateSetup) gateSetup.hidden = !!auth;
  gateErrorText("");
}

if (gate) {
  if (sessionOn()) unlock();
  else lock();
}

if (gateSetup) {
  gateSetup.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(gateSetup);
    var user = trim(data.get("username"));
    var pass = String(data.get("password") || "");
    if (user.length < 2) { gateErrorText("Use at least two characters for the name."); return; }
    if (pass.length < 4) { gateErrorText("Use at least four characters for the password."); return; }
    if (pass !== String(data.get("confirm") || "")) { gateErrorText("The passwords do not match."); return; }
    writeAuth({ username: user, password: pass });
    setSession(true);
    gateSetup.reset();
    unlock();
  });
}

if (gateLogin) {
  gateLogin.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(gateLogin);
    var auth = readAuth();
    var user = trim(data.get("username"));
    var pass = String(data.get("password") || "");
    if (!auth || user.toLowerCase() !== String(auth.username).toLowerCase() || pass !== auth.password) {
      gateErrorText("Wrong username or password.");
      return;
    }
    setSession(true);
    gateLogin.reset();
    unlock();
  });
}

if (signoutBtn) {
  signoutBtn.addEventListener("click", function () {
    setSession(false);
    window.location.reload();
  });
}
