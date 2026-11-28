import * as D from './data.js';
import * as L from './logic.js';

const { EX, FOOD, MAINS, SLOTS, SLOT, WORKOUT, WORKOUTS, UPGRADES, CAFE_TIPS, SMOOTHIE_STEPS, TRAP_DEFAULT } = D;

// ---------- helpers ----------
const KEY = 'ironleaf.me';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const r1 = n => Math.round(n * 10) / 10;
const fmtN = n => Math.round(n).toLocaleString();
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const shortDate = k => L.parseKey(k).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const weekday = k => L.parseKey(k).toLocaleDateString(undefined, { weekday: 'long' });

const ICON = {
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.47.47 0 0 0-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.47.47 0 0 0-.12-.61zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6z"/></svg>',
  minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14v2H5z"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z"/></svg>',
  fwd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z"/></svg>',
};

// ---------- state ----------
function blank() {
  return {
    v: 2, created: Date.now(),
    me: { kcalAdjust: 0, trap: { ...TRAP_DEFAULT }, upgrades: { barbell: false, pullup: false } },
    swaps: {}, workouts: [], active: null, food: {}, body: {}, settings: { rest: 'auto' },
  };
}
function hydrate(obj) {
  const b = blank();
  return {
    ...b, ...obj,
    me: { ...b.me, ...(obj.me || {}), trap: { ...b.me.trap, ...(obj.me?.trap || {}) }, upgrades: { ...b.me.upgrades, ...(obj.me?.upgrades || {}) } },
    settings: { ...b.settings, ...(obj.settings || {}) },
  };
}
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return hydrate(JSON.parse(raw)); } catch (e) { /* fall through */ }
  return blank();
}
let S = load();
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Couldn’t save: phone storage is full'); }
}
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); }

const ui = { view: 'today', eatDay: L.dkey(), progEx: null, slot: null, showWeigh: false };

// ---------- render ----------
const card = (inner, cls = '', i = 0) => `<section class="card ${cls}" style="--i:${i}">${inner}</section>`;

function render(anim = false) {
  const app = $('#app');
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === ui.view));
  app.classList.remove('anim'); // only animate on purpose, not on every tap
  app.innerHTML = { today: viewToday, train: viewTrain, eat: viewEat, progress: viewProgress }[ui.view]();
  if (anim) { void app.offsetWidth; app.classList.add('anim'); }
  clock();
}
function rerender() { const y = window.scrollY; render(); window.scrollTo(0, y); }

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}

// ---------- sheet ----------
function openSheet(html) {
  const sh = $('#sheet');
  sh.innerHTML = `<div class="scrim" data-a="closeSheet"></div><div class="panel" role="dialog" aria-modal="true"><div class="grab"></div><div class="pbody">${html}</div></div>`;
  sh.hidden = false;
  document.body.classList.add('locked');
  requestAnimationFrame(() => sh.classList.add('open'));
}
// Swap the sheet's content without re-running the slide-in.
function refreshSheet(html) {
  const body = $('#sheet .pbody');
  if (!body || $('#sheet').hidden) { openSheet(html); return; }
  const panel = $('#sheet .panel'), y = panel.scrollTop;
  body.innerHTML = html;
  panel.scrollTop = y;
}
function closeSheet() {
  const sh = $('#sheet');
  sh.classList.remove('open');
  document.body.classList.remove('locked');
  setTimeout(() => { if (!sh.classList.contains('open')) { sh.hidden = true; sh.innerHTML = ''; } }, 240);
}
const sheetHead = (title, back = '', sub = '') => `<div class="sheet-h">${back ? `<button class="icon-btn" data-a="${back}" aria-label="Back">${ICON.back}</button>` : ''}<div class="sh-t"><h3>${title}</h3>${sub ? `<small>${sub}</small>` : ''}</div><button class="icon-btn" data-a="closeSheet" aria-label="Close">${ICON.x}</button></div>`;
const field = (label, inner, hint = '') => `<div class="field">${label ? `<div class="flabel">${label}</div>` : ''}${inner}${hint ? `<div class="hint">${hint}</div>` : ''}</div>`;

function bar(val, max, cls) {
  const pct = Math.min(100, max ? (val / max) * 100 : 0);
  return `<div class="bar ${cls}${val >= max * 0.95 ? ' full' : ''}"><i style="width:${pct}%"></i></div>`;
}

// ======================================================================
// TODAY
// ======================================================================
function viewToday() {
  const k = L.dkey(), t = L.targets(S), h = hourNow();
  const gc = L.gainsCheck(S);
  const first = !L.currentLb(S);
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  const parts = [];
  if (first) parts.push(i => firstCard(i));
  else if (gc.limiter || gc.allGood) parts.push(i => limiterCard(gc, i));
  parts.push(...momentCards(h, k, t));
  parts.push(i => trainCard(i));
  parts.push(i => fuelCard(t, i));
  parts.push(i => checkinCard(i, first));
  if (!first && !gc.limiter && !gc.allGood) parts.push(i => limiterCard(gc, i));
  return `<header class="top">
      <div><div class="eyebrow">${date}</div><h1 class="display">Let’s grow.</h1></div>
      <button class="icon-btn" data-a="settings" aria-label="Settings">${ICON.gear}</button>
    </header>
    ${parts.map((fn, i) => fn(i)).join('')}`;
}

function firstCard(i) {
  return card(`<div class="eyebrow">Start here</div>
    <h2 class="lim-h">Step on the scale</h2>
    <p class="lim-d">Your protein target comes from your weight, and this is the number your progress gets measured from. Morning, before eating, is best.</p>
    <div class="inrow wbig"><input id="q-w0" inputmode="decimal" placeholder="Your weight" aria-label="Weight in pounds"><span>lb</span></div>
    <button class="btn full" data-a="saveFirstWeight">Save my weight</button>
    <p class="hint">Then do Workout A whenever you get to the gym, and log what you eat after school.</p>`, 'limiter knurl st-good', i);
}

function limiterCard(gc, i) {
  const x = gc.limiter;
  if (x) {
    return card(`<div class="eyebrow">Gains check · the main thing holding you back</div>
      <h2 class="lim-h">${esc(x.headline)}</h2>
      <p class="lim-d">${esc(x.detail)}</p>
      ${x.fix ? `<p class="lim-fix">${esc(x.fix)}</p>` : ''}
      <div class="btnrow">${x.action ? `<button class="btn sm" data-a="${x.action.a}" data-v="${x.action.v}">${x.action.label}</button>` : ''}<button class="btn sm ghost" data-a="tab" data-v="progress">Full check</button></div>`, `limiter knurl st-${x.status}`, i);
  }
  if (gc.allGood) {
    return card(`<div class="eyebrow">Gains check</div><h2 class="lim-h">Everything’s lined up</h2><p class="lim-d">Food, protein, workouts, progress and sleep all look right. Keep stacking weeks; muscle shows up over months.</p>`, 'limiter knurl st-good', i);
  }
  const good = gc.items.filter(x => x.status === 'good').length;
  return card(`<div class="eyebrow">Gains check · ${good}/${gc.items.length} checked</div>
    <h2 class="lim-h">Learning your patterns</h2>
    <p class="lim-d">After about two weeks of logging, this card names what’s stalling your gains.</p>
    <ul class="checklist">${gc.items.map(x => `<li class="${x.status === 'wait' ? '' : 'ok'}"><span>${x.label}</span><b>${x.status === 'wait' ? esc(x.value || '') : '✓'}</b></li>`).join('')}</ul>`, 'limiter knurl st-wait', i);
}

