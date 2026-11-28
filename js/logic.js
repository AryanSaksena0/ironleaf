// Pure logic: dates, targets, workouts, progression, food totals, gains check. No DOM.
// All weights are in lb.
import { EX, WORKOUT, WORKOUTS, UPGRADES, DUMBBELLS, PLATE_SIDE, BARBELL_LB, FOOD, SLOT } from './data.js';

const DAY = 86400000;
const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
const fill = (arr, n) => Array.from({ length: n }, (_, i) => arr[Math.min(i, arr.length - 1)]);

// ---------- Dates (local time, YYYY-MM-DD keys) ----------
export function dkey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
export function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); }
export function daysBetween(a, b) { return Math.round((parseKey(b) - parseKey(a)) / DAY); }
export function weekStart(k = dkey()) { const d = parseKey(k); const dow = (d.getDay() + 6) % 7; return addDays(k, -dow); }
export const dow = k => parseKey(k).getDay(); // 0 = Sunday, 6 = Saturday
export const isSchoolDay = k => { const d = dow(k); return d >= 1 && d <= 5; };

// ---------- Body ----------
export function weighIns(S) {
  return Object.entries(S.body)
    .filter(([, v]) => v && v.weight > 0)
    .map(([k, v]) => ({ k, w: v.weight }))
    .sort((a, b) => (a.k < b.k ? -1 : 1));
}
export function currentLb(S) { const all = weighIns(S); return all.length ? all[all.length - 1].w : null; }
export function startLb(S) { const all = weighIns(S); return all.length ? all[0].w : null; }
export function lastWeighIn(S) { const all = weighIns(S); return all.length ? all[all.length - 1] : null; }
export function weighInDue(S, today = dkey()) {
  const last = lastWeighIn(S);
  return !last || daysBetween(last.k, today) >= 6;
}

// ---------- Targets ----------
// About 3,000 kcal at the starting weight, plus a little more as weight goes up,
// plus any +/- adjustments the gains check suggests. Protein is ~1.85 g per kg.
export function targets(S) {
  const w = currentLb(S);
  const w0 = startLb(S) ?? w;
  const grow = w && w0 ? (w - w0) * 12 : 0;
  const kcal = Math.round((3000 + grow + (S.me.kcalAdjust || 0)) / 50) * 50;
  const protein = w ? Math.round(((w / 2.20462) * 1.85) / 5) * 5 : 110;
  return { kcal, protein, sleep: 8.5, workouts: 4, gain: { lo: 0.25, target: 0.5, hi: 0.75 } };
}

// ---------- Workouts ----------
// The workout as it should be done today, with swaps and gear upgrades applied.
export function resolveWorkout(S, wid) {
  const w = WORKOUT[wid];
  return {
    ...w,
    slots: w.slots.map((s, i) => {
      let ex = (S.swaps || {})[`${wid}:${i}`] || s.ex;
      let { lo, hi } = s;
      for (const [key, u] of Object.entries(UPGRADES)) {
        if (S.me.upgrades?.[key] && ex === u.from) { ex = u.to; lo = u.lo; hi = u.hi; }
      }
      const alts = [s.ex, ...s.alts].filter(x => x !== ex);
      return { i, ex, sets: s.sets, lo, hi, alts };
    }),
  };
}
export function nextWorkoutId(S) {
  const done = S.workouts.filter(w => WORKOUT[w.wid]);
  if (!done.length) return WORKOUTS[0].id;
  const last = done[done.length - 1].wid;
  const i = WORKOUTS.findIndex(w => w.id === last);
  return WORKOUTS[(i + 1) % WORKOUTS.length].id;
}
export function weekCount(S, k = dkey()) {
  const ws = weekStart(k), we = addDays(ws, 6);
  return S.workouts.filter(w => w.date >= ws && w.date <= we).length;
}

