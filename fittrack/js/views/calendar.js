/* FitTrack — Calendar with daily indicators and weekly / monthly summaries */
(() => {
  const FT = window.FT; const { html, calc: C, ui: UI } = FT; const { Icon } = UI;
  const { useState } = React;
  FT.views = FT.views || {};

  FT.views.calendar = ({ s, date, setDate, go, today }) => {
    const [month, setMonth] = useState(date.slice(0, 7));
    const first = `${month}-01`; const d0 = C.parse(first);
    const last = C.iso(new Date(d0.getFullYear(), d0.getMonth() + 1, 0));
    const gridStart = C.weekStart(first); const gridEnd = C.addDays(C.weekStart(last), 6);
    const cells = C.range(gridStart, gridEnd).map((d) => ({ d, x: C.daySummary(s, d) }));
    const shift = (n) => { const t = new Date(d0.getFullYear(), d0.getMonth() + n, 1); setMonth(C.iso(t).slice(0, 7)); };
    const ind = (x) => {
      const kOk = x.logged && Math.abs((x.t.kcal || 0) - x.tgt.kcal) <= 0.1 * x.tgt.kcal;
      const pOk = x.logged && (x.t.p || 0) >= 0.9 * x.tgt.p;
      const exDone = x.done.length > 0; const exSched = x.sched.length > 0;
      const allDone = exSched && x.sched.every((sc) => x.day.exercise.some((e) => e.schedId === sc.id && (e.status === 'completed' || e.status === 'partial')));
      return [
        ['food', x.logged, 'Food logged'], ['kcal', x.logged ? (kOk ? 'ok' : 'off') : null, 'Calories within ±10%'], ['pro', x.logged ? (pOk ? 'ok' : 'off') : null, 'Protein ≥ 90%'],
        ['ex', exSched ? (allDone ? 'ok' : exDone ? 'part' : 'sched') : exDone ? 'ok' : null, 'Exercise'], ['meas', x.day.measures.length > 0, 'Measured'],
        ['sleep', x.sleep != null ? (x.sleep >= s.profile.sleepMinH ? 'ok' : 'off') : null, 'Sleep'], ['water', x.day.water.length ? (x.water >= x.waterTarget * 0.9 ? 'ok' : 'off') : null, 'Water']
      ];
    };
    const inMonth = cells.filter((c) => c.d.slice(0, 7) === month).map((c) => c.x);
    const summ = (xs) => { const lg = xs.filter((x) => x.logged); return {
      logged: lg.length, days: xs.length, kcal: lg.length ? C.avg(lg.map((x) => x.t.kcal)) : null, p: lg.length ? C.avg(lg.map((x) => x.t.p)) : null,
      kOk: lg.filter((x) => Math.abs((x.t.kcal || 0) - x.tgt.kcal) <= 0.1 * x.tgt.kcal).length, pOk: lg.filter((x) => (x.t.p || 0) >= 0.9 * x.tgt.p).length,
      exMin: C.sum(xs.map((x) => x.doneMin)), schedMin: C.sum(xs.map((x) => x.schedMin)), sleep: C.avg(xs.map((x) => x.sleep)), meas: xs.filter((x) => x.day.measures.length).length }; };
    const weeks = []; for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7).map((c) => c.x));
    const ms = summ(inMonth);
    return html`<div class="view">
      <div class="row wrap"><h2 class="vt">${d0.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2><span class="grow"></span>
        <button type="button" class="ib" aria-label="Previous month" onClick=${() => shift(-1)}><${Icon} n="left" /></button>
        <button type="button" class="btn sm" onClick=${() => setMonth(today.slice(0, 7))}>This month</button>
        <button type="button" class="ib" aria-label="Next month" onClick=${() => shift(1)}><${Icon} n="right" /></button></div>
      <div class="cal">
        ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => html`<div class="cal-h" key=${d}>${d}</div>`)}
        ${cells.map(({ d, x }) => html`<button type="button" key=${d} class=${'cal-d' + (d.slice(0, 7) !== month ? ' out' : '') + (d === today ? ' today' : '') + (d === date ? ' sel' : '')} onClick=${() => { setDate(d); go('dashboard'); }} aria-label=${C.fmtDate(d)}>
          <span class="cal-n">${C.parse(d).getDate()}</span>
          ${x.logged && html`<span class="cal-k nw">${C.fmt(x.t.kcal)}</span>`}
          <span class="cal-i">${ind(x).map(([k, v, t]) => v ? html`<i key=${k} class=${`ci ${k} ${v === true ? 'ok' : v}`} title=${t}></i>` : null)}</span>
        </button>`)}
      </div>
      <div class="legend cal-leg"><span><i class="ci food ok"></i>Food logged</span><span><i class="ci kcal ok"></i>Calories on target</span><span><i class="ci pro ok"></i>Protein ≥ 90%</span><span><i class="ci ex ok"></i>Exercise done</span><span><i class="ci ex sched"></i>Scheduled, not logged</span><span><i class="ci meas ok"></i>Measured</span><span><i class="ci sleep ok"></i>Sleep ≥ target</span><span><i class="ci water ok"></i>Water ≥ 90%</span><span><i class="ci kcal off"></i>Off target</span></div>
      <div class="grid2">
        <${UI.Panel} title="Month summary">
          <div class="kv"><span>Days with food logged</span><b>${ms.logged} of ${ms.days}</b></div>
          <div class="kv"><span>Average intake (logged days)</span><b>${C.fmt(ms.kcal)} kcal · ${C.fmt(ms.p)} g P</b></div>
          <div class="kv"><span>Calorie / protein target days</span><b>${ms.kOk} / ${ms.pOk}</b></div>
          <div class="kv"><span>Exercise completed</span><b>${C.fmt(ms.exMin / 60, 1)} of ${C.fmt(ms.schedMin / 60, 1)} h scheduled</b></div>
          <div class="kv"><span>Average sleep</span><b>${ms.sleep == null ? '—' : C.fmt(ms.sleep, 1) + ' h'}</b></div>
          <div class="kv"><span>Measurement days</span><b>${ms.meas}</b></div>
        </${UI.Panel}>
        <${UI.Panel} title="Weekly summaries">
          <div class="scroll"><table class="tbl"><thead><tr><th>Week</th><th class="n">Logged</th><th class="n">Avg kcal</th><th class="n">Avg P</th><th class="n">Exercise h</th><th class="n">Sleep</th></tr></thead><tbody>
          ${weeks.map((w) => { const x = summ(w); return html`<tr key=${w[0].iso}><td class="nw">${C.short(w[0].iso)}</td><td class="n">${x.logged}/7</td><td class="n">${C.fmt(x.kcal)}</td><td class="n">${C.fmt(x.p)}</td><td class="n">${C.fmt(x.exMin / 60, 1)}/${C.fmt(x.schedMin / 60, 1)}</td><td class="n">${x.sleep == null ? '—' : C.fmt(x.sleep, 1)}</td></tr>`; })}
          </tbody></table></div>
        </${UI.Panel}>
      </div>
    </div>`;
  };
})();
