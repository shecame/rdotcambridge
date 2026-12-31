/* Where every page lands. One script for the whole site.
   1. Going to a page opens it at the very top, with the right case study tab
      open when the link ends in #build-product or #build-brand. Back and
      forward return to the spot the visitor left.
   2. Clicking a "Building the Product" / "Building the Brand" tab shows its
      section, then scrolls to the start of it, below the header and tab bar. */
(function(){
  var GAP = 24;
  var STORE = 'rdot-spots';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var bar = document.querySelector('.ws-tabs');
  var nav = document.getElementById('siteNav');
  var ind = bar && bar.querySelector('.ws-indicator');
  var tabs = bar ? [].slice.call(bar.querySelectorAll('.ws-tab')) : [];

  /* ---------- Tabs ---------- */
  function hashOf(tab){ return '#build-' + tab.id.replace('tab-', ''); }
  function tabFor(hash){ return tabs.filter(function(t){ return hashOf(t) === hash; })[0]; }
  function panelOf(tab){ return document.getElementById(tab.getAttribute('aria-controls')); }
  function current(){ return tabs.filter(function(t){ return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0]; }
  var first = current();      /* the tab a plain page address opens */

  function place(){
    if (!ind) return;
    var t = current();
    ind.style.left = t.offsetLeft + 'px';
    ind.style.width = t.offsetWidth + 'px';
  }
  function show(tab){
    if (!tab) return;
    tabs.forEach(function(t){
      var on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      panelOf(t).hidden = !on;
    });
    place();
  }
  function fit(){ if (bar && nav) bar.style.top = nav.offsetHeight + 'px'; }

  /* Offsets ignore the fade in animation, which would skew getBoundingClientRect.
     The tab bar is never measured for position: it is sticky, so it moves. */
  function pageTop(el){
    for (var y = 0; el; el = el.offsetParent) y += el.offsetTop;
    return y;
  }
  function sectionStart(){
    fit();
    var panel = panelOf(current());
    var start = panel.querySelector('.cs-summary-label,.section-label,h1,h2,h3') || panel;
    return pageTop(start) - (nav ? nav.offsetHeight : 0) - bar.offsetHeight - GAP;
  }

  /* ---------- Landing ---------- */
  var landing = null;         /* the landing in progress, null when none */
  var ready = false;          /* true once the page and its fonts have loaded */

  function jump(y, smooth){ window.scrollTo({ top: y, left: 0, behavior: smooth && !calm.matches ? 'smooth' : 'instant' }); }
  function aim(where){
    var most = document.documentElement.scrollHeight - window.innerHeight;
    return Math.max(0, Math.min(most, Math.round(where())));
  }
  function settle(){
    if (!landing) return;
    var y = aim(landing.where);
    if (Math.abs(window.scrollY - y) > 1) jump(y);
  }
  /* Go to a spot, then look again a few times in case something moved */
  function land(where, smooth){
    var mine = landing = { where: where }, checks = 0, late;
    jump(aim(where), smooth);
    function done(){
      window.removeEventListener('scrollend', done); clearTimeout(late);
      if (mine !== landing) return;
      settle();
      if (++checks < 3) late = setTimeout(done, 120);
      else if (ready) landing = null;
    }
    late = setTimeout(done, smooth ? 1500 : 120);
    if (smooth) window.addEventListener('scrollend', done);
  }
  function top(){ return 0; }
  /* The visitor moving the page themselves always wins */
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function(type){
    window.addEventListener(type, function(){ landing = null; }, { passive: true, capture: true });
  });

  /* ---------- Remembering the spot, for back and forward ---------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  var spots = {};
  try { spots = JSON.parse(sessionStorage.getItem(STORE)) || {}; } catch (e) {}

  function key(){
    var state = history.state;
    if (!state || !state.rdot) {
      state = Object.assign({}, state, { rdot: Date.now().toString(36) + Math.random().toString(36).slice(2, 7) });
      history.replaceState(state, '');
    }
    return state.rdot;
  }
  function remember(){
    spots[key()] = { y: Math.round(window.scrollY), tab: tabs.length ? hashOf(current()) : '' };
  }
  function goBackTo(spot){
    show(tabFor(spot.tab));
    land(function(){ return spot.y; });
  }
  window.addEventListener('scroll', remember, { passive: true });
  window.addEventListener('pagehide', function(){
    remember();
    try { sessionStorage.setItem(STORE, JSON.stringify(spots)); } catch (e) {}
  });
  window.addEventListener('popstate', function(){
    var spot = history.state && spots[history.state.rdot];
    if (spot) return goBackTo(spot);
    /* A tab address typed by hand. Any other # link is left to the browser. */
    if (tabFor(location.hash)) { show(tabFor(location.hash)); land(top); }
  });

  /* ---------- Choosing a tab ---------- */
  function open(tab){
    var changed = tab !== current();
    remember();
    show(tab);
    if (changed) history.pushState(null, '', hashOf(tab));
    else if (location.hash !== hashOf(tab)) history.replaceState(history.state, '', hashOf(tab));
  }
  function choose(tab){ open(tab); land(sectionStart, true); }

  tabs.forEach(function(t, i){
    t.addEventListener('click', function(){ choose(t); });
    t.addEventListener('keydown', function(e){
      var n = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      tabs[n].focus({ preventScroll: true });
      choose(tabs[n]);
    });
  });

  /* Menu and footer links to the page you are already on: no reload happens
     when only the # part differs, so open the tab and go to the top here. */
  function pageKey(path){ return path.replace(/\.html$/, ''); }
  document.addEventListener('click', function(e){
    var a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.origin !== location.origin || pageKey(a.pathname) !== pageKey(location.pathname)) return;
    var tab = tabFor(a.hash);
    if (!tab) return;
    e.preventDefault();
    open(tab);
    land(top);
  });

  /* ---------- Arriving ---------- */
  fit();
  if (ind){
    ind.style.transition = 'none';
    place();
    bar.querySelector('.ws-track').classList.add('has-indicator');
    requestAnimationFrame(function(){ ind.style.transition = ''; });
  }
  window.addEventListener('resize', function(){ fit(); place(); });

  var arrived = (performance.getEntriesByType('navigation')[0] || {}).type;
  var left = arrived === 'back_forward' && history.state && spots[history.state.rdot];
  if (left) goBackTo(left);
  else {
    show(tabFor(location.hash) || first);
    if (!location.hash || tabFor(location.hash)) jump(0);
  }

  remember();

  /* Fonts and late files can still shift the page while it loads */
  function recheck(){ fit(); place(); settle(); }
  var fonts = (document.fonts && document.fonts.ready) || Promise.resolve();
  fonts.then(recheck);
  window.addEventListener('load', function(){
    fonts.then(function(){ recheck(); ready = true; landing = null; });
  });
})();

