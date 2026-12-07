/* FitTrack — Recovery & Wellness (sleep, water, wellness check-in) */
(() => {
  const FT = window.FT; const { html, calc: C, ui: UI } = FT; const { Icon } = UI;
  const { useState } = React;
  FT.views = FT.views || {};

  FT.SleepEditor = ({ s, date, onClose, commit }) => {
    const cur = C.getDay(s, date).sleep || { bed: '21:30', wake: '04:15', hours: null, quality: null, rhr: null };
    const [e, setE] = useState({ ...cur, hours: cur.hours ?? C.r(C.minutes(cur.bed, cur.wake) / 60, 2) });
    const set = (k) => (v) => setE((o) => { const n = { ...o, [k]: v }; if ((k === 'bed' || k === 'wake') && n.bed && n.wake) n.hours = C.r(C.minutes(n.bed, n.wake) / 60, 2); return n; });
    return html`<${UI.Modal} open=${true} title=${`Sleep · night before ${C.short(date)}`} onClose=${onClose}
      foot=${html`${cur.hours != null && html`<button type="button" class="btn" onClick=${() => { commit([date], (d) => { d.days[date].sleep = null; }, 'Sleep cleared', true); onClose(); }}>Clear</button>`}<button type="button" class="btn" onClick=${onClose}>Cancel</button><button type="button" class="btn pri" onClick=${() => { commit([date], (d) => { (d.days[date] = d.days[date] || C.emptyDay()).sleep = { ...e, updatedAt: new Date().toISOString() }; }, 'Sleep saved'); onClose(); }}>Save</button>`}>
      <div class="form">
        <${UI.Field} label="Bedtime"><input type="time" value=${e.bed || ''} onChange=${(v) => set('bed')(v.target.value)} /></${UI.Field}>
        <${UI.Field} label="Wake-up"><input type="time" value=${e.wake || ''} onChange=${(v) => set('wake')(v.target.value)} /></${UI.Field}>
        <${UI.Field} label="Hours slept" hint="Auto from times; adjust for time awake"><${UI.Num} id="sleep-hours" value=${e.hours} onChange=${set('hours')} /></${UI.Field}>
        <${UI.Field} label="Resting heart rate"><${UI.Num} value=${e.rhr} onChange=${set('rhr')} /></${UI.Field}>
      </div>
      <${UI.Field} label="Sleep quality" wide=${true}><${UI.Scale} value=${e.quality} onChange=${set('quality')} lo="Very poor" hi="Excellent" /></${UI.Field}>
    </${UI.Modal}>`;
  };

  FT.WaterAdder = ({ s, date, commit }) => {
    const [ml, setMl] = useState(250);
    const add = (v) => commit([date], (d) => { (d.days[date] = d.days[date] || C.emptyDay()).water.push({ id: C.uid('w'), ml: v, time: C.nowTime(s.profile.timeZone), electrolyte: false }); }, `+${v} ml water`);
    return html`<div class="row wrap">${[250, 500, 750, 1000].map((v) => html`<button type="button" key=${v} class="btn" onClick=${() => add(v)}><${Icon} n="drop" s=${16} /> ${v >= 1000 ? v / 1000 + ' L' : v + ' ml'}</button>`)}
      <span class="row"><input class="qty" type="number" value=${ml} onInput=${(e) => setMl(C.num(e.target.value))} aria-label="Custom millilitres" /><button type="button" class="btn" disabled=${!ml} onClick=${() => add(ml)}>Add ml</button></span></div>`;
  };

  FT.views.wellness = ({ s, date, setDate, today, commit }) => {
    const [sleepOpen, setSleepOpen] = useState(false);
    const d = C.daySummary(s, date);
    const w = d.day.wellness || {};
    const setW = (k) => (v) => commit([date], (dr) => { const day = (dr.days[date] = dr.days[date] || C.emptyDay()); day.wellness = { ...(day.wellness || {}), [k]: v, updatedAt: new Date().toISOString() }; });
    const flags = C.insights(s, date).filter((i) => i.level === 'warn');
    const last7 = C.range(C.addDays(date, -6), date).map((x) => C.daySummary(s, x));
    return html`<div class="view">
      <${UI.DateBar} date=${date} setDate=${setDate} today=${today} />
      <div class="grid2">
        <${UI.Panel} title="Sleep" right=${html`<button type="button" class="btn sm pri" onClick=${() => setSleepOpen(true)}>${d.day.sleep ? 'Edit' : 'Log sleep'}</button>`}>
          ${d.day.sleep ? html`<div class="stats"><${UI.Stat} label="Duration" value=${C.fmt(d.sleep, 1)} unit="h" sub=${`${d.day.sleep.bed || '?'} → ${d.day.sleep.wake || '?'}`} tone=${d.sleep >= s.profile.sleepMinH ? 'good' : 'warn'} />
            <${UI.Stat} label="Quality" value=${d.day.sleep.quality ?? '—'} unit=${d.day.sleep.quality ? '/10' : ''} /><${UI.Stat} label="Resting HR" value=${d.day.sleep.rhr ?? '—'} unit=${d.day.sleep.rhr ? 'bpm' : ''} /></div>`
            : html`<p class="muted">Not logged. Target ${s.profile.sleepMinH}–${s.profile.sleepMaxH} h; with 05:00 sessions that means lights out by about 21:00–21:30.</p>`}
          <div class="weekstrip">${last7.map((x) => html`<div class="wd" key=${x.iso}><span>${C.fmtDate(x.iso, { weekday: 'narrow' })}</span><i class="wbar"><b style=${{ height: C.clamp(((x.sleep || 0) / 9) * 100, 0, 100) + '%', background: (x.sleep || 0) >= s.profile.sleepMinH ? 'var(--rec)' : 'var(--warn)' }}></b></i><span>${x.sleep != null ? C.fmt(x.sleep, 1) : '·'}</span></div>`)}</div>
        </${UI.Panel}>
        <${UI.Panel} title="Hydration">
          <${UI.Meter} label="Water" value=${d.water} max=${C.r(d.waterTarget, 1)} unit="L" color="var(--water)" d=${1} note=${`Target ${C.fmt(d.waterTarget, 1)} L today (range ${s.profile.waterMinL}–${s.profile.waterMaxL} L, +0.5 L per training hour). Add more on heavy-sweat days.`} />
          <${FT.WaterAdder} s=${s} date=${date} commit=${commit} />
          ${d.day.water.length > 0 && html`<ul class="wlog">${d.day.water.map((x) => html`<li key=${x.id}><span class="nw">${x.time}</span><span>${x.ml} ml</span>
            <label class="chk"><input type="checkbox" checked=${!!x.electrolyte} onChange=${(e) => commit([date], (dr) => { dr.days[date].water.find((y) => y.id === x.id).electrolyte = e.target.checked; })} /> electrolytes</label>
            <button type="button" class="ib" aria-label="Delete" onClick=${() => commit([date], (dr) => { dr.days[date].water = dr.days[date].water.filter((y) => y.id !== x.id); }, 'Removed', true)}><${Icon} n="trash" s=${16} /></button></li>`)}</ul>`}
        </${UI.Panel}>
      </div>
      <${UI.Panel} title="Daily check-in" right=${html`<small class="muted">Saves as you tap</small>`}>
        <div class="checkin">
          <${UI.Field} label="Energy" wide=${true}><${UI.Scale} value=${w.energy} onChange=${setW('energy')} lo="Drained" hi="Full of energy" /></${UI.Field}>
          <${UI.Field} label="Muscle soreness" wide=${true}><${UI.Scale} value=${w.soreness} onChange=${setW('soreness')} lo="None" hi="Very sore" /></${UI.Field}>
          <${UI.Field} label="Fatigue" wide=${true}><${UI.Scale} value=${w.fatigue} onChange=${setW('fatigue')} lo="Fresh" hi="Exhausted" /></${UI.Field}>
          <${UI.Field} label="Stress" wide=${true}><${UI.Scale} value=${w.stress} onChange=${setW('stress')} lo="Calm" hi="Very stressed" /></${UI.Field}>
          <${UI.Field} label="Hunger" wide=${true}><${UI.Scale} value=${w.hunger} onChange=${setW('hunger')} lo="Not hungry" hi="Very hungry" /></${UI.Field}>
          <${UI.Field} label="Notes" wide=${true}><textarea rows="2" value=${w.notes || ''} onChange=${(e) => setW('notes')(e.target.value)}></textarea></${UI.Field}>
        </div>
      </${UI.Panel}>
      <${UI.Panel} title="Recovery flags">
        ${flags.length === 0 ? html`<p class="muted">No warning patterns. FitTrack watches for: 3+ short nights out of the last 5, fatigue 7+ on three check-ins in a row, four declining badminton ratings, 7-day intake more than 700 kcal under TDEE, weight loss faster than 0.7 kg/week, and low logged water.</p>`
          : html`<ul class="ins">${flags.map((i, k) => html`<li key=${k} class="warn"><${Icon} n="alert" s=${18} /><div><b>${i.title}</b><p>${i.text}</p></div></li>`)}</ul>`}
        <p class="fine">Pattern flags only. They do not diagnose anything; if something feels wrong, talk to a doctor.</p>
      </${UI.Panel}>
      ${sleepOpen && html`<${FT.SleepEditor} s=${s} date=${date} commit=${commit} onClose=${() => setSleepOpen(false)} />`}
    </div>`;
  };
})();