// Cards that depend on the time of day.
function momentCards(h, k, t) {
  const school = L.isSchoolDay(k);
  const es = S.food[k] || [];
  const has = slot => es.some(e => e.slot === slot);
  const out = [];
  if (h < 10.5) {
    if (!has('breakfast')) out.push(i => breakfastCard(i));
    if (school) out.push(i => cafeCard(i));
  } else if (h < 14.5) {
    if (!school && !has('breakfast') && h < 12) out.push(i => breakfastCard(i));
    if (school) out.push(i => cafeCard(i));
    else out.push(i => needCard(t, k, i));
  } else if (h < 20.5) {
    if (school && !has('lunch')) out.push(i => lunchPromptCard(i));
    out.push(i => needCard(t, k, i));
  } else {
    out.push(i => needCard(t, k, i));
    if (L.isSchoolDay(L.addDays(k, 1))) out.push(i => prepCard(k, i));
  }
  return out;
}

function breakfastCard(i) {
  const f = FOOD.smoothie;
  return card(`<div class="eyebrow">Before you leave</div>
    <h2 class="lim-h">Grab your smoothie</h2>
    <p class="lim-d">Made it last night? That’s ${f.kcal} calories and ${f.p} g protein you can drink on the way.</p>
    <div class="btnrow"><button class="btn sm" data-a="quickLog" data-slot="breakfast" data-id="smoothie">Had it</button><button class="btn sm ghost" data-a="slotSheet" data-v="breakfast">Ate something else</button></div>`, 'moment', i);
}

function cafeCard(i) {
  return card(`<details class="cafe"><summary><div><div class="eyebrow">Read before lunch</div><h3>Cafeteria cheat sheet</h3></div><span class="muted">tap</span></summary>
    <ul class="tips">${CAFE_TIPS.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul></details>`, '', i);
}

function lunchPromptCard(i) {
  return card(`<div class="eyebrow">While you remember</div>
    <h2 class="lim-h">What was lunch?</h2>
    <div class="mains">${Object.entries(MAINS).map(([id, m]) => `<button data-a="mainSheet" data-id="${id}" data-day="${L.dkey()}"><b>${esc(m.name)}</b><small>${esc(m.note)}</small></button>`).join('')}</div>
    <button class="link" data-a="slotSheet" data-v="lunch">Add-ons, milk, something else →</button>`, 'moment', i);
}

function needCard(t, k, i) {
  const tot = L.totals(S.food[k] || []);
  const needP = t.protein - tot.p, needK = t.kcal - tot.kcal;
  if (needP < 8 && needK < 250) {
    return card(`<div class="eyebrow">Food today</div><h2 class="lim-h">Targets hit ✓</h2><p class="lim-d">${Math.round(tot.p)} g protein and ${fmtN(tot.kcal)} calories. That’s a growing day.</p>`, 'moment st-good', i);
  }
  const slot = L.gapSlot(hourNow());
  const ideas = needP >= 8 ? L.gapIdeas(needP, slot) : [];
  return card(`<div class="card-h"><div><div class="eyebrow">Still to eat today</div><h3>${needP >= 8 ? `${Math.round(needP)} g protein` : 'Protein done ✓'}${needK > 0 ? ` · ${fmtN(needK)} cal` : ''}</h3></div></div>
    ${ideas.length ? `<p class="muted sm">${slot === 'after' ? 'After school, try:' : slot === 'dinner' ? 'With dinner, add:' : 'Before bed:'}</p>
    <ul class="ideas">${ideas.map(f => `<li><div><b>${esc(f.name)}</b><small>${f.note ? esc(f.note) + ' · ' : ''}${fmtN(f.kcal)} cal</small></div><button class="add" data-a="quickLog" data-slot="${slot}" data-id="${f.id}" data-day="${k}" aria-label="Log ${esc(f.name)}">+${Math.round(f.p)} g</button></li>`).join('')}</ul>`
    : `<p class="muted">Calories are the gap now. ${slot === 'bed' ? 'PB toast or a glass of milk before bed.' : 'An extra roti or a glass of milk does it.'}</p>`}`, '', i);
}

function prepCard(k, i) {
  const done = S.body[k]?.prep;
  if (done) return card(`<div class="eyebrow">Tomorrow’s breakfast</div><h3 class="prep-done">${ICON.check} Smoothie’s in the fridge</h3>`, 'moment st-good', i);
  return card(`<div class="eyebrow">Two minutes tonight</div>
    <h2 class="lim-h">Make tomorrow’s smoothie</h2>
    <ul class="steps">${SMOOTHIE_STEPS.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    <p class="lim-d">Blend, pour into a bottle, put it in the fridge. Grab it on the way out.</p>
    <button class="btn sm" data-a="prepDone">Done, it’s in the fridge</button>`, 'moment', i);
}

function weekDots() {
  const ws = L.weekStart(), today = L.dkey();
  return `<div class="week">${Array.from({ length: 7 }, (_, i) => {
    const k = L.addDays(ws, i);
    const on = S.workouts.some(w => w.date === k);
    const tn = S.body[k]?.tennis;
    return `<i class="${on ? 'on' : ''}${tn ? ' tn' : ''}${k === today ? ' today' : ''}${k > today ? ' future' : ''}"><span>${'MTWTFSS'[i]}</span></i>`;
  }).join('')}</div>`;
}

function trainCard(i) {
  if (S.active) {
    const n = S.active.ex.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
    return card(`<div class="eyebrow live">● In progress</div><h2 class="big">${esc(S.active.name)}</h2>
      <p class="muted">${n} sets logged · <span id="clock-mini"></span></p>
      <button class="btn full" data-a="tab" data-v="train">Back to workout</button>`, 'hero knurl', i);
  }
  const k = L.dkey();
  const wid = L.nextWorkoutId(S);
  const w = WORKOUT[wid];
  const wc = L.weekCount(S);
  const trainedToday = S.workouts.some(x => x.date === k);
  const sat = L.dow(k) === 6;
  let eyebrow = `Up next · ${wc} of 4 this week`, title = w.name, sub = `${w.focus} · about 50 min`;
  let btn = `<button class="btn full" data-a="startW" data-v="${wid}">Start ${w.name}</button>`;
  const ghost = label => `<button class="btn ghost full" data-a="startW" data-v="${wid}">${label}</button>`;
  if (trainedToday) { eyebrow = 'Done today ✓'; title = 'Rest up'; sub = `Next time: ${w.name} · ${w.focus}`; btn = ghost(`Start ${w.name} anyway`); }
  else if (sat) { eyebrow = 'Saturday'; title = 'Tennis day'; sub = 'No lifting today. Eat like it’s a training day; tennis burns a lot.'; btn = ghost(`Lift anyway (${w.name})`); }
  else if (wc >= 4) { eyebrow = `${wc} of 4 this week ✓`; sub = `You’ve hit your 4. Another one is optional; rest is when you grow. Next up: ${w.name}.`; btn = ghost(`Start ${w.name}`); }
  return card(`<div class="eyebrow">${eyebrow}</div>
    <h2 class="big">${esc(title)}</h2>
    <p class="muted">${esc(sub)}</p>
    ${weekDots()}
    ${btn}`, 'hero knurl', i);
}

function fuelCard(t, i) {
  const es = S.food[L.dkey()] || [];
  const tot = L.totals(es);
  return card(`<div class="card-h"><h3>Food today</h3><button class="link" data-a="tab" data-v="eat">Log food</button></div>
    <div class="macro-big">
      <div><div class="num">${Math.round(tot.p)}<small>/${t.protein} g</small></div><div class="lbl">Protein</div>${bar(tot.p, t.protein, 'p')}</div>
      <div><div class="num">${fmtN(tot.kcal)}<small>/${fmtN(t.kcal)}</small></div><div class="lbl">Calories</div>${bar(tot.kcal, t.kcal, 'k')}</div>
    </div>
    <div class="slotpills">${SLOTS.map(s => { const on = es.some(e => e.slot === s.id); return `<button class="${on ? 'on' : ''}" data-a="slotSheet" data-v="${s.id}" data-day="${L.dkey()}">${on ? ICON.check : ''}${esc(s.name)}</button>`; }).join('')}</div>`, '', i);
}

