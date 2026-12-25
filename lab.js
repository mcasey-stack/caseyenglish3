/* Stop labs: commit first, then the reveal (2026-12-12).
   Answers stay on this device only (localStorage). Nothing is sent anywhere. */
(function(){
  var KEY = 'lab:' + location.pathname + ':';
  function get(id){ try { return JSON.parse(localStorage.getItem(KEY + id)); } catch(e){ return null; } }
  function put(id, v){ try { localStorage.setItem(KEY + id, JSON.stringify(v)); } catch(e){} }
  function show(el, anim){ if (!el) return; el.hidden = false; if (anim) { el.classList.remove('lab-in'); void el.offsetWidth; el.classList.add('lab-in'); } }
  function openGates(id){ document.querySelectorAll('[data-gate~="' + id + '"]').forEach(function(g){
    var need = g.getAttribute('data-gate').split(/\s+/);
    if (need.every(function(n){ var s = get(n); return s && s.locked; })) { show(g, true); var l = document.querySelector('[data-gate-lock="' + g.id + '"]'); if (l) l.hidden = true; }
  }); }

  /* Commit boxes: [data-commit=id] with fields, a [data-lock] button, a .lab-reveal */
  document.querySelectorAll('[data-commit]').forEach(function(box){
    var id = box.getAttribute('data-commit');
    var fields = box.querySelectorAll('textarea, input[type=text]');
    var btn = box.querySelector('[data-lock]');
    var note = box.querySelector('.lab-note');
    var rev = box.querySelector('.lab-reveal');
    /* Shortest answer that locks: data-min on a field, else on the box, else 1 (anything written).
       Put data-min="20" (or so) on a box that asks for a sentence; leave it off a number or a name. */
    var min = +(box.getAttribute('data-min') || 1);
    function lock(anim){
      fields.forEach(function(f){ f.readOnly = true; });
      if (btn) { btn.disabled = true; btn.textContent = 'Locked in'; }
      if (rev) {
        var echo = rev.querySelector('[data-echo]');
        if (echo) echo.textContent = Array.prototype.map.call(fields, function(f){ return f.value.trim(); }).filter(Boolean).join('\n');
        show(rev, anim);
      }
      var said = Array.prototype.map.call(fields, function(f){ return f.value.trim(); }).filter(Boolean).join('\n');
      document.querySelectorAll('[data-echo-of="' + id + '"]').forEach(function(e){ e.textContent = said; e.classList.add('lab-echo'); });
      openGates(id);
    }
    var saved = get(id);
    if (saved && saved.vals) fields.forEach(function(f, i){ f.value = saved.vals[i] || ''; });
    if (saved && saved.locked) lock(false);
    fields.forEach(function(f){ f.addEventListener('input', function(){ put(id, { vals: Array.prototype.map.call(fields, function(x){ return x.value; }), locked: false }); }); });
    if (btn) btn.addEventListener('click', function(){
      var short = Array.prototype.filter.call(fields, function(f){ return !f.hasAttribute('data-optional') && f.value.trim().length < Math.max(1, +(f.getAttribute('data-min') || min)); });
      if (short.length) { if (note) note.textContent = (short.some(function(f){ return !f.value.trim(); }) ? (fields.length > 1 ? 'Fill in every box first.' : 'Write something first.') : 'Write a little more first.') + ' The answer opens after you commit.'; return; }
      put(id, { vals: Array.prototype.map.call(fields, function(x){ return x.value; }), locked: true });
      if (note) note.textContent = '';
      lock(true);
    });
  });

  /* Pick one: [data-pick=id] with .lab-opt buttons (data-right on the answer) and a .lab-reveal */
  function scoreAll(){ document.querySelectorAll('[data-score]').forEach(function(s){
    var ids = s.getAttribute('data-score').split(/\s+/), done = 0, right = 0;
    ids.forEach(function(i){ var v = get(i); if (v && v.pick != null) { done++; if (v.right) right++; } });
    s.textContent = done ? (right + ' of ' + done + ' right so far' + (done === ids.length ? '. Done.' : '')) : '';
  }); }
  document.querySelectorAll('[data-pick]').forEach(function(box){
    var id = box.getAttribute('data-pick');
    var opts = box.querySelectorAll('.lab-opt');
    var rev = box.querySelector('.lab-reveal');
    function mark(n, anim){
      opts.forEach(function(o, i){
        o.disabled = true;
        if (o.hasAttribute('data-right')) o.classList.add('is-right'); else o.classList.add('is-wrong');
        if (i === n) o.classList.add('is-picked');
        o.setAttribute('aria-pressed', i === n ? 'true' : 'false');
      });
      show(rev, anim); openGates(id); scoreAll();
    }
    var saved = get(id);
    if (saved && saved.pick != null) mark(saved.pick, false);
    opts.forEach(function(o, i){ o.addEventListener('click', function(){
      put(id, { pick: i, right: o.hasAttribute('data-right'), locked: true }); mark(i, true);
    }); });
  });
  scoreAll();

  /* Truth-teller / liar puzzle: [data-kk=id] rows .lab-kk-row[data-key=T|L] */
  document.querySelectorAll('[data-kk]').forEach(function(box){
    var id = box.getAttribute('data-kk');
    var rows = box.querySelectorAll('.lab-kk-row');
    var btn = box.querySelector('[data-lock]');
    var note = box.querySelector('.lab-note');
    var rev = box.querySelector('.lab-reveal');
    var state = (get(id) || {}).marks || {};
    rows.forEach(function(r, i){
      r.querySelectorAll('.tog button').forEach(function(b){
        if (state[i] === b.value) b.setAttribute('aria-pressed', 'true');
        b.addEventListener('click', function(){
          if (btn.disabled) return;
          r.querySelectorAll('.tog button').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          state[i] = b.value; put(id, { marks: state });
        });
      });
    });
    function check(anim){
      var right = 0;
      rows.forEach(function(r, i){ var ok = state[i] === r.getAttribute('data-key'); r.classList.add(ok ? 'ok' : 'bad'); if (ok) right++; });
      btn.disabled = true; btn.textContent = right + ' of ' + rows.length + ' right';
      show(rev, anim); openGates(id);
    }
    var saved = get(id);
    if (saved && saved.locked) check(false);
    btn.addEventListener('click', function(){
      if (Object.keys(state).length < rows.length) { note.textContent = 'Mark every one first.'; return; }
      note.textContent = ''; put(id, { marks: state, locked: true }); check(true);
    });
  });

  /* Rate-then-reveal term list: .lab-term with .tog buttons and a .def */
  document.querySelectorAll('[data-terms]').forEach(function(list){
    var id = list.getAttribute('data-terms');
    var st = get(id) || {};
    var tally = list.querySelector('.lab-tally');
    function count(){
      if (!tally) return;
      var v = Object.keys(st).map(function(k){ return st[k]; });
      tally.textContent = v.length ? ('Know it: ' + v.filter(function(x){ return x === 'k'; }).length + ' · Heard of it: ' + v.filter(function(x){ return x === 'h'; }).length + ' · New: ' + v.filter(function(x){ return x === 'n'; }).length) : '';
    }
    list.querySelectorAll('.lab-term').forEach(function(t, i){
      var def = t.querySelector('.def');
      t.querySelectorAll('.tog button').forEach(function(b){
        if (st[i] === b.value) { b.setAttribute('aria-pressed', 'true'); def.hidden = false; }
        b.addEventListener('click', function(){
          t.querySelectorAll('.tog button').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          var first = def.hidden; st[i] = b.value; put(id, st); show(def, first); count();
        });
      });
    });
    count();
  });

  /* Videos load only on click (youtube-nocookie) */
  document.querySelectorAll('.lab-vid[data-yt]').forEach(function(v){
    var b = v.querySelector('button');
    if (b) b.addEventListener('click', function(){
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + v.getAttribute('data-yt') + '?autoplay=1&rel=0' + (v.getAttribute('data-start') ? '&start=' + v.getAttribute('data-start') : '');
      f.title = b.getAttribute('aria-label') || 'Video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
      v.innerHTML = ''; v.appendChild(f);
    });
  });

  /* Copy a block's answers as plain text */
  document.querySelectorAll('[data-copy]').forEach(function(b){
    /* Fields here that no commit box saves keep their draft too */
    var cid = 'copy-' + b.getAttribute('data-copy'), box = document.getElementById(b.getAttribute('data-copy'));
    var loose = box ? Array.prototype.filter.call(box.querySelectorAll('textarea, input[type=text]'), function(f){ return !f.closest('[data-commit]'); }) : [];
    var kept = get(cid);
    if (kept && kept.vals) loose.forEach(function(f, i){ if (typeof kept.vals[i] === 'string') f.value = kept.vals[i]; });
    loose.forEach(function(f){ f.addEventListener('input', function(){ put(cid, { vals: loose.map(function(x){ return x.value; }) }); }); });
    b.addEventListener('click', function(){
      var scope = document.getElementById(b.getAttribute('data-copy'));
      if (!scope) return;
      var out = [];
      scope.querySelectorAll('textarea, input[type=text]').forEach(function(f){
        var l = scope.querySelector('label[for="' + f.id + '"]');
        if (f.value.trim()) out.push((l ? l.textContent.trim() + ': ' : '') + f.value.trim());
      });
      var txt = out.join('\n\n');
      var done = function(){ b.textContent = 'Copied'; setTimeout(function(){ b.textContent = 'Copy my answers'; }, 1600); };
      var fail = function(){ b.textContent = 'Copy failed: select your answers and press Ctrl+C'; setTimeout(function(){ b.textContent = 'Copy my answers'; }, 3000); };
      var legacy = function(){ var t = document.createElement('textarea'); t.value = txt; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch(e){} t.remove(); ok ? done() : fail(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, legacy); else legacy();
    });
  });

  /* Clear this page's answers */
  document.querySelectorAll('[data-lab-reset]').forEach(function(b){
    b.addEventListener('click', function(){
      if (b.dataset.armed !== '1') { var label = b.textContent; b.dataset.armed = '1'; b.dataset.armedAt = Date.now(); b.textContent = 'Click again to clear every answer on this page'; setTimeout(function(){ b.dataset.armed = ''; b.textContent = label; }, 5000); return; }
      if (Date.now() - (+b.dataset.armedAt || 0) < 600) return;
      Object.keys(localStorage).forEach(function(k){ if (k.indexOf(KEY) === 0) localStorage.removeItem(k); });
      location.reload();
    });
  });

  document.querySelectorAll('[data-gate]').forEach(function(g){ openGates(g.getAttribute('data-gate').split(/\s+/)[0]); });
})();
