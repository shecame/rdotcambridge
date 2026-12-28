/* Andela design system: behavior. No libraries. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('js');

  /* 1. Views. Each page and tab has its own hash, title, and heading.
        WCAG 2.4.2 Page Titled, 2.4.3 Focus Order. */
  const pages = $$('[data-page]'), tabs = $$('[data-tab]');
  const side = $('#side'), menuBtn = $('#menu-btn');
  let current = null, tab = null;

  function show(moveFocus) {
    const id = location.hash.slice(1) || 'home';
    let next = tabs.find(t => t.dataset.tab === id);
    const target = next ? null : document.getElementById(id);
    if (!next && target) next = target.closest('[data-tab]');
    if (!next) next = tab || tabs[0];
    const page = next.closest('[data-page]');
    const newPage = page !== current;
    if (next !== tab) {
      tabs.forEach(t => t.classList.toggle('is-open', t === next));
      pages.forEach(p => p.classList.toggle('is-open', p === page));
      const jump = $('.toc', page);
      if (jump) jump.hidden = next.dataset.tab.endsWith('-a11y');
      mark($$('.tabs a', page), next.dataset.tab);
      mark($$('.tree a'), page.dataset.page);
      const name = page.dataset.title + (next.dataset.tab.endsWith('-a11y') ? ' accessibility' : '');
      document.title = name + ' | Andela design system';
      if (newPage) openGroup();
      current = page; tab = next;
      if (!target) window.scrollTo({ top: newPage ? 0 : Math.min(scrollY, stickPoint()), behavior: 'instant' });
      if (newPage) closeSide();
    } else if (!target && moveFocus) window.scrollTo({ top: 0 });
    const spot = target ? $('h2', target) || target : (moveFocus && newPage && $('h1', page));
    if (spot) {
      spot.tabIndex = -1;
      spot.focus({ preventScroll: true });
      if (target) target.scrollIntoView();
    }
    spy();
  }
  function mark(links, id) {
    links.forEach(a => a.hash.slice(1) === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  }
  addEventListener('hashchange', () => show(true));

  /* The small title bar appears once the cover scrolls away. The jump links follow the reader. */
  const stickPoint = () => { const c = $('.cover-w', current); return c ? c.offsetTop + c.offsetHeight - 112 : 0; };
  function spy() {
    if (!current) return;
    current.classList.toggle('is-stuck', !!$('.cover-w', current) && scrollY > stickPoint());
    const links = $$('.toc:not([hidden]) a', current);
    if (!links.length) return;
    let on = links[0];
    links.forEach(a => { if (document.getElementById(a.hash.slice(1)).getBoundingClientRect().top < 256) on = a; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 300 && scrollY > 0) {
      const last = links.at(-1);
      if (document.getElementById(last.hash.slice(1)).getBoundingClientRect().top < innerHeight / 2) on = last;
    }
    links.forEach(a => a === on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
  }
  addEventListener('scroll', () => requestAnimationFrame(spy), { passive: true });

  /* Side navigation groups and the Search box. WCAG 4.1.2, 4.1.3. */
  const groups = $$('.grp');
  const setGroup = (b, open) => { b.setAttribute('aria-expanded', String(open)); document.getElementById(b.getAttribute('aria-controls')).hidden = !open; };
  function openGroup() { groups.forEach(b => setGroup(b, !!$('[aria-current]', b.parentNode))); }
  groups.forEach(b => b.addEventListener('click', () => setGroup(b, b.getAttribute('aria-expanded') !== 'true')));
  const find = $('#find');
  find.addEventListener('input', () => {
    const q = find.value.trim().toLowerCase();
    let n = 0;
    groups.forEach(b => {
      let hits = 0;
      $$('li', b.parentNode).forEach(li => { const ok = li.textContent.toLowerCase().includes(q); li.hidden = !ok; hits += ok; });
      b.parentNode.hidden = !hits; n += hits;
      setGroup(b, q ? hits > 0 : !!$('[aria-current]', b.parentNode));
    });
    $('#find-status').textContent = q ? n + (n === 1 ? ' page found' : ' pages found') : '';
  });

  /* Chart values on hover. The same numbers are in each table. */
  $$('.chart').forEach(c => {
    const tip = $('.tip', c), cross = $('.cross', c);
    if (!tip) return;
    c.addEventListener('pointermove', e => {
      const m = e.target.closest('[data-tip]');
      tip.hidden = !m;
      if (cross) cross.style.visibility = m ? 'visible' : 'hidden';
      if (!m) return;
      const [head, ...rows] = m.dataset.tip.split('|');
      tip.replaceChildren(Object.assign(document.createElement('b'), { textContent: head }), ...rows.map(r => Object.assign(document.createElement('div'), { textContent: r })));
      if (cross) cross.setAttribute('transform', `translate(${m.dataset.x} 0)`);
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      tip.style.left = Math.min(x + 14, r.width - tip.offsetWidth - 8) + 'px';
      tip.style.top = Math.max(8, y - tip.offsetHeight - 10) + 'px';
    });
    c.addEventListener('pointerleave', () => { tip.hidden = true; if (cross) cross.style.visibility = 'hidden'; });
  });

  /* Skip link goes to the open view without changing the route. WCAG 2.4.1 Bypass Blocks. */
  $('.skip').addEventListener('click', e => {
    e.preventDefault();
    const h = $('h1', current);
    h.tabIndex = -1; h.focus(); h.scrollIntoView();
  });

  /* 2. Side navigation on small screens. WCAG 4.1.2 Name, Role, Value. */
  function closeSide() { side.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', () => {
    menuBtn.setAttribute('aria-expanded', String(side.classList.toggle('is-open')));
  });

  /* 3. Disclosure menus. WCAG 2.1.1 Keyboard, 4.1.2. */
  $$('[data-toggle]').forEach(btn => {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    const set = open => { btn.setAttribute('aria-expanded', String(open)); panel.hidden = !open; };
    set(btn.getAttribute('aria-expanded') === 'true');
    btn.addEventListener('click', () => set(panel.hidden));
    if (btn.dataset.toggle === 'menu') {
      const li = btn.closest('li');
      addEventListener('pointerdown', e => { if (!li.contains(e.target)) set(false); });
      li.addEventListener('focusout', e => { if (!li.contains(e.relatedTarget)) set(false); });
      panel.addEventListener('click', () => set(false));
      li.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); e.stopPropagation(); }
      });
    }
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && side.classList.contains('is-open')) { closeSide(); menuBtn.focus(); }
  });

  /* 4. Web patterns */
  // Global header: the links fold behind a Menu button on small screens
  $$('.site-m').forEach(b => {
    const n = document.getElementById(b.getAttribute('aria-controls'));
    const set = o => { n.classList.toggle('is-open', o); b.setAttribute('aria-expanded', String(o)); b.textContent = o ? 'Close' : 'Menu'; };
    b.addEventListener('click', () => set(!n.classList.contains('is-open')));
    b.parentNode.addEventListener('keydown', e => { if (e.key === 'Escape' && n.classList.contains('is-open')) { set(false); b.focus(); } });
  });

  // Checkbox: a parent box and its list
  $$('[data-mixed]').forEach(b => { b.indeterminate = true; });
  function linkAll(all, kids, after = () => {}) {
    const sync = () => { const on = kids().filter(k => k.checked).length, n = kids().length; all.checked = n > 0 && on === n; all.indeterminate = on > 0 && on < n; after(on); };
    all.addEventListener('change', () => { kids().forEach(k => { k.checked = all.checked; }); sync(); });
    return sync;
  }
  $$('[data-all]').forEach(f => {
    const [all, ...kids] = $$('input', f), sync = linkAll(all, () => kids);
    kids.forEach(k => k.addEventListener('change', sync)); sync();
  });

  // Data table: sort, search, select. WCAG 4.1.3 Status Messages.
  $$('.dt').forEach(t => {
    const body = $('tbody', t), rows = $$('tr', body), act = $('.dt-act', t), all = $('thead input', t);
    const seen = () => rows.filter(r => !r.hidden).map(r => $('input', r));
    const sync = linkAll(all, seen, () => {
      const on = rows.filter(r => $('input', r).checked).length;
      rows.forEach(r => r.classList.toggle('on', $('input', r).checked));
      act.hidden = !on; $('span', act).textContent = on + ' selected';
    });
    const count = () => { const n = seen().length; $('.dt-f', t).textContent = n ? n + ' of ' + rows.length + ' developers' : 'No matches. Try a role or a city.'; sync(); };
    body.addEventListener('change', sync);
    $('button', act).addEventListener('click', () => { rows.forEach(r => { $('input', r).checked = false; }); sync(); all.focus(); });
    $('[type=search]', t).addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      rows.forEach(r => { r.hidden = !r.textContent.toLowerCase().includes(q); if (r.hidden) $('input', r).checked = false; });
      count();
    });
    $$('[data-sort]', t).forEach(b => b.addEventListener('click', () => {
      const th = b.closest('th'), up = th.getAttribute('aria-sort') !== 'ascending', i = +b.dataset.sort + 1;
      $$('th[aria-sort]', t).forEach(h => h.setAttribute('aria-sort', h === th ? (up ? 'ascending' : 'descending') : 'none'));
      rows.sort((a, c) => a.cells[i].textContent.localeCompare(c.cells[i].textContent, 'en', { numeric: true }) * (up ? 1 : -1));
      body.append(...rows);
    }));
    count();
  });

  // Dropdown: focus stays on the field. Follows the W3C select only combobox pattern.
  $$('.dd-c').forEach(d => {
    const b = $('button', d), list = $('ul', d), opts = $$('li', d), multi = 'multi' in d.dataset;
    let at = -1, typed = '', timer;
    const open = () => !list.hidden;
    const move = i => { at = Math.max(0, Math.min(opts.length - 1, i)); opts.forEach((o, k) => o.classList.toggle('at', k === at)); b.setAttribute('aria-activedescendant', opts[at].id); opts[at].scrollIntoView({ block: 'nearest' }); };
    const set = o => { list.hidden = !o; b.setAttribute('aria-expanded', String(o)); if (o) move(Math.max(0, opts.findIndex(x => x.getAttribute('aria-selected') === 'true'))); else b.removeAttribute('aria-activedescendant'); };
    const pick = i => {
      const o = opts[i];
      if (multi) o.setAttribute('aria-selected', String(o.getAttribute('aria-selected') !== 'true'));
      else opts.forEach(x => x.setAttribute('aria-selected', String(x === o)));
      const on = opts.filter(x => x.getAttribute('aria-selected') === 'true');
      $('span', b).textContent = !on.length ? b.dataset.ph : on.length === 1 ? on[0].textContent : on.length + ' picked';
      if (!multi) set(false);
    };
    b.addEventListener('click', () => set(!open()));
    b.addEventListener('blur', () => set(false));
    list.addEventListener('pointerdown', e => e.preventDefault());
    list.addEventListener('click', e => { const o = e.target.closest('li'); if (o) { move(opts.indexOf(o)); pick(at); } });
    b.addEventListener('keydown', e => {
      const k = e.key;
      if (k === 'Escape') { if (open()) { set(false); e.stopPropagation(); } return; }
      if (k === 'Tab') return;
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); if (!open()) set(true); else move(at + (k === 'ArrowDown' ? 1 : -1)); }
      else if (k === 'Home' || k === 'End') { e.preventDefault(); if (!open()) set(true); move(k === 'Home' ? 0 : opts.length - 1); }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); open() ? pick(at) : set(true); }
      else if (k.length === 1 && !e.ctrlKey && !e.metaKey) {
        clearTimeout(timer); typed += k.toLowerCase(); timer = setTimeout(() => { typed = ''; }, 600);
        const i = opts.findIndex(o => o.textContent.toLowerCase().startsWith(typed));
        if (i >= 0) { if (!open()) set(true); move(i); }
      }
    });
  });

  // Date picker: type it or pick it
  const day = (y, m, d) => new Date(y, m, d);
  const show2 = d => [d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('/') + '/' + d.getFullYear();
  const read = s => { const m = s.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); if (!m) return null; const d = day(+m[3], m[1] - 1, +m[2]); return d.getMonth() === m[1] - 1 && d.getDate() === +m[2] ? d : null; };
  $$('.dp').forEach(p => {
    const input = $('input', p), b = $('.dp-in button', p), cal = $('.cal', p), err = $('.err', p), range = p.closest('[data-range]');
    let cur;
    const say = m => { err.textContent = m; p.classList.toggle('bad', !!m); m ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid'); };
    const check = () => {
      if (!input.value.trim()) return say('');
      if (!read(input.value)) return say('Enter a real date, like 01/15/2027.');
      say('');
      if (range) { const [a, z] = $$('.dp', range), s = read($('input', a).value), e = read($('input', z).value); const late = s && e && e < s; $('.err', z).textContent = late ? 'Pick a last day after the first day.' : ''; z.classList.toggle('bad', !!late); }
    };
    const close = back => { cal.hidden = true; b.setAttribute('aria-expanded', 'false'); if (back) b.focus(); };
    const focusDay = () => { const f = $('[tabindex="0"]', cal); if (f) f.focus(); };
    function draw() {
      const y = cur.getFullYear(), m = cur.getMonth(), chosen = read(input.value), today = new Date();
      const long = d => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      const chev = '<svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>';
      let h = '', n = 1 - day(y, m, 1).getDay(); const last = day(y, m + 1, 0).getDate();
      while (n <= last) { h += '<tr>'; for (let i = 0; i < 7; i++, n++) { if (n < 1 || n > last) { h += '<td></td>'; continue; } const d = day(y, m, n); h += `<td><button type="button" data-d="${n}" tabindex="${n === cur.getDate() ? 0 : -1}" aria-label="${long(d)}" aria-pressed="${!!chosen && +chosen === +d}"${d.toDateString() === today.toDateString() ? ' class="now"' : ''}>${n}</button></td>`; } h += '</tr>'; }
      cal.innerHTML = `<div class="cal-h"><button type="button" data-m="-1" aria-label="Last month">${chev}</button><b aria-live="polite">${cur.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b><button type="button" data-m="1" aria-label="Next month">${chev}</button></div><table><thead><tr>${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(x => `<th scope="col"><span aria-hidden="true">${x[0]}</span><span class="vh">${x}</span></th>`).join('')}</tr></thead><tbody>${h}</tbody></table>`;
    }
    const month = k => { const last = day(cur.getFullYear(), cur.getMonth() + k + 1, 0).getDate(); cur = day(cur.getFullYear(), cur.getMonth() + k, Math.min(cur.getDate(), last)); draw(); };
    b.addEventListener('click', () => { if (!cal.hidden) return close(true); cur = read(input.value) || new Date(); cur = day(cur.getFullYear(), cur.getMonth(), cur.getDate()); draw(); cal.hidden = false; b.setAttribute('aria-expanded', 'true'); focusDay(); });
    cal.addEventListener('click', e => {
      const m = e.target.closest('[data-m]'), d = e.target.closest('[data-d]');
      if (m) { month(+m.dataset.m); $(`[data-m="${m.dataset.m}"]`, cal).focus(); }
      if (d) { input.value = show2(day(cur.getFullYear(), cur.getMonth(), +d.dataset.d)); check(); close(true); }
    });
    cal.addEventListener('keydown', e => {
      if (!e.target.dataset.d) return;
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (step) { e.preventDefault(); cur = day(cur.getFullYear(), cur.getMonth(), cur.getDate() + step); draw(); focusDay(); }
      if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); month(e.key === 'PageUp' ? -1 : 1); focusDay(); }
    });
    p.addEventListener('keydown', e => { if (e.key === 'Escape' && !cal.hidden) { close(true); e.stopPropagation(); } });
    p.addEventListener('focusout', e => { if (!cal.hidden && e.relatedTarget && !p.contains(e.relatedTarget)) close(false); });
    addEventListener('pointerdown', e => { if (!cal.hidden && !p.contains(e.target)) close(false); });
    input.addEventListener('change', check);
  });

  // File upload: files are checked in the browser and never sent
  $$('[data-up]').forEach(u => {
    const input = $('input', u), list = $('.files', u), live = $('[role=status]', u), drop = $('.drop', u);
    const icon = '<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10m0-10L5 15"/></svg>';
    const el = (t, c, x) => Object.assign(document.createElement(t), { className: c, textContent: x });
    const add = files => {
      let ok = 0, bad = 0;
      [...files].forEach(f => {
        const why = !/\.(pdf|docx?)$/i.test(f.name) ? 'That file type will not work. Use PDF or Word.' : f.size > 5e6 ? 'That file is over 5 MB. Try a smaller one.' : '';
        why ? bad++ : ok++;
        const li = el('li', why ? 'bad' : '', ''), x = el('button', '', '');
        x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + f.name); x.innerHTML = icon;
        x.addEventListener('click', () => { li.remove(); live.textContent = f.name + ' removed'; input.focus(); });
        li.append(el('span', 'fn', f.name), el('span', 'fs', why || 'Added'), x); list.append(li);
      });
      live.textContent = [ok && ok + (ok === 1 ? ' file added' : ' files added'), bad && bad + ' did not work'].filter(Boolean).join('. ');
    };
    input.addEventListener('change', () => { add(input.files); input.value = ''; });
    if (!drop) return;
    ['dragenter', 'dragover'].forEach(n => drop.addEventListener(n, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(n => drop.addEventListener(n, () => drop.classList.remove('over')));
    drop.addEventListener('drop', e => { e.preventDefault(); add(e.dataTransfer.files); });
  });

  // Form: errors under each field, and a list at the top. WCAG 3.3.1, 3.3.3.
  const form = $('#hire'), sum = $('.sum', form), done = $('#hire-done');
  const need = $$('[data-m]', form);
  const test = c => {
    const bad = !c.checkValidity(), box = c.closest('.f');
    box.classList.toggle('bad', bad); $('.err', box).textContent = bad ? c.dataset.m : '';
    bad ? c.setAttribute('aria-invalid', 'true') : c.removeAttribute('aria-invalid');
    return !bad;
  };
  need.forEach(c => c.addEventListener('change', () => { if (c.hasAttribute('aria-invalid')) test(c); }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const wrong = need.filter(c => !test(c));
    sum.hidden = !wrong.length;
    if (!wrong.length) { form.hidden = true; done.hidden = false; done.focus(); return; }
    const ul = document.createElement('ul');
    wrong.forEach(c => { const a = document.createElement('a'), li = document.createElement('li'); a.href = '#form'; a.textContent = c.dataset.m; a.addEventListener('click', v => { v.preventDefault(); c.focus(); }); li.append(a); ul.append(li); });
    sum.replaceChildren(Object.assign(document.createElement('b'), { textContent: wrong.length === 1 ? 'Fix one thing' : 'Fix ' + wrong.length + ' things' }), ul);
    sum.focus();
  });
  $('button', done).addEventListener('click', () => { form.reset(); form.hidden = false; done.hidden = true; $('input', form).focus(); });

  // Toggle
  $$('[role=switch]').forEach(b => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', String(on)); $('b', b).textContent = on ? 'On' : 'Off';
  }));

  // Tooltip: hover or focus shows it, Esc hides it. WCAG 1.4.13.
  $$('[data-tt]').forEach(t => {
    const on = () => t.classList.add('show'), off = () => t.classList.remove('show');
    t.addEventListener('pointerenter', on); t.addEventListener('focusin', on);
    t.addEventListener('pointerleave', () => { if (!t.contains(document.activeElement)) off(); }); t.addEventListener('focusout', off);
    addEventListener('keydown', e => { if (e.key === 'Escape') off(); });
  });

  show(false);
})();
