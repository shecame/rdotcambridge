/* "Building the Product" / "Building the Brand" tabs, shared by every case
   study that has them. Choosing a tab shows its section, then scrolls to the
   section's start, just below the fixed header and the sticky tab bar. */
(function(){
  var bar = document.querySelector('.ws-tabs');
  if (!bar) return;
  var GAP = 24;
  var nav = document.getElementById('siteNav');
  var track = bar.querySelector('.ws-track'), ind = bar.querySelector('.ws-indicator');
  var tabs = [].slice.call(bar.querySelectorAll('.ws-tab'));
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var landing = 0;            /* id of the landing in progress, 0 when none */
  var count = 0;
  var ready = false;          /* true once the page and its fonts have loaded */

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
    tabs.forEach(function(t){
      var on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      panelOf(t).hidden = !on;
    });
    place();
  }

  /* Offsets ignore the fade in animation, which would skew getBoundingClientRect.
     The tab bar is never measured for position: it is sticky, so it moves. */
  function pageTop(el){
    for (var y = 0; el; el = el.offsetParent) y += el.offsetTop;
    return y;
  }
  function fit(){ if (nav) bar.style.top = nav.offsetHeight + 'px'; }
  function target(){
    fit();
    var panel = panelOf(current());
    var start = panel.querySelector('.cs-summary-label,.section-label,h1,h2,h3') || panel;
    var covered = (nav ? nav.offsetHeight : 0) + bar.offsetHeight;
    var most = document.documentElement.scrollHeight - window.innerHeight;
    return Math.max(0, Math.min(most, Math.round(pageTop(start) - covered - GAP)));
  }

  function settle(id){
    if (id !== landing) return;
    var y = target();
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, left: 0, behavior: 'instant' });
  }
  function land(smooth){
    var id = landing = ++count;
    window.scrollTo({ top: target(), left: 0, behavior: smooth && !calm.matches ? 'smooth' : 'instant' });
    var checks = 0;
    function done(){
      window.removeEventListener('scrollend', done); clearTimeout(late);
      if (id !== landing) return;
      settle(id);
      /* One more look or two, in case something moved while scrolling */
      if (++checks < 3) late = setTimeout(done, 120);
      else if (ready) landing = 0;
    }
    var late = setTimeout(done, 1500);
    window.addEventListener('scrollend', done);
  }
  /* The visitor moving the page themselves always wins */
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function(type){
    window.addEventListener(type, function(){ landing = 0; }, { passive: true, capture: true });
  });

  function choose(tab){
    var changed = tab !== current();
    show(tab);
    if (location.hash !== hashOf(tab)) history[changed ? 'pushState' : 'replaceState'](null, '', hashOf(tab));
    land(true);
  }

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

  /* Menu and footer links to a tab on the page you are already on */
  function pageKey(path){ return path.replace(/\.html$/, ''); }
  document.addEventListener('click', function(e){
    var a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.origin !== location.origin || pageKey(a.pathname) !== pageKey(location.pathname)) return;
    var tab = tabFor(a.hash);
    if (!tab) return;
    e.preventDefault();
    choose(tab);
  });

  /* Back, forward, and an address edited by hand */
  window.addEventListener('popstate', function(){
    var tab = location.hash ? tabFor(location.hash) : first;
    if (!tab) return;
    show(tab);
    land(true);
  });
  window.addEventListener('pageshow', function(e){ if (e.persisted && tabFor(location.hash)) land(false); });

  fit();
  if (ind){
    ind.style.transition = 'none';
    place();
    track.classList.add('has-indicator');
    requestAnimationFrame(function(){ ind.style.transition = ''; });
  }
  window.addEventListener('resize', function(){ fit(); place(); });

  /* Arriving on a tab link. Fonts and late files can still shift the page, so
     check the spot again until the visitor takes over. */
  if (tabFor(location.hash)){ show(tabFor(location.hash)); land(false); }
  function recheck(){ fit(); place(); if (landing) settle(landing); }
  var fonts = (document.fonts && document.fonts.ready) || Promise.resolve();
  fonts.then(recheck);
  window.addEventListener('load', function(){
    fonts.then(function(){ recheck(); ready = true; landing = 0; });
  });
})();
