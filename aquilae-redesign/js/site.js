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

  /* A looping reel behind an opaque overlay still decodes every frame. Hold it
     while the menu is up so opening and closing stay on the compositor. */
  function holdVideos(open) {
    var reels = document.querySelectorAll("video");
    Array.prototype.forEach.call(reels, function (reel) {
      if (open) {
        if (!reel.paused) {
          reel.dataset.menuPaused = "1";
          reel.pause();
        }
      } else if (reel.dataset.menuPaused === "1") {
        delete reel.dataset.menuPaused;
        var played = reel.play();
        if (played && played.catch) played.catch(function () {});
      }
    });
  }

  function setMenu(open) {
    if (!menu || !openBtn) return;
    menu.setAttribute("data-open", String(open));
    menu.setAttribute("aria-hidden", String(!open));
    openBtn.setAttribute("aria-expanded", String(open));
    root.classList.toggle("menu-open", open);
    holdVideos(open);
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

/* Dates on the wall: render the boxes saved in the console. */
(function () {
  var grid = document.querySelector("[data-date-grid]");
  if (!grid) return;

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

  grid.textContent = "";
  read().forEach(function (item) { grid.appendChild(tile(item)); });
})();
