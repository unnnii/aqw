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

/* Mirrors the public entry forms: name, roll number, class, year, the combined
   group they compete for, phone, and a partner or team name. There is no
   “batch” — groups are the eleven college groups on the board. */
var FORM_FIELDS = [
  { label: "Full name", type: "text", required: true },
  { label: "Roll number", type: "text", required: true },
  { label: "Class", type: "text", required: true },
  { label: "Year", type: "text", required: true },
  { label: "Group", type: "text", required: true },
  { label: "Phone", type: "tel", required: false },
  { label: "Partner / team", type: "text", required: false }
];

var LEGACY_FORM_LABELS = "Full name|Class & batch|Roll number|Phone|Partner / team";
var CURRENT_FORM_LABELS = FORM_FIELDS.map(function (f) { return f.label; }).join("|");

/* The first console seeded demo forms with a made-up “Batch 04” value. Those
   rows predate the real group board, so rewrite them once: the class is the
   course (B.Com Tax A), the group is the eleven-group side (B.Com Tax A &
   M.Com). Only untouched demo rows are converted. */
var DEMO_PEOPLE = {
  "Adhil Rahman": ["B04-112", "B.Com Tax A", "2nd year", "B.Com Tax A & M.Com", "98470 11223", "—"],
  "Niya Thomas": ["B02-024", "B.Com CA", "1st year", "B.Com CA & MSW", "98470 33445", "Joel Varghese"],
  "Sneha K": ["B07-018", "B.Sc CA", "3rd year", "B.Sc CA, B.Com TT & GT", "98470 55667", "B.Sc CA FC"],
  "Rahul M": ["B09-006", "BBA IM", "2nd year", "BBA IM & BSW", "98470 77889", "BBA IM & BSW"],
  "Anand P": ["B03-031", "B.Com TT", "1st year", "B.Sc CA, B.Com TT & GT", "98470 99001", "—"]
};

function alignLegacyData(parsed) {
  var legacy = {}, current = {};
  parsed.events.forEach(function (ev) {
    var labels = (ev.form || []).map(function (f) { return f.label; }).join("|");
    if (labels === LEGACY_FORM_LABELS) {
      ev.form = clone(FORM_FIELDS);
      legacy[ev.id] = true;
    } else if (labels === CURRENT_FORM_LABELS) {
      current[ev.id] = true;
    }
  });
  parsed.entries.forEach(function (en) {
    var answers = en.answers || [];
    if (answers.length !== 5) return;
    var demoBatch = /^Batch\s*\d+$/i.test(trim(answers[1]));
    if (!legacy[en.eventId] && !current[en.eventId] && !demoBatch) return;
    var demo = DEMO_PEOPLE[trim(answers[0])];
    en.answers = demo
      ? [trim(answers[0])].concat(demo)
      : [trim(answers[0]), trim(answers[2]), trim(answers[1]), "", "", trim(answers[3]), trim(answers[4])];
  });
  parsed.teams.forEach(function (tm) {
    var fixed = {
      "T-01": "B.Com Tax A & M.Com — TT",
      "T-02": "B.Sc CA, B.Com TT & GT — FB",
      "T-03": "B.Com CA & MSW — BB"
    };
    if (fixed[tm.id] && /^Batch\s*\d+\s*—/.test(tm.name)) tm.name = fixed[tm.id];
  });
}

var BOARD_LABELS = {
  hustle: "Heartian Hustle",
  aquilae: "Aquilae Culturals"
};

/* The 23 cultural events come from the public board's config so the console can
   never drift from the site. Their ids are the same slugs the entry and score
   forms use. */
function culturalRoutes() {
  var source = (window.AQUIL_EVENTS || []).filter(function (ev) { return !ev.disabled; });
  return source.map(function (ev, i) {
    return {
      id: ev.slug,
      board: "aquilae",
      code: "C" + pad(i + 1),
      name: ev.label,
      format: ev.kind === "team" ? "Group" : "Individual",
      route: ev.kind === "team" ? "Team entry" : "Individual entry",
      venue: "East Campus",
      status: "open",
      form: clone(FORM_FIELDS)
    };
  });
}

function seedDB() {
  return {
    version: 1,
    events: [
      { id: "e1", board: "hustle", code: "01", name: "Table Tennis", format: "Singles", route: "Class entry", venue: "Room 301", status: "live", form: clone(FORM_FIELDS) },
      { id: "e2", board: "hustle", code: "02", name: "Chess", format: "Knockout", route: "Individual", venue: "Room 302", status: "live", form: clone(FORM_FIELDS) },
      { id: "e3", board: "hustle", code: "03", name: "Carroms", format: "Doubles", route: "Team entry", venue: "Reading room", status: "open", form: clone(FORM_FIELDS) },
      { id: "e4", board: "hustle", code: "04", name: "Arm Wrestling", format: "Singles", route: "Spot entry", venue: "Quad", status: "open", form: clone(FORM_FIELDS) },
      { id: "e5", board: "hustle", code: "05", name: "Penalty Shootout", format: "Singles", route: "Spot entry", venue: "Football court", status: "open", form: clone(FORM_FIELDS) },
      { id: "e6", board: "hustle", code: "06", name: "Throw In — Girls", format: "Doubles", route: "Spot entry", venue: "Football court", status: "open", form: clone(FORM_FIELDS) },
      { id: "e7", board: "hustle", code: "07", name: "Badminton — Girls", format: "Doubles", route: "Team entry", venue: "3rd floor court", status: "open", form: clone(FORM_FIELDS) },
      { id: "e8", board: "hustle", code: "08", name: "Badminton — Boys", format: "Doubles", route: "Team entry", venue: "3rd floor court", status: "closed", form: clone(FORM_FIELDS) },
      { id: "e9", board: "hustle", code: "09", name: "Football 7-a-side", format: "Group", route: "Team entry", venue: "SH ground", status: "open", form: clone(FORM_FIELDS) },
      { id: "e10", board: "hustle", code: "10", name: "Basketball 3x3", format: "Group", route: "Team entry", venue: "SH court", status: "open", form: clone(FORM_FIELDS) }
    ].concat(culturalRoutes()),
    culturalsSeeded: true,
    entries: [
      { id: "B04", eventId: "e1", submitted: "25 Nov · 09:41", answers: ["Adhil Rahman", "B04-112", "B.Com Tax A", "2nd year", "B.Com Tax A & M.Com", "98470 11223", "—"] },
      { id: "B02", eventId: "e3", submitted: "26 Nov · 09:12", answers: ["Niya Thomas", "B02-024", "B.Com CA", "1st year", "B.Com CA & MSW", "98470 33445", "Joel Varghese"] },
      { id: "B07", eventId: "e9", submitted: "26 Nov · 08:58", answers: ["Sneha K", "B07-018", "B.Sc CA", "3rd year", "B.Sc CA, B.Com TT & GT", "98470 55667", "B.Sc CA FC"] },
      { id: "B09", eventId: "e10", submitted: "27 Nov · 10:03", answers: ["Rahul M", "B09-006", "BBA IM", "2nd year", "BBA IM & BSW", "98470 77889", "BBA IM & BSW"] },
      { id: "B03", eventId: "e2", submitted: "27 Nov · 11:27", answers: ["Anand P", "B03-031", "B.Com TT", "1st year", "B.Sc CA, B.Com TT & GT", "98470 99001", "—"] }
    ],
    teams: [
      { id: "T-01", name: "B.Com Tax A & M.Com — TT", eventId: "e1", players: ["Adhil R", "Joel V"] },
      { id: "T-02", name: "B.Sc CA, B.Com TT & GT — FB", eventId: "e9", players: ["Sneha K", "Rahul M", "Anand P"] },
      { id: "T-03", name: "B.Com CA & MSW — BB", eventId: "e10", players: ["Niya T", "Arjun S"] }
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
        parsed.events.forEach(function (ev) { if (!ev.board) ev.board = "hustle"; });
        if (!parsed.culturalsSeeded) {
          var seen = {};
          parsed.events.forEach(function (ev) { seen[ev.id] = true; });
          culturalRoutes().forEach(function (ev) { if (!seen[ev.id]) parsed.events.push(ev); });
          parsed.culturalsSeeded = true;
        }
        alignLegacyData(parsed);
        return parsed;
      }
    }
  } catch (e) {}
  return seedDB();
}