// ---------- Performance ----------
export function history(S, exId) {
  const out = [];
  for (const w of S.workouts) {
    for (const e of w.ex) if (e.id === exId && e.sets.length) out.push({ date: w.date, wid: w.id, sets: e.sets });
  }
  return out;
}
export const repsOnly = ex => ex.kind === 'reps';
export function e1rm(load, reps) { return reps > 0 ? load * (1 + reps / 30) : 0; }
export function setLoad(ex, w, bw) { return ex.kind === 'plate' ? (ex.bwf ?? 0.65) * (bw || 140) + (w || 0) : w || 0; }
// One number per session: estimated 1-rep max, or best reps for bodyweight/band moves.
export function sessionScore(ex, sets, bw) {
  if (!sets.length) return 0;
  if (repsOnly(ex)) return Math.max(...sets.map(s => s.r || 0));
  return Math.max(...sets.map(s => e1rm(setLoad(ex, s.w, bw), s.r || 0)));
}

export const nextDb = w => DUMBBELLS.find(d => d > w + 0.01) ?? null;
export const prevDb = w => [...DUMBBELLS].reverse().find(d => d < w - 0.01) ?? DUMBBELLS[0];
export const maxLoad = (S, ex) => (ex.kind === 'trap' ? S.me.trap.bar : BARBELL_LB) + S.me.trap.plates;
export const barLb = (S, ex) => (ex.kind === 'trap' ? S.me.trap.bar : BARBELL_LB);

// What goes on each side for a total weight. Returns null if it's below the bar.
export function platesPerSide(S, ex, total) {
  let side = (total - barLb(S, ex)) / 2;
  if (side < -0.01) return null;
  const out = [];
  for (const [lb, max] of PLATE_SIDE) {
    let n = 0;
    while (side >= lb - 0.01 && n < max) { out.push(lb); side -= lb; n++; }
  }
  if (side > 0.01) out.push(Math.round(side * 10) / 10);
  return out;
}

