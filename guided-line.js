/* The guided line: an optional route through this site's own pages.
   Off unless a student asks for it. First run on Shawnee Linguistics (2026-12-25); one file for every
   Hub site since 2026-12-26. The canonical copy is shawneehub/_shared/guided-line.js: edit there, copy out.
   - The route is /tour.json (stops in order: page, name, one sentence). It loads only when the line is on.
     A stop's page may end in #place on a site whose page swaps views by hash (Film). "theme" in the
     route (bg, fg, accent, panel) sets the strip's colours where the page has no --a11y-* colours.
   - Memory: localStorage "gl:v1" on this site only: { on, at, page, seen[], done }. No ID.
     The only thing the server sees is the ?tour= tag on a link (that a line was started, and which stop
     a Next link led to). That tag is how the pilot is counted; it names no one.
   - Starts from a link carrying ?tour=go (the front-page offer), ?tour=on (a link a teacher hands out),
     or ?tour=N (the strip's own Next links). Only those three are counted. ?tour=back (picking the line
    back up) and ?tour=route (the route list, or the way back after wandering) keep the line on without
    counting as a start or a step. The tag is dropped from the address once read.
   - A page's offer link is <a data-gl-offer>; this file rewords it when a line is paused.
   No counts and no time estimates on the strip: house rule. */