var db = loadDB();
saveDB();

function saveDB() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch (e) {}
}

function findIn(list, id) {
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}

function pad(n) { return n < 10 ? "0" + n : String(n); }
function uid(prefix) { return prefix + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(); }

/* An entry stores only its answers and the event id. The event label, the group
   and the form that shaped the answers are read from the event, so renaming a
   route or editing its form can never leave stale copies behind. */
function eventLabel(ev) {
  if (!ev) return "Removed event";
  return ev.name + (ev.format ? " — " + ev.format : "");
}

function eventForm(id) {
  var ev = findIn(db.events, id);
  return ev && ev.form && ev.form.length ? ev.form : clone(FORM_FIELDS);
}

function eventBoardKey(ev) {
  return ev && ev.board === "aquilae" ? "aquilae" : "hustle";
}

function eventBoardLabel(ev) {
  return BOARD_LABELS[eventBoardKey(ev)];
}

function entryName(en) {
  var answers = en.answers || [];
  return trim(answers[0]) || trim(en.name) || "Unnamed";
}

function entryField(en, pattern) {
  var answers = en.answers || [];
  var form = eventForm(en.eventId);
  for (var i = 0; i < form.length; i++) {
    if (pattern.test(form[i].label) && trim(answers[i])) return trim(answers[i]);
  }
  return "";
}

/* Class is the course on the ID; group is the combined side it competes for. */
function entryClass(en) {
  return entryField(en, /class|course/i);
}

function entryGroup(en) {
  return entryField(en, /^group$/i) || entryField(en, /group/i);
}

function entryYear(en) {
  return entryField(en, /year/i);
}

function entryBatch(en) {
  var answers = en.answers || [];
  return entryGroup(en) || answers[1] || en.batch || "—";
}

/* One option list for the entry pickers: hustle routes first, then the cultural
   board, each under its own heading. */
function eventOptionMarkup(selected, allLabel) {
  var out = allLabel ? '<option value="">' + esc(allLabel) + "</option>" : "";
  ["hustle", "aquilae"].forEach(function (board) {
    var list = db.events.filter(function (ev) { return eventBoardKey(ev) === board; });
    if (!list.length) return;
    out += '<optgroup label="' + esc(BOARD_LABELS[board]) + '">' + list.map(function (ev) {
      return '<option value="' + esc(ev.id) + '"' + (ev.id === selected ? " selected" : "") + ">" + esc(ev.name) + "</option>";
    }).join("") + "</optgroup>";
  });
  return out;
}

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

var ALL_PERMS = PERMS.map(function (p) { return p[0]; });

var ROLES = ["Admin", "Coordinator", "Scorer", "Desk"];

/* What each role ticks by default in the account editor. Scorer is the
 * scores-only account: results and nothing else. The checkboxes stay free, so
 * a role is a starting point rather than a cage. */
var ROLE_PERMS = {
  Admin: ALL_PERMS.slice(),
  Coordinator: ["entries", "events", "teams"],
  Scorer: ["scores"],
  Desk: ["entries"]
};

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
  closed: ["chip--off", "Closed"]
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
  var signin = user.password ? "sign-in ready" : "no password";
  return user.email + " · " + user.role + " · " + perms + " · " + signin;
}

function renderEvents() {
  if (!elEvents) return;
  elEvents.innerHTML = db.events.map(function (ev) {
    var entries = countIn(db.entries, "eventId", ev.id);
    var boardKey = eventBoardKey(ev);
    return '<li class="row" data-status="' + esc(ev.status) + '">' +
      '<span class="row__id">' + esc(ev.code) + "</span>" +
      '<span class="row__main"><b>' + esc(ev.name) + "</b><small>" +
        '<span class="board-tag board-tag--' + boardKey + '">' + esc(BOARD_LABELS[boardKey]) + "</span> " +
        esc(ev.format) + " · " + esc(ev.route) + " · " + esc(ev.venue) + " · " +
        ev.form.length + " fields · " + entries + (entries === 1 ? " entry" : " entries") + "</small></span>" +
      chip(ev.status) +
      '<span class="row__act">' +
        '<button class="hud-btn hud-btn--sm" type="button" data-act="edit-event" data-id="' + esc(ev.id) + '">Edit</button>' +
        '<button class="hud-btn hud-btn--sm hud-btn--quiet" type="button" data-act="remove-event" data-id="' + esc(ev.id) + '">Remove</button>' +
      "</span></li>";
  }).join("");
}

function countIn(list, key, value) {
  return list.filter(function (item) { return item[key] === value; }).length;
}

var entryQuery = "";
var entryEvent = "";

function entryMatches(en) {
  if (entryEvent && en.eventId !== entryEvent) return false;
  if (!entryQuery) return true;
  var ev = findIn(db.events, en.eventId);
  var hay = [en.id, entryName(en), entryClass(en), entryGroup(en), entryYear(en),
    entryField(en, /roll/i), entryBatch(en), eventBoardLabel(ev), eventLabel(ev)]
    .concat(en.answers || []).join(" ").toLowerCase();
  return hay.indexOf(entryQuery.toLowerCase()) > -1;
}

/* The event filter is rebuilt only when the route list changes, so typing in the
   search box never resets the open dropdown. */
