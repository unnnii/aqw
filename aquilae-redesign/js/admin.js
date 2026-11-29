/* Aquilae ops console — boot sequence and control-surface behaviour.
   Everything here is client-side UI state: no backend, no real permissions.
   Keep it that way until there is a server to check the operator. */

var root = document.documentElement;
var bootEl = document.querySelector("[data-boot-hud]");
var ops = document.querySelector(".ops");
var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

var seen = false;
try { seen = sessionStorage.getItem("aquilae.console") === "1"; } catch (e) {}
var forceBoot = /[?&]boot\b/.test(window.location.search);

/* ---------- Boot sequence ---------- */

function finishBoot(instant) {
  if (!bootEl || bootEl.dataset.done === "1") return;
  bootEl.dataset.done = "1";
  root.classList.add("hud-ready");
  if (instant) {
    bootEl.remove();
    window.setTimeout(playReveal, 60);
    return;
  }
  window.setTimeout(playReveal, 240);
  bootEl.classList.add("is-out");
  window.setTimeout(function () { if (bootEl.parentNode) bootEl.remove(); }, 460);
}

if (bootEl) {
  if (reduce || (seen && !forceBoot)) {
    finishBoot(true);
  } else {
    try { sessionStorage.setItem("aquilae.console", "1"); } catch (e) {}
    var pctEl = bootEl.querySelector("[data-boot-pct]");
    var stateEl = bootEl.querySelector("[data-boot-state]");
    var stages = [
      [0, "Handshake"],
      [700, "Mounting routes"],
      [1400, "Syncing entries"],
      [2000, "Granting operator"]
    ];
    var t0 = Date.now();
    var duration = 2450;
    (function tick() {
      var p = Math.min(1, (Date.now() - t0) / duration);
      if (pctEl) pctEl.textContent = ("00" + Math.round(p * 100)).slice(-3);
      for (var i = stages.length - 1; i >= 0; i--) {
        if (p * duration >= stages[i][0] && stateEl) { stateEl.textContent = stages[i][1]; break; }
      }
      if (p < 1) requestAnimationFrame(tick);
    })();
    window.setTimeout(function () { finishBoot(false); }, duration + 180);
    bootEl.addEventListener("click", function (e) {
      if (e.target.closest("[data-boot-skip]")) finishBoot(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") finishBoot(false);
    });
  }
}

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

/* ---------- Event log ---------- */

var logEl = document.querySelector("[data-log]");
var logCountEl = document.querySelector("[data-log-count]");

function pad(n) { return n < 10 ? "0" + n : String(n); }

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
  "registration queue — 34 entries held",
  "node handshake — complete"
].forEach(function (line, i, all) {
  logLine(all[all.length - 1 - i], "good");
});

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

var firstReveal = true;
var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#%+";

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
  Array.prototype.forEach.call(pane.querySelectorAll(".log > li"), function (el, i) {
    setDelay(el, afterTiles + 200 + i * 70);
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
      el.textContent = ("0" + Math.round(target * eased)).slice(-2);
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

/* ---------- Events board ---------- */

Array.prototype.forEach.call(document.querySelectorAll("[data-event]"), function (row) {
  var btn = row.querySelector("[data-event-toggle]");
  var chip = row.querySelector(".chip");
  var name = row.querySelector(".row__main b").textContent;
  if (!btn || !chip) return;
  btn.addEventListener("click", function () {
    var closing = row.dataset.status !== "closed";
    row.dataset.status = closing ? "closed" : "open";
    chip.className = "chip " + (closing ? "chip--off" : "chip--open");
    chip.textContent = closing ? "Closed" : "Open";
    btn.textContent = closing ? "Open" : "Close";
    logLine(name + " route — " + (closing ? "closed" : "reopened"), closing ? "warn" : "good");
  });
});

/* ---------- Entry queue ---------- */

var pendingEl = document.querySelector("[data-pending]");
var pending = pendingEl ? parseInt(pendingEl.textContent, 10) || 0 : 0;

Array.prototype.forEach.call(document.querySelectorAll("[data-entry]"), function (row) {
  var chip = row.querySelector(".chip");
  var approve = row.querySelector("[data-entry-approve]");
  var reject = row.querySelector("[data-entry-reject]");
  var name = row.querySelector(".row__main b").textContent;

  function resolve(pass) {
    row.classList.add("is-cleared");
    chip.className = "chip " + (pass ? "chip--pass" : "chip--fail");
    chip.textContent = pass ? "Approved" : "Rejected";
    if (approve) approve.disabled = true;
    if (reject) reject.disabled = true;
    pending = Math.max(0, pending - 1);
    if (pendingEl) pendingEl.textContent = pad(pending);
    logLine(name + " — " + (pass ? "approved" : "rejected"), pass ? "good" : "warn");
  }

  if (approve) approve.addEventListener("click", function () { resolve(true); });
  if (reject) reject.addEventListener("click", function () { resolve(false); });
});

/* ---------- Matches ---------- */

Array.prototype.forEach.call(document.querySelectorAll("[data-match]"), function (match) {
  var label = match.querySelector(".match__k").textContent;
  var names = Array.prototype.map.call(match.querySelectorAll(".match__name"), function (n) {
    return n.textContent;
  });

  Array.prototype.forEach.call(match.querySelectorAll("[data-step]"), function (btn) {
    btn.addEventListener("click", function () {
      var side = btn.closest(".match__side");
      var out = side && side.querySelector("[data-score]");
      if (!out) return;
      var next = (parseInt(out.textContent, 10) || 0) + parseInt(btn.dataset.step, 10);
      out.textContent = pad(Math.min(99, Math.max(0, next)));
    });
  });

  var post = match.querySelector("[data-post]");
  if (post) {
    post.addEventListener("click", function () {
      var scores = Array.prototype.map.call(match.querySelectorAll("[data-score]"), function (s) {
        return parseInt(s.textContent, 10) || 0;
      });
      match.classList.add("is-posted");
      post.disabled = true;
      Array.prototype.forEach.call(match.querySelectorAll("[data-step]"), function (b) { b.disabled = true; });
      logLine(label.split(" · ")[0] + " — " + names[0] + " " + scores[0] + ":" + scores[1] + " " + names[1], "good");
    });
  }
});

/* ---------- Diagnostics ---------- */

var diagEl = document.querySelector("[data-diag]");
var diagBtn = document.querySelector("[data-diagnose]");

if (diagBtn && diagEl) {
  var checks = [
    "route table ......... 10 routes / 9 sports",
    "entry queue ......... 34 held / 0 errors",
    "scoreboard feed ..... streaming",
    "venue clocks ........ Asia/Kolkata +00:00",
    "storage ............. localStorage reachable",
    "session ............. operator, read/write"
  ];
  diagBtn.addEventListener("click", function () {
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
      }, 260 * (i + 1));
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
