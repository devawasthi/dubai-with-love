(() => {
  'use strict';
  const { days, bookings, sources } = window.TRIP;
  const $ = s => document.querySelector(s);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(`dubai26-${key}`)) ?? fallback; } catch { return fallback; } };
  let storageOK = true;
  const write = (key, value) => { try { localStorage.setItem(`dubai26-${key}`, JSON.stringify(value)); } catch { storageOK = false; } };
  const hashDay = Number(new URLSearchParams(location.hash.slice(1)).get('day'));
  let active = hashDay >= 18 && hashDay <= 26 ? hashDay - 18 : 0;
  let relaxed = read('relaxed', false) === true;
  const favs = new Set(read('favs', []).filter(id => days.some(d => d.activities.some(a => a.id === id))));
  const booked = new Set(read('booked', []).filter(id => bookings.some(b => b.id === id)));
  const img = (key, alt, cls = '', loading = 'lazy') => `<img class="${cls}" src="assets/${esc(key)}.jpg" alt="${esc(alt)}" loading="${loading}">`;
  const maps = query => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  const ext = 'target="_blank" rel="noopener noreferrer"';
  const toast = text => { $('#toast').textContent = text; $('#toast').classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => $('#toast').classList.remove('show'), 2600); };
  const labels = ['Downtown','Old Dubai','Future city','Hotel life','Abu Dhabi','Desert','Fast & fun','The Palm','Farewell'];
  $('#day-strip').innerHTML = days.map((d, i) => `<button id="tab-${i}" class="day-tab ${i === 4 ? 'rail-tab' : ''}" role="tab" aria-controls="day-panel" aria-selected="${i === active}" tabindex="${i === active ? 0 : -1}" data-day="${i}"><span class="weekday">${d.weekday}</span><span class="date">${d.date}</span><span class="tab-label">${labels[i]}</span></button>`).join('');
  function syncHearts() {
    document.querySelectorAll('[data-fav]').forEach(b => { const on = favs.has(b.dataset.fav); b.setAttribute('aria-pressed', on); b.textContent = on ? '♥' : '♡'; b.setAttribute('aria-label', `${on ? 'Remove' : 'Save'} ${b.dataset.title} ${on ? 'from' : 'to'} favourites`); });
    $('#saved-count').textContent = favs.size;
  }
  function renderDay() {
    const d = days[active];
    document.querySelectorAll('[role="tab"]').forEach((b, i) => { b.setAttribute('aria-selected', i === active); b.tabIndex = i === active ? 0 : -1; });
    $('#day-panel').setAttribute('aria-labelledby', `tab-${active}`);
    const shown = d.activities.filter(a => !relaxed || !a.optional);
    $('#day-panel').innerHTML = `<div class="day-banner">${img(d.image, d.alt, '', 'eager')}<span class="pace">${esc(d.pace)}</span><div class="banner-caption"><p class="eyebrow">DAY ${String(active + 1).padStart(2, '0')} &nbsp; / &nbsp; ${d.weekday} ${d.date} DECEMBER</p><h2>${esc(d.name)}</h2></div></div><p class="day-intro">${esc(d.intro)}</p><div class="tag-list">${d.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div><div class="timeline">${shown.map(a => `<section class="activity"><div>${img(a.image, a.title, 'activity-image')}</div><div><p class="eyebrow">${esc(a.time)} &nbsp; · &nbsp; ${esc(a.type)}</p><h3>${esc(a.title)}</h3><p>${esc(a.text)}</p><div class="activity-actions"><button data-detail="${a.id}" aria-expanded="false" aria-controls="detail-${a.id}">The little details +</button><a href="${maps(a.place)}" ${ext}>Directions ↗</a></div><div class="activity-detail" id="detail-${a.id}" hidden>${esc(a.detail)}<br><a href="${esc(a.url)}" ${ext}>Official information / booking ↗</a></div></div><button class="heart" data-fav="${a.id}" data-title="${esc(a.title)}" aria-pressed="false" aria-label="Save ${esc(a.title)} to favourites">♡</button></section>`).join('')}</div>${relaxed && shown.length < d.activities.length ? '<p class="relaxed-note">Optional stops are tucked away. Turn off “Take it slower” to see them again.</p>' : ''}<div class="day-note"><strong>A LITTLE HEADS-UP</strong>${esc(d.tip)}</div>`;
    const route = d.route.split(' → ');
    const routeUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(route[0] === 'Hotel' ? 'Downtown Dubai' : route[0])}&destination=${encodeURIComponent(route.at(-1) === 'hotel' ? 'Downtown Dubai' : route.at(-1))}&waypoints=${encodeURIComponent(d.activities.filter(a => !relaxed || !a.optional).map(a => a.place).join('|'))}`;
    $('#day-summary').innerHTML = `<p class="eyebrow">TODAY’S LITTLE JOURNEY</p><h3>${esc(d.area)}</h3><div>${route.map((r, i) => `<div class="route-stop"><b>${i + 1}</b><span>${esc(r)}</span></div>`).join('')}</div><p class="side-label">GETTING AROUND</p><p class="side-copy">${esc(d.transport)}</p><p class="side-label">THE FOOD MOOD</p><p class="side-copy">${esc(d.food)}</p><a class="route-link" href="${active === 4 ? 'https://www.etihadrail.ae/' : routeUrl}" ${ext}>${active === 4 ? 'Confirm trains & stations' : 'Open suggested road route'} <span>↗</span></a>`;
    $('#day-position').textContent = `DAY ${active + 1} OF 9`;
    $('#prev').disabled = active === 0;
    $('#next').disabled = active === 8;
    syncHearts();
  }
  function chooseDay(i, scroll = true) {
    if (!Number.isInteger(i) || i < 0 || i >= days.length) return;
    active = i; renderDay();
    history.replaceState(null, '', `#day=${days[i].date}`);
    const tab = $(`#tab-${i}`); const strip = $('#day-strip');
    strip.scrollTo({ left: Math.max(0, tab.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + tab.clientWidth / 2), behavior: 'smooth' });
    if (scroll) $('#planner').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.addEventListener('click', e => {
    const day = e.target.closest('[data-day]');
    if (day) { chooseDay(Number(day.dataset.day), true); return; }
    const detail = e.target.closest('[data-detail]');
    if (detail) { const panel = $(`#detail-${detail.dataset.detail}`); panel.hidden = !panel.hidden; detail.setAttribute('aria-expanded', !panel.hidden); detail.textContent = panel.hidden ? 'The little details +' : 'A little less −'; return; }
    const fav = e.target.closest('[data-fav]');
    if (fav) { const id = fav.dataset.fav; if (favs.has(id)) { favs.delete(id); toast('Removed from our favourites'); } else { favs.add(id); toast('Saved to our favourites ♡'); } write('favs', [...favs]); syncHearts(); return; }
    const close = e.target.closest('[data-close]'); if (close) close.closest('dialog').close();
  });
  $('#day-strip').addEventListener('keydown', e => {
    const target = e.target.closest('[role="tab"]'); if (!target) return;
    let next = active;
    if (e.key === 'ArrowRight') next = (active + 1) % 9;
    else if (e.key === 'ArrowLeft') next = (active + 8) % 9;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = 8;
    else return;
    e.preventDefault(); chooseDay(next, false); $(`#tab-${next}`).focus();
  });
  $('#relaxed').checked = relaxed;
  $('#relaxed').addEventListener('change', e => { relaxed = e.target.checked; write('relaxed', relaxed); renderDay(); });
  $('#prev').onclick = () => chooseDay(active - 1);
  $('#next').onclick = () => chooseDay(active + 1);
  const foods = [
    {day:0,image:'market',name:'Time Out Market',label:'18 DEC · THE FIRST-NIGHT FEAST',copy:'One food hall. Five appetites. Order widely, pass everything around.'},
    {day:1,image:'food',name:'Arabian Tea House',label:'19 DEC · OLD DUBAI BREAKFAST',copy:'A courtyard table, Emirati breakfast plates and a very good cup of karak.'},
    {day:3,image:'orfali',name:'Orfali Bros',label:'21 DEC · THE FOODIE SPLURGE',copy:'An inventive dinner with a point of view. Get the table for five first.'},
    {day:7,image:'royal',name:'Gastronomy',label:'25 DEC · CHRISTMAS, UPGRADED',copy:'A celebratory buffet at Atlantis The Royal. Confirm the festive package.'}
  ];
  $('#food-grid').innerHTML = foods.map(f => `<article class="food-card">${img(f.image, f.name, 'food-img')}<div class="food-copy"><p class="eyebrow">${f.label}</p><h3>${f.name}</h3><p>${f.copy}</p><button class="text-button" data-day="${f.day}">See the day ↗</button></div></article>`).join('');
  function renderBookings() {
    $('#booking-list').innerHTML = bookings.map(b => `<div class="booking-item ${booked.has(b.id) ? 'done' : ''}"><input id="${b.id}" type="checkbox" data-booking="${b.id}" ${booked.has(b.id) ? 'checked' : ''}><label for="${b.id}"><strong>${esc(b.title)}</strong><p>${esc(b.text)}</p></label><a href="${esc(b.url)}" ${ext}>Official site ↗</a></div>`).join('');
    $('#book-count').textContent = `${booked.size}/${bookings.length}`;
  }
  $('#booking-list').addEventListener('change', e => {
    const id = e.target.dataset.booking; if (!id) return;
    if (e.target.checked) booked.add(id); else booked.delete(id);
    write('booked', [...booked]); renderBookings();
    const check = document.getElementById(id); if (check) check.focus();
  });
  const openBoard = () => { renderBookings(); $('#board').showModal(); };
  $('#open-bookings').onclick = openBoard; $('#open-bookings-2').onclick = openBoard;
  $('#trip-notes').value = read('notes', '');
  $('#trip-notes').addEventListener('input', e => { write('notes', e.target.value); $('#notes-status').textContent = storageOK ? 'Saved on this device.' : 'Browser storage is unavailable. Download your notes to keep them.'; });
  $('#open-saved').onclick = () => {
    const selected = days.flatMap((d, i) => d.activities.filter(a => favs.has(a.id)).map(a => ({ ...a, day:i })));
    $('#saved-list').innerHTML = selected.length ? selected.map(a => `<div class="saved-item">${img(a.image, a.title)}<div><p>${days[a.day].date} DECEMBER</p><h3>${esc(a.title)}</h3></div><button class="text-button" data-saved-day="${a.day}">See day ↗</button></div>`).join('') : '<p class="empty-state">Tap a little heart beside an activity to collect your favourites here.</p>';
    $('#saved').showModal();
  };
  $('#saved-list').addEventListener('click', e => { const b = e.target.closest('[data-saved-day]'); if (b) { $('#saved').close(); chooseDay(Number(b.dataset.savedDay)); } });
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) { const b = d.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) d.close(); } }));
  $('#sources').innerHTML = sources.map(([title, url]) => `<a href="${esc(url)}" ${ext}>${esc(title)} ↗</a>`).join('');
  fetch('assets/credits.json').then(r => { if (!r.ok) throw Error(); return r.json(); }).then(photos => { $('#photo-credits').innerHTML = '<h4>Photography · venue / publisher source pages</h4>' + photos.map(p => `<a href="${esc(p.page)}" ${ext}>${esc(p.label)} ↗</a>`).join(''); }).catch(() => { $('#photo-credits').textContent = 'Photography credits are included in the downloadable source archive.'; });
  const printRoot = document.createElement('div'); printRoot.id = 'print-itinerary';
  printRoot.innerHTML = days.map((d, i) => `<section class="print-day"><p class="print-title">Dubai, with love · 18–26 December 2026 · Family of five</p><h2>Day ${i+1} · ${d.date} December · ${esc(d.name)}</h2><p class="print-meta">${esc(d.area)} · All suggested times are UAE local time. Nothing is reserved.</p><p>${esc(d.intro)}</p>${d.activities.map(a => `<h3>${esc(a.time)} · ${esc(a.title)}${a.optional ? ' (optional)' : ''}</h3><p>${esc(a.text)} ${esc(a.detail)}</p><a href="${esc(a.url)}">${esc(a.url)}</a>`).join('')}<p><b>Travel:</b> ${esc(d.transport)}</p><p><b>Note:</b> ${esc(d.tip)}</p></section>`).join('');
  $('.planner').append(printRoot);
  $('#print').onclick = () => window.print();
  function download() {
    const text = ['DUBAI, WITH LOVE', '18–26 December 2026 · Five travellers · UAE local time', 'Suggested itinerary only; bookings marked below are your personal checklist.', '', 'OUR BOOKINGS', ...bookings.map(b => `${booked.has(b.id) ? '[x]' : '[ ]'} ${b.title}\n${b.text}\n${b.url}`), '', 'FAMILY NOTES', $('#trip-notes').value || '(No notes yet)', '', 'THE ITINERARY', ...days.map(d => `${d.date} DECEMBER — ${d.name}\n${d.intro}\n${d.activities.map(a => `${a.time}: ${a.title}${a.optional ? ' (optional)' : ''}\n${a.text}\n${a.detail}\n${a.url}`).join('\n\n')}\nTravel: ${d.transport}\nRemember: ${d.tip}\n`), 'Status checked 18 November 2026. Reconfirm opening, price and availability with each operator.'].join('\n\n');
    const url = URL.createObjectURL(new Blob([text], {type:'text/plain;charset=utf-8'})); const a = document.createElement('a'); a.href = url; a.download = 'dubai-with-love-december-2026.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); toast('Your trip notes are downloading');
  }
  $('#export').onclick = download; $('#export-board').onclick = download;
  window.addEventListener('hashchange', () => { const v = Number(new URLSearchParams(location.hash.slice(1)).get('day')); if (v >= 18 && v <= 26) { active = v - 18; renderDay(); } });
  renderDay(); renderBookings();
})();