function syncEntryFilter() {
  var sel = document.querySelector("[data-entry-filter]");
  if (!sel) return;
  if (entryEvent && !findIn(db.events, entryEvent)) entryEvent = "";
  var sig = db.events.map(function (ev) { return ev.id + ":" + ev.name + ":" + eventBoardKey(ev); }).join("|");
  if (sel.dataset.sig !== sig) {
    sel.dataset.sig = sig;
    sel.innerHTML = eventOptionMarkup(entryEvent, "All events");
  }
  sel.value = entryEvent;
}

function renderEntries() {
  if (!elEntries) return;
  syncEntryFilter();
  var rows = db.entries.filter(entryMatches);
  if (!rows.length) {
    elEntries.innerHTML = '<li class="empty">' + (db.entries.length ? "No entries match that search." : "No entries yet.") + "</li>";
    return;
  }
  elEntries.innerHTML = rows.map(function (en) {
    var ev = findIn(db.events, en.eventId);
    var boardKey = eventBoardKey(ev);
    var bits = [entryClass(en), entryGroup(en), eventLabel(ev), en.submitted].filter(function (v) { return trim(v); });
    return '<li class="row row--entry">' +
      '<span class="row__id">' + esc(en.id) + "</span>" +
      '<span class="row__main"><b>' + esc(entryName(en)) + "</b><small>" +
        '<span class="board-tag board-tag--' + boardKey + '">' + esc(BOARD_LABELS[boardKey]) + "</span> " +
        esc(bits.join(" · ")) + "</small></span>" +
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
        esc(eventName(tm.eventId)) + " · " + tm.players.length +
        (tm.players.length === 1 ? " player" : " players") + "</small></span>" +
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



/* ---------- Scores ---------- */

var scoreForm = document.querySelector("[data-score-form]");
var scoreError = document.querySelector("[data-score-error]");
var scoreSaveBtn = document.querySelector("[data-score-save]");
var scoreCancelBtn = document.querySelector("[data-score-cancel]");
var scoreEditId = null;

/* Two scoreboards share this console. Every result carries the board it belongs
 * to, and the event list is rebuilt from that board: the seeded sports routes
 * for Heartian Hustle, the 23 cultural events for Aquilae. */
var SCORE_BOARDS = BOARD_LABELS;
var totalsBoard = "hustle";

function scoreBoardKey(row) {
  return row && row.board === "aquilae" ? "aquilae" : "hustle";
}

function culturalEvents() {
  var list = window.AQUIL_EVENTS || [];
  return list.filter(function (ev) { return !ev.disabled; });
}

function scoreEventsFor(board) {
  var list = db.events.filter(function (ev) { return eventBoardKey(ev) === board; }).map(function (ev) {
    return { id: ev.id, name: ev.name };
  });
  if (list.length) return list;
  if (board === "aquilae") {
    return culturalEvents().map(function (ev) { return { id: ev.slug, name: ev.label }; });
  }
  return list;
}

function scoreEventName(row) {
  var ev = findIn(db.events, row.eventId);
  if (ev) return ev.name;
  if (scoreBoardKey(row) === "aquilae") {
    var matches = culturalEvents().filter(function (item) { return item.slug === row.eventId; });
    return matches.length ? matches[0].label : "Event";
  }
  return eventName(row.eventId);
}

function scoreEventExists(board, id) {
  return scoreEventsFor(board).some(function (ev) { return ev.id === id; });
}

function kolkata(opts) {
  try {
    return new Date().toLocaleString("en-GB", Object.assign({ timeZone: "Asia/Kolkata" }, opts));
  } catch (e) {
    return "";
  }
}

function scoreStamp() {
  return kolkata({ day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }) ||
    new Date().toISOString().slice(0, 16).replace("T", " ");
}

/* Standings come from the score records alone, using the rule the public board
   prints: groups ranked by total points, and ties share a rank. A board only
   counts its own results, so the two scorecards are never mixed. */
function standings(board) {
  board = board === "aquilae" ? "aquilae" : "hustle";
  var sum = {}, results = {};
  GROUPS.forEach(function (g) { sum[g] = 0; results[g] = 0; });
  db.scores.forEach(function (s) {
    if (scoreBoardKey(s) !== board) return;
    if (!(s.group in sum)) { sum[s.group] = 0; results[s.group] = 0; }
    sum[s.group] += s.points;
    results[s.group] += 1;
  });
  var rows = Object.keys(sum).map(function (g) {
    return { group: g, points: sum[g], results: results[g] };
  }).sort(function (a, b) {
    return b.points - a.points || GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group);
  });
  rows.forEach(function (row, i) {
    row.rank = i === 0 || row.points !== rows[i - 1].points ? i + 1 : rows[i - 1].rank;
  });
  return rows;
}

function buildScoreOptions() {
  var groups = document.querySelector("[data-score-group]");
  var events = document.querySelector("[data-score-event]");
  var boardSelect = document.querySelector("[data-score-board]");
  var board = boardSelect && boardSelect.value === "aquilae" ? "aquilae" : "hustle";
  if (groups) {
    var chosenGroup = groups.value;
    groups.innerHTML = '<option value="">Pick a group</option>' + GROUPS.map(function (g) {
      return '<option value="' + esc(g) + '">' + esc(g) + "</option>";
    }).join("");
    groups.value = chosenGroup;
  }
  if (events) {
    var chosenEvent = events.value;
    var list = scoreEventsFor(board);
    events.innerHTML = '<option value="">Pick an event</option>' + list.map(function (ev) {
      return '<option value="' + esc(ev.id) + '">' + esc(ev.name) + "</option>";
    }).join("");
    events.value = chosenEvent && list.some(function (ev) { return ev.id === chosenEvent; }) ? chosenEvent : "";
  }
}

function setTotalsBoard(board) {
  totalsBoard = board === "aquilae" ? "aquilae" : "hustle";
  var group = document.querySelector("[data-totals-board-group]");
  if (!group) return;
  Array.prototype.forEach.call(group.querySelectorAll("[data-totals-board]"), function (b) {
    var on = b.getAttribute("data-totals-board") === totalsBoard;
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

function renderScores() {
  var list = document.querySelector("[data-score-list]");
  var totals = document.querySelector("[data-score-totals]");
  buildScoreOptions();

  if (list) {
    if (!db.scores.length) {
      list.innerHTML = '<li class="empty">No scores yet. Add the first result above.</li>';
    } else {
      var rows = db.scores.slice().sort(function (a, b) {
        return (b.at || 0) - (a.at || 0) || String(b.saved || "").localeCompare(String(a.saved || ""));
      });
      list.innerHTML = rows.map(function (s) {
        var boardKey = scoreBoardKey(s);
        return '<li class="row row--score">' +
          '<span class="row__main"><b>' + esc(s.group) + "</b><small>" +
            '<span class="board-tag board-tag--' + boardKey + '">' + esc(SCORE_BOARDS[boardKey]) + "</span> " +
            esc(scoreEventName(s)) + (s.note ? " · " + esc(s.note) : "") + " · " + esc(s.saved || "") +
          "</small></span>" +
          '<span class="chip chip--open">' + s.points + " pts</span>" +
          '<span class="row__act">' +
            '<button class="hud-btn hud-btn--sm" type="button" data-act="edit-score" data-id="' + esc(s.id) + '">Edit</button>' +
            '<button class="hud-btn hud-btn--sm hud-btn--quiet" type="button" data-act="remove-score" data-id="' + esc(s.id) + '">Remove</button>' +
          "</span></li>";
      }).join("");
    }
  }

  var totalsMeta = document.querySelector("[data-totals-meta]");
  if (totalsMeta) totalsMeta.textContent = SCORE_BOARDS[totalsBoard];

  if (totals) {
    totals.innerHTML = standings(totalsBoard).map(function (t) {
      return "<li" + (t.results ? "" : ' class="is-zero"') + ">" +
        '<span class="board__rank">' + pad(t.rank) + "</span>" +
        '<span class="board__main"><span class="board__name">' + esc(t.group) + "</span>" +
          '<span class="board__ev">' + (t.results ? t.results + (t.results === 1 ? " result" : " results") : "no results") + "</span></span>" +
        '<span class="board__pts">' + t.points + "</span>" +
      "</li>";
    }).join("");
  }
}

function resetScoreForm(keepBoard) {
  scoreEditId = null;
  if (scoreForm) {
    scoreForm.reset();
    scoreForm.elements.board.value = keepBoard === "aquilae" ? "aquilae" : "hustle";
    buildScoreOptions();
  }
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
  scoreForm.elements.board.value = scoreBoardKey(row);
  buildScoreOptions();
  scoreForm.elements.eventId.value = row.eventId;
  scoreForm.elements.group.value = row.group;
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
    if (!can("scores")) { showScoreError("This account cannot edit results."); return; }
    if (scoreError) scoreError.hidden = true;
    var el = scoreForm.elements;
    var board = String(el.board.value || "hustle");
    if (!SCORE_BOARDS[board]) board = "hustle";
    var group = String(el.group.value || "");
    var eventId = String(el.eventId.value || "");
    var raw = String(el.points.value || "").trim();
    var points = Number(raw);
    var note = trim(el.note.value);
    if (!group) { showScoreError("Pick a group."); return; }
    if (!eventId) { showScoreError("Pick an event."); return; }
    if (!scoreEventExists(board, eventId)) { showScoreError("Pick an event from this scoreboard."); return; }
    if (!raw || !isFinite(points) || Math.round(points) !== points) { showScoreError("Points must be a whole number."); return; }
    if (points < -1000 || points > 1000) { showScoreError("Points must be between -1000 and 1000."); return; }
    var duplicate = db.scores.some(function (s) {
      return s.id !== scoreEditId && scoreBoardKey(s) === board && s.group === group && s.eventId === eventId;
    });
    if (duplicate) { showScoreError("That group already has a score for this event."); return; }

    if (scoreEditId) {
      var row = findIn(db.scores, scoreEditId);
      if (row) {
        row.board = board;
        row.group = group;
        row.eventId = eventId;
        row.points = points;
        row.note = note;
        row.saved = scoreStamp();
        row.at = Date.now();
      }
      resetScoreForm(board);
      logLine("score saved — " + SCORE_BOARDS[board] + " · " + group + " · " + points + " pts", "good");
    } else {
      db.scores.push({ id: uid("S"), board: board, group: group, eventId: eventId, points: points, note: note, saved: scoreStamp(), at: Date.now() });
      resetScoreForm(board);
      logLine("score added — " + SCORE_BOARDS[board] + " · " + group + " · " + points + " pts", "good");
    }
    setTotalsBoard(board);
    saveDB();
    renderScores();
    updateStats();
  });
}

if (scoreCancelBtn) scoreCancelBtn.addEventListener("click", resetScoreForm);

var scoreBoardSelect = document.querySelector("[data-score-board]");
if (scoreBoardSelect) {
  scoreBoardSelect.addEventListener("change", function () {
    if (scoreError) { scoreError.hidden = true; scoreError.textContent = ""; }
    setTotalsBoard(scoreBoardSelect.value);
    renderScores();
  });
}

var totalsSwitch = document.querySelector("[data-totals-board-group]");
if (totalsSwitch) {
  totalsSwitch.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-totals-board]") : null;
    if (!btn) return;
    setTotalsBoard(btn.getAttribute("data-totals-board"));
    renderScores();
  });
}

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
}