// Double progression: beat last time's reps inside the range; once every set hits the top, go heavier.
export function suggest(S, exId, lo, hi, n) {
  const ex = EX[exId];
  const h = history(S, exId);
  const last = h[h.length - 1];
  const mid = Math.round((lo + hi) / 2);
  const per = ex.uni ? ' per side' : '';

  if (!last || !last.sets.some(s => s.r > 0)) {
    if (repsOnly(ex)) return { kind: 'new', w: 0, reps: fill([mid], n), text: `First time: clean reps, stop with 1–2 left in the tank. Aim for ${lo}–${hi}${per}.` };
    if (ex.kind === 'plate') return { kind: 'new', w: 0, reps: fill([mid], n), text: `First time: no plate. Aim for ${lo}–${hi} with 1–2 left in the tank. Add a plate once you hit ${hi} on every set.` };
    const startTxt = ex.kind === 'db' ? `the ${ex.start}s` : `${ex.start} lb total`;
    return { kind: 'new', w: ex.start ?? null, reps: fill([mid], n), text: `First time: try ${startTxt}. You want about ${mid} reps${per} with 1–2 left in the tank. Too easy or too hard? Change the weight; next time the app tells you what to beat.` };
  }

  const sets = last.sets.filter(s => s.r > 0);
  const topW = Math.max(0, ...sets.map(s => s.w || 0));
  const reps = sets.filter(s => (s.w || 0) >= topW - 0.01).map(s => s.r);
  const allHit = reps.every(r => r >= hi);
  const below = reps.filter(r => r < lo).length > reps.length / 2;
  const prev = h[h.length - 2];
  const prevBelow = prev && (() => {
    const ps = prev.sets.filter(s => s.r > 0);
    const pw = Math.max(0, ...ps.map(s => s.w || 0));
    const pr = ps.filter(s => (s.w || 0) >= pw - 0.01).map(s => s.r);
    return Math.abs(pw - topW) < 0.01 && pr.filter(r => r < lo).length > pr.length / 2;
  })();
  const wTxt = ex.kind === 'db' ? `${topW}s` : ex.kind === 'plate' ? (topW ? `+${topW} lb` : 'no plate') : repsOnly(ex) ? '' : `${topW} lb`;

  if (allHit) {
    if (repsOnly(ex)) {
      return { kind: 'up', w: 0, reps: fill([lo], n), text: `You hit ${hi} on every set. ${ex.repsTip || 'Make it harder'}, and aim for ${lo}+.` };
    }
    if (ex.kind === 'db') {
      const nw = nextDb(topW);
      if (nw == null) {
        if (reps.every(r => r >= hi + 5)) {
          return { kind: 'cap', w: topW, reps: fill([hi + 5], n), text: `You’ve outgrown the 25s on this one. Heavier dumbbells would help most here. Until then, keep the slow reps and keep it at ${hi + 5}.` };
        }
        const aim = fill(reps.map(r => Math.min(hi + 5, r + 1)), n);
        return { kind: 'cap', w: topW, reps: aim, text: `25 lb is your heaviest dumbbell, so make it harder instead: ${ex.capTip || 'lower for 3 seconds'}. Last time ${reps.join(' / ')}. Aim: ${aim.join(' / ')}.` };
      }
      return { kind: 'up', w: nw, reps: fill([lo], n), text: `You hit ${hi} on every set. Move up to the ${nw}s and aim for ${lo}+ reps${per}.` };
    }
    if (ex.kind === 'plate') {
      const nw = topW < 25 ? topW + 5 : topW + 10;
      return { kind: 'up', w: nw, reps: fill([lo], n), text: `You hit ${hi} on every set. Put +${nw} lb on your back and aim for ${lo}+.` };
    }
    const nw = topW + 10;
    if (nw > maxLoad(S, ex) + 0.01) {
      const aim = fill(reps.map(r => Math.min(hi + 5, r + 1)), n);
      return { kind: 'cap', w: topW, reps: aim, text: `That’s all your plates. Keep ${topW} lb and add reps instead, with a 2-second pause just off the floor. Aim: ${aim.join(' / ')}.` };
    }
    return { kind: 'up', w: nw, reps: fill([lo], n), text: `You hit ${hi} on every set. Add 5 lb a side: ${nw} lb, and aim for ${lo}+.` };
  }

  if (below) {
    if (prevBelow && !repsOnly(ex)) {
      let nw;
      if (ex.kind === 'db') nw = prevDb(topW);
      else if (ex.kind === 'plate') nw = Math.max(0, topW - 5);
      else nw = Math.max(barLb(S, ex), Math.round((topW * 0.9) / 10) * 10);
      const nTxt = ex.kind === 'db' ? `the ${nw}s` : ex.kind === 'plate' ? (nw ? `+${nw} lb` : 'no plate') : `${nw} lb`;
      return { kind: 'down', w: nw, reps: fill([mid], n), text: `Under ${lo} reps two times in a row. Drop to ${nTxt} and build back up. Clean reps grow muscle; grinding doesn’t.` };
    }
    return { kind: 'hold', w: topW, reps: fill([lo], n), text: `Last time was under the range (${reps.join(' / ')}). ${wTxt ? `Same ${wTxt}, ` : ''}get every set to ${lo}+.` };
  }

  const aim = fill(reps.map(r => Math.min(hi, r + 1)), n);
  return { kind: 'beat', w: topW, reps: aim, text: `${wTxt ? `Same ${wTxt}. ` : ''}Last time ${reps.join(' / ')}. Beat it: ${aim.join(' / ')}.` };
}

// ---------- Food ----------
// Entries: { id, slot, item, name, note, kcal, p, n } where kcal and p are per serving.
export function totals(entries) {
  return entries.reduce((a, e) => ({ kcal: a.kcal + e.kcal * (e.n || 1), p: a.p + e.p * (e.n || 1) }), { kcal: 0, p: 0 });
}
export function slotTotals(entries, slot) { return totals(entries.filter(e => e.slot === slot)); }

