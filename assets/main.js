/* Ionic Oral Care: shared behaviour (theme, nav, scroll, widgets). */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var KEY = 'ionic-theme';

  /* ---------- theme ---------- */
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setTheme(t, save) {
    root.setAttribute('data-theme', t);
    if (save) { try { localStorage.setItem(KEY, t); } catch (e) {} }
    $$('[data-theme-toggle]').forEach(function (b) { b.setAttribute('aria-pressed', String(t === 'dark')); });
    var m = $('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'dark' ? '#071A2A' : '#F5FBFE');
  }
  setTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light', false);
  $$('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true); });
  });
  var mq = matchMedia('(prefers-color-scheme:dark)');
  if (mq.addEventListener) mq.addEventListener('change', function (e) { if (!stored()) setTheme(e.matches ? 'dark' : 'light', false); });

  /* ---------- header, drawer, progress ---------- */
  var H = $('#siteH'), nav = $('#nav'), bur = $('#burger'), bd = $('#backdrop'), prog = $('#prog');
  function hh() { root.style.setProperty('--hh', H.offsetHeight + 'px'); }
  hh(); addEventListener('resize', hh);
  if (window.ResizeObserver) new ResizeObserver(hh).observe(H);

  function menu(open) {
    nav.classList.toggle('open', open); bd.classList.toggle('show', open);
    bur.setAttribute('aria-expanded', String(open));
    bur.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  bur.addEventListener('click', function () { menu(!nav.classList.contains('open')); });
  bd.addEventListener('click', function () { menu(false); });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); bur.focus(); }
  });
  addEventListener('resize', function () { if (innerWidth > 960) menu(false); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });

  var page = location.pathname.split('/').pop() || 'index.html';
  $$('a', nav).forEach(function (a) {
    var h = a.getAttribute('href').split('#')[0];
    if (h === page) a.setAttribute('aria-current', 'page');
  });

  /* ---------- sub-nav scroll spy ---------- */
  var sl = $$('.sub a[href^="#"]'), map = {}, secs = [], last = null;
  sl.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
  Object.keys(map).forEach(function (id) { var s = d.getElementById(id); if (s) secs.push(s); });
  function spy() {
    if (!secs.length) return;
    var y = H.offsetHeight + 60, cur = null;
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= y) cur = s; });
    var id = cur && cur.id; if (id === last) return; last = id;
    sl.forEach(function (a) {
      var on = !!id && map[id] === a; a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    var a = id && map[id];
    if (a && a.parentNode.scrollTo) a.parentNode.scrollTo({ left: a.offsetLeft - a.parentNode.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
  }

  var tick = false;
  function onScroll() {
    var h = root.scrollHeight - innerHeight;
    H.classList.toggle('scrolled', scrollY > 8);
    prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')';
    spy(); tick = false;
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- anchors with sticky-header offset ---------- */
  function go(id, push) {
    var t = d.getElementById(id); if (!t) return false;
    t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (push) history.pushState(null, '', '#' + id);
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true }); return true;
  }
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var id = decodeURIComponent(a.getAttribute('href').slice(1));
    if (id && go(id, true)) e.preventDefault();
  });
  if (location.hash) setTimeout(function () {
    var t = d.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t) t.scrollIntoView({ behavior: 'auto', block: 'start' });
  }, 60);

  /* ---------- reveal on scroll ---------- */
  var rv = $$('.rv');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach(function (e) { e.classList.add('vis'); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    rv.forEach(function (e) { io.observe(e); });
  }

  /* ---------- fluoride tabs (keyboard accessible) ---------- */
  var tabs = $$('.tab'), panes = $$('.pane');
  function pick(t) {
    tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
    panes.forEach(function (p) { p.hidden = p.getAttribute('data-i') !== t.getAttribute('data-i'); });
  }
  tabs.forEach(function (t, i) {
    t.tabIndex = i ? -1 : 0;
    t.addEventListener('click', function () { pick(t); });
    t.addEventListener('keydown', function (e) {
      var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!n) return;
      var x = tabs[(i + n + tabs.length) % tabs.length]; pick(x); x.focus(); e.preventDefault();
    });
  });

  /* ---------- pH and fluoride balance ---------- */
  var r = $('#phr');
  if (r) {
    var fl = $('#fl'), pv = $('#phv'), pb = $('#phb'), pt = $('#pht');
    var ph = function () {
      var v = r.value / 10, f = fl.checked, w, t; pv.textContent = v.toFixed(1);
      if (v >= 5.5) { w = f ? 96 : 88; t = f ? 'Enamel is stable and repairing. Fluoride joins the returning minerals and builds a surface that resists the next acid attack.' : 'Enamel is stable. Saliva keeps bringing calcium and phosphate, and small losses are repaired.'; }
      else if (v >= 4.5) { w = f ? 72 : 42; t = f ? 'Enamel loses far less here. With fluoride in the surface, the mineral holds down to about pH 4.5.' : 'Below about 5.5, calcium and phosphate start to leave enamel. Without fluoride, the surface has little defence.'; }
      else { w = f ? 35 : 14; t = f ? 'Even fluoride-rich enamel dissolves below about 4.5, only more slowly. Biofilm management keeps the pH from falling this far, or staying this low for long.' : 'Enamel loses minerals quickly. Long stretches at this pH lead to cavities.'; }
      pb.style.width = w + '%'; pb.classList.toggle('a', v < 5.5); pt.textContent = t;
    };
    r.addEventListener('input', ph); fl.addEventListener('change', ph); ph();
  }

  /* ---------- daily exposure ---------- */
  var dr = $('#dxr');
  if (dr) {
    var dv = $('#dxv'), db = $('#dxb'), dt = $('#dxt');
    var dx = function () {
      var n = +dr.value, lo = n * 20, hi = n * 40, t; dv.textContent = n;
      var f = function (m) { return m < 60 ? m + ' minutes' : (m / 60).toFixed(1).replace('.0', '') + ' hours'; };
      db.style.width = Math.min(100, hi / 6) + '%'; db.classList.toggle('a', n >= 4);
      if (n === 0) t = 'No exposures. Saliva keeps the balance and enamel can repair.';
      else if (n <= 3) t = 'About ' + f(lo) + ' to ' + f(hi) + ' per day. At meal times, with good biofilm control and fluoride, saliva usually has time to repair between attacks.';
      else if (n <= 6) t = 'About ' + f(lo) + ' to ' + f(hi) + ' per day. Repair is being squeezed. Group sweet and acidic items into meals to cut the number of dips.';
      else t = 'About ' + f(lo) + ' to ' + f(hi) + ' per day. Enamel spends much of the day in the danger zone. Constant snacking and sipping is the main driver of decay and erosion.';
      dt.textContent = t;
    };
    dr.addEventListener('input', dx); dx();
  }

  /* ---------- literature filters (diet + resources) ---------- */
  function filters(btn, grp, cls) {
    var bs = $$(btn), gs = $$(grp); if (!bs.length) return;
    bs.forEach(function (b) {
      b.addEventListener('click', function () {
        bs.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        gs.forEach(function (g) { g.hidden = !(b.getAttribute('data-f') === 'all' || g.getAttribute('data-c') === b.getAttribute('data-f')); });
      });
    });
  }
  filters('.dbtn', '.dgroup'); filters('.fbtn', '.rgroup');
})();