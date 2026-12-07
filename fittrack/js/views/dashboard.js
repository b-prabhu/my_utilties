/* FitTrack — Dashboard */
(() => {
  const FT = window.FT; const { html, calc: C, ui: UI } = FT; const { Icon } = UI;
  const { useState } = React;

  FT.views = FT.views || {};
  FT.views.dashboard = ({ s, date, setDate, today, go, commit, openQuick }) => {
    const d = C.daySummary(s, date);
    const t = d.t; const tgt = d.tgt;
    const ms = C.measuresSorted(s);
    const wts = ms.filter((m) => m.weight != null); const wsts = ms.filter((m) => m.waist != null);
    const latestW = wts.filter((m) => m.date <= date).pop(); const latestWaist = wsts.filter((m) => m.date <= date).pop();
    const baseW = wts[0]?.weight ?? s.profile.weightKg; const baseWaist = wsts[0];
    const progDay = C.diffDays(s.profile.startDate, date) + 1; const progTotal = s.profile.programmeWeeks * 7;
    const ws = C.weekStart(date); const week = C.range(ws, C.addDays(ws, 6)).map((x) => C.daySummary(s, x));
    const weekKcal = C.sum(week.map((x) => x.t.kcal || 0)); const weekLogged = week.filter((x) => x.logged).length;
    const weekBudget = C.sum(week.map((x) => x.tgt.kcal));
    const score = C.weekScore(s, ws);
    const ins = C.insights(s, date);
    const kcalLeft = tgt.kcal - (t.kcal || 0);
    const statusOf = (sch) => d.day.exercise.find((x) => x.schedId === sch.id);
    const markSched = (sch, status) => commit([date], (dr) => {
      const day = (dr.days[date] = dr.days[date] || C.emptyDay());
      const ex = day.exercise.find((x) => x.schedId === sch.id);
      if (ex) { ex.status = status; return; }
      const min = C.minutes(sch.start, sch.end);
      day.exercise.push({ id: C.uid('ex'), schedId: sch.id, date, activity: sch.activity, start: sch.start, end: sch.end, duration: min, intensity: 'moderate', rpe: null, kcalManual: null, status, notes: '', sets: [], badminton: sch.activity === 'badminton' ? { format: 'doubles' } : null, createdAt: new Date().toISOString() });
    }, `${sch.label} marked ${status}`);
    const rec = d.wellness ? C.avg([d.wellness.energy, d.wellness.soreness != null ? 11 - d.wellness.soreness : null, d.wellness.fatigue != null ? 11 - d.wellness.fatigue : null]) : null;
    const recLabel = rec == null ? 'Not logged' : rec >= 7 ? 'Good' : rec >= 5 ? 'Moderate' : 'Low';
    const unknownMacro = t.unknown && (t.unknown.p || t.unknown.c || t.unknown.f);

    return html`<div class="view">
      <${UI.DateBar} date=${date} setDate=${setDate} today=${today} />
      <div class="quick">
        ${[['food', 'Log food', 'food'], ['exercise', 'Log exercise', 'dumbbell'], ['weight', 'Log weight', 'scale'], ['measure', 'Measurements', 'ruler'], ['water', 'Add water', 'drop'], ['sleep', 'Log sleep', 'moon']].map(([k, l, i]) => html`<button type="button" class="qa" key=${k} onClick=${() => openQuick(k)}><${Icon} n=${i} s=${18} />${l}</button>`)}
      </div>

      <div class="hero">
        <div class="hero-ring">
          <${UI.Ring} value=${t.kcal || 0} max=${tgt.kcal} color="var(--kcal)" size=${188} stroke=${16}>
            <div class="big">${C.fmt(t.kcal || 0)}</div><div class="muted">of ${C.fmt(tgt.kcal)} kcal</div>
          </${UI.Ring}>
          <div class="hero-txt">
            <div class=${'hero-left ' + (kcalLeft < 0 ? 'neg' : '')}>${C.fmt(Math.abs(kcalLeft))} kcal ${kcalLeft >= 0 ? 'remaining' : 'over'}</div>
            <div class="muted">${C.fmtDate(date, { weekday: 'long' })} target · ${d.logged ? `${d.day.food.length} items logged` : 'nothing logged yet'}</div>
            <div class="kv"><span>Planned deficit at target</span><b>${C.fmt(d.tdee - tgt.kcal)} kcal</b></div>
            <div class="kv"><span>${date < today ? 'Estimated deficit' : 'Deficit so far (day in progress)'}</span><b>${d.deficit == null ? '—' : `${C.fmt(d.deficit)} kcal`}</b></div>
            <div class="kv"><span>Estimated TDEE</span><b>${C.fmt(d.tdee)} kcal</b></div>
            <p class="fine">Deficit = TDEE − food. Exercise calories are not added back: your “very active” TDEE already includes training.</p>
          </div>
        </div>
        <div class="hero-macros">
          <${UI.Meter} label="Protein" value=${t.p} max=${tgt.p} color="var(--pro)" />
          <${UI.Meter} label="Carbohydrates" value=${t.c} max=${tgt.c} color="var(--carb)" />
          <${UI.Meter} label="Fat" value=${t.f} max=${tgt.f} color="var(--fat)" />
          <${UI.Meter} label="Fibre" value=${t.fib} max=${s.profile.fibreMax} range=${`${s.profile.fibreMin}–${s.profile.fibreMax}`} color="var(--fib)" d=${0}
            note=${t.fib == null ? 'Unknown' : t.fib >= s.profile.fibreMin ? 'In range' : `${C.fmt(s.profile.fibreMin - t.fib)} g to reach ${s.profile.fibreMin} g`} />
          <${UI.Meter} label="Water" value=${d.water} max=${C.r(d.waterTarget, 1)} unit="L" color="var(--water)" d=${1}
            note=${`Today’s target ${C.fmt(d.waterTarget, 1)} L (2.5 L + 0.5 L per training hour)`} />
          ${unknownMacro ? html`<p class="fine">Some items have unknown macros; totals include known values only.</p>` : null}
          <p class="fine">Macro-derived energy: ${C.fmt(C.macroKcal(t))} kcal (may differ slightly from the food calorie total due to rounding).</p>
        </div>
      </div>

      <div class="grid2">
        <${UI.Panel} title="Today’s training" right=${html`<button type="button" class="btn sm" onClick=${() => go('exercise')}>Exercise tracker</button>`}>
          ${d.sched.length === 0 && html`<p class="muted">No sessions scheduled.</p>`}
          <ul class="sched">${d.sched.map((sch) => { const ex = statusOf(sch); const st = ex?.status || 'scheduled'; return html`<li key=${sch.id}>
            <div class="sched-t nw">${sch.start}<small>${sch.end}</small></div>
            <div class="sched-m"><b><${Icon} n=${sch.activity === 'badminton' ? 'shuttle' : 'dumbbell'} s=${16} /> ${sch.label}</b><span class="muted">${C.minutes(sch.start, sch.end)} min planned${ex && ex.duration != null && st !== 'skipped' ? ` · ${ex.duration} min done` : ''}</span></div>
            <div class="sched-a">
              <${UI.Badge} tone=${st}>${st[0].toUpperCase() + st.slice(1)}</${UI.Badge}>
              <div class="seg">${[['completed', 'Done'], ['partial', 'Partial'], ['skipped', 'Skip'], ['rescheduled', 'Moved']].map(([k, l]) => html`<button type="button" key=${k} class=${st === k ? 'on' : ''} onClick=${() => markSched(sch, k)}>${l}</button>`)}</div>
            </div></li>`; })}</ul>
          <div class="kv"><span>Completed</span><b>${C.fmt(d.doneMin)} of ${C.fmt(d.schedMin)} min</b></div>
          <div class="kv"><span>Exercise calories (${s.settings.exerciseKcalMode}, info only)</span><b>${C.fmt(d.exKcal)} kcal</b></div>
        </${UI.Panel}>

        <${UI.Panel} title="Body">
          <div class="stats">
            <${UI.Stat} label="Body weight" icon="scale" value=${C.fmt(latestW?.weight ?? s.profile.weightKg, 1)} unit="kg"
              sub=${latestW ? `${latestW.weight - baseW > 0 ? '+' : ''}${C.fmt(latestW.weight - baseW, 1)} kg since baseline` : 'Initial profile weight'} trend=${latestW && latestW.weight < baseW ? 'down' : null} onClick=${() => openQuick('weight')} />
            <${UI.Stat} label="Waist (navel)" icon="ruler" value=${latestWaist ? C.fmt(latestWaist.waist, 1) : '—'} unit=${latestWaist ? 'cm' : ''}
              sub=${latestWaist && baseWaist && latestWaist !== baseWaist ? `${C.fmt(latestWaist.waist - baseWaist.waist, 1)} cm since baseline` : latestWaist ? 'Baseline set' : 'Baseline pending'} tone=${latestWaist && baseWaist && latestWaist.waist < baseWaist.waist ? 'good' : ''} onClick=${() => openQuick('measure')} />
            <${UI.Stat} label="Sleep" icon="moon" value=${d.sleep != null ? C.fmt(d.sleep, 1) : '—'} unit=${d.sleep != null ? 'h' : ''} sub=${d.sleep == null ? 'Not logged' : d.sleep >= s.profile.sleepMinH ? 'Within target' : `Below ${s.profile.sleepMinH} h`} onClick=${() => openQuick('sleep')} />
            <${UI.Stat} label="Recovery" icon="heart" value=${recLabel} sub=${rec == null ? 'Log a wellness check-in' : `Score ${C.fmt(rec, 1)}/10`} onClick=${() => go('wellness')} />
          </div>
        </${UI.Panel}>
      </div>

      <div class="grid2">
        <${UI.Panel} title="This week" right=${html`<button type="button" class="btn sm" onClick=${() => go('progress')}>Scorecard</button>`}>
          <${UI.Meter} label="Weekly calories" value=${weekKcal} max=${weekBudget} unit="kcal" color="var(--kcal)" note=${`${weekLogged} of 7 days logged · plan ${C.fmt(weekBudget)} kcal (programme budget ${C.fmt(s.profile.weeklyBudget)})`} />
          <div class="weekstrip">${week.map((x) => html`<button type="button" key=${x.iso} class=${'wd' + (x.iso === date ? ' on' : '')} onClick=${() => setDate(x.iso)}>
            <span>${C.fmtDate(x.iso, { weekday: 'narrow' })}</span>
            <i class="wbar"><b style=${{ height: C.clamp(((x.t.kcal || 0) / x.tgt.kcal) * 100, 0, 100) + '%', background: (x.t.kcal || 0) > x.tgt.kcal * 1.1 ? 'var(--warn)' : 'var(--kcal)' }}></b></i>
            <span class=${(x.t.p || 0) >= x.tgt.p * 0.9 ? 'pok' : 'muted'}>${x.logged ? C.fmt(x.t.p) + 'g' : '·'}</span></button>`)}</div>
          <div class="kv"><span>Recomposition score</span><b>${score.total == null ? 'Not enough data yet' : `${score.total}/100 (${score.scoredCount} of 10 areas)`}</b></div>
          <div class="kv"><span>Programme</span><b>${progDay < 1 ? `Starts ${C.short(s.profile.startDate)}` : progDay > progTotal ? 'Complete' : `Day ${progDay} of ${progTotal} · week ${Math.ceil(progDay / 7)}`}</b></div>
          <div class="bar thin"><span style=${{ width: C.clamp((progDay / progTotal) * 100, 0, 100) + '%', background: 'var(--ex)' }}></span></div>
        </${UI.Panel}>

        <${UI.Panel} title="Insights">
          ${ins.length === 0 ? html`<p class="muted">No flags. Insights appear once there is enough logged data (for example 4+ logged days for weekly averages, two waist measurements for trends).</p>` :
            html`<ul class="ins">${ins.map((i, k) => html`<li key=${k} class=${i.level}><${Icon} n=${i.level === 'warn' ? 'alert' : i.level === 'good' ? 'check' : 'info'} s=${18} /><div><b>${i.title}</b><p>${i.text}</p></div></li>`)}</ul>`}
          <p class="fine">Rule-based suggestions, not medical advice. Targets never change automatically.</p>
        </${UI.Panel}>
      </div>

      <${UI.Panel} title="Meals today" right=${html`<button type="button" class="btn sm pri" onClick=${() => go('food')}>Food diary</button>`}>
        ${!d.logged ? html`<${UI.Empty} icon="food" title="No food logged for this day" action=${html`<button type="button" class="btn pri" onClick=${() => openQuick('food')}>Log food</button>`} />` :
          html`<div class="meals-mini">${FT.MEALS.map(([k, l]) => { const items = d.day.food.filter((f) => f.meal === k); if (!items.length) return null; const mt = C.totals(items); return html`<div class="mm" key=${k}><b>${l}</b><span class="nw">${C.fmt(mt.kcal)} kcal · ${C.fmt(mt.p)} g P</span><small class="muted">${items.map((i) => i.name).join(', ')}</small></div>`; })}</div>`}
      </${UI.Panel}>
    </div>`;
  };
})();