// Where the next food should go, based on the time of day.
export function gapSlot(hour) { return hour < 17 ? 'after' : hour < 20.5 ? 'dinner' : 'bed'; }
const GAP_POOL = {
  after: ['eggs_toast', 'paneer_sand', 'smoothie', 'yog_bowl', 'bhurji'],
  dinner: ['dahi', 'paneer_dish', 'rajma', 'milk'],
  bed: ['milk', 'yog_cup', 'pb_toast', 'nuts'],
};
export function gapIdeas(needP, slot) {
  const pool = GAP_POOL[slot].map(id => FOOD[id]);
  // Prefer foods that close most of the gap without overshooting by a lot.
  const score = f => Math.abs(Math.min(f.p, needP + 8) - needP);
  return [...pool].sort((a, b) => score(a) - score(b) || b.p - a.p).slice(0, 3);
}

// ---------- Gains check ----------
// Looks back 1–6 weeks and names the most likely thing holding back muscle growth.
export function gainsCheck(S) {
  const t = targets(S);
  const today = dkey();
  const items = [];
  const ageDays = daysBetween(dkey(new Date(S.created || Date.now())), today);

  // Workouts per week
  {
    const span = Math.min(14, ageDays + 1);
    const from = addDays(today, -(span - 1));
    const done = S.workouts.filter(w => w.date >= from).length;
    const plan = Math.max(1, Math.round((t.workouts * span) / 7));
    const r = done / plan;
    const it = { key: 'workouts', label: 'Workouts', sub: '4 a week', value: `${done}/${plan}` };
    if (ageDays < 6) Object.assign(it, { status: 'wait', value: `${done} so far`, detail: 'Checked after your first full week.' });
    else if (span >= 7 && done >= span * 0.8) Object.assign(it, {
      status: 'warn', headline: 'Lifting almost every day',
      detail: `${done} workouts in the last ${span} days.`,
      fix: 'Each workout is full body, so muscles need a day off in between to grow. Four good sessions a week beat six tired ones. Rest days count.',
    });
    else if (r >= 0.75) Object.assign(it, { status: 'good', headline: 'You’re showing up', detail: `${done} of ${plan} workouts in the last ${span} days.` });
    else Object.assign(it, {
      status: r >= 0.5 ? 'warn' : 'bad', headline: 'Missing workouts',
      detail: `${done} of ${plan} workouts in the last ${span} days.`,
      fix: 'Busy week? A shorter workout still counts: do the first three exercises and leave. Any day works except Saturday; the app just gives you the next one.',
    });
    items.push(it);
  }

  // Weight trend (weekly weigh-ins, line of best fit over up to 6 weeks)
  {
    const pts = weighIns(S).filter(x => x.k >= addDays(today, -42));
    const it = { key: 'weight', label: 'Weight trend', sub: `goal +${t.gain.lo}–${t.gain.hi} lb a week` };
    const spanD = pts.length >= 2 ? daysBetween(pts[0].k, pts[pts.length - 1].k) : 0;
    if (pts.length < 2 || spanD < 13) {
      Object.assign(it, { status: 'wait', value: `${pts.length} weigh-in${pts.length === 1 ? '' : 's'}`, detail: 'Weigh in once a week, same morning, before eating. Needs two weeks to see a trend.' });
    } else {
      const xs = pts.map(p => daysBetween(pts[0].k, p.k)), ys = pts.map(p => p.w);
      const mx = mean(xs), my = mean(ys);
      const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
      const rate = slope * 7;
      const sign = rate >= 0 ? '+' : '−';
      const flat = Math.abs(rate) < 0.05;
      const wks = Math.round(spanD / 7);
      it.value = flat ? 'flat' : `${sign}${Math.abs(rate).toFixed(1)} lb/wk`;
      const moved = flat ? `Your weight has barely moved in ${wks} weeks.` : `About ${sign}${Math.abs(rate).toFixed(1)} lb a week over the last ${wks} weeks.`;
      if (rate < 0.15) Object.assign(it, {
        status: 'bad', headline: 'You’re not gaining weight', detail: moved,
        fix: 'Without extra food there’s nothing to build muscle from, and growing taller uses up calories too. Eat about 150 more a day for 2 weeks, then check again.',
        action: { a: 'kcalAdj', v: '150', label: '+150 to my calorie target' },
      });
      else if (rate < t.gain.lo) Object.assign(it, {
        status: 'warn', headline: 'Gaining, but slowly', detail: moved,
        fix: 'You’re close. About 150 more calories a day (a glass of milk) should get you there.',
        action: { a: 'kcalAdj', v: '150', label: '+150 to my calorie target' },
      });
      else if (rate > 1) Object.assign(it, {
        status: 'warn', headline: 'Gaining fast', detail: moved,
        fix: 'Muscle can only grow so fast; past this pace more of it is fat. Trim about 150 a day.',
        action: { a: 'kcalAdj', v: '-150', label: '−150 from my calorie target' },
      });
      else Object.assign(it, { status: 'good', headline: 'Gaining at a good pace', detail: moved });
    }
    items.push(it);
  }

  // Food days: yesterday back 7 days (today isn't finished)
  const days = [];
  for (let i = 1; i <= 7; i++) {
    const k = addDays(today, -i);
    const es = S.food[k] || [];
    if (es.length) days.push({ k, ...totals(es), bk: slotTotals(es, 'breakfast').kcal });
  }
  const bkDays = days.filter(d => d.bk >= 300 || !isSchoolDay(d.k)).length;

  // Calories
  {
    const it = { key: 'calories', label: 'Calories', sub: `target ${t.kcal.toLocaleString()}` };
    if (days.length < 3) Object.assign(it, { status: 'wait', value: `${days.length}/3 days`, detail: 'Log 3 full days of food to check this.' });
    else {
      const avg = mean(days.map(d => d.kcal));
      const r = avg / t.kcal;
      it.value = `${Math.round(avg).toLocaleString()} avg`;
      if (r >= 0.92) Object.assign(it, { status: 'good', headline: 'Eating enough to grow', detail: `Averaging ${Math.round(avg).toLocaleString()} against ${t.kcal.toLocaleString()}.` });
      else Object.assign(it, {
        status: r >= 0.8 ? 'warn' : 'bad', headline: 'Not eating enough',
        detail: `Averaging ${Math.round(avg).toLocaleString()} against ${t.kcal.toLocaleString()}: about ${(Math.round((t.kcal - avg) / 50) * 50).toLocaleString()} short a day.`,
        fix: bkDays < days.length * 0.6
          ? `You had a real breakfast on ${bkDays} of ${days.length} days. The night-before smoothie is ~730 calories and 39 g protein, which closes most of the gap by itself.`
          : 'Add a proper after-school meal (3 eggs on toast is ~410) and a glass of milk before bed.',
      });
    }
    items.push(it);
  }

  // Protein
  {
    const it = { key: 'protein', label: 'Protein', sub: `target ${t.protein} g` };
    if (days.length < 3) Object.assign(it, { status: 'wait', value: `${days.length}/3 days`, detail: 'Log 3 full days of food to check this.' });
    else {
      const avg = mean(days.map(d => d.p));
      const hit = days.filter(d => d.p >= t.protein * 0.9).length;
      const r = avg / t.protein;
      it.value = `${Math.round(avg)} g avg`;
      if (r >= 0.9) Object.assign(it, { status: 'good', headline: 'Protein is on point', detail: `Averaging ${Math.round(avg)} g; hit it ${hit} of ${days.length} days.` });
      else Object.assign(it, {
        status: r >= 0.75 ? 'warn' : 'bad', headline: 'Protein is too low',
        detail: `Averaging ${Math.round(avg)} g against ${t.protein} g; hit it ${hit} of ${days.length} days.`,
        fix: 'Get one protein thing every time you eat: eggs, Greek yogurt, paneer, milk or dal. At lunch, add eggs, cheese or chickpeas. Ask for a bowl of dahi with dinner.',
      });
    }
    items.push(it);
  }

  // Getting stronger
  {
    const from = addDays(today, -41);
    const bw = currentLb(S) || 140;
    const byEx = {};
    for (const w of S.workouts) {
      if (w.date < from) continue;
      for (const e of w.ex) if (EX[e.id] && e.sets.length) (byEx[e.id] ||= []).push(sessionScore(EX[e.id], e.sets, bw));
    }
    const elig = Object.entries(byEx).filter(([, xs]) => xs.length >= 3);
    const it = { key: 'stronger', label: 'Getting stronger', sub: 'last 6 weeks' };
    if (elig.length < 2) Object.assign(it, { status: 'wait', value: `${elig.length}/2 lifts`, detail: 'Needs each lift done 3+ times. Just follow the rotation.' });
    else {
      const stuck = elig.filter(([, xs]) => xs[xs.length - 1] <= xs[0] * 1.01).map(([id]) => EX[id].name);
      const prog = elig.length - stuck.length;
      const r = prog / elig.length;
      it.value = `${prog}/${elig.length} going up`;
      if (r >= 0.6) Object.assign(it, { status: 'good', headline: 'Your lifts are climbing', detail: `${prog} of ${elig.length} lifts are up.${stuck.length ? ' Flat: ' + stuck.slice(0, 3).join(', ') + '.' : ''}` });
      else Object.assign(it, {
        status: r >= 0.35 ? 'warn' : 'bad', headline: 'Lifts aren’t going up',
        detail: `Only ${prog} of ${elig.length} improved. Flat: ${stuck.slice(0, 4).join(', ')}.`,
        fix: 'Follow the green tip on each exercise: beat last time by a rep, and go heavier once every set hits the top. Stop each set with only 1–2 reps left, not 4 or 5.',
      });
    }
    items.push(it);
  }

  // Sleep
  {
    const nights = [];
    for (let i = 0; i < 7; i++) { const b = S.body[addDays(today, -i)]; if (b && b.sleep > 0) nights.push(b.sleep); }
    const it = { key: 'sleep', label: 'Sleep', sub: 'goal 8½–9 h' };
    if (nights.length < 3) Object.assign(it, { status: 'wait', value: `${nights.length}/3 nights`, detail: 'Tap in last night’s sleep on the Today screen.' });
    else {
      const avg = mean(nights);
      it.value = `${avg.toFixed(1)} h avg`;
      if (avg >= 8) Object.assign(it, { status: 'good', headline: 'Sleeping enough', detail: `Averaging ${avg.toFixed(1)} h.` });
      else Object.assign(it, {
        status: avg >= 7 ? 'warn' : 'bad', headline: 'Not sleeping enough',
        detail: `Averaging ${avg.toFixed(1)} h. Teens need 8–10.`,
        fix: 'Muscle gets built while you sleep, and short sleep also makes mornings rushed (hello, skipped breakfast). Try moving bedtime 30 minutes earlier this week.',
      });
    }
    items.push(it);
  }

  const order = ['workouts', 'weight', 'calories', 'protein', 'stronger', 'sleep'];
  const by = Object.fromEntries(items.map(i => [i.key, i]));
  const list = order.map(k => by[k]);
  const limiter = list.find(i => i.status === 'bad') || list.find(i => i.status === 'warn') || null;
  const waiting = items.filter(i => i.status === 'wait').length;
  return { items: list, limiter, waiting, allGood: !limiter && waiting === 0 };
}

export const slotName = id => SLOT[id]?.name || id;