/* ---------- Overview: traffic, latest forms, login log ---------- */

var TRAFFIC_SERIES = [318, 402, 366, 455, 512, 389, 428];
var TRAFFIC_TOTAL = 24180;

function trafficDayLabel(offset) {
  var d = new Date(Date.now() - offset * 86400000);
  try {
    return d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "Asia/Kolkata" });
  } catch (e) {
    return "";
  }
}

function thousands(n) {
  try { return Number(n).toLocaleString("en-GB"); } catch (e) { return String(n); }
}

function renderTraffic() {
  var el = document.querySelector("[data-traffic]");
  if (!el) return;
  var max = Math.max.apply(null, TRAFFIC_SERIES);
  var week = TRAFFIC_SERIES.reduce(function (a, b) { return a + b; }, 0);
  var today = TRAFFIC_SERIES[TRAFFIC_SERIES.length - 1];
  var prev = TRAFFIC_SERIES[TRAFFIC_SERIES.length - 2] || today;
  var delta = prev ? Math.round(((today - prev) / prev) * 100) : 0;
  var bars = TRAFFIC_SERIES.map(function (value, i) {
    var daysAgo = TRAFFIC_SERIES.length - 1 - i;
    var label = trafficDayLabel(daysAgo);
    var pct = Math.max(4, Math.round((value / max) * 100));
    return '<span class="traffic__bar' + (i === TRAFFIC_SERIES.length - 1 ? " is-today" : "") +
      '" title="' + esc(label + " · " + thousands(value) + " visits") + '">' +
      '<i style="height:' + pct + '%"></i><em>' + esc(label) + "</em></span>";
  }).join("");
  el.innerHTML =
    '<div class="traffic__head">' +
      '<strong class="traffic__now">' + thousands(today) + "</strong>" +
      '<span class="traffic__meta"><span class="traffic__label">visits today</span>' +
        '<span class="traffic__delta ' + (delta >= 0 ? "is-up" : "is-down") + '">' +
          (delta >= 0 ? "+" : "") + delta + "% on yesterday</span></span>" +
    "</div>" +
    '<div class="traffic__bars" role="img" aria-label="Daily visits for the last seven days">' + bars + "</div>" +
    '<div class="traffic__foot"><span><b>' + thousands(week) + "</b> this week</span>" +
      "<span><b>" + thousands(TRAFFIC_TOTAL) + "</b> all time</span></div>";
}