function checkinCard(i, first) {
  const k = L.dkey();
  const b = S.body[k] || {};
  const sat = L.dow(k) === 6;
  const showW = !first && (L.weighInDue(S) || b.weight || ui.showWeigh);
  const last = L.lastWeighIn(S);
  const tennis = b.tennis ?? sat;
  const wField = showW
    ? `<label class="qfield"><span>Weekly weigh-in</span><div class="inrow"><input id="q-w" inputmode="decimal" value="${b.weight ? r1(b.weight) : ''}" placeholder="${last ? r1(last.w) : ''}"><span>lb</span></div></label>`
    : `<div class="qfield"><span>Weigh-in</span><p class="wnext">Next: ${last ? weekday(L.addDays(last.k, 7)) : '—'} <button class="link" data-a="showWeigh">now</button></p></div>`;
  return card(`<div class="card-h"><h3>Check-in</h3><span class="muted">${b.sleep ? 'Logged ✓' : '10 seconds'}</span></div>
    <div class="row2">
      <label class="qfield"><span>Sleep last night</span><div class="inrow"><input id="q-s" inputmode="decimal" value="${b.sleep ?? ''}" placeholder="8.5"><span>hrs</span></div></label>
      ${first ? '<div></div>' : wField}
    </div>
    <label class="chip tennis"><input type="checkbox" id="q-t" ${tennis ? 'checked' : ''}><span>${sat ? 'Tennis practice today' : 'Played tennis today'}</span></label>
    <button class="btn ghost full" data-a="saveCheckin">${b.sleep ? 'Update' : 'Save check-in'}</button>`, '', i);
}

// ======================================================================
// TRAIN
// ======================================================================
function loadLabel(ex, w) {
  if (w == null || L.repsOnly(ex)) return '';
  if (ex.kind === 'db') return ` · ${w}s`;
  if (ex.kind === 'plate') return w ? ` · +${w} lb` : '';
  return ` · ${w} lb`;
}

function viewTrain() {
  if (S.active) return viewSession();
  const wid = L.nextWorkoutId(S);
  const w = L.resolveWorkout(S, wid);
  const rows = w.slots.map(s => {
    const ex = EX[s.ex];
    const sg = L.suggest(S, s.ex, s.lo, s.hi, s.sets);
    return `<li><span>${esc(ex.name)}</span><b>${s.sets} × ${s.lo}–${s.hi}${loadLabel(ex, sg.w)}</b></li>`;
  }).join('');
  const recent = S.workouts.slice(-12).reverse();
  return `<header class="top"><div><div class="eyebrow">3 full-body workouts · 4 a week</div><h1 class="display">Train</h1></div></header>
    ${card(`<div class="card-h"><div class="eyebrow">Up next</div><span class="muted">${L.weekCount(S)} of 4 this week</span></div>
      <h2 class="big">${esc(w.name)}</h2><p class="muted">${esc(w.focus)}</p>
      <ul class="exlist">${rows}</ul>
      <button class="btn full" data-a="startW" data-v="${wid}">Start ${esc(w.name)}</button>`, 'hero knurl', 0)}
    ${card(`<div class="card-h"><h3>Or pick one</h3></div>
      <div class="daygrid">${WORKOUTS.map(x => `<button class="dayb${x.id === wid ? ' cur' : ''}" data-a="startW" data-v="${x.id}"><b>${esc(x.name)}</b><small>${esc(x.focus)}</small></button>`).join('')}</div>
      <p class="hint">The app rotates A → B → C on its own. Skipping a day never messes it up; you just do the next one.</p>`, '', 1)}
    ${card(`<div class="card-h"><h3>History</h3><span class="muted">${S.workouts.length} workout${S.workouts.length === 1 ? '' : 's'}</span></div>
      ${recent.length ? `<ul class="hist">${recent.map(x => `<li><button data-a="showWorkout" data-id="${x.id}">
        <span class="hd">${shortDate(x.date)}</span>
        <span class="hn"><b>${esc(x.name)}</b><small>${x.ex.reduce((a, e) => a + e.sets.length, 0)} sets${x.prs ? ` · ${x.prs} PR${x.prs > 1 ? 's' : ''}` : ''}</small></span>${ICON.fwd}</button></li>`).join('')}</ul>`
        : '<p class="muted">Finished workouts show up here.</p>'}`, '', 2)}`;
}

function newEx(id, lo, hi, n, slot = null) {
  const sg = L.suggest(S, id, lo, hi, n);
  return {
    id, lo, hi, slot, tip: sg.text, kind: sg.kind,
    sets: Array.from({ length: n }, (_, i) => ({ w: sg.w, r: null, aim: sg.reps[i] ?? sg.reps[sg.reps.length - 1], done: false })),
  };
}

function startWorkout(wid) {
  const w = L.resolveWorkout(S, wid);
  S.active = { id: uid(), wid, name: w.name, start: Date.now(), date: L.dkey(), ex: w.slots.map(s => newEx(s.ex, s.lo, s.hi, s.sets, s.i)) };
  save();
  ui.view = 'train';
  render(true);
  window.scrollTo(0, 0);
}

function viewSession() {
  const a = S.active;
  return `<div class="sess-bar">
      <div><div class="eyebrow"><span id="clock"></span></div><h1 class="display sm">${esc(a.name)}</h1></div>
      <button class="btn sm" data-a="finish">Finish</button>
    </div>
    ${a.ex.map((e, ei) => exCard(e, ei)).join('')}
    ${!a.ex.length ? card('<p class="muted">No exercises left in this workout.</p>') : ''}
    <div class="btnrow center sess-foot"><button class="btn ghost danger" data-a="discard">Discard workout</button></div>`;
}

function plateText(ex, w) {
  if (ex.kind !== 'trap' && ex.kind !== 'bar') return '';
  const bar = L.barLb(S, ex);
  if (!(w > 0)) return `Bar is ${bar} lb. Log the total weight.`;
  const ps = L.platesPerSide(S, ex, w);
  if (ps == null) return `That’s less than the bar (${bar} lb).`;
  const over = w > L.maxLoad(S, ex) + 0.01 ? ' · more than your plates' : '';
  return ps.length ? `Each side: <b>${ps.join(' + ')}</b>${over}` : 'Just the bar';
}

const unitHead = ex => ({ db: 'lb', trap: 'total', bar: 'total', plate: '+lb', reps: '' }[ex.kind]);
function prevTxt(ex, s) {
  if (!s) return '–';
  if (L.repsOnly(ex)) return `${s.r} reps`;
  if (ex.kind === 'plate') return s.w ? `+${s.w}×${s.r}` : `${s.r} reps`;
  return `${s.w}×${s.r}`;
}

