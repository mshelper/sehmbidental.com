/* Motion for the clinic site. Sample visuals only. Nothing here is sent. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;

  function bootMap(el) {
    if (!window.L || typeof window.L.map !== 'function' || el.dataset.ready) return;
    el.dataset.ready = '1';
    var lat = parseFloat(el.getAttribute('data-lat'));
    var lng = parseFloat(el.getAttribute('data-lng'));
    var narrow = window.innerWidth < 900;
    var map = window.L.map(el, { scrollWheelZoom: false, zoomControl: true }).setView([lat, lng], narrow ? 15 : 16);
    if (narrow) map.panBy([0, 150], { animate: false });
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19
    }).addTo(map);
    var icon = window.L.divIcon({
      className: 'pin-wrap',
      html: '<div class="gold-pin"><span></span><em>Unit 201</em></div>',
      iconSize: [90, 58],
      iconAnchor: [16, 46]
    });
    window.L.marker([lat, lng], { icon: icon, keyboard: false, alt: 'Unit 201, 2444 Hurontario Street' }).addTo(map);
    setTimeout(function () { map.invalidateSize(); }, 250);
    el._map = map;
  }

  function ensureLeaflet() {
    if (window.L && typeof window.L.map === 'function') return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(css);
      var script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = function () { resolve(); };
      script.onerror = reject;
      document.body.appendChild(script);
    });
  }

  function watchMaps() {
    var maps = document.querySelectorAll('.clinic-map');
    if (!maps.length) return;
    function arm(el) {
      ensureLeaflet().then(function () { bootMap(el); }).catch(function () {});
    }
    if (!('IntersectionObserver' in window)) {
      maps.forEach(arm);
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        arm(entry.target);
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '240px' });
    maps.forEach(function (el) { observer.observe(el); });
  }

  watchMaps();

  if (reduce || !document.documentElement.classList.contains('motion')) return;
  if (!window.gsap || !window.ScrollTrigger) {
    document.querySelectorAll('.line span').forEach(function (el) { el.style.transform = 'none'; });
    return;
  }

  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);

  import('https://cdn.jsdelivr.net/npm/lenis@1.1.18/+esm').then(function (mod) {
    var Lenis = mod.default;
    if (!Lenis) return;
    var lenis = new Lenis({ autoRaf: true });
    lenis.on('scroll', window.ScrollTrigger.update);
    window.lenis = lenis;
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        var id = link.getAttribute('href');
        if (!id || id.length < 2) return;
        var target = document.querySelector(id);
        if (!target) return;
        event.preventDefault();
        lenis.scrollTo(target, { offset: -88 });
      });
    });
  }).catch(function () {});

  gsap.to('.line span', {
    y: 0,
    duration: 1.15,
    stagger: 0.12,
    ease: 'power4.out'
  });
  gsap.from('.hero .lead, .hero .actions', {
    y: 24,
    opacity: 0,
    duration: 0.9,
    delay: 0.35,
    stagger: 0.08,
    ease: 'power3.out'
  });

  var canvas = document.querySelector('.glass-orb canvas');
  if (canvas) {
    var ctx = canvas.getContext('2d');
    function fit() {
      var rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width));
      canvas.height = Math.max(1, Math.floor(rect.height));
    }
    fit();
    window.addEventListener('resize', fit);
    function paint(time) {
      var w = canvas.width;
      var h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      var i;
      for (i = 0; i < 4; i += 1) {
        var x = w * (0.35 + 0.28 * Math.sin(time / 1300 + i * 1.4));
        var y = h * (0.4 + 0.22 * Math.cos(time / 1600 + i));
        var grd = ctx.createRadialGradient(x, y, 0, x, y, w * 0.22);
        grd.addColorStop(0, 'rgba(255,255,255,0.2)');
        grd.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(x, y, w * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(paint);
    }
    requestAnimationFrame(paint);
  }

  if (fine) {
    document.querySelectorAll('.magnet').forEach(function (btn) {
      btn.addEventListener('pointermove', function (event) {
        var rect = btn.getBoundingClientRect();
        var x = (event.clientX - (rect.left + rect.width / 2)) * 0.35;
        var y = (event.clientY - (rect.top + rect.height / 2)) * 0.45;
        gsap.to(btn, { x: x, y: y, duration: 0.25, ease: 'power2.out' });
      });
      btn.addEventListener('pointerleave', function () {
        gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.45)' });
      });
    });

    document.querySelectorAll('.offer-card').forEach(function (card) {
      var shine = card.querySelector('.offer-shine');
      var rest = window.getComputedStyle(card).transform;
      card.addEventListener('pointermove', function (event) {
        var rect = card.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width - 0.5;
        var py = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = 'rotateX(' + (-py * 10).toFixed(2) + 'deg) rotateY(' + (px * 14).toFixed(2) + 'deg)';
        if (shine) shine.style.transform = 'translateX(' + (px * 80).toFixed(0) + '%)';
      });
      card.addEventListener('pointerleave', function () {
        card.style.transform = rest === 'none' ? '' : '';
        if (shine) {
          shine.style.transform = 'translateX(-130%)';
          shine.style.animation = 'none';
          void shine.offsetWidth;
          shine.style.animation = '';
        }
      });
    });
  }

  var pearl = document.querySelector('[data-pearl]');
  if (pearl) {
    window.addEventListener('pointermove', function (event) {
      var rect = pearl.getBoundingClientRect();
      var x = ((event.clientX - rect.left) / rect.width) * 100;
      var y = ((event.clientY - rect.top) / rect.height) * 100;
      pearl.style.setProperty('--hx', Math.max(8, Math.min(92, x)) + '%');
      pearl.style.setProperty('--hy', Math.max(8, Math.min(92, y)) + '%');
    }, { passive: true });
  }

  gsap.from('.bento-card', {
    y: 72,
    opacity: 0,
    duration: 0.85,
    stagger: 0.1,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.bento', start: 'top 78%' }
  });

  var why = document.querySelector('#why');
  if (why) {
    var lines = [
      'Gentle and compassionate care',
      'Personalized treatment',
      'A family-friendly environment'
    ];
    var title = document.getElementById('why-title');
    var index = document.getElementById('why-index');
    var items = why.querySelectorAll('.why-list li');
    var wide = window.matchMedia('(min-width: 901px)').matches;

    window.ScrollTrigger.create({
      trigger: why,
      start: wide ? 'top 72px' : 'top 70%',
      end: wide ? '+=170%' : 'bottom 40%',
      pin: wide,
      scrub: true,
      onUpdate: function (self) {
        var step = Math.min(2, Math.floor(self.progress * 3));
        if (title && title.dataset.step !== String(step)) {
          title.dataset.step = String(step);
          title.textContent = lines[step];
          if (index) index.textContent = '0' + (step + 1);
        }
        items.forEach(function (item, i) {
          item.classList.toggle('is-on', i === step);
        });
        why.style.setProperty('--draw', self.progress.toFixed(3));
      }
    });
  }

  var header = document.querySelector('.site-header');
  window.addEventListener('scroll', function () {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  }, { passive: true });
})();