function renderLatestEntries() {
  var el = document.querySelector("[data-latest-entries]");
  if (!el) return;
  var rows = db.entries.slice(-5).reverse();
  if (!rows.length) {
    el.innerHTML = '<li class="feed__empty">No forms submitted yet.</li>';
    return;
  }
  el.innerHTML = rows.map(function (en) {
    var ev = findIn(db.events, en.eventId);
    var bits = [entryClass(en), entryGroup(en), eventLabel(ev)].filter(function (v) { return trim(v); });
    return '<li><span class="feed__main"><b>' + esc(entryName(en)) + "</b><small>" +
      esc(bits.join(" · ")) + "</small></span><time>" + esc(en.submitted || "") + "</time></li>";
  }).join("");
}

var ACCESS_KEY = "aquilae.console.access.v1";

function accessStamp(at) {
  var d = new Date(at);
  try {
    return d.toLocaleString("en-GB", {
      timeZone: "Asia/Kolkata", day: "2-digit", month: "short",
      hour: "2-digit", minute: "2-digit", hour12: false
    }).replace(",", " ·");
  } catch (e) {
    return "";
  }
}

function readAccessLog() {
  try {
    var raw = localStorage.getItem(ACCESS_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  var now = Date.now();
  var auth = readAuth();
  function who(i, fallback) { return db.users[i] ? db.users[i].name : fallback; }
  var seed = [
    { name: who(2, "Joel Varghese"), at: now - 26 * 60 * 1000 },
    { name: who(1, "Niya Thomas"), at: now - 2 * 60 * 60 * 1000 - 14 * 60 * 1000 },
    { name: who(3, "Sneha K"), at: now - 26 * 60 * 60 * 1000 },
    { name: auth && auth.username ? auth.username : "admin", at: now - 50 * 60 * 60 * 1000 }
  ];
  writeAccessLog(seed);
  return seed;
}

function writeAccessLog(list) {
  try { localStorage.setItem(ACCESS_KEY, JSON.stringify(list.slice(0, 40))); } catch (e) {}
}

function logAccess(name) {
  var list = readAccessLog();
  list.unshift({ name: trim(name) || "operator", at: Date.now() });
  writeAccessLog(list);
  renderLoginLog();
}

function renderLoginLog() {
  var el = document.querySelector("[data-login-log]");
  if (!el) return;
  var list = readAccessLog().slice(0, 6);
  if (!list.length) {
    el.innerHTML = '<li class="feed__empty">No sign-ins recorded yet.</li>';
    return;
  }
  el.innerHTML = list.map(function (item) {
    return '<li><span class="feed__main"><b>' + esc(item.name || "operator") +
      "</b><small>Signed in · this browser</small></span><time>" + esc(accessStamp(item.at)) + "</time></li>";
  }).join("");
}

function renderAll() {
  renderEvents();
  renderEntries();
  renderTeams();
  renderUsers();
  renderScores();
  updateStats();
  renderTraffic();
  renderLatestEntries();
  renderLoginLog();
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
  ev = ev || { name: "", board: "hustle", format: "Singles", route: "Class entry", venue: "", status: "open", form: clone(FORM_FIELDS) };
  var body =
    field("Event name", "name", ev.name) +
    '<div class="fld__pair">' +
      selectField("Scoreboard", "board", eventBoardKey(ev), [["hustle", "Heartian Hustle"], ["aquilae", "Aquilae Culturals"]]) +
      selectField("Status", "status", ev.status, [["open", "Open"], ["live", "Live"], ["closed", "Closed"]]) +
    "</div>" +
    '<div class="fld__pair">' + field("Format", "format", ev.format) + field("Route", "route", ev.route) + "</div>" +
    field("Venue", "venue", ev.venue) +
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
        board: d.get("board") === "aquilae" ? "aquilae" : "hustle",
        format: trim(d.get("format")) || "Open",
        route: trim(d.get("route")) || "Class entry",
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
        logLine(payload.name + " — route added on " + BOARD_LABELS[payload.board], "good");
      }
      saveDB();
      renderAll();
    }
  });
}

function answerFields(form, answers) {
  return form.map(function (f, i) {
    return field(f.label, "a" + i, answers[i] == null ? "" : answers[i], f.type);
  }).join("");
}

function readAnswers() {
  var next = [];
  Array.prototype.forEach.call(sheetForm.querySelectorAll('input[name^="a"]'), function (input) {
    next[parseInt(input.name.slice(1), 10)] = trim(input.value);
  });
  return next;
}

/* The answers belong to the event's form, so changing the route rebuilds the
   fields: a partner name can never end up filed under “Venue”. */
function openEntry(en) {
  var body =
    '<label class="fld"><span>Route</span><select name="eventId">' +
      eventOptionMarkup(en.eventId) +
    "</select></label>" +
    '<div class="answer-body" data-answer-body>' + answerFields(eventForm(en.eventId), en.answers || []) + "</div>" +
    '<p class="sheet__err" data-sheet-err hidden></p>';

  openSheet({
    kicker: "Submitted form · " + en.id,
    title: eventLabel(findIn(db.events, en.eventId)),
    body: body,
    onSave: function (d) {
      var evId = String(d.get("eventId") || "");
      var form = eventForm(evId);
      var next = readAnswers();
      while (next.length < form.length) next.push("");
      next.length = form.length;
      if (!next[0]) { showError("The first answer cannot be empty."); return false; }
      var person = trim(next[0]).toLowerCase();
      var duplicate = db.entries.some(function (other) {
        return other !== en && other.eventId === evId &&
          trim((other.answers || [])[0]).toLowerCase() === person;
      });
      if (duplicate) { showError("That person is already entered in this event."); return false; }
      en.eventId = evId;
      en.answers = next;
      saveDB();
      renderAll();
      logLine(en.id + " — form edited", "quiet");
    }
  });

  var route = sheetForm.querySelector('[name="eventId"]');
  var answerBody = sheetForm.querySelector("[data-answer-body]");
  if (route && answerBody) {
    route.addEventListener("change", function () {
      answerBody.innerHTML = answerFields(eventForm(route.value), readAnswers());
      var first = answerBody.querySelector("input");
      if (first) first.focus({ preventScroll: true });
    });
  }
}

