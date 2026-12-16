/* Scroll, glass, and map motion. Nothing here is sent. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;

  function bootMap(el) {
    if (!window.L || typeof window.L.map !== "function" || el.dataset.ready) return;
    el.dataset.ready = "1";
    var lat = parseFloat(el.getAttribute("data-lat"));
    var lng = parseFloat(el.getAttribute("data-lng"));
    var narrow = window.innerWidth < 800;
    var map = window.L.map(el, { scrollWheelZoom: false, zoomControl: true }).setView([lat, lng], narrow ? 15 : 16);
    if (narrow) map.panBy([0, 150], { animate: false });
    window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19
    }).addTo(map);
    var icon = window.L.divIcon({
      className: "pin-wrap",
      html: '<div class="gold-pin"><i class="pin-glow"></i><span></span><em>Unit 201</em></div>',
      iconSize: [96, 72],
      iconAnchor: [48, 58]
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
    }, { rootMargin: "300px" });
    maps.forEach(function (el) { observer.observe(el); });
  }

  watchMaps();

  var path = document.querySelector("#gold-path");
  var why = document.querySelector("#why");
  var cards = document.querySelectorAll(".why-card");
  var length = 0;
  if (path) {
    length = path.getTotalLength();
    path.style.strokeDasharray = String(length);
    path.style.strokeDashoffset = reduce ? "0" : String(length);
  }

  function drawThread() {
    if (!path || !why || reduce) return;
    var rect = why.getBoundingClientRect();
    var view = window.innerHeight || 800;
    var progress = (view * 0.85 - rect.top) / (rect.height * 0.9);
    if (progress < 0) progress = 0;
    if (progress > 1) progress = 1;
    path.style.strokeDashoffset = String(length * (1 - progress));
    cards.forEach(function (card, index) {
      card.classList.toggle("is-in", progress > (index + 0.2) / cards.length);
    });
    var pin = document.querySelector(".pin-glow");
    if (pin) pin.classList.toggle("is-lit", progress > 0.92);
  }

  if (!reduce && path) {
    cards.forEach(function (card) { card.classList.remove("is-in"); });
    window.addEventListener("scroll", drawThread, { passive: true });
    drawThread();
  } else {
    cards.forEach(function (card) { card.classList.add("is-in"); });
  }

  if (reduce) return;

  if (window.gsap && window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);
  if (window.gsap) {
    window.gsap.from(".svc", {
      y: 36,
      opacity: 0,
      duration: 0.7,
      stagger: 0.06,
      ease: "power3.out",
      scrollTrigger: window.ScrollTrigger ? { trigger: ".svc-grid", start: "top 80%" } : undefined
    });
  }

  import("https://cdn.jsdelivr.net/npm/lenis@1.1.18/+esm").then(function (mod) {
    var Lenis = mod.default;
    if (!Lenis || !window.ScrollTrigger) return;
    var lenis = new Lenis({ autoRaf: true });
    lenis.on("scroll", window.ScrollTrigger.update);
    window.lenis = lenis;
  }).catch(function () {});

  if (fine) {
    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width - 0.5;
        var py = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = "rotateX(" + (-py * 7).toFixed(2) + "deg) rotateY(" + (px * 9).toFixed(2) + "deg)";
        card.style.setProperty("--mx", ((px + 0.5) * 100).toFixed(1) + "%");
        card.style.setProperty("--my", ((py + 0.5) * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
      });
    });
    var glass = document.querySelector(".glass");
    if (glass) {
      glass.addEventListener("pointermove", function (event) {
        var rect = glass.getBoundingClientRect();
        var x = ((event.clientX - rect.left) / rect.width) * 100;
        var y = ((event.clientY - rect.top) / rect.height) * 100;
        glass.style.setProperty("--gx", x.toFixed(1) + "%");
        glass.style.setProperty("--gy", y.toFixed(1) + "%");
      });
    }
  }
})();
