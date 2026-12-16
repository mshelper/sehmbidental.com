/* Native scroll only. Nothing here is sent. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;

  function bootMap(el) {
    if (!window.L || typeof window.L.map !== "function" || el.dataset.ready) return;
    el.dataset.ready = "1";
    var lat = parseFloat(el.getAttribute("data-lat"));
    var lng = parseFloat(el.getAttribute("data-lng"));
    var map = window.L.map(el, { scrollWheelZoom: false, zoomControl: true }).setView([lat, lng], 16);
    window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19
    }).addTo(map);
    var icon = window.L.divIcon({
      className: "pin-wrap",
      html: '<div class="gold-pin"><i class="pin-glow"></i><span></span></div>',
      iconSize: [58, 58],
      iconAnchor: [29, 29]
    });
    window.L.marker([lat, lng], { icon: icon, keyboard: false, alt: "Unit 201, 2444 Hurontario Street" }).addTo(map);
    map.dragging.disable();
    map.scrollWheelZoom.disable();
    el._map = map;
    setTimeout(function () { map.invalidateSize(); }, 200);
  }

  function ensureLeaflet() {
    if (window.L && typeof window.L.map === "function") return Promise.resolve();
    return new Promise(function (resolve, reject) {
      if (!document.querySelector('link[href*="leaflet.css"]')) {
        var css = document.createElement("link");
        css.rel = "stylesheet";
        css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(css);
      }
      var script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = function () { resolve(); };
      script.onerror = reject;
      document.body.appendChild(script);
    });
  }

  function watchMaps() {
    var maps = document.querySelectorAll(".clinic-map");
    function arm(el) {
      ensureLeaflet().then(function () { bootMap(el); }).catch(function () {});
    }
    if (!("IntersectionObserver" in window)) {
      maps.forEach(arm);
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        arm(entry.target);
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "240px" });
    maps.forEach(function (el) { observer.observe(el); });
  }

  function watchFolders() {
    var folders = document.querySelectorAll(".folder");
    if (!folders.length) return;
    if (reduce || !("IntersectionObserver" in window)) {
      folders.forEach(function (el) { el.classList.add("is-open"); });
      return;
    }
    var queued = 0;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || entry.target.dataset.armed) return;
        entry.target.dataset.armed = "1";
        var wait = queued * 240;
        queued += 1;
        setTimeout(function () {
          entry.target.classList.add("is-open");
          queued = Math.max(0, queued - 1);
        }, wait);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.55 });
    folders.forEach(function (el) { observer.observe(el); });
  }

  function watchServices() {
    var cards = document.querySelectorAll(".svc");
    if (!cards.length) return;
    cards.forEach(function (el, i) { el.style.setProperty("--i", String(i % 4)); });
    function play(el) {
      el.classList.add("is-in");
      if (!reduce) el.classList.add("is-live");
    }
    if (!("IntersectionObserver" in window)) {
      cards.forEach(play);
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        play(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.35 });
    cards.forEach(function (el) { observer.observe(el); });
  }

  function bindMapCards() {
    document.querySelectorAll(".map-stage").forEach(function (stage) {
      var card = stage.querySelector(".map-card");
      var reopen = stage.querySelector(".map-reopen");
      var close = stage.querySelector(".map-x");
      var lock = stage.querySelector(".map-lock");
      var mapEl = stage.querySelector(".clinic-map");
      if (close && card && reopen) {
        close.addEventListener("click", function () {
          card.hidden = true;
          reopen.hidden = false;
        });
        reopen.addEventListener("click", function () {
          card.hidden = false;
          reopen.hidden = true;
        });
      }
      if (lock) {
        lock.addEventListener("click", function () {
          stage.classList.remove("is-locked");
          if (mapEl && mapEl._map) {
            mapEl._map.dragging.enable();
            mapEl._map.scrollWheelZoom.disable();
          }
        });
      }
      if ("IntersectionObserver" in window) {
        var lockObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) return;
            stage.classList.add("is-locked");
            if (mapEl && mapEl._map) mapEl._map.dragging.disable();
          });
        }, { threshold: 0.2 });
        lockObserver.observe(stage);
      }
    });
  }

  function bindGlass() {
    if (!fine) return;
    document.querySelectorAll(".glass").forEach(function (btn) {
      btn.addEventListener("pointermove", function (event) {
        var rect = btn.getBoundingClientRect();
        var x = ((event.clientX - rect.left) / rect.width) * 100;
        var y = ((event.clientY - rect.top) / rect.height) * 100;
        btn.style.setProperty("--gx", x.toFixed(1) + "%");
        btn.style.setProperty("--gy", y.toFixed(1) + "%");
      });
    });
  }

  function bindMorph() {
    document.querySelectorAll(".morph").forEach(function (pill) {
      var img = pill.querySelector(".morph-avatar img");
      if (img) {
        function ready() {
          if (img.naturalWidth) img.classList.add("is-ready");
        }
        img.addEventListener("load", ready);
        img.addEventListener("error", function () { img.remove(); });
        if (img.complete) ready();
      }
      pill.addEventListener("click", function () {
        var open = pill.classList.toggle("is-open");
        pill.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });
  }

  function bindCover() {
    document.querySelectorAll("[data-cover]").forEach(function (root) {
      var cards = Array.prototype.slice.call(root.querySelectorAll(".cover-card"));
      if (!cards.length) return;
      var active = Math.min(2, cards.length - 1);
      var startX = 0;
      var tracking = false;
      function paint() {
        cards.forEach(function (card, index) {
          card.style.setProperty("--offset", String(index - active));
          card.setAttribute("aria-current", index === active ? "true" : "false");
        });
      }
      function go(step) {
        active = (active + step + cards.length) % cards.length;
        paint();
      }
      root.addEventListener("pointerdown", function (event) {
        tracking = true;
        startX = event.clientX;
      });
      root.addEventListener("pointerup", function (event) {
        if (!tracking) return;
        tracking = false;
        var dx = event.clientX - startX;
        if (dx > 36) go(-1);
        else if (dx < -36) go(1);
      });
      root.addEventListener("pointercancel", function () { tracking = false; });
      cards.forEach(function (card, index) {
        card.addEventListener("click", function () {
          active = index;
          paint();
        });
      });
      var prev = root.parentElement.querySelector("[data-cover-prev]");
      var next = root.parentElement.querySelector("[data-cover-next]");
      if (prev) prev.addEventListener("click", function () { go(-1); });
      if (next) next.addEventListener("click", function () { go(1); });
      paint();
    });
  }

  function bindMenu() {
    var header = document.querySelector(".site-header");
    var button = document.querySelector(".menu-btn");
    var nav = document.getElementById("site-nav");
    if (!header || !button || !nav) return;
    button.addEventListener("click", function () {
      var open = header.classList.toggle("is-open");
      button.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        header.classList.remove("is-open");
        button.setAttribute("aria-expanded", "false");
      });
    });
  }

  function bindTilt() {
    if (!fine || reduce) return;
    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width - 0.5;
        var y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = "rotateX(" + (-y * 8).toFixed(2) + "deg) rotateY(" + (x * 10).toFixed(2) + "deg)";
      });
      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
      });
    });
  }

  watchMaps();
  watchFolders();
  watchServices();
  bindMapCards();
  bindTilt();
  bindGlass();
  bindMorph();
  bindCover();
  bindMenu();
})();
