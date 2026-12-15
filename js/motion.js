/* Scroll motion for the clinic site. Decorative only. */
(function () {
  var frames = document.querySelectorAll('[data-map]');
  function armMap(frame) {
    if (!frame.getAttribute('src')) frame.src = frame.getAttribute('data-src');
  }
  if ('IntersectionObserver' in window) {
    var mapObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        armMap(entry.target);
        mapObserver.unobserve(entry.target);
      });
    }, { rootMargin: '120px' });
    frames.forEach(function (frame) { mapObserver.observe(frame); });
  } else {
    frames.forEach(armMap);
  }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !document.documentElement.classList.contains('motion')) return;

  var header = document.querySelector('.site-header');
  var midwaters = Array.prototype.slice.call(document.querySelectorAll('[data-midwater]'));
  var draws = Array.prototype.slice.call(document.querySelectorAll('[data-draw]'));
  var depths = Array.prototype.slice.call(document.querySelectorAll('[data-depth]'));
  var reveals = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));

  midwaters.forEach(function (section) {
    var cards = section.querySelectorAll('[data-rise]');
    cards.forEach(function (card, index) {
      card.style.setProperty('--d', (index * 90) + 'ms');
      card.style.setProperty('--bob', (index % 4) * 0.7 + 's');
    });
  });

  if ('IntersectionObserver' in window) {
    var riseObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.querySelectorAll('[data-rise]').forEach(function (card) {
          card.classList.add('is-in');
        });
        riseObserver.unobserve(entry.target);
      });
    }, { threshold: 0.18 });

    midwaters.forEach(function (section) { riseObserver.observe(section); });

    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.2 });

    reveals.forEach(function (el, index) {
      el.style.setProperty('--d', (index % 3) * 80 + 'ms');
      revealObserver.observe(el);
    });
  } else {
    document.querySelectorAll('[data-rise], [data-reveal], [data-step]').forEach(function (el) {
      el.classList.add('is-in');
    });
  }

  var ticking = false;

  function update() {
    ticking = false;
    var view = window.innerHeight || 800;
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);

    depths.forEach(function (el) {
      var depth = parseFloat(el.getAttribute('data-depth')) || 0.08;
      var rect = el.getBoundingClientRect();
      var shift = (rect.top + rect.height / 2 - view / 2) * depth * -0.18;
      el.style.transform = 'translate3d(0,' + shift.toFixed(2) + 'px,0)';
    });

    draws.forEach(function (section) {
      var rect = section.getBoundingClientRect();
      var travel = Math.max(rect.height * 0.65, view * 0.45);
      var progress = (view * 0.72 - rect.top) / travel;
      if (progress < 0) progress = 0;
      if (progress > 1) progress = 1;
      section.style.setProperty('--draw', progress.toFixed(3));
      var steps = section.querySelectorAll('[data-step]');
      steps.forEach(function (step, index) {
        var mark = (index + 1) / (steps.length + 0.35);
        step.classList.toggle('is-in', progress >= mark);
      });
    });

    midwaters.forEach(function (section) {
      var pearl = section.querySelector('[data-pearl]');
      if (!pearl) return;
      var rect = section.getBoundingClientRect();
      var progress = (view - rect.top) / (view + rect.height);
      pearl.style.transform = 'translate3d(' + ((progress - 0.5) * 48).toFixed(1) + 'px,' + ((0.5 - progress) * 90).toFixed(1) + 'px,0)';
    });
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }, { passive: true });

  window.addEventListener('resize', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  });

  update();
})();
