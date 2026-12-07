/* FitTrack — Profile & Settings, and Data Management */
(() => {
  const FT = window.FT; const { html, calc: C, ui: UI } = FT; const { Icon } = UI;
  const { useState, useRef } = React;
  FT.views = FT.views || {};

  FT.views.settings = ({ s, date, commit, confirm }) => {
    const p = s.profile;
    const setP = (k) => (v) => commit(['meta'], (d) => { d.profile[k] = v; });
    const kg = C.weightOn(s, date); const prof = { ...p, weightKg: kg };
    const bmr = C.bmr(prof); const tdee = C.tdee(prof); const bmi = C.bmi(kg, p.heightCm);
    const avgT = C.avg(FT.DOW_ORDER.map((k) => s.targets[k].kcal)); const weekT = C.sum(FT.DOW_ORDER.map((k) => s.targets[k].kcal));
    const setT = (dow, k, v) => commit(['meta'], (d) => { d.targets[dow][k] = v; });
    const setSch = (id, k, v) => commit(['meta'], (d) => { const r = d.schedule.find((x) => x.id === id); r[k] = v; if (k === 'activity') r.label = FT.ACTIVITIES[v]?.label || v; });
    // Suggested target review (never applied without approval)
    const ms = C.measuresSorted(s).filter((m) => m.weight != null);
    let suggestion = null;
    if (ms.length >= 2) {
      const a = ms[ms.length - 1]; const b = ms.filter((m) => C.diffDays(m.date, a.date) >= 14).pop();
      if (b) {
        const rate = ((a.weight - b.weight) / C.diffDays(b.date, a.date)) * 7;
        if (rate < -0.6) suggestion = { delta: 150, text: `Weight is falling about ${C.fmt(-rate, 2)} kg/week, faster than your 0.2–0.4 kg target. Consider adding about 150 kcal per day (mostly carbohydrate around training) to protect muscle and performance.` };
        else if (rate > -0.05) {
          const ws = C.measuresSorted(s).filter((m) => m.waist != null); const wd = ws.length >= 2 ? ws[ws.length - 1].waist - ws[0].waist : null;
          if (wd == null || wd > -0.5) suggestion = { delta: -100, text: `Over the last ${C.diffDays(b.date, a.date)} days weight has not moved (${C.fmt(rate, 2)} kg/week) and waist has not fallen. If your logging is accurate, consider reducing about 100 kcal per day.` };
        }
      }
    }
    return html`<div class="view">
      <h2 class="vt">Profile & settings</h2>
      <div class="grid2">
        <${UI.Panel} title="Profile">
          <div class="form">
            <${UI.Field} label="Name (optional)"><${UI.Txt} value=${p.name} onChange=${setP('name')} /></${UI.Field}>
            <${UI.Field} label="Sex"><${UI.Sel} value=${p.sex} onChange=${setP('sex')} options=${[['male', 'Male'], ['female', 'Female']]} /></${UI.Field}>
            <${UI.Field} label="Age"><${UI.Num} value=${p.age} onChange=${setP('age')} /></${UI.Field}>
            <${UI.Field} label="Height (cm)"><${UI.Num} value=${p.heightCm} onChange=${setP('heightCm')} /></${UI.Field}>
            <${UI.Field} label="Profile weight (kg)" hint="Used until you log a weigh-in"><${UI.Num} value=${p.weightKg} onChange=${setP('weightKg')} /></${UI.Field}>
            <${UI.Field} label="Activity level"><${UI.Sel} value=${p.activityLevel} onChange=${setP('activityLevel')} options=${Object.entries(FT.ACTIVITY).map(([k, a]) => [k, `${a.label} (×${a.factor})`])} /></${UI.Field}>
            <${UI.Field} label="Fitness level"><${UI.Txt} value=${p.fitnessLevel} onChange=${setP('fitnessLevel')} /></${UI.Field}>
            <${UI.Field} label="Time zone"><${UI.Txt} value=${p.timeZone} onChange=${setP('timeZone')} /></${UI.Field}>
            <${UI.Field} label="Programme start"><input type="date" value=${p.startDate} onChange=${(e) => setP('startDate')(e.target.value)} /></${UI.Field}>
            <${UI.Field} label="Programme weeks"><${UI.Num} value=${p.programmeWeeks} onChange=${setP('programmeWeeks')} /></${UI.Field}>
            <${UI.Field} label="Body measurement units"><${UI.Sel} value=${p.measureUnit} onChange=${setP('measureUnit')} options=${[['cm', 'Centimetres'], ['in', 'Inches']]} /></${UI.Field}>
          </div>
          <div class="derived">
            <div><small>BMR (Mifflin–St Jeor)</small><b>${C.fmt(bmr)} kcal</b></div>
            <div><small>Estimated TDEE</small><b>${C.fmt(tdee)} kcal</b></div>
            <div><small>BMI</small><b>${C.fmt(bmi, 1)} <small>${C.bmiClass(bmi)}</small></b></div>
            <div><small>Protein at ${p.proteinPerKg} g/kg</small><b>${C.fmt(kg * p.proteinPerKg)} g</b></div>
          </div>
          <p class="fine">Calculated with ${C.fmt(kg, 1)} kg (${kg === p.weightKg ? 'profile weight' : 'latest weigh-in'}). These are estimates, not medical prescriptions.</p>
        </${UI.Panel}>
        <${UI.Panel} title="Goals">
          <ul class="goals">${p.goals.map((g, i) => html`<li key=${i}>${g}</li>`)}</ul>
          <div class="form">
            <${UI.Field} label="Deficit min (kcal)"><${UI.Num} value=${p.deficitMin} onChange=${setP('deficitMin')} /></${UI.Field}>
            <${UI.Field} label="Deficit max (kcal)"><${UI.Num} value=${p.deficitMax} onChange=${setP('deficitMax')} /></${UI.Field}>
            <${UI.Field} label="Weekly loss min (kg)"><${UI.Num} value=${p.weeklyLossMin} onChange=${setP('weeklyLossMin')} /></${UI.Field}>
            <${UI.Field} label="Weekly loss max (kg)"><${UI.Num} value=${p.weeklyLossMax} onChange=${setP('weeklyLossMax')} /></${UI.Field}>
            <${UI.Field} label="Target weight (kg)" hint="Optional, set when ready"><${UI.Num} value=${p.targetWeightKg} onChange=${setP('targetWeightKg')} /></${UI.Field}>
            <${UI.Field} label="Target waist (cm)" hint="Optional"><${UI.Num} value=${p.targetWaistCm} onChange=${setP('targetWaistCm')} /></${UI.Field}>
            <${UI.Field} label="Target body fat (%)" hint="Optional"><${UI.Num} value=${p.targetBodyFat} onChange=${setP('targetBodyFat')} /></${UI.Field}>
            <${UI.Field} label="Fibre range (g)"><span class="row"><${UI.Num} value=${p.fibreMin} onChange=${setP('fibreMin')} /><${UI.Num} value=${p.fibreMax} onChange=${setP('fibreMax')} /></span></${UI.Field}>
            <${UI.Field} label="Water range (L)"><span class="row"><${UI.Num} value=${p.waterMinL} onChange=${setP('waterMinL')} /><${UI.Num} value=${p.waterMaxL} onChange=${setP('waterMaxL')} /></span></${UI.Field}>
            <${UI.Field} label="Sleep range (h)"><span class="row"><${UI.Num} value=${p.sleepMinH} onChange=${setP('sleepMinH')} /><${UI.Num} value=${p.sleepMaxH} onChange=${setP('sleepMaxH')} /></span></${UI.Field}>
            <${UI.Field} label="Protein (g per kg)"><${UI.Num} value=${p.proteinPerKg} onChange=${setP('proteinPerKg')} /></${UI.Field}>
            <${UI.Field} label="Weekly calorie budget"><${UI.Num} value=${p.weeklyBudget} onChange=${setP('weeklyBudget')} /></${UI.Field}>
          </div>
        </${UI.Panel}>
      </div>
      <${UI.Panel} title="Daily nutrition targets" right=${html`<button type="button" class="btn sm" onClick=${() => commit(['meta'], (d) => { FT.DOW_ORDER.forEach((k) => { d.targets[k].p = Math.round(kg * p.proteinPerKg); }); }, 'Protein targets updated')}>Set protein to ${p.proteinPerKg} g/kg</button>`}>
        <div class="scroll"><table class="tbl targets"><thead><tr><th>Day</th><th>Calories</th><th>Protein g</th><th>Carbs g</th><th>Fat g</th><th class="n">Macro kcal</th><th class="n">vs TDEE</th></tr></thead><tbody>
          ${FT.DOW_ORDER.map((k) => { const t = s.targets[k]; const mk = t.p * 4 + t.c * 4 + t.f * 9; return html`<tr key=${k}><td>${FT.DOW_LABEL[k]}</td>${['kcal', 'p', 'c', 'f'].map((n) => html`<td key=${n}><input class="qty" type="number" value=${t[n]} onInput=${(e) => setT(k, n, C.num(e.target.value) ?? 0)} aria-label=${`${FT.DOW_LABEL[k]} ${n}`} /></td>`)}
            <td class=${'n ' + (Math.abs(mk - t.kcal) > 60 ? 'warnt' : '')}>${C.fmt(mk)}</td><td class="n">−${C.fmt(tdee - t.kcal)}</td></tr>`; })}
        </tbody><tfoot><tr><td>Average / week</td><td class="n">${C.fmt(avgT)}</td><td colspan="3" class="muted">Week total ${C.fmt(weekT)} kcal (budget ${C.fmt(p.weeklyBudget)})</td><td></td><td class="n">−${C.fmt(tdee - avgT)}</td></tr></tfoot></table></div>
        ${suggestion ? html`<div class="suggest"><${Icon} n="info" /><div><b>Suggested adjustment for your review</b><p>${suggestion.text}</p>
          <button type="button" class="btn sm pri" onClick=${async () => { if (await confirm('Apply adjustment?', `Change every day’s calorie target by ${suggestion.delta > 0 ? '+' : ''}${suggestion.delta} kcal (carbohydrate adjusted by ${C.fmt(suggestion.delta / 4)} g)?`, false, 'Apply')) commit(['meta'], (d) => { FT.DOW_ORDER.forEach((k) => { d.targets[k].kcal += suggestion.delta; d.targets[k].c += Math.round(suggestion.delta / 4); }); }, 'Targets adjusted', true); }}>Apply ${suggestion.delta > 0 ? '+' : ''}${suggestion.delta} kcal/day</button></div></div>`
          : html`<p class="fine">Target suggestions appear here after two weigh-ins at least 14 days apart. Targets only change when you approve.</p>`}
      </${UI.Panel}>
      <${UI.Panel} title="Weekly exercise schedule" right=${html`<button type="button" class="btn sm" onClick=${() => commit(['meta'], (d) => { d.schedule.push({ id: C.uid('sch'), dow: 'mon', activity: 'walking', label: 'Walking', start: '18:00', end: '18:30' }); }, 'Session added')}><${Icon} n="plus" s=${16} /> Session</button>`}>
        <div class="scroll"><table class="tbl"><thead><tr><th>Day</th><th>Activity</th><th>Start</th><th>End</th><th class="n">Min</th><th></th></tr></thead><tbody>
          ${FT.DOW_ORDER.flatMap((dw) => s.schedule.filter((x) => x.dow === dw).sort((a, b) => a.start.localeCompare(b.start))).map((x) => html`<tr key=${x.id}>
            <td><select value=${x.dow} onChange=${(e) => setSch(x.id, 'dow', e.target.value)}>${FT.DOW_ORDER.map((k) => html`<option key=${k} value=${k}>${FT.DOW_LABEL[k]}</option>`)}</select></td>
            <td><select value=${x.activity} onChange=${(e) => setSch(x.id, 'activity', e.target.value)}>${Object.entries(FT.ACTIVITIES).map(([k, a]) => html`<option key=${k} value=${k}>${a.label}</option>`)}</select></td>
            <td><input type="time" value=${x.start} onChange=${(e) => setSch(x.id, 'start', e.target.value)} /></td><td><input type="time" value=${x.end} onChange=${(e) => setSch(x.id, 'end', e.target.value)} /></td>
            <td class="n">${C.minutes(x.start, x.end)}</td><td><button type="button" class="ib" aria-label="Remove" onClick=${() => commit(['meta'], (d) => { d.schedule = d.schedule.filter((y) => y.id !== x.id); }, 'Session removed', true)}><${Icon} n="trash" s=${16} /></button></td></tr>`)}
        </tbody><tfoot><tr><td colspan="4">Weekly total</td><td class="n">${C.sum(s.schedule.map((x) => C.minutes(x.start, x.end)))}</td><td></td></tr></tfoot></table></div>
        <p class="fine">Schedule changes apply to every date. Scheduled sessions are plans: they count only once you mark them completed.</p>
      </${UI.Panel}>
      <div class="grid2">
        <${UI.Panel} title="Suggested meal schedule">
          <div class="scroll"><table class="tbl"><thead><tr><th>Time</th><th>Meal</th><th>kcal</th></tr></thead><tbody>
            ${s.mealSchedule.map((m) => html`<tr key=${m.id}><td><input value=${m.time} onInput=${(e) => commit(['meta'], (d) => { d.mealSchedule.find((x) => x.id === m.id).time = e.target.value; })} /></td><td>${m.label}</td>
              <td><input class="qty" type="number" value=${m.kcal} onInput=${(e) => commit(['meta'], (d) => { d.mealSchedule.find((x) => x.id === m.id).kcal = C.num(e.target.value) ?? 0; })} /></td></tr>`)}
          </tbody><tfoot><tr><td colspan="2">Total</td><td class="n">${C.sum(s.mealSchedule.map((m) => m.kcal))}</td></tr></tfoot></table></div>
          <p class="fine">A suggestion used by the meal planner (scaled to each day’s target), not consumption data.</p>
        </${UI.Panel}>
        <${UI.Panel} title="App settings">
          <div class="form">
            <${UI.Field} label="Theme"><${UI.Sel} value=${s.settings.theme} onChange=${(v) => commit(['meta'], (d) => { d.settings.theme = v; })} options=${[['auto', 'Match device'], ['light', 'Light'], ['dark', 'Dark']]} /></${UI.Field}>
            <${UI.Field} label="Exercise calories shown as" hint="Net excludes resting burn (MET − 1)"><${UI.Sel} value=${s.settings.exerciseKcalMode} onChange=${(v) => commit(['meta'], (d) => { d.settings.exerciseKcalMode = v; })} options=${[['net', 'Net'], ['gross', 'Gross']]} /></${UI.Field}>
          </div>
        </${UI.Panel}>
      </div>
    </div>`;
  };

  FT.views.data = ({ s, commit, replaceAll, toast, confirm, storeMode, storeMsg }) => {
    const [text, setText] = useState(''); const [check, setCheck] = useState(null); const [out, setOut] = useState('');
    const fileRef = useRef(null);
    const all = (kind) => Object.entries(s.days).sort().flatMap(([d, day]) => (day[kind] || []).map((r) => ({ ...r, date: r.date || d })));
    const stamp = C.todayISO(s.profile.timeZone);
    const exp = async (name, data) => { setOut(data); await FT.ui.saveFile(name, data, toast); };
    const csvFood = () => C.csv(all('food'), [['date', 'Date'], ['time', 'Time'], [(r) => FT.MEAL_LABEL[r.meal], 'Meal'], ['name', 'Food'], ['qty', 'Quantity'], ['unit', 'Unit'], ['grams', 'Grams'], ...C.NUTRIENTS.map((k) => [k, `${C.NUT_LABEL[k]} (${C.NUT_UNIT[k]})`]), [(r) => (r.verified ? 'verified' : 'estimated'), 'Values'], ['source', 'Source'], ['notes', 'Notes']]);
    const csvEx = () => C.csv(all('exercise'), [['date', 'Date'], [(r) => FT.ACTIVITIES[r.activity]?.label || r.activity, 'Activity'], ['start', 'Start'], ['end', 'End'], [(r) => C.exMinutes(r), 'Minutes'], ['status', 'Status'], ['intensity', 'Intensity'], ['rpe', 'RPE'], [(r) => C.r(C.exKcal(r, C.weightOn(s, r.date), s.settings.exerciseKcalMode).kcal), `kcal (${s.settings.exerciseKcalMode})`], ['hrAvg', 'Avg HR'], ['hrMax', 'Max HR'], [(r) => r.badminton?.format, 'Format'], [(r) => r.badminton?.games, 'Games'], [(r) => r.badminton?.performance, 'Performance'], [(r) => r.badminton?.stamina, 'Stamina'], [(r) => r.badminton?.fatigue, 'Fatigue'], [(r) => (r.sets || []).map((x) => `${x.name} ${x.sets}x${x.reps ?? x.durSec + 's'}${x.weight ? '@' + x.weight + 'kg' : ''}`).join('; '), 'Sets'], [(r) => C.exVolume(r), 'Volume kg'], ['notes', 'Notes']]);
    const csvMeas = () => C.csv(all('measures'), [['date', 'Date'], ['time', 'Time'], ['weight', 'Weight kg'], ...C.MEASURE_FIELDS.map(([k, l]) => [k, `${l} cm`]), ['bfDevice', 'Body fat % (device)'], [(r) => C.r(C.measureDerived(r, s.profile).bfEst, 1), 'Body fat % (Navy est.)'], [(r) => C.r(C.measureDerived(r, s.profile).lbm, 1), 'Lean mass kg (est.)'], ['notes', 'Notes']]);
    const csvWell = () => C.csv(Object.keys(s.days).sort().map((d) => ({ date: d, ...C.getDay(s, d) })).filter((x) => x.sleep || x.wellness || x.water.length), [['date', 'Date'], [(r) => r.sleep?.bed, 'Bedtime'], [(r) => r.sleep?.wake, 'Wake'], [(r) => r.sleep?.hours, 'Sleep h'], [(r) => r.sleep?.quality, 'Sleep quality'], [(r) => r.sleep?.rhr, 'Resting HR'], [(r) => C.sum(r.water.map((w) => w.ml)), 'Water ml'], [(r) => r.water.filter((w) => w.electrolyte).length, 'Electrolyte drinks'], [(r) => r.wellness?.energy, 'Energy'], [(r) => r.wellness?.soreness, 'Soreness'], [(r) => r.wellness?.fatigue, 'Fatigue'], [(r) => r.wellness?.stress, 'Stress'], [(r) => r.wellness?.hunger, 'Hunger'], [(r) => r.wellness?.notes, 'Notes']]);
    const onFile = (e) => { const f = e.target.files?.[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { setText(String(rd.result)); setCheck(FT.validateImport(String(rd.result))); }; rd.readAsText(f); e.target.value = ''; };
    const doMerge = () => { const { state, stats } = FT.mergeImport(s, check.data); replaceAll(state); toast(`Imported ${stats.added} records · ${stats.duplicates} duplicates skipped`); setCheck(null); setText(''); };
    const doReplace = async () => { if (await confirm('Replace all data?', 'Every current record will be replaced by the file’s contents. Export a backup first if unsure.', true, 'Replace everything')) { const d = check.data; const seed = FT.seedState(); replaceAll(FT.migrate({ ...seed, ...d, profile: { ...seed.profile, ...(d.profile || {}) }, settings: { ...seed.settings, ...(d.settings || {}) } })); toast('Data restored from file'); setCheck(null); setText(''); } };
    const reset = async () => { if (await confirm('Reset all data?', 'This deletes every log, measurement, food and setting and reloads the initial profile, schedule, targets and the 7 December breakfast. It cannot be undone; export JSON first.', true, 'Delete and reset')) { replaceAll(FT.seedState()); toast('App reset to initial data'); } };
    const counts = { food: all('food').length, exercise: all('exercise').length, measures: all('measures').length, days: Object.keys(s.days).length };
    return html`<div class="view">
      <h2 class="vt">Data management</h2>
      <div class=${'store ' + storeMode}><${Icon} n=${storeMode === 'cloud' ? 'check' : 'alert'} /><div><b>${storeMode === 'cloud' ? 'Automatic saving on' : storeMode === 'local' ? 'Saved in this browser only' : 'Not saved'}</b><p>${storeMsg}</p>
        <p class="fine">${storeMode === 'cloud' ? 'Stored in this page’s private per-person storage on your Claude account: other viewers, including anyone the page is shared with, cannot read it. It syncs between your devices when you reload.' : 'Export JSON regularly: browser storage can be cleared, and does not move between devices.'}</p></div></div>
      <div class="grid2">
        <${UI.Panel} title="Backup & export">
          <p class="muted">${counts.days} days · ${counts.food} food entries · ${counts.exercise} sessions · ${counts.measures} measurements · schema v${s.schemaVersion}</p>
          <div class="btns"><button type="button" class="btn pri" onClick=${() => exp(`fittrack-backup-${stamp}.json`, FT.exportJSON(s))}><${Icon} n="data" s=${16} /> Export everything (JSON)</button>
            <button type="button" class="btn" onClick=${() => exp(`fittrack-food-${stamp}.csv`, csvFood())}>Food log CSV</button>
            <button type="button" class="btn" onClick=${() => exp(`fittrack-exercise-${stamp}.csv`, csvEx())}>Exercise CSV</button>
            <button type="button" class="btn" onClick=${() => exp(`fittrack-measurements-${stamp}.csv`, csvMeas())}>Measurements CSV</button>
            <button type="button" class="btn" onClick=${() => exp(`fittrack-wellness-${stamp}.csv`, csvWell())}>Wellness CSV</button></div>
          ${out && html`<details class="fold"><summary>Exported text (select and copy if the download did not start)</summary><textarea class="mono" rows="8" readonly value=${out} onFocus=${(e) => e.target.select()}></textarea></details>`}
        </${UI.Panel}>
        <${UI.Panel} title="Restore / import">
          <div class="row wrap"><button type="button" class="btn" onClick=${() => fileRef.current?.click()}>Choose JSON file</button><input ref=${fileRef} type="file" accept=".json,application/json" hidden onChange=${onFile} /><span class="muted">or paste below</span></div>
          <textarea class="mono" rows="4" placeholder='Paste a FitTrack JSON export' value=${text} onInput=${(e) => { setText(e.target.value); setCheck(e.target.value.trim() ? FT.validateImport(e.target.value) : null); }}></textarea>
          ${check?.error && html`<p class="warnt">${check.error}</p>`}
          ${check?.data && html`<div class="suggest"><${Icon} n="check" /><div><b>Valid FitTrack file (schema v${check.schemaVersion})</b><p>${check.counts.days} days · ${check.counts.food} food · ${check.counts.exercise} exercise · ${check.counts.measures} measurements · ${check.counts.water} water entries</p>
            <div class="row wrap"><button type="button" class="btn pri sm" onClick=${doMerge}>Merge (skip duplicates)</button><button type="button" class="btn danger sm" onClick=${doReplace}>Replace all data</button></div>
            <p class="fine">Merge keeps everything you have and adds records whose IDs are new; profile and targets stay as they are. Replace restores the file exactly.</p></div></div>`}
        </${UI.Panel}>
      </div>
      <${UI.Panel} title="Reset">
        <p class="muted">Deletes all records and reloads the initial dataset. Initial data is otherwise loaded only once and never overwrites your records.</p>
        <button type="button" class="btn danger" onClick=${reset}><${Icon} n="trash" s=${16} /> Reset application data</button>
      </${UI.Panel}>
      <${UI.Fold} title="Not included in this version">
        <ul class="howto">
          <li>Progress photo storage (front, side, back).</li>
          <li>AI nutrition estimates and photo food recognition: text entry uses a local rule-based parser and your library.</li>
          <li>Wearable sync (heart rate, sleep, calories) and external nutrition databases or barcode scanning.</li>
        </ul>
        <p class="fine">The data model keeps fields for these (heart rate, device body-fat, verified sources) so they can be connected later without migrating your history.</p>
      </${UI.Fold}>
    </div>`;
  };
})();
