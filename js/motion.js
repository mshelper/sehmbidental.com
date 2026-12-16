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
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-open");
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
      if (!card || !reopen || !close) return;
      close.addEventListener("click", function () {
        card.hidden = true;
        reopen.hidden = false;
      });
      reopen.addEventListener("click", function () {
        card.hidden = false;
        reopen.hidden = true;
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
})();
