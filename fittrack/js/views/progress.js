/* FitTrack — Progress Analytics & Body Recomposition Scorecard */
(() => {
  const FT = window.FT; const { html, calc: C, ui: UI } = FT; const { Icon } = UI;
  const { useState, useMemo } = React;
  FT.views = FT.views || {};

  const Scorecard = ({ s, ws, setWs, commit }) => {
    const sc = C.weekScore(s, ws);
    const review = s.reviews?.[ws] || {};
    return html`<${UI.Panel} title="Body recomposition scorecard" right=${html`
        <button type="button" class="ib" aria-label="Previous week" onClick=${() => setWs(C.addDays(ws, -7))}><${Icon} n="left" /></button>
        <span class="nw">${C.short(ws)} – ${C.short(C.addDays(ws, 6))}</span>
        <button type="button" class="ib" aria-label="Next week" onClick=${() => setWs(C.addDays(ws, 7))}><${Icon} n="right" /></button>`}>
      <div class="score-top"><div class="score-big">${sc.total == null ? '—' : sc.total}<small>/100</small></div>
        <p>${sc.total == null ? 'Log food, training, sleep and measurements to build this week’s score.' : `Average of the ${sc.scoredCount} areas with data, ×10. Areas without data are left out rather than scored as zero.`}
        ${sc.items.find((x) => x.key === 'waist' && x.score >= 8) && sc.items.find((x) => x.key === 'weight' && x.score != null && x.score <= 8) ? html` <b class="goodt">Waist is falling even though the scale is slow: that is recomposition working.</b>` : ''}</p></div>
      <div class="score-list">${sc.items.map((it) => html`<details key=${it.key} class="score-row">
        <summary><span>${it.label}</span><span class="bar"><span style=${{ width: (it.score ?? 0) * 10 + '%', background: it.score == null ? 'transparent' : it.score >= 7 ? 'var(--ex)' : it.score >= 4 ? 'var(--carb)' : 'var(--warn)' }}></span></span><b class="nw">${it.score == null ? 'n/a' : C.fmt(it.score, 1)}</b></summary>
        <p>${it.detail}</p><p class="fine">Rule: ${it.rule}</p></details>`)}</div>
      <${UI.Field} label="Weekly review notes" wide=${true}><textarea rows="2" placeholder="How did the week feel? Any adjustments to consider?" value=${review.notes || ''}
        onChange=${(e) => commit(['meta'], (d) => { d.reviews = d.reviews || {}; d.reviews[ws] = { ...(d.reviews[ws] || {}), notes: e.target.value, updatedAt: new Date().toISOString() }; }, 'Review saved')}></textarea></${UI.Field}>
      <p class="fine">A personal tracking score with transparent rules. It is not a medically validated health assessment.</p>
    </${UI.Panel}>`;
  };

  FT.views.progress = ({ s, date, commit }) => {
    const [rng, setRng] = useState('30');
    const [from, setFrom] = useState(C.addDays(date, -29));
    const [to, setTo] = useState(date);
    const [ws, setWs] = useState(C.weekStart(date));
    const allDates = Object.keys(s.days).sort();
    const first = allDates[0] || s.profile.startDate; const last = allDates[allDates.length - 1] || date;
    const [a, b] = rng === 'custom' ? [from, to] : rng === 'all' ? [first < s.profile.startDate ? first : s.profile.startDate, last > date ? last : date] : [C.addDays(date, -(Number(rng) - 1)), date];
    // Ranges never reach back before the programme start or the first record (no empty pre-programme days).
    const a2 = rng === 'custom' ? a : [a, first < s.profile.startDate ? first : s.profile.startDate].sort().pop();
    const x = useMemo(() => (a2 && b && a2 <= b ? C.range(a2, b).slice(-370) : []), [a2, b]);
    const sum = useMemo(() => x.map((d) => C.daySummary(s, d)), [x, s]);
    const ms = C.measuresSorted(s);
    const lastPerDay = (k, f = (m) => m[k]) => x.map((d) => { const r = ms.filter((m) => m.date === d && f(m) != null); return r.length ? f(r[r.length - 1]) : null; });
    const v = (fn) => sum.map((d) => (d.logged ? fn(d) : null));
    const weight = lastPerDay('weight');
    const wAll = ms.filter((m) => m.weight != null).map((m) => ({ x: m.date, y: m.weight }));
    const roll = x.map((d) => { const r = wAll.filter((p) => C.diffDays(p.x, d) >= 0 && C.diffDays(p.x, d) < 7); return r.length && weight[x.indexOf(d)] != null ? C.avg(r.map((p) => p.y)) : null; });
    const der = (k) => x.map((d) => { const r = ms.filter((m) => m.date === d); if (!r.length) return null; const z = C.measureDerived(r[r.length - 1], s.profile)[k]; return z ?? null; });
    // weekly aggregates
    const weeks = [...new Set(x.map(C.weekStart))];
    const wk = weeks.map((w) => { const ds = C.range(w, C.addDays(w, 6)).map((d) => C.daySummary(s, d)); return {
      w, kcal: ds.some((d) => d.logged) ? C.sum(ds.map((d) => d.t.kcal || 0)) : null, budget: C.sum(ds.map((d) => d.tgt.kcal)),
      bad: C.sum(ds.flatMap((d) => d.done.filter((e) => e.activity === 'badminton').map(C.exMinutes))) / 60,
      vol: C.sum(ds.flatMap((d) => d.done.map(C.exVolume))) }; });
    const p = s.profile;
    const tile = (title, children) => html`<${UI.Panel} title=${title}>${children}</${UI.Panel}>`;
    const loggedN = sum.filter((d) => d.logged).length;

    return html`<div class="view">
      <div class="row wrap"><h2 class="vt">Progress</h2><span class="grow"></span>
        <${UI.Tabs} value=${rng} onChange=${setRng} items=${[['7', '7 d'], ['14', '14 d'], ['30', '30 d'], ['90', '90 d'], ['all', 'Programme'], ['custom', 'Custom']]} /></div>
      ${rng === 'custom' && html`<div class="row wrap"><${UI.Field} label="From"><input type="date" value=${from} onChange=${(e) => setFrom(e.target.value)} /></${UI.Field}><${UI.Field} label="To"><input type="date" value=${to} onChange=${(e) => setTo(e.target.value)} /></${UI.Field}></div>`}
      <p class="muted">${x.length} days · ${loggedN} with food logged · ${ms.filter((m) => m.date >= a && m.date <= b).length} measurement entries. Days without records show as gaps; nothing is interpolated.</p>
      <${Scorecard} s=${s} ws=${ws} setWs=${setWs} commit=${commit} />
      <div class="charts">
        ${tile('Calories vs target', html`<${UI.Chart} x=${x} unit="kcal" series=${[{ name: 'Intake', type: 'bar', color: (val, i) => (val > sum[i].tgt.kcal * 1.1 ? 'var(--warn)' : 'var(--kcal)'), values: v((d) => d.t.kcal) }]} target=${sum.map((d) => d.tgt.kcal)} />`)}
        ${tile('Estimated calorie deficit', html`<${UI.Chart} x=${x} unit="kcal" series=${[{ name: 'TDEE − intake', type: 'bar', color: (val) => (val > 700 ? 'var(--warn)' : val < 0 ? 'var(--fat)' : 'var(--ex)'), values: v((d) => d.deficit) }]} target=${x.map(() => (p.deficitMin + p.deficitMax) / 2)} note="Target 300–400 kcal" />`)}
        ${tile('Weekly calories', html`<${UI.Chart} x=${weeks} unit="kcal" series=${[{ name: 'Week intake', type: 'bar', color: 'var(--kcal)', values: wk.map((w) => w.kcal) }]} target=${wk.map((w) => w.budget)} note="Weeks start Monday" />`)}
        ${tile('Protein vs target', html`<${UI.Chart} x=${x} unit="g" series=${[{ name: 'Protein', type: 'bar', color: 'var(--pro)', values: v((d) => d.t.p) }]} target=${sum.map((d) => d.tgt.p)} />`)}
        ${tile('Carbohydrate & fat', html`<${UI.Chart} x=${x} unit="g" series=${[{ name: 'Carbs', type: 'line', color: 'var(--carb)', values: v((d) => d.t.c) }, { name: 'Fat', type: 'line', color: 'var(--fat)', values: v((d) => d.t.f) }]} />`)}
        ${tile('Macronutrient energy split', html`<${UI.Chart} x=${x} unit="%" d=${0} series=${[
          { name: 'Protein', type: 'bar', stack: true, color: 'var(--pro)', values: v((d) => (C.macroKcal(d.t) ? (d.t.p * 4 * 100) / C.macroKcal(d.t) : null)) },
          { name: 'Carbs', type: 'bar', stack: true, color: 'var(--carb)', values: v((d) => (C.macroKcal(d.t) ? (d.t.c * 4 * 100) / C.macroKcal(d.t) : null)) },
          { name: 'Fat', type: 'bar', stack: true, color: 'var(--fat)', values: v((d) => (C.macroKcal(d.t) ? (d.t.f * 9 * 100) / C.macroKcal(d.t) : null)) }]} />`)}
        ${tile('Fibre', html`<${UI.Chart} x=${x} unit="g" series=${[{ name: 'Fibre', type: 'bar', color: 'var(--fib)', values: v((d) => d.t.fib) }]} target=${x.map(() => p.fibreMin)} />`)}
        ${tile('Body weight', html`<${UI.Chart} x=${x} unit="kg" d=${1} zero=${false} series=${[{ name: 'Weigh-in', type: 'dots', color: 'var(--muted)', values: weight }, { name: '7-day average', type: 'line', color: 'var(--ink)', values: roll }]} note="Average of weigh-ins in the past 7 days" />`)}
        ${tile('Waist at navel', html`<${UI.Chart} x=${x} unit="cm" d=${1} zero=${false} series=${[{ name: 'Waist', type: 'dots', color: 'var(--kcal)', values: lastPerDay('waist') }]} />`)}
        ${tile('Lower abdomen & love handles', html`<${UI.Chart} x=${x} unit="cm" d=${1} zero=${false} series=${[{ name: 'Lower abdomen', type: 'dots', color: 'var(--fat)', values: lastPerDay('lowerAbs') }, { name: 'Love handles', type: 'dots', color: 'var(--rec)', values: lastPerDay('loveHandles') }]} />`)}
        ${tile('Body fat % & lean mass', html`<div class="two-mini"><${UI.Chart} x=${x} unit="%" d=${1} zero=${false} height=${180} series=${[{ name: 'Body fat %', type: 'dots', color: 'var(--carb)', values: der('bf') }]} /><${UI.Chart} x=${x} unit="kg" d=${1} zero=${false} height=${180} series=${[{ name: 'Lean mass (est.)', type: 'dots', color: 'var(--pro)', values: der('lbm') }]} /></div>`)}
        ${tile('Exercise minutes', html`<${UI.Chart} x=${x} unit="min" series=${[
          { name: 'Badminton', type: 'bar', stack: true, color: 'var(--ex)', values: sum.map((d) => C.sum(d.done.filter((e) => e.activity === 'badminton').map(C.exMinutes)) || null) },
          { name: 'Strength & core', type: 'bar', stack: true, color: 'var(--pro)', values: sum.map((d) => C.sum(d.done.filter((e) => e.activity === 'strength' || e.activity === 'core').map(C.exMinutes)) || null) },
          { name: 'Other', type: 'bar', stack: true, color: 'var(--muted)', values: sum.map((d) => C.sum(d.done.filter((e) => !['badminton', 'strength', 'core'].includes(e.activity)).map(C.exMinutes)) || null) }]} target=${sum.map((d) => d.schedMin || null)} note="Target = scheduled" />`)}
        ${tile('Badminton hours & strength volume by week', html`<div class="two-mini"><${UI.Chart} x=${weeks} unit="h" d=${1} height=${180} series=${[{ name: 'Badminton h', type: 'bar', color: 'var(--ex)', values: wk.map((w) => w.bad || null) }]} target=${weeks.map(() => 9)} /><${UI.Chart} x=${weeks} unit="kg" height=${180} series=${[{ name: 'Volume kg', type: 'bar', color: 'var(--pro)', values: wk.map((w) => w.vol || null) }]} /></div>`)}
        ${tile('Water', html`<${UI.Chart} x=${x} unit="L" d=${1} series=${[{ name: 'Water', type: 'bar', color: 'var(--water)', values: sum.map((d) => (d.day.water.length ? d.water : null)) }]} target=${sum.map((d) => d.waterTarget)} />`)}
        ${tile('Sleep', html`<${UI.Chart} x=${x} unit="h" d=${1} series=${[{ name: 'Sleep', type: 'bar', color: 'var(--rec)', values: sum.map((d) => d.sleep) }]} target=${x.map(() => p.sleepMinH)} />`)}
        ${tile('Recovery & fatigue', html`<${UI.Chart} x=${x} unit="/10" series=${[{ name: 'Energy', type: 'line', color: 'var(--ex)', values: sum.map((d) => d.wellness?.energy ?? null) }, { name: 'Fatigue', type: 'line', color: 'var(--warn)', values: sum.map((d) => d.wellness?.fatigue ?? null) }, { name: 'Soreness', type: 'line', color: 'var(--fat)', values: sum.map((d) => d.wellness?.soreness ?? null) }]} />`)}
      </div>
    </div>`;
  };
})();
