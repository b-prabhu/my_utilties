/* FitTrack — Exercise Tracker */
(() => {
  const FT = window.FT; const { html, calc: C, ui: UI } = FT; const { Icon } = UI;
  const { useState } = React;
  FT.views = FT.views || {};

  const STATUS = [['completed', 'Completed'], ['partial', 'Partially completed'], ['skipped', 'Skipped'], ['rescheduled', 'Rescheduled']];
  FT.newExercise = (date, patch = {}) => ({ id: null, schedId: null, date, activity: 'badminton', start: '05:00', end: '06:00', duration: 60, intensity: 'moderate', rpe: null, kcalManual: null, hrAvg: null, hrMax: null, status: 'completed', notes: '', sets: [], badminton: { format: 'doubles', games: null, playMin: null, restMin: null, stamina: null, performance: null, fatigue: null }, ...patch });

  // Best weight per exercise before a given date (for personal-best flags).
  const bestBefore = (s, name, date, excludeId) => {
    let best = null;
    for (const [d, day] of Object.entries(s.days)) {
      if (d > date) continue;
      for (const x of day.exercise || []) { if (x.id === excludeId) continue; for (const st of x.sets || []) if (st.name === name && st.weight != null) best = Math.max(best ?? 0, st.weight); }
    }
    return best;
  };

  FT.ExerciseEditor = ({ s, ex, onSave, onClose }) => {
    const [e, setE] = useState(() => ({ ...ex, badminton: ex.badminton || {}, sets: ex.sets || [] }));
    const set = (k) => (v) => setE((o) => { const n = { ...o, [k]: v }; if (k === 'start' || k === 'end') n.duration = C.minutes(n.start, n.end); if (k === 'duration' && v != null && n.start) n.end = C.addMin(n.start, v); return n; });
    const bset = (k) => (v) => setE((o) => ({ ...o, badminton: { ...o.badminton, [k]: v } }));
    const setRow = (i, k, v) => setE((o) => ({ ...o, sets: o.sets.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));
    const addRow = (name, group, mode) => setE((o) => ({ ...o, sets: [...o.sets, { id: C.uid('set'), name, group, mode, sets: 3, reps: mode === 'time' ? null : 12, durSec: mode === 'time' ? 45 : null, weight: null, rest: 60, rpe: null }] }));
    const kg = C.weightOn(s, e.date);
    const est = C.exKcal({ ...e, kcalManual: null }, kg, s.settings.exerciseKcalMode);
    const isStr = e.activity === 'strength' || e.activity === 'core';
    return html`<${UI.Modal} open=${true} title=${ex.id ? 'Edit session' : 'Log exercise'} onClose=${onClose} wide=${true}
      foot=${html`<button type="button" class="btn" onClick=${onClose}>Cancel</button><button type="button" class="btn pri" onClick=${() => onSave(e)}>Save session</button>`}>
      <div class="form">
        <${UI.Field} label="Date"><input type="date" value=${e.date} onChange=${(v) => set('date')(v.target.value)} /></${UI.Field}>
        <${UI.Field} label="Activity"><${UI.Sel} value=${e.activity} onChange=${set('activity')} options=${Object.entries(FT.ACTIVITIES).map(([k, a]) => [k, a.label])} /></${UI.Field}>
        <${UI.Field} label="Status"><${UI.Sel} value=${e.status} onChange=${set('status')} options=${STATUS} /></${UI.Field}>
        <${UI.Field} label="Start"><input type="time" value=${e.start || ''} onChange=${(v) => set('start')(v.target.value)} /></${UI.Field}>
        <${UI.Field} label="End"><input type="time" value=${e.end || ''} onChange=${(v) => set('end')(v.target.value)} /></${UI.Field}>
        <${UI.Field} label="Duration (min)"><${UI.Num} value=${e.duration} onChange=${set('duration')} /></${UI.Field}>
        <${UI.Field} label="Intensity"><${UI.Sel} value=${e.intensity} onChange=${set('intensity')} options=${[['light', 'Light'], ['moderate', 'Moderate'], ['vigorous', 'Vigorous']]} /></${UI.Field}>
        <${UI.Field} label="Calories (optional, from a device)" hint=${`Estimate if blank: ${C.fmt(est.kcal)} kcal (${est.src}, ${C.fmt(kg, 1)} kg)`}><${UI.Num} value=${e.kcalManual} onChange=${set('kcalManual')} /></${UI.Field}>
        <${UI.Field} label="Avg heart rate"><${UI.Num} value=${e.hrAvg} onChange=${set('hrAvg')} /></${UI.Field}>
        <${UI.Field} label="Max heart rate"><${UI.Num} value=${e.hrMax} onChange=${set('hrMax')} /></${UI.Field}>
      </div>
      <${UI.Field} label="Perceived exertion (RPE)" wide=${true}><${UI.Scale} value=${e.rpe} onChange=${set('rpe')} lo="Very easy" hi="Maximal" /></${UI.Field}>
      ${e.activity === 'badminton' && html`<h4>Badminton</h4><div class="form">
        <${UI.Field} label="Format"><${UI.Sel} value=${e.badminton.format || 'doubles'} onChange=${bset('format')} options=${[['singles', 'Singles'], ['doubles', 'Doubles'], ['mixed', 'Mixed']]} /></${UI.Field}>
        <${UI.Field} label="Games"><${UI.Num} value=${e.badminton.games} onChange=${bset('games')} /></${UI.Field}>
        <${UI.Field} label="Playing (min)"><${UI.Num} value=${e.badminton.playMin} onChange=${bset('playMin')} /></${UI.Field}>
        <${UI.Field} label="Rest (min)"><${UI.Num} value=${e.badminton.restMin} onChange=${bset('restMin')} /></${UI.Field}>
      </div>
      <${UI.Field} label="Stamina" wide=${true}><${UI.Scale} value=${e.badminton.stamina} onChange=${bset('stamina')} lo="Gassed" hi="Fresh throughout" /></${UI.Field}>
      <${UI.Field} label="Performance" wide=${true}><${UI.Scale} value=${e.badminton.performance} onChange=${bset('performance')} lo="Poor" hi="Best form" /></${UI.Field}>
      <${UI.Field} label="Fatigue afterwards" wide=${true}><${UI.Scale} value=${e.badminton.fatigue} onChange=${bset('fatigue')} lo="None" hi="Exhausted" /></${UI.Field}>`}
      ${isStr && html`<h4>Exercises <small class="muted">volume ${C.fmt(C.exVolume(e))} kg</small></h4>
        <div class="scroll"><table class="tbl sets"><thead><tr><th>Exercise</th><th>Group</th><th>Sets</th><th>Reps</th><th>Time (s)</th><th>kg</th><th>Rest (s)</th><th>RPE</th><th></th></tr></thead><tbody>
        ${e.sets.map((r, i) => { const b = bestBefore(s, r.name, e.date, ex.id); const pb = r.weight != null && b != null && r.weight > b; return html`<tr key=${r.id}>
          <td><input value=${r.name} list="ex-names" onInput=${(v) => setRow(i, 'name', v.target.value)} />${pb && html`<${UI.Badge} tone="completed">PB</${UI.Badge}>`}</td>
          <td><select value=${r.group || ''} onChange=${(v) => setRow(i, 'group', v.target.value)}>${FT.MUSCLE_GROUPS.map((g) => html`<option key=${g}>${g}</option>`)}</select></td>
          ${['sets', 'reps', 'durSec', 'weight', 'rest', 'rpe'].map((k) => html`<td key=${k}><input class="qty" type="number" step="any" value=${r[k] ?? ''} onInput=${(v) => setRow(i, k, C.num(v.target.value))} /></td>`)}
          <td><button type="button" class="ib" aria-label="Remove" onClick=${() => setE((o) => ({ ...o, sets: o.sets.filter((_, j) => j !== i) }))}><${Icon} n="x" s=${16} /></button></td></tr>`; })}
        </tbody></table></div>
        <div class="chips"><span class="muted">Core:</span>${FT.CORE_EXERCISES.map(([n, m]) => html`<button type="button" class="chip" key=${n} onClick=${() => addRow(n, 'Core', m)}>+ ${n}</button>`)}</div>
        <div class="chips"><span class="muted">Strength:</span>${FT.STRENGTH_EXERCISES.map(([n, g]) => html`<button type="button" class="chip" key=${n} onClick=${() => addRow(n, g, 'reps')}>+ ${n}</button>`)}<button type="button" class="chip" onClick=${() => addRow('', 'Full body', 'reps')}>+ Custom</button></div>
        <datalist id="ex-names">${[...FT.CORE_EXERCISES, ...FT.STRENGTH_EXERCISES].map(([n]) => html`<option key=${n} value=${n} />`)}</datalist>`}
      <${UI.Field} label="Notes" wide=${true}><textarea rows="2" value=${e.notes || ''} onInput=${(v) => set('notes')(v.target.value)}></textarea></${UI.Field}>
    </${UI.Modal}>`;
  };

  FT.views.exercise = ({ s, date, setDate, today, commit }) => {
    const [edit, setEdit] = useState(null);
    const d = C.daySummary(s, date);
    const kg = d.kg; const mode = s.settings.exerciseKcalMode;
    const save = (e) => {
      const isNew = !e.id; const x = { ...e, id: e.id || C.uid('ex'), updatedAt: new Date().toISOString() };
      commit([date, x.date], (dr) => { if (dr.days[date]) dr.days[date].exercise = dr.days[date].exercise.filter((y) => y.id !== x.id); const t = (dr.days[x.date] = dr.days[x.date] || C.emptyDay()); t.exercise.push(x); }, isNew ? 'Session logged' : 'Session updated');
      setEdit(null);
    };
    const del = (x) => commit([date], (dr) => { dr.days[date].exercise = dr.days[date].exercise.filter((y) => y.id !== x.id); }, 'Session deleted', true);
    const ws = C.weekStart(date); const week = C.range(ws, C.addDays(ws, 6)).map((x) => C.daySummary(s, x));
    const bad = C.sum(week.flatMap((w) => w.done.filter((x) => x.activity === 'badminton').map(C.exMinutes)));
    const str = C.sum(week.flatMap((w) => w.done.filter((x) => x.activity === 'strength' || x.activity === 'core').map(C.exMinutes)));
    const vol = C.sum(week.flatMap((w) => w.done.map(C.exVolume)));
    const schedW = C.sum(week.map((w) => w.schedMin));
    const unlinked = d.day.exercise.filter((x) => !x.schedId || !d.sched.some((y) => y.id === x.schedId));

    return html`<div class="view">
      <${UI.DateBar} date=${date} setDate=${setDate} today=${today} />
      <div class="stats four">
        <${UI.Stat} label="Today done" value=${C.fmt(d.doneMin)} unit="min" sub=${`of ${C.fmt(d.schedMin)} scheduled`} />
        <${UI.Stat} label="Badminton this week" value=${C.fmt(bad / 60, 1)} unit="h" sub=${`plan ${C.fmt(C.sum(week.flatMap((w) => w.sched.filter((x) => x.activity === 'badminton').map((x) => C.minutes(x.start, x.end)))) / 60, 1)} h`} />
        <${UI.Stat} label="Strength & core this week" value=${C.fmt(str / 60, 1)} unit="h" sub=${`volume ${C.fmt(vol)} kg`} />
        <${UI.Stat} label="Week completion" value=${schedW ? C.fmt((C.sum(week.map((w) => Math.min(w.doneMin, w.schedMin || w.doneMin))) / schedW) * 100) : '—'} unit="%" sub=${`${C.fmt(schedW / 60, 1)} h scheduled`} />
      </div>
      <${UI.Panel} title="Scheduled for this day" right=${html`<button type="button" class="btn pri sm" onClick=${() => setEdit(FT.newExercise(date, { start: C.nowTime(s.profile.timeZone), end: C.addMin(C.nowTime(s.profile.timeZone), 30), duration: 30, activity: 'walking' }))}><${Icon} n="plus" s=${16} /> Log other activity</button>`}>
        ${d.sched.length === 0 && html`<p class="muted">Nothing scheduled${date < s.profile.startDate ? ' (before programme start)' : ''}.</p>`}
        <div class="cards">${d.sched.map((sch) => { const ex = d.day.exercise.find((x) => x.schedId === sch.id); const k = ex ? C.exKcal(ex, kg, mode) : null; return html`<article class="xcard" key=${sch.id}>
          <header><b><${Icon} n=${sch.activity === 'badminton' ? 'shuttle' : 'dumbbell'} s=${18} /> ${sch.label}</b><${UI.Badge} tone=${ex?.status || 'scheduled'}>${ex ? STATUS.find((x) => x[0] === ex.status)[1] : 'Scheduled'}</${UI.Badge}></header>
          <p class="nw">Planned ${sch.start}–${sch.end} · ${C.minutes(sch.start, sch.end)} min</p>
          ${ex && html`<p>Logged ${ex.start || ''}${ex.end ? '–' + ex.end : ''} · ${C.fmt(C.exMinutes(ex))} min · ${ex.intensity}${ex.rpe ? ` · RPE ${ex.rpe}` : ''} · ${C.fmt(k.kcal)} kcal <small class="muted">(${k.src})</small></p>`}
          ${ex?.badminton?.performance && html`<p class="muted">Performance ${ex.badminton.performance}/10 · stamina ${ex.badminton.stamina ?? '—'} · fatigue ${ex.badminton.fatigue ?? '—'}</p>`}
          ${ex?.sets?.length > 0 && html`<p class="muted">${ex.sets.length} exercises · volume ${C.fmt(C.exVolume(ex))} kg</p>`}
          <div class="row wrap">
            <button type="button" class="btn sm pri" onClick=${() => setEdit(ex || FT.newExercise(date, { schedId: sch.id, activity: sch.activity, start: sch.start, end: sch.end, duration: C.minutes(sch.start, sch.end), badminton: sch.activity === 'badminton' ? { format: 'doubles' } : null }))}>${ex ? 'Edit details' : 'Log as done'}</button>
            ${!ex && html`<button type="button" class="btn sm" onClick=${() => save(FT.newExercise(date, { schedId: sch.id, activity: sch.activity, start: sch.start, end: sch.end, duration: 0, status: 'skipped' }))}>Skipped</button>`}
            ${!ex && html`<button type="button" class="btn sm" onClick=${() => setEdit(FT.newExercise(date, { schedId: sch.id, activity: sch.activity, start: sch.start, end: sch.end, duration: C.minutes(sch.start, sch.end), status: 'partial' }))}>Partial</button>`}
            ${!ex && html`<button type="button" class="btn sm" onClick=${() => setEdit(FT.newExercise(date, { schedId: sch.id, activity: sch.activity, start: sch.start, end: sch.end, duration: C.minutes(sch.start, sch.end), status: 'rescheduled', notes: 'Moved to: ' }))}>Reschedule</button>`}
            ${ex && html`<button type="button" class="btn sm" onClick=${() => del(ex)}>Reset to scheduled</button>`}
          </div></article>`; })}</div>
      </${UI.Panel}>
      <${UI.Panel} title="Other activity logged">
        ${unlinked.length === 0 ? html`<p class="muted">None. Walks, extra games, mobility or rescheduled sessions done today go here.</p>` :
          html`<div class="scroll"><table class="tbl stack"><thead><tr><th>Activity</th><th>Time</th><th class="n">Min</th><th>Status</th><th class="n">kcal</th><th></th></tr></thead><tbody>
          ${unlinked.map((x) => html`<tr key=${x.id}><td>${FT.ACTIVITIES[x.activity]?.label || x.activity}${x.notes && html`<small class="muted note">${x.notes}</small>`}</td><td class="nw">${x.start || ''}${x.end ? '–' + x.end : ''}</td><td class="n">${C.fmt(C.exMinutes(x))}</td><td>${x.status}</td><td class="n">${C.fmt(C.exKcal(x, kg, mode).kcal)}</td>
            <td class="acts"><button type="button" class="ib" aria-label="Edit" onClick=${() => setEdit(x)}><${Icon} n="edit" s=${16} /></button><button type="button" class="ib" aria-label="Delete" onClick=${() => del(x)}><${Icon} n="trash" s=${16} /></button></td></tr>`)}</tbody></table></div>`}
        <p class="fine">Calories use ${mode} MET estimates (${mode === 'net' ? '(MET − 1)' : 'MET'} × 3.5 × kg ÷ 200 × minutes) unless you enter a device value. They are shown for information and are not added to your food allowance, because your TDEE already counts this training.</p>
      </${UI.Panel}>
      <${UI.Fold} title="Weekly schedule (edit in Profile & Settings)">
        <div class="scroll"><table class="tbl"><thead><tr><th>Day</th><th>Activity</th><th>Time</th><th class="n">Min</th></tr></thead><tbody>
        ${FT.DOW_ORDER.flatMap((dw) => s.schedule.filter((x) => x.dow === dw).map((x) => html`<tr key=${x.id}><td>${FT.DOW_LABEL[dw]}</td><td>${x.label}</td><td class="nw">${x.start}–${x.end}</td><td class="n">${C.minutes(x.start, x.end)}</td></tr>`))}
        </tbody><tfoot><tr><td colspan="3">Weekly total</td><td class="n">${C.sum(s.schedule.map((x) => C.minutes(x.start, x.end)))}</td></tr></tfoot></table></div>
      </${UI.Fold}>
      ${edit && html`<${FT.ExerciseEditor} s=${s} ex=${edit} onClose=${() => setEdit(null)} onSave=${save} />`}
    </div>`;
  };
})();
