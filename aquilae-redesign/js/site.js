/* Loading bar: fill while the document loads, then fade out. */
(function () {
  var bar = document.querySelector("[data-loadbar]");
  if (!bar) return;
  var finish = function () { bar.classList.add("is-done"); };
  requestAnimationFrame(function () { bar.classList.add("is-live"); });
  if (document.readyState === "complete") finish();
  else window.addEventListener("load", finish, { once: true });
  window.setTimeout(finish, 5000);
})();

/* Aquilae site behaviour: nav, footer year, live status, ticker strips and
   additive scroll reveals. No third-party scripts; everything stays readable
   if this file fails. */
(function () {
  var menu = document.querySelector("[data-menu]");
  var openBtn = document.querySelector("[data-menu-open]");
  var closeBtn = document.querySelector("[data-menu-close]");
  var root = document.documentElement;

  function setMenu(open) {
    if (!menu || !openBtn) return;
    menu.setAttribute("data-open", String(open));
    menu.setAttribute("aria-hidden", String(!open));
    openBtn.setAttribute("aria-expanded", String(open));
    root.classList.toggle("menu-open", open);
    if (open) {
      menu.removeAttribute("inert");
      menu.focus({ preventScroll: true });
    } else {
      menu.setAttribute("inert", "");
      openBtn.focus({ preventScroll: true });
    }
  }

  if (menu && openBtn) {
    menu.setAttribute("inert", "");
    openBtn.addEventListener("click", function () { setMenu(true); });
    if (closeBtn) closeBtn.addEventListener("click", function () { setMenu(false); });
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (event) {
      if (menu.getAttribute("data-open") !== "true") return;
      if (event.key === "Escape") { setMenu(false); return; }
      if (event.key !== "Tab") return;
      var focusable = menu.querySelectorAll('a[href], button:not([disabled])');
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === menu)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  /* Split menu labels into characters so a hover can lift them in a wave. */
  Array.prototype.forEach.call(document.querySelectorAll(".menu__label"), function (label) {
    var text = (label.textContent || "").replace(/\s+/g, " ").trim();
    if (!text) return;
    var link = label.closest(".menu__link");
    if (link) link.setAttribute("aria-label", text);
    label.setAttribute("aria-hidden", "true");
    label.textContent = "";
    for (var i = 0; i < text.length; i++) {
      var ch = document.createElement("span");
      ch.className = "menu__ch";
      ch.style.setProperty("--i", i);
      ch.textContent = text.charAt(i) === " " ? "\u00a0" : text.charAt(i);
      label.appendChild(ch);
    }
  });

  var head = document.querySelector(".site-head");
  if (head) {
    var syncHead = function () {
      head.classList.toggle("is-stuck", window.scrollY > 12);
    };
    syncHead();
    window.addEventListener("scroll", syncHead, { passive: true });
  }

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Ticker strips: enough repeats to cover the strip twice, sized so the
     scroll speed stays constant and the animated layer stays small. */
  Array.prototype.forEach.call(document.querySelectorAll(".sep"), function (sep) {
    if (sep.hasAttribute("data-marquee")) return;
    var seed = sep.querySelector("span");
    if (!seed) return;
    var text = seed.textContent.replace(/\s+/g, " ").trim();
    if (!text) return;
    var track = document.createElement("div");
    track.className = "sep__track";
    var part = document.createElement("b");
    part.textContent = text;
    track.appendChild(part);
    sep.replaceChild(track, seed);
    sep.setAttribute("data-marquee", "");

    var unit = part.getBoundingClientRect().width + 32;
    var copies = Math.max(4, Math.ceil((sep.clientWidth * 2) / unit) + 1);
    if (copies % 2) copies += 1;
    for (var i = 1; i < copies; i++) track.appendChild(part.cloneNode(true));
    track.style.animationDuration = Math.round((unit * copies) / 2 / 55) + "s";

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          sep.classList.toggle("is-paused", !entry.isIntersecting);
        });
      }, { rootMargin: "120px 0px" }).observe(sep);
    }
  });

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;

  var targets = [];
  Array.prototype.forEach.call(document.querySelectorAll("[data-reveal-item]"), function (el) {
    targets.push(el);
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-reveal]"), function (group) {
    if (!group.querySelector("[data-reveal-item]")) targets.push(group);
  });
  if (!targets.length) return;

  document.documentElement.classList.add("reveal-on");

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

  targets.forEach(function (el) { observer.observe(el); });

  /* Safety net: never leave content hidden if the observer misses an element. */
  window.setTimeout(function () {
    document.documentElement.classList.remove("reveal-on");
  }, 8000);
})();