/* Stats on phones and tablets. Two show at a time. When a page has more
   than two, this adds numbered buttons and arrows. Swiping also works. The
   layout is in rdot-updates.css, section 4. */
(function(){
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function button(label, inner){
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', label); b.innerHTML = inner;
    return b;
  }
  function arrow(d){
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  [].forEach.call(document.querySelectorAll('.hero .hero-right > div:first-child, .stats-row'), function(row){
    var total = row.children.length;
    if (total < 3) return;
    var views = Math.ceil(total / 2), at = 0, nums = [];
    var bar = document.createElement('div'), left = document.createElement('div'), right = document.createElement('div');
    bar.className = 'st-controls';
    row.classList.add('st-row');

    function spot(i){ return Math.min(i * row.clientWidth, row.scrollWidth - row.clientWidth); }
    function mark(i){
      at = i;
      nums.forEach(function(b, n){ n === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
      prev.setAttribute('aria-disabled', i === 0);
      next.setAttribute('aria-disabled', i === views - 1);
    }
    function go(i){
      if (i < 0 || i >= views) return;
      row.scrollTo({ left: spot(i), behavior: calm.matches ? 'instant' : 'smooth' });
    }
    for (var i = 0; i < views; i++) (function(i){
      var from = Math.min(i * 2 + 1, total - 1), b = button('Show stats ' + from + ' and ' + (from + 1) + ' of ' + total, '0' + (i + 1));
      b.addEventListener('click', function(){ go(i); });
      nums.push(b); left.appendChild(b);
    })(i);
    var prev = button('Previous stats', arrow('M19 12H5M12 19l-7-7 7-7')), next = button('Next stats', arrow('M5 12h14M12 5l7 7-7 7'));
    prev.addEventListener('click', function(){ go(at - 1); });
    next.addEventListener('click', function(){ go(at + 1); });
    right.appendChild(prev); right.appendChild(next);
    bar.appendChild(left); bar.appendChild(right);
    row.parentNode.insertBefore(bar, row.nextSibling);

    row.addEventListener('scroll', function(){
      var near = 0;
      for (var i = 1; i < views; i++) if (Math.abs(spot(i) - row.scrollLeft) < Math.abs(spot(near) - row.scrollLeft)) near = i;
      if (near !== at) mark(near);
    }, { passive: true });
    row.addEventListener('keydown', function(e){
      if (!sliding() || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      e.preventDefault(); go(at + (e.key === 'ArrowRight' ? 1 : -1));
    });
    /* Only focusable where the slider shows */
    function sliding(){ return getComputedStyle(bar).display !== 'none'; }
    function fit(){
      if (sliding()){
        row.tabIndex = 0; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Project stats, ' + total + ' in all');
      } else {
        row.removeAttribute('tabindex'); row.removeAttribute('role'); row.removeAttribute('aria-label'); row.scrollLeft = 0;
      }
    }
    mark(0); fit();
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
  });
})();