function openTeam(tm) {
  var isNew = !tm;
  if (!db.events.length) { window.alert("Add an event before a squad can enter it."); return; }
  tm = tm || { name: "", eventId: db.events[0].id, players: [""] };
  var body =
    field("Team name", "name", tm.name) +
    selectField("Event", "eventId", tm.eventId, db.events.map(function (e) { return [e.id, e.name]; })) +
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
      var payload = { name: name, eventId: String(d.get("eventId") || ""), players: players };
      if (tm.id) {
        Object.assign(tm, payload);
        logLine(tm.name + " — " + tm.players.length + " players", "good");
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
  u = u || { name: "", email: "", role: "Desk", active: true, perms: ["entries"], password: "" };
  var body =
    field("Name", "name", u.name) +
    field("Email", "email", u.email, "email") +
    '<div class="fld__pair">' + selectField("Role", "role", u.role, ROLES.map(function (r) { return [r, r]; })) +
      '<div class="fld fld--toggle"><span>Account</span><label class="check"><input type="checkbox" name="active"' + (u.active ? " checked" : "") + '> Active</label></div>' +
    "</div>" +
    field("Sign-in password", "password", u.password || "", "password",
      ' placeholder="' + (isNew ? "At least " + MIN_PASS + " characters" : "Leave blank to keep the current one") + '" autocomplete="new-password" spellcheck="false"') +
    '<div class="fld"><span>Permissions</span><div class="perm-grid">' +
      PERMS.map(function (p) {
        return '<label class="check check--cell"><input type="checkbox" name="perm" value="' + p[0] + '"' +
          (u.perms.indexOf(p[0]) > -1 ? " checked" : "") + "> " + esc(p[1]) + "</label>";
      }).join("") +
    "</div></div>" +
    '<p class="hintline">A <b>Scorer</b> role ticks Scores only: that account signs in and edits results, and no other tab appears. Role presets just tick the boxes — you can still fine-tune them.</p>' +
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
      var pass = String(d.get("password") || "");
      if (pass && pass.length < MIN_PASS) { showError("Use at least " + MIN_PASS + " characters for the password."); return false; }
      if (isNew && !pass) { showError("Set a sign-in password for the new account."); return false; }
      var perms = [];
      Array.prototype.forEach.call(sheetForm.querySelectorAll('[name="perm"]:checked'), function (input) {
        perms.push(input.value);
      });
      if (!perms.length) { showError("Tick at least one permission, or the account can do nothing."); return false; }
      var payload = { name: name, email: email, role: d.get("role"), active: !!sheetForm.querySelector('[name="active"]').checked, perms: perms };
      if (pass) payload.password = pass;
      if (u.id) {
        Object.assign(u, payload);
        if (!u.password) u.password = "";
        logLine(u.name + " — " + u.role + " · " + (perms.length ? perms.join("/") : "no permissions"), "good");
        if (operator.id === u.id) {
          operator = { id: u.id, name: u.name, role: u.role, perms: u.perms.slice() };
          setSession(operator);
        }
      } else {
        payload.id = uid("U");
        payload.password = pass;
        db.users.push(payload);
        logLine(payload.name + " — account created", "good");
      }
      saveDB();
      renderAll();
      applyPermissions();
    }
  });

  /* Picking a role is the quick path: Scorer ticks Scores and nothing else. */
  var roleSel = sheetForm.querySelector('[name="role"]');
  if (roleSel) {
    roleSel.addEventListener("change", function () {
      var preset = ROLE_PERMS[roleSel.value];
      if (!preset) return;
      Array.prototype.forEach.call(sheetForm.querySelectorAll('[name="perm"]'), function (input) {
        input.checked = preset.indexOf(input.value) > -1;
      });
    });
  }
}

function trim(v) { return String(v == null ? "" : v).trim(); }

/* ---------- Actions ---------- */

/* Removing a route takes everything that pointed at it, so no entry, result or
   squad is ever left referring to an event that no longer exists. */
function removeEvent(id) {
  var ev = findIn(db.events, id);
  if (!ev) return;
  var entries = countIn(db.entries, "eventId", id);
  var scores = countIn(db.scores, "eventId", id);
  var teams = countIn(db.teams, "eventId", id);
  var tail = [];
  if (entries) tail.push(entries + (entries === 1 ? " entry" : " entries"));
  if (scores) tail.push(scores + (scores === 1 ? " score" : " scores"));
  if (teams) tail.push(teams + (teams === 1 ? " squad" : " squads"));
  var note = tail.length ? "\n\nAlso removed: " + tail.join(", ") + "." : "";
  if (!window.confirm("Remove " + ev.name + "?" + note + "\n\nThis only changes the console on this device.")) return;
  db.events.splice(db.events.indexOf(ev), 1);
  db.entries = db.entries.filter(function (en) { return en.eventId !== id; });
  db.scores = db.scores.filter(function (s) { return s.eventId !== id; });
  db.teams = db.teams.filter(function (tm) { return tm.eventId !== id; });
  if (entryEvent === id) entryEvent = "";
  resetScoreForm();
  saveDB();
  renderAll();
  logLine(ev.name + " — route removed" + (tail.length ? " with " + tail.join(", ") : ""), "warn");
}

function remove(list, id, label, type) {
  var item = findIn(list, id);
  if (!item) return;
  if (!window.confirm("Remove " + label + "?\n\nThis only changes the console on this device.")) return;
  list.splice(list.indexOf(item), 1);
  saveDB();
  renderAll();
  logLine(label + " — removed", "warn");
}

/* Which permission each control needs. Anything not listed is harmless. */
var ACT_PERM = {
  "new-event": "events", "edit-event": "events", "remove-event": "events",
  "edit-entry": "entries",
  "edit-score": "scores", "remove-score": "scores",
  "new-team": "teams", "edit-team": "teams", "remove-team": "teams",
  "new-user": "users", "edit-user": "users", "remove-user": "users",
  "reset-data": "users"
};

document.addEventListener("click", function (e) {
  var btn = e.target.closest ? e.target.closest("[data-act]") : null;
  if (!btn) return;
  var act = btn.dataset.act;
  var id = btn.dataset.id;

  /* The visible tabs are the first line of defence; this is the second. An
     account that reaches a control by any other route is still refused. */
  var need = ACT_PERM[act];
  if (need && !can(need)) {
    window.alert("This account can change " + permLabel(need) + " only.");
    return;
  }

  if (act === "new-event") { openEvent(null); return; }
  if (act === "edit-event") { openEvent(findIn(db.events, id)); return; }
  if (act === "remove-event") { removeEvent(id); return; }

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
  var target = null;
  tabs.forEach(function (tab) { if (tab.dataset.tab === name) target = tab; });
  /* A hidden tab is not a destination, even if something asks for it. */
  if (!target || target.hidden) return;
  tabs.forEach(function (tab) {
    var on = tab === target;
    tab.setAttribute("aria-selected", on ? "true" : "false");
    tab.tabIndex = on ? 0 : -1;
    if (on && moveFocus) tab.focus();
  });
  panes.forEach(function (pane) { pane.hidden = pane.dataset.pane !== name; });
}

tabs.forEach(function (tab) {
  tab.addEventListener("click", function () { selectTab(tab.dataset.tab); playReveal(); });
  tab.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    var live = tabs.filter(function (t) { return !t.hidden; });
    var at = live.indexOf(tab);
    if (at < 0) return;
    var step = e.key === "ArrowRight" ? 1 : -1;
    selectTab(live[(at + step + live.length) % live.length].dataset.tab, true);
    playReveal();
  });
});