/* Dates on the wall: edit, remove and add boxes, saved in this browser. */
(function () {
  var grid = document.querySelector("[data-date-grid]");
  if (!grid) return;

  var KEY = "aquilae.dates.v1";
  var DEFAULTS = [
  {
    "date": "23 Nov",
    "event": "Badminton"
  },
  {
    "date": "25 Nov",
    "event": "Chess"
  },
  {
    "date": "25 Nov",
    "event": "Carroms"
  },
  {
    "date": "25–27 Nov",
    "event": "Arm Wrestling"
  },
  {
    "date": "26–27 Nov",
    "event": "Table Tennis"
  },
  {
    "date": "26–27 Nov",
    "event": "Football 7-a-side"
  },
  {
    "date": "26–27 Nov",
    "event": "Basketball 3x3"
  },
  {
    "date": "27 Nov",
    "event": "Throw In"
  },
  {
    "date": "30 Nov",
    "event": "Penalty Shootout"
  },
  {
    "date": "30 Nov",
    "event": "Final standings"
  },
  {
    "date": "16–17 Dec",
    "event": "December fixtures"
  }
];
  var editor = document.querySelector("[data-date-editor]");
  var rowsBox = editor ? editor.querySelector("[data-date-rows]") : null;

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

  function save(list) {
    try { window.localStorage.setItem(KEY, JSON.stringify(list)); } catch (error) {}
  }

  function tile(item) {
    var li = document.createElement("li");
    li.className = "date-card";
    var date = document.createElement("span");
    date.className = "date-card__date";
    date.textContent = item.date || "Date TBC";
    var name = document.createElement("span");
    name.className = "date-card__name";
    name.textContent = item.event;
    li.appendChild(date);
    li.appendChild(name);
    return li;
  }

  function render(list) {
    grid.textContent = "";
    list.forEach(function (item) { grid.appendChild(tile(item)); });
  }

  function row(item) {
    var wrap = document.createElement("div");
    wrap.className = "date-editor__row";
    var date = document.createElement("input");
    date.type = "text";
    date.value = item.date;
    date.placeholder = "23 Nov";
    date.setAttribute("aria-label", "Date");
    var name = document.createElement("input");
    name.type = "text";
    name.value = item.event;
    name.placeholder = "Event name";
    name.setAttribute("aria-label", "Event name");
    var remove = document.createElement("button");
    remove.type = "button";
    remove.className = "date-editor__remove";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Remove " + (item.event || "date"));
    remove.addEventListener("click", function () { wrap.remove(); });
    wrap.appendChild(date);
    wrap.appendChild(name);
    wrap.appendChild(remove);
    return wrap;
  }

  function fill(list) {
    rowsBox.textContent = "";
    list.forEach(function (item) { rowsBox.appendChild(row(item)); });
  }

  render(read());
  if (!editor || !rowsBox) return;

  var editButton = document.querySelector("[data-dates-edit]");
  if (editButton) {
    editButton.addEventListener("click", function () {
      fill(read());
      if (typeof editor.showModal === "function") editor.showModal();
      else editor.setAttribute("open", "");
    });
  }

  var add = editor.querySelector("[data-date-add]");
  if (add) {
    add.addEventListener("click", function () {
      rowsBox.appendChild(row({ date: "", event: "" }));
      var inputs = rowsBox.querySelectorAll(".date-editor__row:last-child input");
      if (inputs.length) inputs[0].focus();
    });
  }

  var reset = editor.querySelector("[data-date-reset]");
  if (reset) {
    reset.addEventListener("click", function () {
      try { window.localStorage.removeItem(KEY); } catch (error) {}
      render(DEFAULTS.slice());
      fill(DEFAULTS.slice());
    });
  }

  var commit = editor.querySelector("[data-date-save]");
  if (commit) {
    commit.addEventListener("click", function () {
      var list = [];
      Array.prototype.forEach.call(rowsBox.querySelectorAll(".date-editor__row"), function (line) {
        var inputs = line.querySelectorAll("input");
        var date = inputs[0].value.trim();
        var event = inputs[1].value.trim();
        if (event) list.push({ date: date, event: event });
      });
      save(list);
      render(list);
      editor.close();
    });
  }

  var close = editor.querySelector("[data-date-close]");
  if (close) close.addEventListener("click", function () { editor.close(); });
  editor.addEventListener("click", function (event) {
    if (event.target === editor) editor.close();
  });
})();