(function () {
  'use strict';
  var KEY = 'gl:v1';
  var doc = document, root = doc.documentElement;

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return s; } catch (e) {}
    return {};
  }
  function save(s) { s.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function norm(p) {
    p = (p || '/').split('#')[0].split('?')[0].replace(/\/index\.html$/, '/').replace(/\.html$/, '');
    p = p.replace(/-/g, '_');
    return p.length > 1 ? p.replace(/\/$/, '') : p;
  }
  // A stop is a page, or a place on a page: "/x.html" or "/#lesson01".
  function parts(page) { var i = (page || '').indexOf('#'); return i < 0 ? { path: page, hash: '' } : { path: page.slice(0, i) || '/', hash: page.slice(i) }; }
  function tagged(page, tag) { var p = parts(page); return p.path + '?tour=' + tag + p.hash; }
  function isHere(page) { var p = parts(page); return norm(p.path) === norm(location.pathname) && (!p.hash || p.hash === location.hash); }
  function el(tag, attrs, kids) {
    var n = doc.createElement(tag), k;
    for (k in attrs || {}) { if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  var state = load();
  if (!Array.isArray(state.seen)) state.seen = [];

  // A line left running and not touched for half a day is paused, so it never greets someone who
  // did not ask for it (a shared computer). The offer then reads "Pick the line back up".
  if (state.on && typeof state.t === 'number' && Date.now() - state.t > 12 * 3600 * 1000) { state.on = false; save(state); }

  // Read and drop the start tag.
  var tag = null;
  try {
    var u = new URL(location.href);
    tag = u.searchParams.get('tour');
    if (tag !== null) {
      u.searchParams.delete('tour');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    }
  } catch (e) {}
  if (tag !== null && /^(go|on|back|route|\d{1,2})$/.test(tag)) {
    state.on = true; state.done = false;
    // A start is a start: an old stop from an earlier visit must not carry over. build() sets the stop if this page is one.
    if (tag === 'go' || tag === 'on') state.at = 0;
    save(state);
  }

  function offers() {
    var links = doc.querySelectorAll('a[data-gl-offer]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      if (!a.getAttribute('data-gl-first')) {
        a.setAttribute('data-gl-first', a.getAttribute('href'));
        a.setAttribute('data-gl-text', a.textContent);
      }
      var paused = !state.on && !state.done && state.seen.length > 0;
      a.textContent = paused ? 'Pick the line back up' : a.getAttribute('data-gl-text');
      a.setAttribute('href', paused ? (state.page ? tagged(state.page, 'back') : '?tour=back') : a.getAttribute('data-gl-first'));
    }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', offers); else offers();

  if (!state.on) return;

  fetch('/tour.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('route'); return r.json(); })
    .then(function (route) {
      if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { build(route); });
      else build(route);
    })
    .catch(function () { /* no route, no strip: the page is unchanged */ });

  function build(route) {
    var stops = route.stops || [];
    if (!stops.length || doc.getElementById('gl-strip')) return;
    var at = -1;
    stops.forEach(function (s, i) { if (at < 0 && isHere(s.page)) at = i; });
    if (at >= 0) {
      state.at = at;
      state.page = stops[at].page;
      if (state.seen.indexOf(at) < 0) state.seen.push(at);
    } else if (typeof state.at !== 'number' || state.at < 0 || state.at >= stops.length) {
      state.at = 0;
    }
    if (at === stops.length - 1) { state.on = false; state.done = true; }
    save(state);

    var css = doc.createElement('style');
    css.id = 'gl-styles';
    css.textContent =
      '#gl-strip{position:fixed;left:0;right:0;bottom:0;z-index:99990;box-sizing:border-box;' +
        'display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;min-height:36px;padding:6px 12px;' +
        'background:var(--a11y-bg,var(--gl-bg,rgba(20,17,11,.96)));color:var(--a11y-fg,var(--gl-fg,#E8DBB5));' +
        'border-top:1px solid var(--a11y-accent,var(--gl-accent,#D4A845));' +
        'font:14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left}' +
      '#gl-strip *{box-sizing:border-box}' +
      '#gl-strip .gl-label{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--a11y-accent,var(--gl-accent,#D4A845));white-space:nowrap}' +
      '#gl-strip .gl-do{flex:1 1 220px;min-width:0;margin:0;color:inherit;font:inherit}' +
      '#gl-strip a,#gl-strip button{font:inherit;color:var(--a11y-fg,var(--gl-fg,#E8DBB5));background:none;border:0;padding:4px 6px;margin:0;cursor:pointer;' +
        'text-decoration:underline;text-decoration-color:var(--a11y-accent,var(--gl-accent,#D4A845));text-underline-offset:3px;border-radius:3px;min-height:28px}' +
      '#gl-strip a.gl-next{color:var(--a11y-accent,var(--gl-accent,#D4A845));font-weight:600;white-space:normal}' +
      '#gl-strip a:hover,#gl-strip button:hover{background:rgba(128,128,128,.22)}' +
      '#gl-strip .gl-x{text-decoration:none;font-size:18px;line-height:1;padding:4px 9px}' +
      '#gl-strip .gl-ctl{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;margin-left:auto}' +
      '#gl-route{position:fixed;left:8px;right:8px;z-index:99991;max-width:360px;margin-left:auto;' +
        'bottom:calc(var(--gl-h,40px) + 6px);max-height:calc(100vh - var(--gl-h,40px) - 24px);overflow:auto;' +
        'background:var(--a11y-panel-bg,var(--gl-panel-bg,#1A1610));color:var(--a11y-fg,var(--gl-fg,#E8DBB5));border:1px solid var(--a11y-accent,var(--gl-accent,#D4A845));' +
        'border-radius:6px;padding:10px 12px;font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.5)}' +
      '#gl-route[hidden]{display:none}' +
      '#gl-route ol{list-style:none;margin:0;padding:0}' +
      '#gl-route li{margin:0;padding:0}' +
      '#gl-route a{display:flex;gap:8px;padding:7px 6px;color:inherit;text-decoration:none;border-radius:3px}' +
      '#gl-route a:hover{background:rgba(128,128,128,.22)}' +
      '#gl-route a[aria-current]{color:var(--a11y-accent,var(--gl-accent,#D4A845));font-weight:600}' +
      '#gl-route .gl-mark{width:1em;flex:none;color:var(--a11y-accent,var(--gl-accent,#D4A845))}' +
      '#gl-strip :focus-visible,#gl-route :focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
      '.gl-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
      'html.gl-on .bbw-fab{bottom:calc(22px + var(--gl-h,40px))}' +
      '@media print{#gl-strip,#gl-route{display:none!important}}';
    doc.head.appendChild(css);
    var th = route.theme || {};
    function paint(n) {
      // Fallbacks only: a page's own --a11y-* colours win.
      if (th.bg) n.style.setProperty('--gl-bg', th.bg);
      if (th.panel) n.style.setProperty('--gl-panel-bg', th.panel);
      if (th.fg) n.style.setProperty('--gl-fg', th.fg);
      if (th.accent) n.style.setProperty('--gl-accent', th.accent);
    }

    var strip = el('nav', { id: 'gl-strip', 'aria-label': route.name || 'Guided line' });
    var label = el('span', { 'class': 'gl-label', text: route.name || 'Guided line' });
    var msg = el('p', { 'class': 'gl-do' });
    var ctl = el('div', { 'class': 'gl-ctl' });
    var last = at === stops.length - 1;

    if (at >= 0 && !last) {
      msg.textContent = stops[at]['do'];
      ctl.appendChild(el('a', { 'class': 'gl-next', href: tagged(stops[at + 1].page, at + 2), text: 'Next: ' + stops[at + 1].name + ' \u2192' }));
    } else if (at >= 0 && last) {
      msg.textContent = stops[at]['do'] + ' ' + (route.end || 'The line ends here.');
      (route.after || []).forEach(function (a) {
        ctl.appendChild(el('a', { href: a.href, text: a.name }));
      });
    } else {
      msg.textContent = 'You are off the route. Wander as long as you like.';
      var b = stops[state.at];
      ctl.appendChild(el('a', { 'class': 'gl-next', href: tagged(b.page, 'route'),
        text: (state.seen.length ? 'Back to the line: ' : 'First stop: ') + b.name + ' \u2192' }));
    }

    var panel = el('div', { id: 'gl-route', hidden: '' });
    paint(strip); paint(panel);
    var list = el('ol');
    stops.forEach(function (s, i) {
      var seen = state.seen.indexOf(i) >= 0;
      var a = el('a', { href: tagged(s.page, 'route') }, [
        el('span', { 'class': 'gl-mark', 'aria-hidden': 'true', text: seen ? '\u2713' : '' }),
        el('span', { text: s.name }),
        seen ? el('span', { 'class': 'gl-sr', text: ' (visited)' }) : null
      ]);
      if (i === at) a.setAttribute('aria-current', 'page');
      list.appendChild(el('li', {}, [a]));
    });
    panel.appendChild(list);

    var routeBtn = el('button', { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'gl-route', text: 'Route' });
    function openRoute(open) {
      if (open) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
      routeBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        var first = panel.querySelector('a[aria-current]') || panel.querySelector('a');
        if (first) first.focus();
      }
    }
    routeBtn.addEventListener('click', function () { openRoute(panel.hasAttribute('hidden')); });
    function onKey(e) { if (e.key === 'Escape' && !panel.hasAttribute('hidden')) { openRoute(false); routeBtn.focus(); } }
    function onClick(e) { if (!panel.hasAttribute('hidden') && !panel.contains(e.target) && e.target !== routeBtn) openRoute(false); }
    doc.addEventListener('keydown', onKey);
    doc.addEventListener('click', onClick);

    var close = el('button', { type: 'button', 'class': 'gl-x', 'aria-label': 'Leave the guided line', title: 'Leave the guided line', text: '\u00d7' });
    close.addEventListener('click', function () {
      state.on = false;
      save(state);
      teardown();
      offers();
      // The button that had focus is gone: put focus somewhere a keyboard user can find.
      var to = doc.querySelector('a[data-gl-offer]') || doc.querySelector('main') || doc.querySelector('h1');
      if (to) {
        if (!to.matches('a[href],button,input,select,textarea') && !to.hasAttribute('tabindex')) to.setAttribute('tabindex', '-1');
        try { to.focus({ preventScroll: true }); } catch (e) {}
      }
    });

    ctl.appendChild(routeBtn);
    ctl.appendChild(close);
    strip.appendChild(label); strip.appendChild(msg); strip.appendChild(ctl);

    var live = el('div', { 'class': 'gl-sr', 'aria-live': 'polite' });
    doc.body.appendChild(panel);
    doc.body.appendChild(strip);
    doc.body.appendChild(live);
    setTimeout(function () {
      live.textContent = (route.name || 'Guided line') + '. ' + msg.textContent;
    }, 600);

    // Make room: lift the reading-settings button and pad the page end by the strip's height.
    var baseBottom = parseFloat(getComputedStyle(root).getPropertyValue('--a11y-bottom')) || 18;
    var basePad = doc.body.style.paddingBottom;
    var ownPad = parseFloat(getComputedStyle(doc.body).paddingBottom) || 0;
    function fit() {
      var h = Math.ceil(strip.getBoundingClientRect().height);
      root.style.setProperty('--gl-h', h + 'px');
      root.style.setProperty('--a11y-bottom', (baseBottom + h) + 'px');
      doc.body.style.paddingBottom = (ownPad + h) + 'px';
    }
    root.classList.add('gl-on');
    fit();
    var ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(strip); }
    window.addEventListener('resize', fit);

    // Leaving in one tab leaves in every open tab.
    function other(e) {
      if (e.key !== KEY) return;
      var s = load();
      if (!s.on && doc.getElementById('gl-strip') && !(at === stops.length - 1 && s.done)) {
        state.on = false; state.done = !!s.done; teardown(); offers();
      }
    }
    window.addEventListener('storage', other);

    // On a page that swaps views by hash, the stop can change without a page load: draw the strip again.
    var where = location.pathname + location.hash;
    function moved() {
      if (location.pathname + location.hash === where) return;
      teardown();
      if (state.on) build(route);
    }
    var hashed = stops.some(function (s) { return parts(s.page).hash; });
    var poll = hashed ? setInterval(moved, 400) : 0;
    if (hashed) { window.addEventListener('hashchange', moved); window.addEventListener('popstate', moved); }

    function teardown() {
      if (poll) clearInterval(poll);
      window.removeEventListener('hashchange', moved); window.removeEventListener('popstate', moved);
      doc.removeEventListener('keydown', onKey); doc.removeEventListener('click', onClick);
      window.removeEventListener('storage', other);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', fit);
      root.classList.remove('gl-on');
      root.style.removeProperty('--gl-h');
      root.style.removeProperty('--a11y-bottom');
      doc.body.style.paddingBottom = basePad;
      [strip, panel, live, css].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    }
  }
})();
