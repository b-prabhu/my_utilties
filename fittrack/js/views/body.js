/* FitTrack — Body Measurements */
(() => {
  const FT = window.FT; const { html, calc: C, ui: UI } = FT; const { Icon } = UI;
  const { useState } = React;
  FT.views = FT.views || {};

  FT.MeasureEditor = ({ s, m, onSave, onClose, weightOnly }) => {
    const [e, setE] = useState(m);
    const [unit, setUnit] = useState(s.profile.measureUnit || 'cm');
    const conv = (v) => (v == null ? null : unit === 'in' ? C.r(C.cmToIn(v), 2) : v);
    const back = (v) => (v == null ? null : unit === 'in' ? C.r(C.inToCm(v), 2) : v);
    const set = (k) => (v) => setE((o) => ({ ...o, [k]: v }));
    const der = C.measureDerived(e, s.profile);
    return html`<${UI.Modal} open=${true} title=${weightOnly ? 'Log weight' : m.id ? 'Edit measurements' : 'Log body measurements'} onClose=${onClose} wide=${!weightOnly}
      foot=${html`<button type="button" class="btn" onClick=${onClose}>Cancel</button><button type="button" class="btn pri" onClick=${() => onSave(e)}>Save</button>`}>
      <div class="form">
        <${UI.Field} label="Date"><input type="date" value=${e.date} onChange=${(v) => set('date')(v.target.value)} /></${UI.Field}>
        <${UI.Field} label="Time"><input type="time" value=${e.time || ''} onChange=${(v) => set('time')(v.target.value)} /></${UI.Field}>
        <${UI.Field} label="Body weight (kg)"><${UI.Num} id="m-weight" value=${e.weight} onChange=${set('weight')} /></${UI.Field}>
        ${!weightOnly && html`<${UI.Field} label="Circumference units"><${UI.Sel} value=${unit} onChange=${setUnit} options=${[['cm', 'Centimetres'], ['in', 'Inches']]} /></${UI.Field}>`}
      </div>
      ${!weightOnly && html`<h4>Circumferences (${unit})</h4><div class="form">
        ${C.MEASURE_FIELDS.map(([k, l]) => html`<${UI.Field} key=${k} label=${l} hint=${e[k] != null ? (unit === 'cm' ? `${C.fmt(C.cmToIn(e[k]), 2)} in` : `${C.fmt(e[k], 1)} cm`) : ''}><${UI.Num} value=${conv(e[k])} onChange=${(v) => set(k)(back(v))} /></${UI.Field}>`)}
      </div>
      <h4>Body fat</h4><div class="form">
        <${UI.Field} label="Body fat % from a device" hint="Leave blank to use the circumference estimate"><${UI.Num} value=${e.bfDevice} onChange=${set('bfDevice')} /></${UI.Field}>
        <${UI.Field} label="Device / method"><${UI.Txt} value=${e.bfMethod} onChange=${set('bfMethod')} placeholder="e.g. BIA scale, DEXA" /></${UI.Field}>
      </div>
      <div class="derived">
        <div><small>Navy estimate</small><b>${der.bfEst == null ? 'needs waist + neck' : C.fmt(der.bfEst, 1) + ' %'}</b></div>
        <div><small>BMI</small><b>${C.fmt(der.bmi, 1)}</b></div>
        <div><small>Waist ÷ height</small><b>${C.fmt(der.whtr, 3)}</b></div>
        <div><small>Waist ÷ hip</small><b>${C.fmt(der.whr, 3)}</b></div>
        <div><small>Fat mass</small><b>${der.fatMass == null ? '—' : C.fmt(der.fatMass, 1) + ' kg'}</b></div>
        <div><small>Lean mass</small><b>${der.lbm == null ? '—' : C.fmt(der.lbm, 1) + ' kg'}</b></div>
      </div>`}
      <${UI.Field} label="Notes" wide=${true}><textarea rows="2" value=${e.notes || ''} onInput=${(v) => set('notes')(v.target.value)}></textarea></${UI.Field}>
    </${UI.Modal}>`;
  };
  FT.blankMeasure = (date, time) => ({ id: null, date, time, weight: null, ...Object.fromEntries(C.MEASURE_FIELDS.map(([k]) => [k, null])), bfDevice: null, bfMethod: '', notes: '' });
  FT.saveMeasure = (commit, oldDate) => (e) => {
    const x = { ...e, id: e.id || C.uid('m'), updatedAt: new Date().toISOString() };
    commit([oldDate || x.date, x.date], (d) => { if (oldDate && d.days[oldDate]) d.days[oldDate].measures = d.days[oldDate].measures.filter((y) => y.id !== x.id); const t = (d.days[x.date] = d.days[x.date] || C.emptyDay()); t.measures = t.measures.filter((y) => y.id !== x.id); t.measures.push(x); }, e.id ? 'Measurement updated' : 'Measurement saved');
  };

  FT.views.body = ({ s, date, commit, openQuick }) => {
    const [edit, setEdit] = useState(null);
    const ms = C.measuresSorted(s);
    const u = s.profile.measureUnit || 'cm'; const cv = (v) => (u === 'in' ? C.cmToIn(v) : v);
    const firstOf = (k) => ms.find((m) => m[k] != null); const lastOf = (k) => [...ms].reverse().find((m) => m[k] != null);
    const rows = [['weight', 'Body weight', 'kg', (v) => v], ...C.MEASURE_FIELDS.map(([k, l]) => [k, l, u, cv])];
    const der = ms.map((m) => ({ m, d: C.measureDerived(m, s.profile) }));
    const bfFirst = der.find((x) => x.d.bf != null); const bfLast = [...der].reverse().find((x) => x.d.bf != null);
    const del = (m) => commit([m.date], (d) => { d.days[m.date].measures = d.days[m.date].measures.filter((y) => y.id !== m.id); }, 'Measurement deleted', true);
    const cmp = (label, a, b, unit, dd = 1, invertGood = true) => {
      if (a == null || b == null) return html`<tr key=${label}><td>${label}</td><td class="n">${a == null ? '—' : C.fmt(a, dd)}</td><td class="n">${b == null || b === a ? '—' : C.fmt(b, dd)}</td><td class="n">—</td><td class="n">—</td></tr>`;
      const ch = b - a; const pct = a ? (ch / a) * 100 : null; const good = invertGood ? ch < 0 : ch > 0;
      return html`<tr key=${label}><td>${label} <small class="muted">${unit}</small></td><td class="n">${C.fmt(a, dd)}</td><td class="n">${C.fmt(b, dd)}</td><td class=${'n ' + (ch === 0 ? '' : good ? 'goodt' : 'warnt')}>${ch > 0 ? '+' : ''}${C.fmt(ch, dd)}</td><td class="n">${pct == null ? '—' : (pct > 0 ? '+' : '') + C.fmt(pct, 1) + '%'}</td></tr>`;
    };
    return html`<div class="view">
      <div class="row wrap"><h2 class="vt">Body measurements</h2><span class="grow"></span>
        <button type="button" class="btn" onClick=${() => setEdit({ m: FT.blankMeasure(date, C.nowTime(s.profile.timeZone)), w: true })}><${Icon} n="scale" s=${16} /> Log weight</button>
        <button type="button" class="btn pri" onClick=${() => setEdit({ m: FT.blankMeasure(date, C.nowTime(s.profile.timeZone)) })}><${Icon} n="ruler" s=${16} /> Log measurements</button></div>
      ${ms.length === 0 && html`<${UI.Empty} icon="ruler" title="No baseline yet" text="Your profile weight (73 kg) is used until you log a weigh-in. Take baseline circumferences this week so waist and love-handle trends can be tracked." />`}
      ${ms.length > 0 && html`<${UI.Panel} title="Baseline vs latest">
        <div class="scroll"><table class="tbl"><thead><tr><th>Measure</th><th class="n">Baseline</th><th class="n">Latest</th><th class="n">Change</th><th class="n">%</th></tr></thead><tbody>
          ${rows.map(([k, l, un, f]) => { const a = firstOf(k); const b = lastOf(k); return cmp(l, a ? f(a[k]) : null, b && b !== a ? f(b[k]) : b ? f(b[k]) : null, un, k === 'weight' ? 1 : 1, !['chest', 'armL', 'armR', 'thighL', 'thighR'].includes(k)); })}
          ${cmp('Body fat', bfFirst?.d.bf, bfLast?.d.bf, '%', 1)}
          ${cmp('Lean mass (est.)', bfFirst?.d.lbm, bfLast?.d.lbm, 'kg', 1, false)}
          ${cmp('Fat mass (est.)', bfFirst?.d.fatMass, bfLast?.d.fatMass, 'kg', 1)}
          ${cmp('Waist ÷ height', der.find((x) => x.d.whtr != null)?.d.whtr, [...der].reverse().find((x) => x.d.whtr != null)?.d.whtr, '', 3)}
        </tbody></table></div>
        <p class="fine">Baseline is your first recorded value for each measure. Chest, arm and thigh increases are not marked as bad: with strength training they can reflect muscle. Body fat comes from your device value where entered, otherwise the US Navy circumference estimate (waist at navel and neck, with height): an estimate with a typical error of a few percentage points.</p>
      </${UI.Panel}>`}
      ${ms.length > 0 && html`<${UI.Panel} title="History">
        <div class="scroll"><table class="tbl"><thead><tr><th>Date</th><th class="n">kg</th><th class="n">Waist</th><th class="n">Lower abs</th><th class="n">Love h.</th><th class="n">Hip</th><th class="n">BF %</th><th>Source</th><th></th></tr></thead><tbody>
        ${[...der].reverse().map(({ m, d }) => html`<tr key=${m.id}><td class="nw">${C.short(m.date)} ${m.time || ''}</td><td class="n">${C.fmt(m.weight, 1)}</td><td class="n">${C.fmt(cv(m.waist), 1)}</td><td class="n">${C.fmt(cv(m.lowerAbs), 1)}</td><td class="n">${C.fmt(cv(m.loveHandles), 1)}</td><td class="n">${C.fmt(cv(m.hip), 1)}</td><td class="n">${C.fmt(d.bf, 1)}</td><td><small>${d.bfSource || ''}</small></td>
          <td class="acts"><button type="button" class="ib" aria-label="Edit" onClick=${() => setEdit({ m })}><${Icon} n="edit" s=${16} /></button><button type="button" class="ib" aria-label="Delete" onClick=${() => del(m)}><${Icon} n="trash" s=${16} /></button></td></tr>`)}
        </tbody></table></div></${UI.Panel}>`}
      <${UI.Fold} title="How to measure consistently" open=${ms.length === 0}>
        <ol class="howto">
          <li>Measure first thing in the morning, after the toilet and before food, water or training. On training days that means before your 05:00 session, or pick a rest-of-day slot and keep it.</li>
          <li>Weigh on the same scale, on a hard floor, in the same clothing. Daily weight swings of 0.5–1.5 kg are normal; follow the 7-day average.</li>
          <li>Use a flexible, non-stretch tape, snug on the skin without compressing it. Stand relaxed, feet together, breathe out normally and measure at the end of the exhale. Do not suck in.</li>
          <li>Waist: horizontally at the navel. Upper abdomen: midway between the bottom of the sternum and the navel. Lower abdomen: about 5 cm (two fingers) below the navel. Love handles: horizontally at the widest point of the sides, just above the hip bones; note the landmark so you repeat it.</li>
          <li>Neck: just below the larynx, tape sloping slightly down to the front. Hip: widest part of the buttocks. Arm: midway between shoulder and elbow, relaxed. Thigh: midway between hip crease and knee.</li>
          <li>Take each measurement twice; if they differ by more than 0.5 cm take a third and use the average. Re-measure weekly or fortnightly, not daily.</li>
        </ol>
        <p class="fine">Progress photos are not stored in this version. Take front, side and back photos with the same light, distance and time of day, and keep them on your device.</p>
      </${UI.Fold}>
      ${edit && html`<${FT.MeasureEditor} s=${s} m=${edit.m} weightOnly=${edit.w} onClose=${() => setEdit(null)} onSave=${(e) => { FT.saveMeasure(commit, edit.m.id ? edit.m.date : null)(e); setEdit(null); }} />`}
    </div>`;
  };
})();