function exCard(e, ei) {
  const ex = EX[e.id];
  const ro = L.repsOnly(ex);
  const h = L.history(S, e.id);
  const lastSets = h.length ? h[h.length - 1].sets : [];
  const doneN = e.sets.filter(s => s.done).length;
  const allDone = doneN === e.sets.length && doneN > 0;
  const curW = (e.sets.find(s => !s.done) || e.sets[0])?.w;
  const rows = e.sets.map((s, si) => `<div class="set${s.done ? ' done' : ''}">
      <span class="sn">${si + 1}</span><span class="prev">${prevTxt(ex, lastSets[si])}</span>
      ${ro ? '<span class="bwcell">BW</span>' : `<input class="w" data-in="w" data-e="${ei}" data-s="${si}" inputmode="decimal" value="${s.w == null || (ex.kind === 'plate' && !s.w) ? '' : s.w}" placeholder="${ex.kind === 'plate' ? '0' : '–'}" aria-label="Set ${si + 1} weight">`}
      <input class="r" data-in="r" data-e="${ei}" data-s="${si}" inputmode="numeric" value="${s.r ?? ''}" placeholder="${s.aim}" aria-label="Set ${si + 1} reps">
      <button class="chk" data-a="setDone" data-e="${ei}" data-s="${si}" aria-label="Set ${si + 1} done">${ICON.check}</button>
    </div>`).join('');
  const pt = plateText(ex, curW);
  return card(`<div class="ex-h">
      <div><h3>${esc(ex.name)}</h3><div class="ex-m">${esc(ex.muscles)} · ${e.sets.length} × ${e.lo}–${e.hi}${ex.uni ? ' per side' : ''}${ex.kind === 'db' ? ' · lb per hand' : ''}</div></div>
      <button class="icon-btn sm" data-a="exMenu" data-e="${ei}" aria-label="Exercise options">⋯</button>
    </div>
    <div class="tip k-${e.kind}">${esc(e.tip)}</div>
    ${pt ? `<div class="plates" id="pl-${ei}">${pt}</div>` : ''}
    <details class="cue"><summary>How to do it</summary><p>${esc(ex.cue)}</p></details>
    <div class="sets">
      <div class="set head"><span>Set</span><span>Last</span><span>${unitHead(ex)}</span><span>Reps</span><span></span></div>
      ${rows}
    </div>
    <div class="ex-f">
      <button class="link" data-a="addSet" data-e="${ei}">+ Set</button>
      ${e.sets.length > 1 ? `<button class="link" data-a="rmSet" data-e="${ei}">− Set</button>` : ''}
    </div>`, `ex${allDone ? ' complete' : ''}`, ei);
}

function restFor(ex) {
  const r = S.settings.rest;
  if (r && r !== 'auto') return Number(r);
  if (ex.kind === 'trap') return 150;
  return ex.big ? 120 : 75;
}

function finishWorkout() {
  const a = S.active;
  const pending = a.ex.flatMap(e => e.sets).filter(s => !s.done && s.r > 0).length;
  if (pending && confirm(`${pending} set${pending > 1 ? 's have' : ' has'} reps typed in but not ticked. Count ${pending > 1 ? 'them' : 'it'}?`)) {
    a.ex.forEach(e => e.sets.forEach(s => { if (!s.done && s.r > 0) { s.done = true; if (s.w == null) s.w = 0; } }));
  }
  const ex = a.ex
    .map(e => ({ id: e.id, lo: e.lo, hi: e.hi, sets: e.sets.filter(s => s.done).map(s => ({ w: s.w ?? 0, r: s.r })) }))
    .filter(e => e.sets.length);
  if (!ex.length) {
    if (confirm('No sets logged. Throw this workout away?')) { S.active = null; stopRest(); save(); render(); }
    return;
  }
  const bw = L.currentLb(S) || 140;
  const prs = [];
  const firstTime = ex.every(e => !L.history(S, e.id).length);
  for (const e of ex) {
    const x = EX[e.id];
    const prev = Math.max(0, ...L.history(S, e.id).map(h => L.sessionScore(x, h.sets, bw)));
    const now = L.sessionScore(x, e.sets, bw);
    if (prev > 0 && now > prev * 1.001) {
      const best = e.sets.reduce((b, s) => (L.e1rm(L.setLoad(x, s.w, bw), s.r) > L.e1rm(L.setLoad(x, b.w, bw), b.r) ? s : b), e.sets[0]);
      prs.push({ name: x.name, set: prevTxt(x, best) });
    }
  }
  const w = { id: a.id, wid: a.wid, date: a.date, start: a.start, end: Date.now(), name: a.name, ex, prs: prs.length };
  S.workouts.push(w);
  S.active = null;
  stopRest();
  save();
  render();
  window.scrollTo(0, 0);
  const mins = Math.max(1, Math.round((w.end - w.start) / 60000));
  const sets = ex.reduce((n, e) => n + e.sets.length, 0);
  const slot = L.gapSlot(hourNow());
  const ideas = L.gapIdeas(28, slot).slice(0, 2);
  const nextW = WORKOUT[L.nextWorkoutId(S)];
  openSheet(`${sheetHead('Workout logged')}
    <div class="done-hero"><div class="num">${sets}</div><div class="lbl">sets · ${mins} min · ${L.weekCount(S)} of 4 this week</div></div>
    ${prs.length ? `<div class="prs"><div class="eyebrow">New personal records</div>${prs.map(p => `<div class="pr"><span class="stamp">PR</span><b>${esc(p.name)}</b><span>${esc(p.set)}</span></div>`).join('')}</div>`
      : firstTime ? '<p class="muted center">These numbers are your starting point. Next time, every exercise shows you what to beat.</p>'
      : '<p class="muted center">No records today, and that’s normal. Beat at least one number next time.</p>'}
    <h4>Now eat some protein</h4>
    <ul class="ideas">${ideas.map(f => `<li><div><b>${esc(f.name)}</b><small>${fmtN(f.kcal)} cal</small></div><button class="add" data-a="quickLog" data-slot="${slot}" data-id="${f.id}" data-day="${L.dkey()}">+${Math.round(f.p)} g</button></li>`).join('')}</ul>
    <p class="note">Next time: ${esc(nextW.name)} · ${esc(nextW.focus)}</p>
    <button class="btn full" data-a="closeSheet">Done</button>`);
}

// ---------- rest timer ----------
let rest = null, restTick = null, actx = null;
function unlockAudio() {
  try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { /* no audio */ }
}
function beep() {
  try {
    if (!actx) return;
    [0, 0.25].forEach(off => {
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + off;
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.connect(g).connect(actx.destination);
      o.start(t0); o.stop(t0 + 0.22);
    });
  } catch (e) { /* ignore */ }
}
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function startRest(sec) {
  rest = { end: Date.now() + sec * 1000, total: sec, fired: false };
  const el = $('#rest');
  el.innerHTML = '<i class="rbar"></i><span class="rt">Rest <b></b></span><button data-a="restAdd">+30s</button><button data-a="restSkip">Skip</button>';
  el.classList.remove('go');
  el.hidden = false;
  clearInterval(restTick);
  restTick = setInterval(tickRest, 250);
  tickRest();
}
function stopRest() { rest = null; clearInterval(restTick); const el = $('#rest'); el.hidden = true; el.classList.remove('go'); }
function tickRest() {
  if (!rest) return;
  const el = $('#rest');
  const left = Math.ceil((rest.end - Date.now()) / 1000);
  if (left <= 0) {
    if (!rest.fired) {
      rest.fired = true;
      beep();
      navigator.vibrate?.([180, 90, 180]);
      el.classList.add('go');
      $('.rt', el).innerHTML = '<b>Go</b> next set';
      $('.rbar', el).style.transform = 'scaleX(0)';
      setTimeout(() => { if (rest && rest.fired) stopRest(); }, 5000);
    }
    return;
  }
  $('.rt b', el).textContent = mmss(left);
  $('.rbar', el).style.transform = `scaleX(${left / rest.total})`;
}
function clock() {
  if (!S.active) return;
  const m = Math.floor((Date.now() - S.active.start) / 60000);
  const txt = m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
  const c = $('#clock'); if (c) c.textContent = txt;
  const cm = $('#clock-mini'); if (cm) cm.textContent = `${txt} in`;
}

// ======================================================================
// EAT
// ======================================================================
function dayLabel(k) {
  const t = L.dkey();
  if (k === t) return 'Today';
  if (k === L.addDays(t, -1)) return 'Yesterday';
  return L.parseKey(k).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}
function ring(val, max) {
  const r = 50, c = 2 * Math.PI * r;
  const pct = Math.min(1, max ? val / max : 0);
  return `<svg class="ring" viewBox="0 0 128 128" aria-hidden="true">
    <circle cx="64" cy="64" r="${r}" class="r-track"/>
    <circle cx="64" cy="64" r="${r}" class="r-fill${pct >= 0.95 ? ' full' : ''}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(1)}" transform="rotate(-90 64 64)"/>
    <circle cx="64" cy="64" r="${r - 15}" class="r-inner"/>
  </svg>`;
}