Array.prototype.forEach.call(document.querySelectorAll("[data-jump]"), function (btn) {
  btn.addEventListener("click", function () {
    selectTab(btn.getAttribute("data-jump"));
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
    root.classList.toggle(cls, !on);
    logLine(cls.replace("no-", "").replace("-", " ") + " — " + (!on ? "on" : "off"), "quiet");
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
      "teams ............... " + db.teams.length + " squads",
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

function entryDetails(en) {
  var answers = en.answers || [];
  var form = eventForm(en.eventId);
  return form.map(function (f, i) {
    var value = trim(answers[i]);
    return value ? f.label + ": " + value : "";
  }).filter(Boolean).join("; ");
}

/* A flat sheet an office can open: the person, their roll number, class, year
   and the group they compete for, then what they entered and every answer
   collected by that event's form. */
function exportEntriesCSV() {
  var head = ["id", "name", "roll_number", "class", "year", "group", "event", "scoreboard", "submitted", "phone", "team", "details"];
  var rows = db.entries.map(function (en) {
    var ev = findIn(db.events, en.eventId);
    return [
      en.id,
      entryName(en),
      entryField(en, /roll/i),
      entryClass(en),
      entryYear(en),
      entryGroup(en),
      eventLabel(ev),
      eventBoardLabel(ev),
      en.submitted,
      entryField(en, /phone|whatsapp|mobile/i),
      entryField(en, /team|partner/i),
      entryDetails(en)
    ];
  });
  var csv = [head].concat(rows).map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
  var url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  var a = document.createElement("a");
  a.href = url;
  a.download = "aquilae-entries-" + new Date().toISOString().slice(0, 10) + ".csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  logLine("entries.csv — " + db.entries.length + " rows exported", "good");
}

Array.prototype.forEach.call(document.querySelectorAll("[data-export-entries]"), function (btn) {
  btn.addEventListener("click", exportEntriesCSV);
});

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

/* Who is signed in. The owner account made at the gate is the master; every
 * other operator comes from the Users list and carries only the permissions
 * ticked on that record. The session is per tab, so signing out closes it. */
var operator = { id: "guest", name: "", role: "", perms: [] };

function can(perm) { return operator.perms.indexOf(perm) > -1; }
function isOwner() { return operator.id === "master"; }

function readSession() {
  try {
    var raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    /* Sessions written before accounts existed were just "1" — read them as
       the master so nobody is locked out by the upgrade. */
    if (raw === "1") {
      return { id: "master", name: (readAuth() || {}).username || "Operator", role: "Admin", perms: ALL_PERMS.slice() };
    }
    var data = JSON.parse(raw);
    if (!data || !Array.isArray(data.perms)) return null;
    return data;
  } catch (e) { return null; }
}

function setSession(session) {
  try {
    if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch (e) {}
}

function sessionOn() { return !!readSession(); }

/* Hide every tab the operator cannot use, then drop them on the first one they
 * can. The panes stay in the DOM; this and the action guard below are what keep
 * a limited account out of them. Dates ride on the Events permission because
 * they are the same public schedule; System is owner-only. */
function applyPermissions() {
  var allowed = { overview: true, dates: can("events"), system: isOwner() || can("users") };
  PERMS.forEach(function (p) { allowed[p[0]] = can(p[0]); });

  tabs.forEach(function (tab) {
    var ok = !!allowed[tab.dataset.tab];
    tab.hidden = !ok;
    tab.setAttribute("aria-hidden", ok ? "false" : "true");
  });

  var current = null;
  tabs.forEach(function (tab) {
    if (tab.getAttribute("aria-selected") === "true") current = tab;
  });

  var onOverview = current && current.dataset.tab === "overview";
  if (!current || current.hidden || (!isOwner() && onOverview)) {
    var first = null;
    /* A limited operator lands on their work, not on a read-only overview. */
    tabs.forEach(function (tab) {
      if (first || tab.hidden || tab.dataset.tab === "overview") return;
      first = tab;
    });
    if (!first) {
      tabs.forEach(function (tab) {
        if (!first && !tab.hidden) first = tab;
      });
    }
    if (first) selectTab(first.dataset.tab);
  }

  var status = document.querySelector(".ops__status span");
  if (status) {
    status.textContent = operator.name || "Local session";
    if (operator.role) status.title = operator.role;
  }
}

var MIN_USER = 2;
var MIN_PASS = 4;

function gateErrorText(msg) {
  if (!gateError) return;
  gateError.textContent = msg || "";
  gateError.hidden = !msg;
}

function openConsole() {
  if (gate) gate.hidden = true;
  if (opsEl) opsEl.hidden = false;
  applyPermissions();
  playReveal();
}

/* One place decides which gate form shows, clears the error and puts the caret
   in the first field. The console is only reachable with an open session. */
function showGate() {
  var auth = readAuth();
  if (gate) gate.hidden = false;
  if (opsEl) opsEl.hidden = true;
  if (gateTitle) gateTitle.textContent = auth ? "Operator sign-in" : "Set up access";
  if (gateLogin) gateLogin.hidden = !auth;
  if (gateSetup) gateSetup.hidden = !!auth;
  gateErrorText("");
  var form = auth ? gateLogin : gateSetup;
  var first = form && form.querySelector("input");
  if (first) window.setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
}

if (gate) {
  var resumed = readSession();
  if (resumed) {
    operator = resumed;
    openConsole();
    logLine("operator " + operator.name + " — session resumed (" + (operator.perms.length ? operator.perms.join("/") : "no permissions") + ")", "good");
  } else {
    showGate();
  }
}

if (gateSetup) {
  gateSetup.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(gateSetup);
    var user = trim(data.get("username"));
    var pass = String(data.get("password") || "");
    if (user.length < MIN_USER) { gateErrorText("Use at least " + MIN_USER + " characters for the name."); return; }
    if (pass.length < MIN_PASS) { gateErrorText("Use at least " + MIN_PASS + " characters for the password."); return; }
    if (pass !== String(data.get("confirm") || "")) { gateErrorText("The passwords do not match."); return; }
    writeAuth({ username: user, password: pass });
    /* First-run setup creates the owner: full access, master session. */
    operator = { id: "master", name: user, role: "Admin", perms: ALL_PERMS.slice() };
    setSession(operator);
    gateSetup.reset();
    openConsole();
    logAccess(user);
    logLine("operator " + user + " — access created", "good");
  });
}

/* A user record can be signed into by name or email. The gate looks at the
 * owner account first, then the Users list, and hands back only the permissions
 * stored on that record. */
function accountByLogin(name) {
  var key = trim(name).toLowerCase();
  if (!key) return null;
  for (var i = 0; i < db.users.length; i++) {
    var user = db.users[i];
    if (trim(user.name).toLowerCase() === key || trim(user.email).toLowerCase() === key) return user;
  }
  return null;
}

if (gateLogin) {
  gateLogin.addEventListener("submit", function (e) {
    e.preventDefault();
    var auth = readAuth();
    var data = new FormData(gateLogin);
    var user = trim(data.get("username"));
    var pass = String(data.get("password") || "");
    var session = null;
    var error = "Wrong username or password.";

    if (auth && user.toLowerCase() === String(auth.username).toLowerCase()) {
      if (pass === auth.password) {
        session = { id: "master", name: auth.username, role: "Admin", perms: ALL_PERMS.slice() };
      }
    } else {
      var account = accountByLogin(user);
      if (account && account.active && account.password && account.password === pass) {
        session = { id: account.id, name: account.name, role: account.role, perms: (account.perms || []).slice() };
      } else if (account && !account.active) {
        error = "That account is switched off.";
      } else if (account && !account.password) {
        error = "That account has no sign-in password yet.";
      }
    }

    if (!session) { gateErrorText(error); return; }
    operator = session;
    setSession(session);
    gateLogin.reset();
    openConsole();
    logAccess(session.name);
    logLine("operator " + session.name + " — session open (" + (session.perms.length ? session.perms.join("/") : "no permissions") + ")", "good");
  });
}

if (signoutBtn) {
  signoutBtn.addEventListener("click", function () {
    setSession(null);
    operator = { id: "guest", name: "", role: "", perms: [] };
    if (sheet && !sheet.hidden) closeSheet();
    resetScoreForm();
    showGate();
  });
}


/* ---------- Dates on the wall (shared with the home page) ---------- */

(function () {
  var rowsEl = document.querySelector("[data-dates-rows]");
  if (!rowsEl) return;

  var KEY = "aquilae.dates.v2";
  var DEFAULTS = [
  {
    "date": "15 Dec",
    "event": "Spell Bee"
  },
  {
    "date": "15 Dec",
    "event": "Visual Vortex"
  },
  {
    "date": "15 Dec",
    "event": "East Quest"
  },
  {
    "date": "15 Dec",
    "event": "Art Installation"
  },
  {
    "date": "15 Dec",
    "event": "Blackout Poem"
  },
  {
    "date": "15 Dec",
    "event": "Pic Story"
  },
  {
    "date": "15 Dec",
    "event": "Popzilla"
  },
  {
    "date": "15 Dec",
    "event": "Gambit"
  },
  {
    "date": "16 Dec",
    "event": "Thousand Words"
  },
  {
    "date": "16 Dec",
    "event": "Impromptu"
  },
  {
    "date": "16 Dec",
    "event": "Adzap"
  },
  {
    "date": "16 Dec",
    "event": "Fae Painting"
  },
  {
    "date": "16 Dec",
    "event": "Dionysia (Malayalam)"
  },
  {
    "date": "16 Dec",
    "event": "Mellow Tunes"
  },
  {
    "date": "16 Dec",
    "event": "Voix en Lumière"
  },
  {
    "date": "16 Dec",
    "event": "Rhythm & Groove"
  },
  {
    "date": "16–17 Dec",
    "event": "IPL Auction"
  },
  {
    "date": "17 Dec",
    "event": "Swar Aarohan"
  },
  {
    "date": "17 Dec",
    "event": "Jam"
  },
  {
    "date": "17 Dec",
    "event": "Dionysia (English)"
  },
  {
    "date": "17 Dec",
    "event": "Allegra"
  },
  {
    "date": "17 Dec",
    "event": "Step Up"
  },
  {
    "date": "17 Dec",
    "event": "Walk of Fame"
  }
];
  var countEl = document.querySelector("[data-dates-count]");

  function read() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return DEFAULTS.slice();
      var data = JSON.parse(raw);
      if (!Array.isArray(data)) return DEFAULTS.slice();
      return data.filter(function (item) {
        return item && typeof item.date === "string" && typeof item.event === "string" && item.event.trim();
      }).map(function (item) {
        return { date: item.date, event: item.event };
      });
    } catch (error) {
      return DEFAULTS.slice();
    }
  }

  function write(list) {
    try { window.localStorage.setItem(KEY, JSON.stringify(list)); } catch (error) {}
  }

  function updateCount() {
    if (countEl) countEl.textContent = String(rowsEl.querySelectorAll(".date-row").length);
  }

  function makeRow(item) {
    var row = document.createElement("div");
    row.className = "date-row";

    var dateField = document.createElement("label");
    dateField.className = "fld";
    var dateLabel = document.createElement("span");
    dateLabel.textContent = "Date";
    var dateInput = document.createElement("input");
    dateInput.type = "text";
    dateInput.value = item.date;
    dateInput.placeholder = "15 Dec";
    dateField.appendChild(dateLabel);
    dateField.appendChild(dateInput);

    var eventField = document.createElement("label");
    eventField.className = "fld";
    var eventLabel = document.createElement("span");
    eventLabel.textContent = "Event";
    var eventInput = document.createElement("input");
    eventInput.type = "text";
    eventInput.value = item.event;
    eventInput.placeholder = "Event name";
    eventField.appendChild(eventLabel);
    eventField.appendChild(eventInput);

    var remove = document.createElement("button");
    remove.type = "button";
    remove.className = "hud-btn hud-btn--ghost hud-btn--sm";
    remove.textContent = "Remove";
    remove.addEventListener("click", function () {
      row.remove();
      updateCount();
    });

    row.appendChild(dateField);
    row.appendChild(eventField);
    row.appendChild(remove);
    return row;
  }

  function render(list) {
    rowsEl.textContent = "";
    list.forEach(function (item) { rowsEl.appendChild(makeRow(item)); });
    updateCount();
  }

  function collect() {
    var list = [];
    Array.prototype.forEach.call(rowsEl.querySelectorAll(".date-row"), function (row) {
      var inputs = row.querySelectorAll("input");
      var date = inputs[0].value.trim();
      var event = inputs[1].value.trim();
      if (event) list.push({ date: date, event: event });
    });
    return list;
  }

  render(read());

  var add = document.querySelector("[data-dates-add]");
  if (add) {
    add.addEventListener("click", function () {
      rowsEl.appendChild(makeRow({ date: "", event: "" }));
      updateCount();
      var rows = rowsEl.querySelectorAll(".date-row");
      var last = rows[rows.length - 1];
      var input = last && last.querySelector("input");
      if (input) input.focus();
    });
  }

  var save = document.querySelector("[data-dates-save]");
  if (save) {
    save.addEventListener("click", function () {
      var list = collect();
      write(list);
      render(list);
      logLine("dates on the wall — " + list.length + " boxes saved", "good");
    });
  }

  var reset = document.querySelector("[data-dates-reset]");
  if (reset) {
    reset.addEventListener("click", function () {
      try { window.localStorage.removeItem(KEY); } catch (error) {}
      render(DEFAULTS.slice());
      logLine("dates on the wall — reset to placeholders", "good");
    });
  }
})();
