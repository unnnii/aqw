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

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Live line in the console: clock in IST and where we are in the week. */
  var consoleEl = document.querySelector(".console");
  if (consoleEl && !consoleEl.querySelector(".console__live")) {
    var live = document.createElement("span");
    live.className = "console__live";
    live.innerHTML = '<i aria-hidden="true"></i><b data-clock>--:--:--</b> IST \u00b7 <span data-day>\u2014</span>';
    consoleEl.appendChild(live);
    var clockEl = live.querySelector("[data-clock]");
    var dayEl = live.querySelector("[data-day]");
    var DAY = 86400000;
    var startUTC = Date.UTC(2026, 10, 23);
    var endUTC = Date.UTC(2026, 10, 30);

    var tickClock = function () {
      var now = new Date();
      try {
        clockEl.textContent = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false });
      } catch (e) {
        clockEl.textContent = now.toTimeString().slice(0, 8);
      }
      var today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      var label;
      if (today >= startUTC && today <= endUTC) {
        label = "DAY " + ("0" + (Math.round((today - startUTC) / DAY) + 1)).slice(-2) + " / 08";
      } else if (today < startUTC) {
        label = "T\u2212" + ("0" + Math.ceil((startUTC - today) / DAY)).slice(-2) + " DAYS";
      } else {
        label = "2026 ARCHIVE";
      }
      dayEl.textContent = label;
    };
    tickClock();
    window.setInterval(tickClock, 1000);
  }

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