function viewEat() {
  const k = ui.eatDay;
  const t = L.targets(S);
  const es = S.food[k] || [];
  const tot = L.totals(es);
  const isToday = k === L.dkey();
  const leftP = Math.max(0, t.protein - tot.p), leftK = Math.max(0, t.kcal - tot.kcal);
  return `<header class="top"><div><div class="eyebrow">Goal ${t.protein} g protein · ${fmtN(t.kcal)} cal</div><h1 class="display">Eat</h1></div></header>
    <div class="daynav">
      <button class="icon-btn" data-a="eatDay" data-v="-1" aria-label="Previous day">${ICON.back}</button>
      <b>${dayLabel(k)}</b>
      <button class="icon-btn" data-a="eatDay" data-v="1" aria-label="Next day" ${isToday ? 'disabled' : ''}>${ICON.fwd}</button>
    </div>
    ${card(`<div class="fuel">
        <div class="ring-wrap">${ring(tot.p, t.protein)}<div class="ring-c"><div class="num">${Math.round(tot.p)}</div><div class="lbl">of ${t.protein} g<br>protein</div></div></div>
        <div class="fuel-bars">
          <div><div class="fb-h"><span>Calories</span><b>${fmtN(tot.kcal)} <small>/ ${fmtN(t.kcal)}</small></b></div>${bar(tot.kcal, t.kcal, 'k')}</div>
          <div class="left2"><div><b>${Math.round(leftP)}</b><span>g protein left</span></div><div><b>${fmtN(leftK)}</b><span>cal left</span></div></div>
        </div>
      </div>`, 'knurl', 0)}
    ${isToday ? needCard(t, k, 1) : ''}
    ${SLOTS.map((s, i) => slotCard(s, es, i + 2)).join('')}`;
}

const entryLine = e => `<li><div><b>${esc(e.name)}${e.n > 1 ? ` <span class="xn">×${e.n}</span>` : ''}</b><small>${e.note ? esc(e.note) + ' · ' : ''}${fmtN(e.kcal * e.n)} cal</small></div>
  <span class="lp">${Math.round(e.p * e.n)} g</span>
  <button class="icon-btn sm" data-a="decEntry" data-id="${e.id}" aria-label="Remove one ${esc(e.name)}">${e.n > 1 ? ICON.minus : ICON.x}</button></li>`;

function slotCard(s, es, i) {
  const mine = es.filter(e => e.slot === s.id);
  const st = L.totals(mine);
  return card(`<div class="card-h"><div><h3>${esc(s.name)}</h3><small class="when">${esc(s.when)}</small></div>${mine.length ? `<span class="slot-t"><b>${Math.round(st.p)} g</b> · ${fmtN(st.kcal)} cal</span>` : ''}</div>
    ${mine.length ? `<ul class="log">${mine.map(entryLine).join('')}</ul>` : ''}
    <button class="btn ghost sm addbtn" data-a="slotSheet" data-v="${s.id}">+ Add to ${esc(s.name.toLowerCase())}</button>`, 'slot', i);
}

// ---------- food sheets ----------
function dayEntries() { return (S.food[ui.eatDay] ||= []); }

function slotSheetHTML(slotId) {
  const s = SLOT[slotId];
  const es = (S.food[ui.eatDay] || []).filter(e => e.slot === slotId);
  const count = id => es.filter(e => e.item === id).reduce((a, e) => a + e.n, 0);
  const st = L.totals(es);
  const day = ui.eatDay === L.dkey() ? '' : ` · ${dayLabel(ui.eatDay)}`;
  const chip = f => { const n = count(f.id); return `<button class="fchip${n ? ' on' : ''}" data-a="addItem" data-id="${f.id}">
      ${n ? `<span class="cnt">${n}</span>` : ''}<b>${esc(f.name)}</b><small>${Math.round(f.p)} g · ${fmtN(f.kcal)} cal</small></button>`; };
  const mains = s.mains ? `<h4>What did you get?</h4><div class="mains">${s.mains.map(id => {
    const m = MAINS[id];
    const n = es.filter(e => e.item.startsWith(id + ':')).reduce((a, e) => a + e.n, 0);
    return `<button data-a="mainSheet" data-id="${id}" class="${n ? 'on' : ''}">${n ? `<span class="cnt">${n}</span>` : ''}<b>${esc(m.name)}</b><small>${esc(m.note)}</small></button>`;
  }).join('')}</div>` : '';
  return `${sheetHead(esc(s.name) + day, '', es.length ? `${Math.round(st.p)} g protein · ${fmtN(st.kcal)} cal logged` : esc(s.when))}
    ${mains}
    <h4>${s.mains ? 'Add-ons' : 'Tap to add'}</h4>
    <div class="fchips">${s.items.map(id => chip(FOOD[id])).join('')}</div>
    ${es.length ? `<h4>Logged</h4><ul class="log">${es.map(entryLine).join('')}</ul>` : ''}
    <div class="btnrow split"><button class="btn ghost" data-a="otherFood">Something else</button><button class="btn" data-a="closeSheet">Done</button></div>
    <p class="hint center">Numbers are rough estimates. Close enough is fine.</p>`;
}

function mainSheetHTML(id) {
  const m = MAINS[id];
  return `${sheetHead(esc(m.name), 'backToSlot', esc(m.note))}
    <h4>How much?</h4>
    <ul class="sizes">${m.sizes.map(([l, kcal, p], i) => `<li><button data-a="addMain" data-id="${id}" data-s="${i}"><b>${esc(l)}</b><span><em>${p} g</em> · ${fmtN(kcal)} cal</span></button></li>`).join('')}</ul>
    <p class="hint">Not sure? Pick Normal. A full plate is Big.</p>`;
}

function otherSheetHTML() {
  return `${sheetHead('Something else', 'backToSlot', `for ${esc(SLOT[ui.slot].name.toLowerCase())}`)}
    <form id="qa" class="pform">
      ${field('What was it?', '<input name="name" placeholder="e.g. Samosa, veggie burger">')}
      <div class="row2">${field('Calories', '<input name="kcal" inputmode="decimal" placeholder="0">')}${field('Protein g', '<input name="p" inputmode="decimal" placeholder="0">')}</div>
    </form>
    <p class="hint">Rough guide: a normal plate of food is 500–700 calories. A palm-sized piece of paneer or tofu is about 15–20 g protein. A cup of dal is about 10–12 g.</p>
    <button class="btn full" data-a="saveOther">Add</button>`;
}

function addFood(slot, item, name, note, kcal, p, day = ui.eatDay) {
  const list = (S.food[day] ||= []);
  const ex = list.find(e => e.slot === slot && e.item === item && item !== 'custom');
  if (ex) ex.n += 1;
  else list.push({ id: uid(), slot, item, name, note, kcal, p, n: 1, t: Date.now() });
  save();
  navigator.vibrate?.(8);
}

