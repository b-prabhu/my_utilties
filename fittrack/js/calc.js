/* FitTrack — pure calculation functions. No DOM, no storage. */
(() => {
  const FT = (window.FT = window.FT || {});
  const C = (FT.calc = {});

  /* ---------- ids & numbers ---------- */
  C.uid = (p = 'id') => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  C.num = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v));
  C.r = (v, d = 0) => (v === null || v === undefined || Number.isNaN(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
  C.fmt = (v, d = 0) => (v === null || v === undefined || Number.isNaN(v) ? '—' : Number(C.r(v, d)).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
  C.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  C.sum = (arr) => arr.reduce((a, b) => a + (b || 0), 0);
  C.avg = (arr) => { const v = arr.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)); return v.length ? C.sum(v) / v.length : null; };

  /* ---------- dates (ISO yyyy-mm-dd, local) ---------- */
  C.todayISO = (tz) => {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
    catch (e) { const d = new Date(); return C.iso(d); }
  };
  C.nowTime = (tz) => {
    try { return new Intl.DateTimeFormat('en-GB', { timeZone: tz || undefined, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()); }
    catch (e) { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
  };
  C.parse = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
  C.iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  C.addDays = (iso, n) => { const d = C.parse(iso); d.setDate(d.getDate() + n); return C.iso(d); };
  C.diffDays = (a, b) => Math.round((C.parse(b) - C.parse(a)) / 86400000);
  C.dowKey = (iso) => FT.DOW[C.parse(iso).getDay()];
  C.weekStart = (iso) => { const d = C.parse(iso); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return C.iso(d); };
  C.range = (from, to) => { const out = []; for (let d = from; d <= to; d = C.addDays(d, 1)) out.push(d); return out; };
  C.fmtDate = (iso, opt = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) => C.parse(iso).toLocaleDateString('en-GB', opt);
  C.short = (iso) => C.parse(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  C.minutes = (start, end) => {
    if (!start || !end) return null;
    const [a, b] = start.split(':').map(Number); const [c, d] = end.split(':').map(Number);
    let m = c * 60 + d - (a * 60 + b); if (m < 0) m += 1440; return m;
  };
  C.addMin = (t, m) => { const [a, b] = t.split(':').map(Number); const x = (a * 60 + b + m + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };

  /* ---------- body ---------- */
  C.bmr = (p) => { // Mifflin–St Jeor
    if (!p.weightKg || !p.heightCm || !p.age) return null;
    return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'female' ? -161 : 5);
  };
  C.tdee = (p) => { const b = C.bmr(p); return b ? b * (FT.ACTIVITY[p.activityLevel]?.factor || 1.55) : null; };
  C.bmi = (kg, cm) => (kg && cm ? kg / (cm / 100) ** 2 : null);
  C.bmiClass = (b) => (b === null ? '' : b < 18.5 ? 'Underweight' : b < 25 ? 'Healthy range' : b < 30 ? 'Overweight' : 'Obese range');
  // US Navy circumference method (metric form). Male: waist & neck; female adds hip.
  C.navyBF = (sex, heightCm, waist, neck, hip) => {
    if (!heightCm || !waist || !neck) return null;
    if (sex === 'female') {
      if (!hip) return null;
      const v = waist + hip - neck; if (v <= 0) return null;
      return 495 / (1.29579 - 0.35004 * Math.log10(v) + 0.221 * Math.log10(heightCm)) - 450;
    }
    if (waist - neck <= 0) return null;
    return 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(heightCm)) - 450;
  };
  C.cmToIn = (cm) => (cm === null ? null : cm / 2.54);
  C.inToCm = (i) => (i === null ? null : i * 2.54);
  C.MEASURE_FIELDS = [
    ['neck', 'Neck'], ['chest', 'Chest'], ['upperAbs', 'Upper abdomen'], ['waist', 'Waist at navel'],
    ['lowerAbs', 'Lower abdomen'], ['loveHandles', 'Love handles'], ['hip', 'Hip'],
    ['armL', 'Upper arm, left'], ['armR', 'Upper arm, right'], ['thighL', 'Thigh, left'], ['thighR', 'Thigh, right']
  ];
  C.measureDerived = (m, profile) => {
    const h = profile.heightCm;
    const bfEst = C.navyBF(profile.sex, h, m.waist, m.neck, m.hip);
    const bf = m.bfDevice ?? bfEst;
    const w = m.weight ?? null;
    return {
      bmi: C.bmi(w, h), whtr: m.waist && h ? m.waist / h : null, whr: m.waist && m.hip ? m.waist / m.hip : null,
      bfEst, bf, bfSource: m.bfDevice != null ? (m.bfMethod || 'Device') : bfEst != null ? 'Navy estimate' : null,
      fatMass: bf != null && w ? (w * bf) / 100 : null, lbm: bf != null && w ? w * (1 - bf / 100) : null
    };
  };

  /* ---------- foods ---------- */
  C.NUTRIENTS = ['kcal', 'p', 'c', 'f', 'fib', 'sat', 'sug', 'addSug', 'na'];
  C.NUT_LABEL = { kcal: 'Calories', p: 'Protein', c: 'Carbohydrates', f: 'Fat', fib: 'Fibre', sat: 'Saturated fat', sug: 'Total sugar', addSug: 'Added sugar', na: 'Sodium' };
  C.NUT_UNIT = { kcal: 'kcal', p: 'g', c: 'g', f: 'g', fib: 'g', sat: 'g', sug: 'g', addSug: 'g', na: 'mg' };
  C.unitGrams = (food, qty, unit) => {
    if (qty === null || qty === undefined) return null;
    if (FT.BASE_UNIT_G[unit]) return qty * FT.BASE_UNIT_G[unit];
    const u = food?.units?.[unit];
    if (u) return qty * u;
    if (unit === 'tsp' && food?.units?.tbsp) return qty * food.units.tbsp / 3;
    if (unit === 'tbsp' && food?.units?.tsp) return qty * food.units.tsp * 3;
    if (unit === 'glass' && food?.liquid) return qty * 250;
    if (unit === 'cup' && food?.liquid) return qty * 240;
    return null;
  };
  C.foodUnits = (food) => {
    const own = Object.keys(food?.units || {});
    return [...own, ...['g', food?.liquid ? 'ml' : null, 'kg'].filter(Boolean).filter((u) => !own.includes(u))];
  };
  C.defaultUnit = (food) => { const u = Object.keys(food?.units || {}); return ['piece', 'serving', 'scoop', 'slice', 'glass', 'cup', 'tbsp'].find((x) => u.includes(x)) || 'g'; };
  C.nutrientsFor = (food, grams) => {
    const o = {};
    for (const k of C.NUTRIENTS) o[k] = food && grams != null && food[k] != null ? C.r((food[k] * grams) / 100, k === 'kcal' || k === 'na' ? 0 : 1) : null;
    return o;
  };
  // Totals: known values summed; `unknown[k]` counts entries where nutrient k is unknown.
  C.totals = (entries) => {
    const t = { unknown: {}, count: entries.length };
    for (const k of C.NUTRIENTS) {
      const known = entries.filter((e) => e[k] !== null && e[k] !== undefined && e[k] !== '');
      t[k] = known.length ? C.sum(known.map((e) => Number(e[k]))) : (entries.length ? null : 0);
      t.unknown[k] = entries.length - known.length;
    }
    return t;
  };
  C.macroKcal = (t) => (t.p || 0) * 4 + (t.c || 0) * 4 + (t.f || 0) * 9;
  C.recipeNutrition = (recipe, foods) => {
    const rows = recipe.ingredients.map((ing) => {
      const food = foods.find((f) => f.id === ing.foodId);
      const g = C.unitGrams(food, ing.qty, ing.unit);
      return { ...C.nutrientsFor(food, g), grams: g };
    });
    const t = C.totals(rows);
    const raw = C.sum(rows.map((r) => r.grams || 0));
    const cooked = recipe.cookedWeight || raw || null;
    const per100 = {}; for (const k of C.NUTRIENTS) per100[k] = t[k] != null && cooked ? (t[k] * 100) / cooked : null;
    const perServing = {}; for (const k of C.NUTRIENTS) perServing[k] = t[k] != null ? t[k] / (recipe.servings || 1) : null;
    return { total: t, rawWeight: raw, cookedWeight: cooked, per100, perServing };
  };
  C.recipeAsFood = (recipe, foods) => {
    const n = C.recipeNutrition(recipe, foods);
    const f = { id: `recipe:${recipe.id}`, name: `${recipe.name} (recipe)`, cat: 'Recipes', state: 'cooked', basis: '100g', units: { serving: n.cookedWeight / (recipe.servings || 1) }, aliases: [recipe.name.toLowerCase()], source: 'Custom recipe', verified: false };
    for (const k of C.NUTRIENTS) f[k] = n.per100[k] != null ? C.r(n.per100[k], 2) : null;
    return f;
  };
  C.templateItems = (tpl, foods) => (tpl.items || []).map(([id, qty, unit]) => {
    const food = foods.find((f) => f.id === id); const g = C.unitGrams(food, qty, unit);
    return { foodId: id, name: food?.name || id, qty, unit, grams: g, ...C.nutrientsFor(food, g) };
  });

  /* ---------- natural-language food parser (rule-based, local) ---------- */
  const WORDNUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, half: 0.5, quarter: 0.25, couple: 2, few: 3 };
  const UNIT_SYN = {
    ml: 'ml', mls: 'ml', millilitre: 'ml', millilitres: 'ml', milliliter: 'ml', milliliters: 'ml',
    l: 'l', ltr: 'l', litre: 'l', litres: 'l', liter: 'l', liters: 'l',
    g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g', gr: 'g', kg: 'kg', kgs: 'kg', kilo: 'kg', kilos: 'kg',
    cup: 'cup', cups: 'cup', bowl: 'cup', bowls: 'cup', katori: 'cup',
    tbsp: 'tbsp', tbsps: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', spoon: 'tbsp', spoons: 'tbsp', spoonful: 'tbsp', spoonfuls: 'tbsp',
    tsp: 'tsp', tsps: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
    piece: 'piece', pieces: 'piece', pc: 'piece', pcs: 'piece', no: 'piece', nos: 'piece', whole: 'piece', medium: 'piece', large: 'piece@1.3', small: 'piece@0.7', big: 'piece@1.3',
    slice: 'slice', slices: 'slice', scoop: 'scoop', scoops: 'scoop', glass: 'glass', glasses: 'glass', ladle: 'ladle', ladles: 'ladle',
    serving: 'serving', servings: 'serving', plate: 'serving', plates: 'serving', portion: 'serving', portions: 'serving'
  };
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const sing = (w) => w.replace(/(ies)$/, 'y').replace(/(es)$/, '').replace(/s$/, '');
  C.matchFood = (text, foods) => {
    const q = norm(text); if (!q) return null;
    const qs = q.split(' ').map(sing);
    let best = null; let bestScore = 0;
    for (const f of foods) {
      const names = [f.name, ...(f.aliases || [])].map(norm);
      let score = 0;
      for (const n of names) {
        if (n === q) score = Math.max(score, 100);
        else if (n.split(' ').map(sing).join(' ') === qs.join(' ')) score = Math.max(score, 95);
        else {
          const ns = n.split(' ').map(sing);
          const hit = qs.filter((w) => ns.includes(w)).length;
          if (hit) score = Math.max(score, (60 * hit) / Math.max(qs.length, 1) + (20 * hit) / ns.length + (n === names[0] ? 0 : 2));
        }
      }
      if (score > bestScore) { bestScore = score; best = f; }
    }
    return bestScore >= 30 ? best : null;
  };
  C.parseFoodText = (text, foods) => {
    const parts = text.replace(/\band\b/gi, ',').replace(/\bwith\b/gi, ',').split(/[,;\n+]/).map((s) => s.trim()).filter(Boolean);
    return parts.map((raw) => {
      let s = norm(raw.replace(/(\d)\s*\/\s*(\d)/g, '$1/$2').replace(/(\d)([a-z])/gi, '$1 $2'));
      let qty = null; let unit = null; let factor = 1; let assumed = false;
      const tok = s.split(' ');
      const readNum = (t) => { if (/^\d+(\.\d+)?$/.test(t)) return Number(t); if (/^\d+\/\d+$/.test(t)) { const [a, b] = t.split('/').map(Number); return a / b; } return WORDNUM[t] ?? null; };
      if (tok.length && readNum(tok[0]) !== null) { qty = readNum(tok.shift()); if (tok[0] === 'and' && tok[1] === 'half') { qty += 0.5; tok.splice(0, 2); } }
      if (tok.length && UNIT_SYN[tok[0]]) { const u = UNIT_SYN[tok.shift()]; [unit, factor] = u.includes('@') ? [u.split('@')[0], Number(u.split('@')[1])] : [u, 1]; if (tok[0] === 'of') tok.shift(); }
      // trailing quantity: "milk 250 ml"
      if (qty === null && tok.length >= 2) {
        const i = tok.findIndex((t) => readNum(t) !== null && /\d/.test(t));
        if (i > 0) { qty = readNum(tok[i]); const nu = UNIT_SYN[tok[i + 1]]; if (nu) { unit = nu.split('@')[0]; tok.splice(i, 2); } else tok.splice(i, 1); }
      }
      while (tok.length && UNIT_SYN[tok[0]] && !unit) { const u = UNIT_SYN[tok.shift()]; [unit, factor] = u.includes('@') ? [u.split('@')[0], Number(u.split('@')[1])] : [u, 1]; }
      if (tok.length && ['medium', 'large', 'small', 'big', 'whole'].includes(tok[0])) { const u = UNIT_SYN[tok.shift()]; if (!unit) unit = u.split('@')[0]; if (u.includes('@')) factor = Number(u.split('@')[1]); }
      const name = tok.join(' ');
      const food = C.matchFood(name, foods);
      if (qty === null) { qty = 1; assumed = true; }
      if (!unit) { unit = food ? C.defaultUnit(food) : 'serving'; if (unit !== 'piece') assumed = true; }
      if (food && unit !== 'g' && unit !== 'ml' && !C.unitGrams(food, 1, unit)) { unit = C.defaultUnit(food); assumed = true; }
      const grams = food ? C.unitGrams(food, qty * factor, unit) : null;
      return { raw, name: food ? food.name : name, query: name, qty: C.r(qty * factor, 2), unit, foodId: food?.id || null, grams, assumed, ...C.nutrientsFor(food, grams) };
    });
  };

  /* ---------- exercise ---------- */
  C.metKcal = (met, kg, min, mode = 'net') => (met && kg && min ? ((mode === 'net' ? met - 1 : met) * 3.5 * kg * min) / 200 : null);
  C.exMinutes = (x) => x.duration ?? C.minutes(x.start, x.end) ?? 0;
  C.exKcal = (x, kg, mode) => {
    if (x.status === 'skipped' || x.status === 'rescheduled') return { kcal: 0, src: '—' };
    if (x.kcalManual != null && x.kcalManual !== '') return { kcal: Number(x.kcalManual), src: 'manual' };
    const a = FT.ACTIVITIES[x.activity]; const met = x.met || a?.met?.[x.intensity || 'moderate'];
    return { kcal: C.metKcal(met, kg, C.exMinutes(x), mode), src: `${mode} MET ${met}` };
  };
  C.setVolume = (s) => (s.sets || 0) * (s.reps || 0) * (s.weight || 0);
  C.exVolume = (x) => C.sum((x.sets || []).map(C.setVolume));

  /* ---------- day & period summaries ---------- */
  C.emptyDay = () => ({ food: [], exercise: [], water: [], sleep: null, wellness: null, measures: [], plan: [] });
  C.getDay = (s, iso) => s.days[iso] || C.emptyDay();
  C.targetFor = (s, iso) => s.targets[C.dowKey(iso)] || { kcal: 0, p: 0, c: 0, f: 0 };
  C.scheduleFor = (s, iso) => {
    if (iso < s.profile.startDate) return [];
    return s.schedule.filter((x) => x.dow === C.dowKey(iso)).sort((a, b) => a.start.localeCompare(b.start));
  };
  C.measuresSorted = (s) => Object.entries(s.days).flatMap(([d, day]) => (day.measures || []).map((m) => ({ ...m, date: d }))).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  C.weightOn = (s, iso) => {
    const ms = C.measuresSorted(s).filter((m) => m.weight != null && m.date <= iso);
    return ms.length ? ms[ms.length - 1].weight : s.profile.weightKg;
  };
  C.waterTarget = (s, iso) => {
    const min = C.sum(C.scheduleFor(s, iso).map((x) => C.minutes(x.start, x.end)));
    return Math.min(s.profile.waterMaxL, s.profile.waterMinL + 0.5 * (min / 60));
  };
  C.daySummary = (s, iso) => {
    const day = C.getDay(s, iso); const tgt = C.targetFor(s, iso);
    const t = C.totals(day.food);
    const kg = C.weightOn(s, iso);
    const prof = { ...s.profile, weightKg: kg };
    const tdee = C.tdee(prof);
    const done = day.exercise.filter((x) => x.status === 'completed' || x.status === 'partial');
    const sched = C.scheduleFor(s, iso);
    const schedMin = C.sum(sched.map((x) => C.minutes(x.start, x.end)));
    const doneMin = C.sum(done.map(C.exMinutes));
    const exKcal = C.sum(done.map((x) => C.exKcal(x, kg, s.settings.exerciseKcalMode).kcal || 0));
    const water = C.sum(day.water.map((w) => w.ml)) / 1000;
    return {
      iso, day, tgt, t, kg, tdee, deficit: tdee && day.food.length ? tdee - (t.kcal || 0) : null,
      logged: day.food.length > 0, sched, schedMin, done, doneMin, exKcal, water, waterTarget: C.waterTarget(s, iso),
      sleep: day.sleep?.hours ?? null, wellness: day.wellness
    };
  };
  C.rolling = (points, n = 7) => points.map((p, i) => {
    const win = points.filter((q) => q.y != null && C.diffDays(q.x, p.x) >= 0 && C.diffDays(q.x, p.x) < n);
    return { x: p.x, y: win.length ? C.avg(win.map((q) => q.y)) : null };
  });

  /* ---------- weekly scorecard (transparent rules, 0–10 each) ---------- */
  C.weekScore = (s, weekStartIso) => {
    const days = C.range(weekStartIso, C.addDays(weekStartIso, 6));
    const prevDays = C.range(C.addDays(weekStartIso, -7), C.addDays(weekStartIso, -1));
    const sum = days.map((d) => C.daySummary(s, d));
    const todayIso = C.todayISO(s.profile.timeZone);
    const logged = sum.filter((x) => x.logged && x.iso < todayIso); // only finished days count for adherence
    const ms = C.measuresSorted(s);
    const out = [];
    const add = (key, label, score, detail, rule) => out.push({ key, label, score: score == null ? null : C.clamp(C.r(score, 1), 0, 10), detail, rule });
    // waist
    const wIn = ms.filter((m) => m.waist != null && m.date <= days[6]);
    const wNow = wIn.filter((m) => m.date >= days[0]).pop(); const wPrev = wIn.filter((m) => m.date < days[0]).pop();
    if (wNow && wPrev) { const d = wNow.waist - wPrev.waist; add('waist', 'Waist reduction', d <= -0.5 ? 10 : d < 0 ? 8 : d === 0 ? 6 : d <= 0.5 ? 4 : 2, `${d > 0 ? '+' : ''}${C.fmt(d, 1)} cm vs ${C.short(wPrev.date)}`, '≤ −0.5 cm: 10 · any decrease: 8 · unchanged: 6 · up to +0.5: 4 · more: 2'); }
    else add('waist', 'Waist reduction', null, 'Needs a waist measurement this week and one before it', '≤ −0.5 cm: 10 · any decrease: 8 · unchanged: 6 · up to +0.5: 4 · more: 2');
    // weight trend
    const wAvg = (ds) => C.avg(ms.filter((m) => m.weight != null && ds.includes(m.date)).map((m) => m.weight));
    const a = wAvg(days); const b = wAvg(prevDays);
    if (a != null && b != null) { const d = a - b; add('weight', 'Weight trend', d <= -0.7 ? 3 : d <= -0.4 ? 7 : d <= -0.2 ? 10 : d <= 0.1 ? 8 : d <= 0.3 ? 5 : 3, `${d > 0 ? '+' : ''}${C.fmt(d, 2)} kg/week (average of weigh-ins)`, '−0.2 to −0.4 kg: 10 · −0.4 to −0.7: 7 · faster than −0.7: 3 (too fast) · −0.2 to +0.1: 8 (fine when waist falls) · +0.1 to +0.3: 5 · more: 3'); }
    else add('weight', 'Weight trend', null, 'Needs weigh-ins in this week and the week before', '−0.2 to −0.4 kg: 10 · −0.4 to −0.7: 7 · faster than −0.7: 3 · −0.2 to +0.1: 8 · +0.1 to +0.3: 5 · more: 3');
    // protein, calories
    if (logged.length) {
      const pOk = logged.filter((x) => (x.t.p || 0) >= 0.9 * x.tgt.p).length;
      add('protein', 'Protein adherence', (10 * pOk) / logged.length, `${pOk} of ${logged.length} logged days ≥ 90% of target`, '10 × share of logged days reaching 90% of the protein target');
      const cOk = logged.filter((x) => Math.abs((x.t.kcal || 0) - x.tgt.kcal) <= 0.1 * x.tgt.kcal).length;
      add('calories', 'Calorie adherence', (10 * cOk) / logged.length, `${cOk} of ${logged.length} logged days within ±10% of target`, '10 × share of logged days within ±10% of the calorie target');
    } else { add('protein', 'Protein adherence', null, 'No completed days with food logged this week (today counts once it is over)', '10 × share of logged days reaching 90% of the protein target'); add('calories', 'Calorie adherence', null, 'No food logged this week', '10 × share of logged days within ±10% of target'); }
    // strength volume
    const vol = (ds) => C.sum(ds.flatMap((d) => C.getDay(s, d).exercise.filter((x) => x.status !== 'skipped').map(C.exVolume)));
    const v1 = vol(days); const v0 = vol(prevDays);
    if (v1 > 0 && v0 > 0) add('strength', 'Strength performance', v1 >= v0 ? 10 : v1 >= 0.9 * v0 ? 7 : 4, `Volume ${C.fmt(v1)} kg vs ${C.fmt(v0)} kg last week`, 'Volume (sets × reps × kg) ≥ last week: 10 · within 10%: 7 · lower: 4');
    else add('strength', 'Strength performance', null, 'Needs logged sets with weights in this and last week', 'Volume ≥ last week: 10 · within 10%: 7 · lower: 4');
    // badminton
    const perf = days.flatMap((d) => C.getDay(s, d).exercise.filter((x) => x.activity === 'badminton' && x.badminton?.performance)).map((x) => Number(x.badminton.performance));
    add('badminton', 'Badminton performance', perf.length ? C.avg(perf) : null, perf.length ? `Average self-rating ${C.fmt(C.avg(perf), 1)}/10 over ${perf.length} sessions` : 'No session ratings this week', 'Average of your 1–10 performance ratings');
    // consistency
    const past = sum.filter((x) => x.iso <= todayIso);
    const sMin = C.sum(past.map((x) => x.schedMin)); const dMin = C.sum(past.map((x) => Math.min(x.doneMin, x.schedMin || x.doneMin)));
    const anyLogged = sum.some((x) => x.day.exercise.length);
    add('consistency', 'Exercise consistency', sMin && anyLogged ? (10 * dMin) / sMin : null, sMin ? `${C.fmt(dMin)} of ${C.fmt(sMin)} scheduled minutes completed` : 'Nothing scheduled', '10 × completed ÷ scheduled minutes, up to today (unlogged sessions count as not done once any session this week is logged)');
    // sleep, hydration, recovery
    const sl = sum.map((x) => x.sleep).filter((x) => x != null);
    add('sleep', 'Sleep', sl.length ? (10 * Math.min(C.avg(sl), s.profile.sleepMinH)) / s.profile.sleepMinH : null, sl.length ? `Average ${C.fmt(C.avg(sl), 1)} h over ${sl.length} nights` : 'No sleep logged', `10 × average hours ÷ ${s.profile.sleepMinH} h, capped at 10`);
    const wl = sum.filter((x) => x.day.water.length && x.iso < todayIso);
    add('hydration', 'Hydration', wl.length ? 10 * Math.min(1, C.avg(wl.map((x) => x.water / x.waterTarget))) : null, wl.length ? `Average ${C.fmt(C.avg(wl.map((x) => x.water)), 1)} L on ${wl.length} logged days` : 'No water logged', '10 × average share of the daily water target reached, on finished days');
    const wel = sum.map((x) => x.wellness).filter(Boolean);
    const rec = wel.map((w) => C.avg([w.energy, w.soreness != null ? 11 - w.soreness : null, w.fatigue != null ? 11 - w.fatigue : null, w.stress != null ? 11 - w.stress : null]));
    add('recovery', 'Recovery', rec.filter((x) => x != null).length ? C.avg(rec) : null, wel.length ? `${wel.length} wellness check-ins` : 'No wellness check-ins', 'Average of energy, and 11 minus soreness, fatigue and stress (all 1–10)');
    const scored = out.filter((x) => x.score != null);
    return { days, items: out, total: scored.length ? C.r((C.avg(scored.map((x) => x.score)) * 10), 0) : null, scoredCount: scored.length };
  };

  /* ---------- recovery flags & insights ---------- */
  C.insights = (s, iso) => {
    const out = []; const add = (level, title, text) => out.push({ level, title, text });
    const today = C.daySummary(s, iso);
    const last = (n) => C.range(C.addDays(iso, -(n - 1)), iso).map((d) => C.daySummary(s, d));
    const nowT = C.nowTime(s.profile.timeZone);
    if (today.logged && (today.t.p || 0) < today.tgt.p) {
      const left = today.tgt.p - (today.t.p || 0);
      if (iso < C.todayISO(s.profile.timeZone) || nowT >= '15:00' || left > 60) add('info', 'Protein below today’s target', `${C.fmt(left)} g still to go. Spreading 25–40 g across your remaining meals is easier than one large serving.`);
    }
    const l7 = last(7).filter((x) => x.logged);
    if (l7.length >= 4) {
      const ai = C.avg(l7.map((x) => x.t.kcal)); const at = C.avg(l7.map((x) => x.tgt.kcal));
      if (ai > at * 1.05) add('warn', '7-day intake above plan', `Average ${C.fmt(ai)} kcal vs ${C.fmt(at)} target on ${l7.length} logged days.`);
      const tdee = C.avg(l7.map((x) => x.tdee));
      if (tdee && ai < tdee - 700) add('warn', 'Possible excessive restriction', `Average intake ${C.fmt(ai)} kcal is more than 700 kcal below your estimated TDEE (${C.fmt(tdee)}). With daily training this can cost muscle and performance. Consider eating closer to target.`);
      const pAvg = C.avg(l7.map((x) => x.t.p)); const pT = C.avg(l7.map((x) => x.tgt.p));
      if (pAvg < 0.85 * pT) add('info', 'Protein averaging low', `7-day average ${C.fmt(pAvg)} g vs ${C.fmt(pT)} g target.`);
      const fib = C.avg(l7.map((x) => x.t.fib)); if (fib != null && fib < s.profile.fibreMin * 0.8) add('info', 'Fibre below range', `7-day average ${C.fmt(fib)} g vs ${s.profile.fibreMin}–${s.profile.fibreMax} g. Dal, sundal, guava, vegetables and whole grains help.`);
    }
    const ms = C.measuresSorted(s);
    const ws = ms.filter((m) => m.waist != null); const wt = ms.filter((m) => m.weight != null);
    if (ws.length >= 2 && wt.length >= 2) {
      const dw = ws[ws.length - 1].waist - ws[0].waist; const dk = wt[wt.length - 1].weight - wt[0].weight;
      if (dw <= -1 && Math.abs(dk) <= 0.5) add('good', 'Recomposition signal', `Waist down ${C.fmt(-dw, 1)} cm while body weight is stable (${dk > 0 ? '+' : ''}${C.fmt(dk, 1)} kg). That is progress even though the scale has not moved.`);
    }
    if (wt.length >= 3) {
      const a = wt[wt.length - 1]; const recent = wt.filter((m) => C.diffDays(m.date, a.date) >= 10 && C.diffDays(m.date, a.date) <= 28).pop();
      if (recent) { const rate = ((a.weight - recent.weight) / C.diffDays(recent.date, a.date)) * 7; if (rate < -0.7) add('warn', 'Weight loss may be too fast', `About ${C.fmt(-rate, 2)} kg/week since ${C.short(recent.date)}, above your 0.2–0.4 kg target. Consider a review of your calorie target.`); }
    }
    const sl = last(5).map((x) => x.sleep).filter((x) => x != null);
    if (sl.length >= 3 && sl.filter((h) => h < s.profile.sleepMinH).length >= 3) add('warn', 'Sleep below target', `${sl.filter((h) => h < s.profile.sleepMinH).length} of your last ${sl.length} logged nights were under ${s.profile.sleepMinH} h. Short sleep with 5 am sessions hurts recovery and appetite control.`);
    const fat = last(5).map((x) => x.wellness?.fatigue).filter((x) => x != null);
    if (fat.length >= 3 && fat.slice(-3).every((f) => f >= 7)) add('warn', 'Persistent fatigue', 'Fatigue rated 7+ on your last three check-ins. Consider a lighter session or an extra rest block.');
    const perf = Object.keys(s.days).sort().flatMap((d) => (s.days[d].exercise || []).filter((x) => x.activity === 'badminton' && x.badminton?.performance && d <= iso)).map((x) => Number(x.badminton.performance));
    if (perf.length >= 4) { const r = perf.slice(-4); if (r[3] < r[2] && r[2] < r[1] && r[1] <= r[0]) add('warn', 'Badminton performance declining', `Your last four session ratings: ${r.join(' → ')}. Check sleep, fuelling before 5 am and overall fatigue.`); }
    const w3 = last(3).filter((x) => x.day.water.length);
    if (w3.length >= 2 && C.avg(w3.map((x) => x.water / x.waterTarget)) < 0.7) add('info', 'Water intake low', `Logged water averages ${C.fmt(C.avg(w3.map((x) => x.water)), 1)} L, under 70% of your exercise-adjusted target.`);
    return out;
  };

  /* ---------- CSV ---------- */
  C.csv = (rows, cols) => {
    const esc = (v) => { if (v === null || v === undefined) return ''; const t = String(v); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
    return [cols.map((c) => esc(c[1])).join(','), ...rows.map((r) => cols.map((c) => esc(typeof c[0] === 'function' ? c[0](r) : r[c[0]])).join(','))].join('\n');
  };
})();
