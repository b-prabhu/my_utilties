/* FitTrack — Meal Planner (planned data is kept separate from logged food) */
(() => {
  const FT = window.FT; const { html, calc: C, ui: UI } = FT; const { Icon } = UI;
  const { useState } = React;
  FT.views = FT.views || {};
  const P_SHARE = { pre: 0, recovery: 0.15, breakfast: 0.25, lunch: 0.25, snack: 0.1, dinner: 0.25 };

  FT.views.planner = ({ s, date, setDate, commit, toast, confirm }) => {
    const [day, setDay] = useState(date);
    const [addTo, setAddTo] = useState(null);
    const [q, setQ] = useState(''); const [qty, setQty] = useState(1); const [unit, setUnit] = useState('');
    const foods = FT.allFoods(s);
    const ws = C.weekStart(day); const week = C.range(ws, C.addDays(ws, 6));
    const tgt = C.targetFor(s, day); const sched = C.scheduleFor(s, day);
    const plan = C.getDay(s, day).plan || []; const actual = C.getDay(s, day).food;
    const schedKcal = C.sum(s.mealSchedule.map((m) => m.kcal)); const scale = tgt.kcal / schedKcal;
    const dayType = sched.some((x) => x.activity === 'strength') ? 'Training day: badminton + strength' : sched.some((x) => C.minutes(x.start, x.end) >= 120) ? 'Long badminton day (2 h)' : sched.length ? 'Lighter day: badminton only' : 'Rest day';
    const addPlan = (items) => commit([day], (d) => { const t = (d.days[day] = d.days[day] || C.emptyDay()); t.plan = [...(t.plan || []), ...items]; }, `Planned ${items.length} item${items.length > 1 ? 's' : ''}`);
    const fromTpl = (tpl, meal) => addPlan(C.templateItems(tpl, foods).map((r) => ({ ...r, id: C.uid('pl'), meal, tpl: tpl.name })));
    const results = q.trim() ? foods.filter((f) => [f.name, ...(f.aliases || [])].join(' ').toLowerCase().includes(q.toLowerCase())).slice(0, 8) : [];
    const pt = C.totals(plan); const at = C.totals(actual);
    // grocery list for the week (from planned items linked to library foods)
    const groc = {}; week.forEach((d) => (C.getDay(s, d).plan || []).forEach((p) => { if (!p.foodId) return; const g = (groc[p.foodId] = groc[p.foodId] || { name: p.name, grams: 0, n: 0 }); g.grams += p.grams || 0; g.n++; }));
    const grocList = Object.values(groc).sort((a, b) => a.name.localeCompare(b.name));
    const grocText = grocList.map((g) => `${g.name}: ${C.fmt(g.grams)} g`).join('\n');
    const copyToWeek = async () => { if (!plan.length) return; if (!(await confirm('Copy plan to the rest of the week?', `Adds this day’s ${plan.length} planned items to every other day of the week starting ${C.short(ws)}. Existing plans are kept.`, false, 'Copy'))) return;
      commit(week.filter((d) => d !== day), (d) => { week.filter((x) => x !== day).forEach((x) => { const t = (d.days[x] = d.days[x] || C.emptyDay()); t.plan = [...(t.plan || []), ...plan.map((p) => ({ ...p, id: C.uid('pl') }))]; }); }, 'Copied to week'); };
    const logPlanned = (meal) => { const items = plan.filter((p) => p.meal === meal); commit([day], (d) => { const t = (d.days[day] = d.days[day] || C.emptyDay()); t.food.push(...items.map((p) => ({ id: C.uid('food'), date: day, time: s.mealSchedule.find((m) => m.meal === meal)?.time.slice(0, 5) || '12:00', meal, name: p.name, foodId: p.foodId, qty: p.qty, unit: p.unit, grams: p.grams, ...Object.fromEntries(C.NUTRIENTS.map((k) => [k, p[k] ?? null])), source: 'From meal plan', verified: false, notes: '', createdAt: new Date().toISOString() }))); }, `Logged planned ${FT.MEAL_LABEL[meal]}`); };
    const saveTpl = (meal) => { const items = plan.filter((p) => p.meal === meal && p.foodId); if (!items.length) return toast('Only library foods can be saved in a template'); commit(['lib'], (d) => { d.templates.push({ id: C.uid('tpl'), name: `${FT.MEAL_LABEL[meal]} plan ${C.short(day)}`, meal, items: items.map((p) => [p.foodId, p.qty, p.unit]) }); }, 'Template saved'); };
    const meals = [...s.mealSchedule.map((m) => m.meal), 'post', 'late'].filter((v, i, a) => a.indexOf(v) === i);

    return html`<div class="view">
      <div class="row wrap"><h2 class="vt">Meal planner</h2><span class="grow"></span>
        <button type="button" class="ib" aria-label="Previous week" onClick=${() => setDay(C.addDays(day, -7))}><${Icon} n="left" /></button>
        <span class="nw">Week of ${C.short(ws)}</span>
        <button type="button" class="ib" aria-label="Next week" onClick=${() => setDay(C.addDays(day, 7))}><${Icon} n="right" /></button></div>
      <div class="daytabs">${week.map((d) => { const pl = C.getDay(s, d).plan || []; return html`<button type="button" key=${d} class=${d === day ? 'on' : ''} onClick=${() => setDay(d)}><b>${C.fmtDate(d, { weekday: 'short' })}</b><small>${C.short(d)}</small><small>${pl.length ? C.fmt(C.totals(pl).kcal) + ' kcal' : '—'}</small></button>`; })}</div>
      <div class="grid2">
        <${UI.Panel} title=${C.fmtDate(day)}>
          <p><b>${dayType}</b>. Target ${C.fmt(tgt.kcal)} kcal · P ${tgt.p} g · C ${tgt.c} g · F ${tgt.f} g</p>
          <p class="fine">${sched.length ? 'Fuel the 05:00 session with an easy carb (banana, dates). After training, pair 25–40 g protein with carbs. Rice, fruit and South Indian staples fit your targets; keep portions planned rather than cutting them out.' : ''}</p>
          <div class="macro-line"><${UI.Meter} label="Planned kcal" value=${pt.kcal} max=${tgt.kcal} unit="kcal" color="var(--kcal)" /><${UI.Meter} label="Planned protein" value=${pt.p} max=${tgt.p} color="var(--pro)" /></div>
          <div class="row wrap"><button type="button" class="btn sm" onClick=${copyToWeek} disabled=${!plan.length}>Copy plan to rest of week</button><button type="button" class="btn sm" onClick=${() => setDate(day)}>Open this day</button></div>
        </${UI.Panel}>
        <${UI.Panel} title="Weekly grocery list" right=${html`<button type="button" class="btn sm" disabled=${!grocList.length} onClick=${async () => { try { await navigator.clipboard.writeText(grocText); toast('Copied'); } catch (e) { toast('Copy not allowed here'); } }}><${Icon} n="copy" s=${16} /> Copy</button>`}>
          ${grocList.length ? html`<ul class="groc">${grocList.map((g) => html`<li key=${g.name}><span>${g.name}</span><span class="nw muted">${C.fmt(g.grams)} g · ${g.n}×</span></li>`)}</ul>` : html`<p class="muted">Plan meals with library foods to build the week’s list. Amounts are as eaten (cooked weight for cooked items).</p>`}
        </${UI.Panel}>
      </div>
      <div class="planmeals">${meals.map((meal) => { const ms = s.mealSchedule.find((m) => m.meal === meal); const items = plan.filter((p) => p.meal === meal); const act = actual.filter((f) => f.meal === meal);
        if (!ms && !items.length) return null; const budget = ms ? ms.kcal * scale : null; const it = C.totals(items); const ac = C.totals(act);
        return html`<${UI.Panel} key=${meal} title=${html`${FT.MEAL_LABEL[meal]} <small class="muted nw">${ms?.time || ''}</small>`} right=${html`<span class="nw muted">${budget ? `budget ${C.fmt(budget)} kcal · ${C.fmt(tgt.p * (P_SHARE[meal] ?? 0))} g P` : ''}</span>`}>
          ${items.length ? html`<ul class="plist">${items.map((p) => html`<li key=${p.id}><span>${p.name} <small class="muted nw">${C.fmt(p.qty, 2)} ${p.unit}</small></span><span class="nw">${C.fmt(p.kcal)} kcal · ${C.fmt(p.p)} g P</span>
            <button type="button" class="ib" aria-label="Remove" onClick=${() => commit([day], (d) => { d.days[day].plan = d.days[day].plan.filter((x) => x.id !== p.id); })}><${Icon} n="x" s=${16} /></button></li>`)}</ul>` : html`<p class="muted">Nothing planned.</p>`}
          <div class="pva"><span>Planned <b>${C.fmt(it.kcal)}</b> kcal</span><span>Actual <b>${act.length ? C.fmt(ac.kcal) : '—'}</b> kcal</span>${budget && html`<span class="bar"><span style=${{ width: C.clamp(((it.kcal || 0) / budget) * 100, 0, 100) + '%', background: 'var(--kcal)' }}></span></span>`}</div>
          <div class="row wrap"><button type="button" class="btn sm" onClick=${() => { setAddTo(meal); setQ(''); }}><${Icon} n="plus" s=${16} /> Add</button>
            ${items.length > 0 && html`<button type="button" class="btn sm" onClick=${() => logPlanned(meal)}>Log as eaten</button><button type="button" class="btn sm" onClick=${() => saveTpl(meal)}>Save as template</button>`}</div>
        </${UI.Panel}>`; })}</div>
      <${UI.Fold} title=${`Meal templates (${s.templates.length})`}>
        <ul class="results">${s.templates.map((t) => { const tt = C.totals(C.templateItems(t, foods)); return html`<li key=${t.id}><div class="tplrow"><span>${t.name}<small class="muted"> ${FT.MEAL_LABEL[t.meal] || ''} · ${C.fmt(tt.kcal)} kcal · ${C.fmt(tt.p)} g P</small></span>
          <button type="button" class="ib" aria-label="Delete template" onClick=${() => commit(['lib'], (d) => { d.templates = d.templates.filter((x) => x.id !== t.id); }, 'Template deleted', true)}><${Icon} n="trash" s=${16} /></button></div></li>`; })}</ul>
      </${UI.Fold}>
      <${UI.Modal} open=${!!addTo} title=${`Plan ${FT.MEAL_LABEL[addTo] || ''}`} onClose=${() => setAddTo(null)} wide=${true}>
        <h4>From a template</h4>
        <div class="chips">${s.templates.map((t) => html`<button type="button" class="chip" key=${t.id} onClick=${() => { fromTpl(t, addTo); setAddTo(null); }}>${t.name}</button>`)}</div>
        <h4>From the library</h4>
        <div class="search"><${Icon} n="search" s=${18} /><input type="search" value=${q} placeholder="Search foods" onInput=${(e) => { setQ(e.target.value); setUnit(''); }} /></div>
        <ul class="results">${results.map((f) => { const u = unit && C.foodUnits(f).includes(unit) ? unit : C.defaultUnit(f); const g = C.unitGrams(f, qty, u); const n = C.nutrientsFor(f, g); return html`<li key=${f.id}><div class="tplrow"><span>${f.name}<small class="muted"> ${C.fmt(n.kcal)} kcal · ${C.fmt(n.p, 1)} g P</small></span>
          <span class="row"><input class="qty" type="number" step="any" value=${qty} onInput=${(e) => setQty(C.num(e.target.value))} aria-label="Quantity" /><select value=${u} onChange=${(e) => setUnit(e.target.value)} aria-label="Unit">${C.foodUnits(f).map((x) => html`<option key=${x}>${x}</option>`)}</select>
          <button type="button" class="btn sm pri" onClick=${() => { addPlan([{ id: C.uid('pl'), meal: addTo, name: f.name, foodId: f.id, qty, unit: u, grams: g, ...n }]); }}>Add</button></span></div></li>`; })}</ul>
      </${UI.Modal}>
    </div>`;
  };
})();
