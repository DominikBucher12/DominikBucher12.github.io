/*
 * Dominik Bucher — portfolio
 *
 * One small scroll engine, no dependencies. Every element with [data-progress]
 * gets a --p custom property from 0 to 1, and CSS does the rest:
 *
 *   data-progress="pin"       progress through a tall section whose child is sticky
 *   data-progress="view"      progress of the element travelling through the viewport
 *   data-progress="timeline"  how far the reading line has moved down the element
 *
 * A [data-scene] can hook in extra per-frame logic (see `scenes` below).
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
  function range(p, from, to) { return clamp((p - from) / (to - from), 0, 1); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* ---------- Split text into words for the scroll-lit paragraph ---------- */

  each(document.querySelectorAll('[data-words]'), function (el) {
    var index = 0;
    (function walk(node) {
      each(Array.prototype.slice.call(node.childNodes), function (child) {
        if (child.nodeType === 1) { walk(child); return; }
        if (child.nodeType !== 3) return;
        var frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          var span = document.createElement('span');
          span.className = 'w';
          span.style.setProperty('--w', index++);
          span.textContent = part;
          frag.appendChild(span);
        });
        node.replaceChild(frag, child);
      });
    })(el);
    el.style.setProperty('--n', index);
  });

  /* ---------- Scenes: extra choreography on top of --p ---------- */

  var scenes = {
    // Muline demo: a 132-column signature is selected, then each parameter
    // drops onto its own line while the function body makes room below.
    muline: function (el) {
      var tokens = el.querySelectorAll('[data-tok]');
      var body = el.querySelectorAll('[data-body]');
      var lineNumbers = el.querySelectorAll('.ln');
      var columns = el.querySelector('[data-cols]');
      var FROM = 132, TO = 36;

      return function (p) {
        var moved = 0;
        each(tokens, function (token, i) {
          var t = smooth(range(p, 0.3 + i * 0.075, 0.46 + i * 0.075));
          moved += t;
          token.style.setProperty('--t', t.toFixed(4));
          if (lineNumbers[i]) lineNumbers[i].style.setProperty('--o', t.toFixed(3));
        });
        var shift = moved / tokens.length;
        each(body, function (line) { line.style.setProperty('--t', shift.toFixed(4)); });

        el.style.setProperty('--sel', smooth(range(p, 0.05, 0.2)).toFixed(3));
        el.style.setProperty('--sel-o', (range(p, 0.05, 0.09) * (1 - range(p, 0.27, 0.34))).toFixed(3));
        el.style.setProperty('--hud', (smooth(range(p, 0.14, 0.22)) * (1 - smooth(range(p, 0.42, 0.52)))).toFixed(3));

        if (columns) columns.textContent = Math.round(FROM - (FROM - TO) * shift);
        el.classList.toggle('is-done', p > 0.87);
      };
    },

    // Career timeline: entries wake up as the rail reaches them.
    timeline: function (el) {
      var entries = el.querySelectorAll('.timeline__item');
      return function () {
        var line = window.innerHeight * 0.66;
        each(entries, function (entry) {
          entry.classList.toggle('is-active', entry.getBoundingClientRect().top < line);
        });
      };
    }
  };

  /* ---------- The scroll engine ---------- */

  var tracked = [];
  var nav = document.getElementById('nav');
  var queued = false;

  function measure() {
    queued = false;
    var vh = window.innerHeight;

    tracked.forEach(function (item) {
      var rect = item.el.getBoundingClientRect();
      var p;

      if (item.type === 'pin') {
        var stageHeight = item.stage ? item.stage.offsetHeight : vh;
        p = -rect.top / Math.max(1, rect.height - stageHeight);
      } else if (item.type === 'timeline') {
        p = (vh * 0.66 - rect.top) / Math.max(1, rect.height);
      } else {
        p = (vh - rect.top) / (vh + rect.height);
      }

      p = Math.round(clamp(p, 0, 1) * 1000) / 1000;
      if (p === item.last) return;
      item.last = p;
      item.el.style.setProperty('--p', p);
      item.el.classList.toggle('is-past', p > 0.42);
      if (item.scene) item.scene(p);
    });

    if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 8);
  }

  function queue() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(measure);
  }

  if (!reduceMotion) {
    each(document.querySelectorAll('[data-progress]'), function (el) {
      var make = scenes[el.getAttribute('data-scene')];
      tracked.push({
        el: el,
        type: el.getAttribute('data-progress'),
        stage: el.querySelector('.pin__stage'),
        scene: make ? make(el) : null,
        last: -1
      });
    });
  } else {
    // Reduced motion: nothing is pinned or scrubbed, so show every scene in its finished state.
    each(document.querySelectorAll('.timeline__item'), function (el) { el.classList.add('is-active'); });
    each(document.querySelectorAll('[data-scene="muline"]'), function (el) { el.classList.add('is-done'); });
  }

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  measure();

  /* ---------- Reveal on scroll ---------- */

  var revealables = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    each(revealables, function (el) { revealer.observe(el); });
  } else {
    each(revealables, function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Count-up numbers ---------- */

  var counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var counter = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        counter.unobserve(entry.target);
        var el = entry.target;
        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        var start = null;
        var duration = 1500;
        el.textContent = '0';
        window.requestAnimationFrame(function tick(now) {
          if (start === null) start = now;
          var t = clamp((now - start) / duration, 0, 1);
          var eased = 1 - Math.pow(1 - t, 4);
          el.textContent = Math.round(target * eased);
          if (t < 1) window.requestAnimationFrame(tick);
        });
      });
    }, { threshold: 0.6 });
    each(counters, function (el) { counter.observe(el); });
  }

  /* ---------- Navigation: active section + mobile menu ---------- */

  var navLinks = document.querySelectorAll('[data-nav]');
  if ('IntersectionObserver' in window && navLinks.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        each(navLinks, function (link) {
          if (link.getAttribute('data-nav') !== entry.target.id) return;
          link.classList.toggle('is-active', entry.isIntersecting);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    each(navLinks, function (link) {
      var section = document.getElementById(link.getAttribute('data-nav'));
      if (section) spy.observe(section);
    });
  }

  var toggle = document.querySelector('.nav__toggle');
  var menu = document.getElementById('menu');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    if (toggle) toggle.setAttribute('aria-expanded', String(open));
    if (menu) menu.setAttribute('aria-hidden', String(!open));
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    menu.addEventListener('click', function (event) { if (event.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape') setMenu(false); });
    window.matchMedia('(min-width: 761px)').addEventListener('change', function () { setMenu(false); });
  }

  /* ---------- Theme: dark or light ---------- */

  // <html data-theme> is already set by the inline script in the head. Here the
  // switch in the nav flips it and remembers the choice; until someone uses the
  // switch, the page follows the system setting.
  var themeButtons = document.querySelectorAll('[data-theme-toggle]');
  var themeColor = document.querySelector('meta[name="theme-color"]');

  function savedTheme() {
    try { return localStorage.getItem('theme'); } catch (error) { return null; }
  }
  function paintTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeColor) themeColor.setAttribute('content', theme === 'light' ? '#ffffff' : '#000000');
    each(themeButtons, function (button) {
      button.setAttribute('aria-label', 'Switch to ' + (theme === 'light' ? 'dark' : 'light') + ' theme');
    });
  }
  function setTheme(theme, animate) {
    if (animate && !reduceMotion && document.startViewTransition) {
      document.startViewTransition(function () { paintTheme(theme); });
    } else {
      paintTheme(theme);
    }
  }

  paintTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');

  each(themeButtons, function (button) {
    button.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('theme', next); } catch (error) { /* private mode: the choice lasts for this page */ }
      setTheme(next, true);
    });
  });

  if (window.matchMedia) {
    var systemLight = window.matchMedia('(prefers-color-scheme: light)');
    var followSystem = function (event) {
      var saved = savedTheme();
      if (saved !== 'light' && saved !== 'dark') setTheme(event.matches ? 'light' : 'dark', false);
    };
    if (systemLight.addEventListener) systemLight.addEventListener('change', followSystem);
    else if (systemLight.addListener) systemLight.addListener(followSystem);
  }

  /* ---------- Cards: light follows the pointer ---------- */

  if (window.matchMedia('(hover: hover)').matches) {
    each(document.querySelectorAll('.card'), function (card) {
      card.addEventListener('pointermove', function (event) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (event.clientX - rect.left) + 'px');
        card.style.setProperty('--my', (event.clientY - rect.top) + 'px');
      });
    });
  }

  /* ---------- Live clock on the watch ---------- */

  var clock = document.querySelector('[data-clock]');
  if (clock) {
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var paint = function () {
      var now = new Date();
      clock.innerHTML = pad(now.getHours()) + '<b>:</b>' + pad(now.getMinutes());
    };
    paint();
    window.setInterval(paint, 15000);
  }

  /* ---------- Copy e-mail address ---------- */

  each(document.querySelectorAll('[data-copy]'), function (button) {
    var label = button.querySelector('[data-copy-label]');
    var original = label ? label.textContent : '';
    button.addEventListener('click', function () {
      var text = button.getAttribute('data-copy');
      var done = function (message) {
        if (!label) return;
        label.textContent = message;
        window.setTimeout(function () { label.textContent = original; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done('Copied'); }, function () { done(text); });
      } else {
        done(text);
      }
    });
  });
})();