// ======================================================================
// PROGRESS
// ======================================================================
function lineChart(series, { w = 340, h = 150, xLabels = ['', ''], label = 'chart' } = {}) {
  const all = series.flatMap(s => s.pts);
  if (all.length < 2) return '<div class="chart-empty">Not enough data yet. Keep logging.</div>';
  let ymin = Math.min(...all.map(p => p.y)), ymax = Math.max(...all.map(p => p.y));
  if (ymax - ymin < 1e-6) { ymin -= 1; ymax += 1; }
  const yFmt = v => v.toFixed(ymax - ymin < 6 ? 1 : 0);
  const pad = (ymax - ymin) * 0.15; ymin -= pad; ymax += pad;
  const xmin = Math.min(...all.map(p => p.x)), xmax = Math.max(...all.map(p => p.x)), xr = xmax - xmin || 1;
  const l = 38, r = 10, t = 10, b = 22;
  const X = x => l + ((x - xmin) / xr) * (w - l - r);
  const Y = y => t + (1 - (y - ymin) / (ymax - ymin)) * (h - t - b);
  const ticks = [ymin + pad, (ymin + ymax) / 2, ymax - pad];
  let out = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">`;
  out += ticks.map(v => `<line class="grid" x1="${l}" x2="${w - r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="ax" x="${l - 6}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end">${yFmt(v)}</text>`).join('');
  for (const s of series) {
    if (s.pts.length > 1 && s.line) out += `<polyline class="${s.cls}" points="${s.pts.map(p => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ')}"/>`;
    if (s.dots) out += s.pts.map(p => `<circle class="${s.cls}-d" cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${s.r || 2.4}"/>`).join('');
  }
  out += `<text class="ax" x="${l}" y="${h - 5}">${esc(xLabels[0])}</text><text class="ax" x="${w - r}" y="${h - 5}" text-anchor="end">${esc(xLabels[1])}</text></svg>`;
  return out;
}

function viewProgress() {
  const gc = L.gainsCheck(S);
  return `<header class="top"><div><div class="eyebrow">What’s working, what isn’t</div><h1 class="display">Progress</h1></div></header>
    ${card(`<div class="card-h"><h3>Gains check</h3><span class="muted">${gc.items.filter(x => x.status === 'good').length} of ${gc.items.length} on track</span></div>
      <ul class="gc">${gc.items.map(x => `<li class="st-${x.status}">
        <div class="gc-row"><i class="dot"></i><div class="gc-l"><b>${x.label}</b><small>${esc(x.sub || '')}</small></div><span class="gc-v">${esc(x.value || '')}</span></div>
        ${x.status === 'bad' || x.status === 'warn'
          ? `<div class="gc-more"><p><b>${esc(x.headline)}.</b> ${esc(x.detail)}</p>${x.fix ? `<p class="fix">${esc(x.fix)}</p>` : ''}${x.action ? `<button class="btn sm" data-a="${x.action.a}" data-v="${x.action.v}">${x.action.label}</button>` : ''}</div>`
          : `<div class="gc-more quiet"><p>${esc(x.detail || '')}</p></div>`}
      </li>`).join('')}</ul>`, '', 0)}
    ${card(explainer(), 'explain', 1)}
    ${weightCard(2)}
    ${strengthCard(3)}
    ${consistencyCard(4)}
    ${sleepCard(5)}`;
}

function explainer() {
  const t = L.targets(S);
  return `<details><summary><h3>Why you weren’t growing</h3><span class="muted">tap to read</span></summary>
    <ol class="why">
      <li><b>Not enough food.</b> Skipping breakfast and eating a small lunch probably left you 800–1,000 calories short most days, even with a big dinner. Your body can’t build muscle out of nothing.</li>
      <li><b>Not enough protein.</b> You need about ${t.protein} g a day. Without trying, most vegetarian days land around 50–60.</li>
      <li><b>Growing taller uses food too.</b> The scale creeping up was mostly height, not muscle. You need to eat for both.</li>
      <li><b>Same weights every week.</b> Repeating the same weights keeps muscle; it doesn’t add more. Every exercise now tells you what to beat.</li>
      <li><b>Sleep.</b> Teens need 8–10 hours. Muscle gets built while you sleep.</li>
      <li><b>Time.</b> With all of this lined up, expect to see a real difference in 2–3 months. Judge it by months, not days.</li>
    </ol></details>`;
}

function weightCard(i) {
  const all = L.weighIns(S);
  const today = L.dkey();
  const from = all.length ? all[0].k : today;
  const pts = all.map(x => ({ x: L.daysBetween(from, x.k), y: x.w }));
  const now = L.currentLb(S);
  const start = L.startLb(S);
  const back = all.filter(x => x.k <= L.addDays(today, -28)).pop();
  const ch = (a, b) => (a != null && b != null ? `${a - b >= 0 ? '+' : '−'}${r1(Math.abs(a - b))}` : '–');
  return card(`<div class="card-h"><h3>Bodyweight</h3><span class="muted">weekly weigh-ins</span></div>
    <div class="stats3">
      <div><b>${now ? r1(now) : '–'}</b><span>latest lb</span></div>
      <div><b>${ch(now, back?.w)}</b><span>vs 4 weeks ago</span></div>
      <div><b>${ch(now, start)}</b><span>since start</span></div>
    </div>
    ${lineChart([{ pts, line: true, dots: true, cls: 'sl', r: 3.2 }], { xLabels: pts.length ? [shortDate(from), shortDate(all[all.length - 1].k)] : ['', ''], label: 'Bodyweight' })}
    <p class="hint">Goal: about +0.5 lb a week. One weigh-in can bounce around; watch the direction over a few weeks.</p>`, '', i);
}

function strengthCard(i) {
  const seen = [];
  for (let j = S.workouts.length - 1; j >= 0; j--) for (const e of S.workouts[j].ex) if (!seen.includes(e.id) && EX[e.id]) seen.push(e.id);
  if (!seen.length) return card('<div class="card-h"><h3>Strength</h3></div><p class="muted">Finish a workout to start tracking each lift.</p>', '', i);
  if (!seen.includes(ui.progEx)) ui.progEx = seen[0];
  const ex = EX[ui.progEx];
  const bw = L.currentLb(S) || 140;
  const h = L.history(S, ex.id);
  const ro = L.repsOnly(ex);
  const pts = h.map((s, j) => ({ x: j, y: L.sessionScore(ex, s.sets, bw) }));
  const best = Math.max(...pts.map(p => p.y));
  const first = pts[0].y, lastP = pts[pts.length - 1].y;
  const pct = first ? Math.round(((lastP - first) / first) * 100) : 0;
  return card(`<div class="card-h"><h3>Strength</h3></div>
    <select class="select" data-in="progEx" aria-label="Exercise">${seen.map(id => `<option value="${id}" ${id === ex.id ? 'selected' : ''}>${esc(EX[id].name)}</option>`).join('')}</select>
    <div class="stats3">
      <div><b>${Math.round(best)}</b><span>${ro ? 'best reps' : 'strength score'}</span></div>
      <div><b>${pct >= 0 ? '+' : ''}${pct}%</b><span>since first time</span></div>
      <div><b>${h.length}</b><span>sessions</span></div>
    </div>
    ${lineChart([{ pts, line: true, dots: true, cls: 'sl', r: 3 }], { xLabels: [shortDate(h[0].date), shortDate(h[h.length - 1].date)], label: `${ex.name} progress` })}
    <ul class="recent">${h.slice(-4).reverse().map(s => `<li><span>${shortDate(s.date)}</span><b>${s.sets.map(x => prevTxt(ex, x).replace(' reps', '')).join(', ')}</b></li>`).join('')}</ul>
    ${ro ? '' : '<p class="hint">Strength score combines weight and reps (an estimated one-rep max), so it goes up whichever one you push.</p>'}`, '', i);
}

function consistencyCard(i) {
  const today = L.dkey();
  const ws = L.addDays(L.weekStart(today), -49);
  const days = new Set(S.workouts.map(w => w.date));
  let total = 0, cells = '';
  for (let d = 0; d < 56; d++) {
    const k = L.addDays(ws, d);
    const on = days.has(k);
    const tn = S.body[k]?.tennis;
    if (on) total++;
    cells += `<i class="${on ? 'on' : ''}${tn && !on ? ' tn' : ''}${k === today ? ' today' : ''}${k > today ? ' future' : ''}" title="${k}"></i>`;
  }
  return card(`<div class="card-h"><h3>Consistency</h3><span class="muted">${total} workouts · 8 weeks</span></div>
    <div class="heat-h">${'MTWTFSS'.split('').map(c => `<span>${c}</span>`).join('')}</div>
    <div class="heat">${cells}</div>
    <p class="legend2"><i class="lg-on"></i>workout <i class="lg-tn"></i>tennis</p>`, '', i);
}

