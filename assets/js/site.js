(function () {
  "use strict";
  var doc = document.documentElement;

  // Theme toggle
  var themeBtn = document.querySelector("[data-theme-toggle]");
  function currentTheme() {
    var t = doc.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function syncThemeLabel() {
    if (!themeBtn) return;
    var next = currentTheme() === "dark" ? "light" : "dark";
    themeBtn.setAttribute("aria-label", "Switch to " + next + " theme");
    themeBtn.setAttribute("title", "Switch to " + next + " theme");
  }
  if (themeBtn) {
    syncThemeLabel();
    themeBtn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      doc.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      syncThemeLabel();
    });
  }

  // Mobile navigation
  var menuBtn = document.querySelector("[data-menu-toggle]");
  var nav = document.getElementById("site-nav");
  if (menuBtn && nav) {
    var setMenu = function (open) {
      nav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    menuBtn.addEventListener("click", function () {
      var open = menuBtn.getAttribute("aria-expanded") !== "true";
      setMenu(open);
      // The nav precedes the toggle in DOM order, so move focus into it when opened.
      if (open) { var first = nav.querySelector("a"); if (first) first.focus(); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    window.matchMedia("(min-width: 881px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });
  }

  // System map: one active layer at a time
  document.querySelectorAll("[data-sysmap]").forEach(function (fig) {
    var keys = fig.querySelectorAll(".map-keys button");
    var layers = fig.querySelectorAll(".layer");
    var items = fig.querySelectorAll(".map-detail li");
    function select(id) {
      keys.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.layer === id)); });
      layers.forEach(function (g) { g.classList.toggle("on", g.dataset.layer === id); });
      items.forEach(function (li) { li.hidden = li.dataset.layer !== id; });
    }
    keys.forEach(function (b) { b.addEventListener("click", function () { select(b.dataset.layer); }); });
    layers.forEach(function (g) { g.addEventListener("click", function () { select(g.dataset.layer); }); });
    fig.classList.add("is-live");
    if (keys.length) select(keys[0].dataset.layer);
  });

  // Speaking filters
  document.querySelectorAll("[data-talks]").forEach(function (root) {
    var bar = root.querySelector("[data-filters]");
    var count = root.querySelector("[data-count]");
    var empty = root.querySelector("[data-empty]");
    if (!bar) return;
    var buttons = bar.querySelectorAll("button[data-filter]");
    var bodies = root.querySelectorAll("tbody");
    var total = root.querySelectorAll("tbody tr").length;
    function apply(filter) {
      var parts = filter.split(":"), shown = 0;
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.filter === filter)); });
      bodies.forEach(function (tb) {
        var first = true;
        tb.querySelectorAll("tr").forEach(function (tr) {
          var ok = filter === "all" ||
            (parts[0] === "kind" && tr.dataset.kind === parts[1]) ||
            (parts[0] === "topic" && (" " + tr.dataset.topics + " ").indexOf(" " + parts[1] + " ") > -1);
          tr.hidden = !ok;
          var y = tr.querySelector("td.y");
          if (ok) {
            shown++;
            if (y) y.textContent = first ? tb.dataset.year : "";
            first = false;
          }
        });
        tb.hidden = first;
      });
      if (count) count.textContent = filter === "all" ? total + " appearances" : shown + " of " + total + " appearances";
      if (empty) empty.hidden = shown > 0;
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        apply(b.getAttribute("aria-pressed") === "true" && b.dataset.filter !== "all" ? "all" : b.dataset.filter);
      });
    });
    bar.hidden = false;
  });

  // Copy-to-clipboard for bios
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var el = document.getElementById(btn.dataset.copy);
      if (!el || !navigator.clipboard) return;
      navigator.clipboard.writeText(el.textContent.trim()).then(function () {
        btn.textContent = "Copied";
        setTimeout(function () { btn.textContent = "Copy"; }, 1600);
      });
    });
  });
})();