function sleepCard(i) {
  const today = L.dkey();
  const t = L.targets(S);
  const nights = Array.from({ length: 14 }, (_, j) => { const k = L.addDays(today, j - 13); return { k, h: S.body[k]?.sleep || 0 }; });
  const logged = nights.filter(n => n.h > 0);
  const avg = logged.length ? logged.reduce((a, n) => a + n.h, 0) / logged.length : null;
  return card(`<div class="card-h"><h3>Sleep</h3><span class="muted">${avg ? `${avg.toFixed(1)} h avg` : 'log it on Today'}</span></div>
    <div class="sleep">${nights.map(n => `<div class="sb${n.h && n.h < 8 ? ' low' : ''}" title="${n.k}: ${n.h || '–'} h"><i style="height:${Math.min(100, (n.h / 11) * 100)}%"></i></div>`).join('')}
      <span class="sline" style="bottom:${(t.sleep / 11) * 100}%"></span></div>
    <p class="hint">Line = ${t.sleep} h goal. Orange bars are under 8 hours.</p>`, '', i);
}

// ======================================================================
// SETTINGS
// ======================================================================
function settingsSheet() {
  const t = L.targets(S);
  const adj = S.me.kcalAdjust || 0;
  openSheet(`${sheetHead('Settings')}
    <h4>Your targets</h4>
    <div class="tgt">
      <div><b>${fmtN(t.kcal)}</b><span>calories</span></div><div><b>${t.protein}</b><span>protein g</span></div><div><b>8½</b><span>hours sleep</span></div><div><b>4</b><span>workouts / wk</span></div>
    </div>
    <p class="hint">Calories start at 3,000 and go up a little as your weight does. Protein follows your latest weigh-in.${adj ? ` Gains-check adjustments: ${adj > 0 ? '+' : '−'}${Math.abs(adj)}.` : ''}</p>
    ${adj ? '<button class="btn sm ghost" data-a="kcalReset">Undo calorie adjustments</button>' : ''}
    <h4>New gear</h4>
    <div class="chips col">${Object.entries(UPGRADES).map(([k, u]) => `<label class="chip"><input type="checkbox" data-in="upg" data-k="${k}" ${S.me.upgrades[k] ? 'checked' : ''}><span>${esc(u.label)}<small>${esc(u.sub)}</small></span></label>`).join('')}</div>
    <h4>Trap bar</h4>
    <div class="row2">
      ${field('Bar weight', `<div class="inrow"><input id="s-bar" inputmode="decimal" value="${S.me.trap.bar}"><span>lb</span></div>`)}
      ${field('All your plates', `<div class="inrow"><input id="s-plates" inputmode="decimal" value="${S.me.trap.plates}"><span>lb</span></div>`)}
    </div>
    <button class="btn sm ghost" data-a="saveTrap">Save trap bar</button>
    <h4>Rest timer</h4>
    <select class="select" data-in="rest">${[['auto', 'Auto (longer for big lifts)'], ['60', '1 min'], ['90', '1½ min'], ['120', '2 min'], ['180', '3 min']].map(([v, l]) => `<option value="${v}" ${String(S.settings.rest) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <h4>Your data</h4>
    <p class="hint">Everything stays on this phone. Nothing gets uploaded. Save a backup to Files now and then.</p>
    <div class="btnrow"><button class="btn ghost" data-a="export">Save backup</button><label class="btn ghost">Restore<input type="file" accept=".json,application/json" data-in="import" hidden></label></div>
    <button class="btn ghost danger full" data-a="reset">Erase everything</button>`);
}

async function exportData() {
  const name = `ironleaf-backup-${L.dkey()}.json`;
  const file = new File([JSON.stringify(S)], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Ironleaf backup' }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

// ======================================================================
// ACTIONS
// ======================================================================
const act = () => S.active;
function saveWeight(v) {
  if (v == null || v < 60 || v > 400) { toast('That weight looks off'); return false; }
  const k = L.dkey();
  S.body[k] = { ...(S.body[k] || {}), weight: v };
  return true;
}
const A = {
  tab: d => { ui.view = d.v; if (d.v === 'eat') ui.eatDay = L.dkey(); closeSheet(); render(true); window.scrollTo(0, 0); },
  settings: () => settingsSheet(),
  closeSheet: () => closeSheet(),

  saveFirstWeight: () => {
    if (!saveWeight(num($('#q-w0').value))) return;
    save(); rerender(); toast(`Saved. Protein goal: ${L.targets(S).protein} g a day`);
  },
  showWeigh: () => { ui.showWeigh = true; rerender(); $('#q-w')?.focus(); },
  saveCheckin: () => {
    const k = L.dkey();
    const wEl = $('#q-w'), sl = num($('#q-s').value), tn = $('#q-t').checked;
    const w = wEl ? num(wEl.value) : null;
    if (w != null && !saveWeight(w)) return;
    if (sl != null && (sl < 0 || sl > 16)) { toast('Sleep should be in hours'); return; }
    const b = { ...(S.body[k] || {}) };
    if (sl != null) b.sleep = sl;
    b.tennis = tn;
    S.body[k] = b;
    ui.showWeigh = false;
    save(); rerender(); toast('Check-in saved');
  },
  prepDone: () => { const k = L.dkey(); S.body[k] = { ...(S.body[k] || {}), prep: true }; save(); rerender(); toast('Nice. Future you says thanks.'); },

  // food
  quickLog: d => {
    const f = FOOD[d.id];
    if (!f) return;
    addFood(d.slot, f.id, f.name, f.note, f.kcal, f.p, d.day || ui.eatDay);
    rerender();
    toast(`${f.name} added to ${L.slotName(d.slot).toLowerCase()} · +${Math.round(f.p)} g`);
  },
  slotSheet: d => { ui.slot = d.v; if (d.day) ui.eatDay = d.day; openSheet(slotSheetHTML(d.v)); },
  backToSlot: () => refreshSheet(slotSheetHTML(ui.slot)),
  mainSheet: d => {
    ui.slot = 'lunch';
    if (d.day) ui.eatDay = d.day;
    if ($('#sheet').hidden) openSheet(mainSheetHTML(d.id)); else refreshSheet(mainSheetHTML(d.id));
  },
  addMain: d => {
    const m = MAINS[d.id], [label, kcal, p] = m.sizes[Number(d.s)];
    addFood('lunch', `${d.id}:${d.s}`, m.name, label, kcal, p);
    refreshSheet(slotSheetHTML('lunch'));
    rerender();
    toast(`${m.name} (${label.toLowerCase()}) · +${p} g`);
  },
  addItem: d => {
    const f = FOOD[d.id];
    addFood(ui.slot, f.id, f.name, f.note, f.kcal, f.p);
    refreshSheet(slotSheetHTML(ui.slot));
    rerender();
  },
  decEntry: d => {
    const list = S.food[ui.eatDay] || [];
    const e = list.find(x => x.id === d.id);
    if (!e) return;
    if (e.n > 1) e.n -= 1; else S.food[ui.eatDay] = list.filter(x => x.id !== d.id);
    save();
    if (!$('#sheet').hidden && $('#sheet .fchips')) refreshSheet(slotSheetHTML(ui.slot));
    rerender();
  },
  otherFood: () => refreshSheet(otherSheetHTML()),
  saveOther: () => {
    const fd = new FormData($('#qa'));
    const kcal = num(fd.get('kcal')) || 0, p = num(fd.get('p')) || 0;
    if (!kcal && !p) { toast('Add calories or protein'); return; }
    addFood(ui.slot, 'custom', String(fd.get('name') || '').trim() || 'Something else', '', kcal, p);
    refreshSheet(slotSheetHTML(ui.slot));
    rerender();
  },
  eatDay: d => { const n = L.addDays(ui.eatDay, Number(d.v)); if (n <= L.dkey()) { ui.eatDay = n; rerender(); } },

  // training
  startW: d => {
    if (S.active) { ui.view = 'train'; render(true); return; }
    startWorkout(d.v);
  },
  setDone: d => {
    unlockAudio();
    const e = act().ex[d.e], s = e.sets[d.s], ex = EX[e.id];
    if (s.done) { s.done = false; save(); rerender(); return; }
    if (s.r == null || !(s.r > 0)) s.r = s.aim;
    if ((ex.kind === 'db' || ex.kind === 'trap' || ex.kind === 'bar') && !(s.w > 0)) { toast('Enter the weight first'); $(`input.w[data-e="${d.e}"][data-s="${d.s}"]`)?.focus(); return; }
    if (s.w == null) s.w = 0;
    s.done = true;
    for (let j = Number(d.s) + 1; j < e.sets.length; j++) if (!e.sets[j].done) e.sets[j].w = s.w;
    save(); rerender();
    startRest(restFor(ex));
  },
  addSet: d => { const e = act().ex[d.e]; const l = e.sets[e.sets.length - 1]; e.sets.push({ w: l.w, r: null, aim: l.aim, done: false }); save(); rerender(); },
  rmSet: d => { const e = act().ex[d.e]; if (e.sets.length > 1) { e.sets.pop(); save(); rerender(); } },
  exMenu: d => {
    const a = act(), e = a.ex[d.e], ex = EX[e.id];
    const slot = e.slot != null ? L.resolveWorkout(S, a.wid).slots[e.slot] : null;
    const alts = slot ? [slot.ex, ...slot.alts].filter((x, i, arr) => x !== e.id && arr.indexOf(x) === i) : [];
    openSheet(`${sheetHead(esc(ex.name))}
      <h4>Swap for</h4>
      ${alts.length ? `<ul class="pick">${alts.map(id => `<li><button data-a="doSwap" data-e="${d.e}" data-id="${id}"><b>${esc(EX[id].name)}</b><small>${esc(EX[id].cue)}</small></button></li>`).join('')}</ul>` : '<p class="muted">No swap for this one.</p>'}
      <p class="hint">A swap sticks: next time this workout uses it too.</p>
      <button class="btn ghost danger full" data-a="rmEx" data-e="${d.e}">Skip it today</button>`);
  },
  doSwap: d => {
    const a = act(), e = a.ex[d.e];
    if (e.sets.some(s => s.done) && !confirm('Swap and clear the sets you already logged for this exercise?')) return;
    a.ex[d.e] = newEx(d.id, e.lo, e.hi, e.sets.length, e.slot);
    if (e.slot != null) {
      const key = `${a.wid}:${e.slot}`;
      if (WORKOUT[a.wid].slots[e.slot].ex === d.id) delete S.swaps[key]; else S.swaps[key] = d.id;
      toast(`${a.name} now uses ${EX[d.id].name}`);
    }
    save(); closeSheet(); rerender();
  },
  rmEx: d => { act().ex.splice(Number(d.e), 1); save(); closeSheet(); rerender(); },
  finish: () => finishWorkout(),
  discard: () => { if (confirm('Throw this workout away? Logged sets will be lost.')) { S.active = null; stopRest(); save(); render(true); } },
  restAdd: () => { if (rest) { rest.end += 30000; rest.total += 30; rest.fired = false; $('#rest').classList.remove('go'); $('#rest .rt').innerHTML = 'Rest <b></b>'; tickRest(); } },
  restSkip: () => stopRest(),

  showWorkout: d => {
    const w = S.workouts.find(x => x.id === d.id);
    if (!w) return;
    openSheet(`${sheetHead(esc(w.name))}
      <p class="muted">${L.parseKey(w.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })} · ${Math.max(1, Math.round((w.end - w.start) / 60000))} min</p>
      <ul class="wdetail">${w.ex.map(e => { const x = EX[e.id]; return `<li><b>${esc(x?.name || e.id)}</b><span>${e.sets.map(s => (x ? prevTxt(x, s) : `${s.w}×${s.r}`)).join(', ')}</span></li>`; }).join('')}</ul>
      <button class="btn ghost danger full" data-a="delWorkout" data-id="${w.id}">Delete workout</button>`);
  },
  delWorkout: d => { if (confirm('Delete this workout from your history?')) { S.workouts = S.workouts.filter(w => w.id !== d.id); save(); closeSheet(); rerender(); } },

  // settings
  kcalAdj: d => {
    S.me.kcalAdjust = (S.me.kcalAdjust || 0) + Number(d.v);
    save(); rerender();
    toast(`Calorie target is now ${fmtN(L.targets(S).kcal)}`);
  },
  kcalReset: () => { S.me.kcalAdjust = 0; save(); settingsSheet(); rerender(); toast('Back to the base target'); },
  saveTrap: () => {
    const bar = num($('#s-bar').value), plates = num($('#s-plates').value);
    if (!(bar >= 20 && bar <= 100) || !(plates >= 0 && plates <= 600)) { toast('Check those numbers'); return; }
    S.me.trap = { bar, plates };
    save(); toast('Trap bar saved');
  },
  export: () => exportData(),
  reset: () => {
    if (!confirm('Erase all workouts, food and weigh-ins on this phone? This can’t be undone.')) return;
    if (!confirm('Really erase everything? Save a backup first if you might want it.')) return;
    localStorage.removeItem(KEY);
    S = blank();
    closeSheet(); render(true);
  },
};

// input handlers (no re-render while typing)
const IN = {
  w: t => {
    const e = act()?.ex[t.dataset.e], s = e?.sets[t.dataset.s];
    if (!s) return;
    const v = num(t.value);
    s.w = v == null ? null : v;
    const pl = $(`#pl-${t.dataset.e}`);
    if (pl) pl.innerHTML = plateText(EX[e.id], s.w);
    saveSoon();
  },
  r: t => { const s = act()?.ex[t.dataset.e]?.sets[t.dataset.s]; if (!s) return; const v = num(t.value); s.r = v == null ? null : Math.round(v); saveSoon(); },
};
const CH = {
  progEx: t => { ui.progEx = t.value; rerender(); },
  rest: t => { S.settings.rest = t.value; save(); toast('Rest timer updated'); },
  upg: t => {
    S.me.upgrades[t.dataset.k] = t.checked;
    save(); rerender();
    toast(t.checked ? `${UPGRADES[t.dataset.k].label}: on` : 'Back to the original exercise');
  },
  import: t => {
    const file = t.files && t.files[0];
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const obj = JSON.parse(rd.result);
        if (!obj.me || !Array.isArray(obj.workouts)) throw new Error('bad');
        if (!confirm(`Restore this backup (${obj.workouts.length} workouts)? It replaces what’s on this phone now.`)) return;
        S = hydrate(obj);
        save(); closeSheet(); render(true); toast('Backup restored');
      } catch (e) { toast('That file isn’t an Ironleaf backup'); }
    };
    rd.readAsText(file);
  },
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]');
  if (!t || t.disabled) return;
  const fn = A[t.dataset.a];
  if (!fn) return;
  e.preventDefault();
  fn(t.dataset, t);
});
document.addEventListener('input', e => { const k = e.target.dataset?.in; if (k && IN[k]) IN[k](e.target); });
document.addEventListener('change', e => { const k = e.target.dataset?.in; if (k && CH[k]) CH[k](e.target); });
document.addEventListener('submit', e => e.preventDefault());
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet();
  if (e.key === 'Enter' && e.target.matches('.set input')) e.target.blur();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') save();
  else if (!S.active && $('#sheet').hidden) { if (ui.view === 'eat' && ui.eatDay > L.dkey()) ui.eatDay = L.dkey(); rerender(); }
});

// ---------- boot ----------
$('#tabs').hidden = false;
render(true);
setInterval(clock, 15000);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
