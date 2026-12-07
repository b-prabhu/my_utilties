/* FitTrack — Food Diary */
(() => {
  const FT = window.FT; const { html, calc: C, ui: UI } = FT; const { Icon } = UI;
  const { useState, useMemo } = React;
  FT.views = FT.views || {};

  FT.allFoods = (s) => [...s.foods, ...s.recipes.map((r) => C.recipeAsFood(r, s.foods))];
  FT.entryFromFood = (food, qty, unit, base) => {
    const g = C.unitGrams(food, qty, unit);
    return { ...base, name: food.name, foodId: food.id, qty, unit, grams: g, ...C.nutrientsFor(food, g), source: food.source || 'Library estimate', verified: !!food.verified };
  };
  const mealGuess = (t) => (t < '05:15' ? 'pre' : t < '07:00' ? 'recovery' : t < '10:30' ? 'breakfast' : t < '12:00' ? 'snack' : t < '15:00' ? 'lunch' : t < '18:30' ? 'snack' : t < '21:30' ? 'dinner' : 'late');
  FT.mealGuess = mealGuess;

  /* ---------- entry editor (all fields) ---------- */
  FT.FoodEditor = ({ s, entry, onSave, onClose }) => {
    const [e, setE] = useState(entry);
    const foods = FT.allFoods(s);
    const food = foods.find((f) => f.id === e.foodId);
    const set = (k) => (v) => setE((o) => ({ ...o, [k]: v }));
    const recalc = () => food && setE((o) => FT.entryFromFood(food, o.qty, o.unit, o));
    const g = food ? C.unitGrams(food, e.qty, e.unit) : null;
    return html`<${UI.Modal} open=${true} title=${entry.id ? 'Edit food entry' : 'Add food entry'} onClose=${onClose} wide=${true}
      foot=${html`<button type="button" class="btn" onClick=${onClose}>Cancel</button><button type="button" class="btn pri" disabled=${!e.name} onClick=${() => onSave(e)}>Save</button>`}>
      <div class="form">
        <${UI.Field} label="Date"><input type="date" value=${e.date} onChange=${(ev) => set('date')(ev.target.value)} /></${UI.Field}>
        <${UI.Field} label="Time"><input type="time" value=${e.time} onChange=${(ev) => set('time')(ev.target.value)} /></${UI.Field}>
        <${UI.Field} label="Meal"><${UI.Sel} value=${e.meal} onChange=${set('meal')} options=${FT.MEALS} /></${UI.Field}>
        <${UI.Field} label="Food name" wide=${true}><${UI.Txt} value=${e.name} onChange=${set('name')} list="food-names" /></${UI.Field}>
        <${UI.Field} label="Library food" wide=${true} hint=${food ? `${food.state !== 'n/a' ? food.state + ' weight · ' : ''}per 100 g: ${C.fmt(food.kcal)} kcal` : 'Not linked: values are entered manually'}>
          <${UI.Sel} value=${e.foodId || ''} onChange=${(v) => { const f = foods.find((x) => x.id === v); setE((o) => (f ? FT.entryFromFood(f, o.qty || 1, C.foodUnits(f).includes(o.unit) ? o.unit : C.defaultUnit(f), o) : { ...o, foodId: null })); }}
            options=${[['', '— manual entry —'], ...foods.map((f) => [f.id, f.name])]} /></${UI.Field}>
        <${UI.Field} label="Quantity"><${UI.Num} value=${e.qty} onChange=${set('qty')} /></${UI.Field}>
        <${UI.Field} label="Unit"><${UI.Sel} value=${e.unit} onChange=${set('unit')} options=${food ? C.foodUnits(food) : FT.UNITS} /></${UI.Field}>
        <${UI.Field} label="Serving weight (g)" hint=${g != null && g !== e.grams ? `Library: ${C.fmt(g, 1)} g` : ''}><${UI.Num} value=${e.grams} onChange=${set('grams')} /></${UI.Field}>
        ${food && html`<div class="fld"><span> </span><button type="button" class="btn" onClick=${recalc}>Recalculate from library</button></div>`}
      </div>
      <h4>Nutrition <small class="muted">(leave blank if unknown; blanks are not counted as zero)</small></h4>
      <div class="form nut">${C.NUTRIENTS.map((k) => html`<${UI.Field} key=${k} label=${`${C.NUT_LABEL[k]} (${C.NUT_UNIT[k]})`}><${UI.Num} value=${e[k]} onChange=${set(k)} /></${UI.Field}>`)}</div>
      <div class="form">
        <${UI.Field} label="Data source" wide=${true}><${UI.Txt} value=${e.source} onChange=${set('source')} /></${UI.Field}>
        <${UI.Field} label="Values are"><${UI.Sel} value=${e.verified ? 'v' : 'e'} onChange=${(v) => set('verified')(v === 'v')} options=${[['e', 'Estimated'], ['v', 'Verified (label / weighed)']]} /></${UI.Field}>
        <${UI.Field} label="Notes" wide=${true}><textarea rows="2" value=${e.notes || ''} onInput=${(ev) => set('notes')(ev.target.value)}></textarea></${UI.Field}>
      </div>
    </${UI.Modal}>`;
  };
  FT.blankEntry = (date, time, meal) => ({ id: null, date, time, meal, name: '', qty: 1, unit: 'serving', grams: null, foodId: null, kcal: null, p: null, c: null, f: null, fib: null, sat: null, sug: null, addSug: null, na: null, notes: '', source: 'Manual entry', verified: false });

  /* ---------- add panel ---------- */
  FT.FoodAdder = ({ s, date, commit, toast, compact }) => {
    const [tab, setTab] = useState('text');
    const [time, setTime] = useState(C.nowTime(s.profile.timeZone));
    const [meal, setMeal] = useState(mealGuess(C.nowTime(s.profile.timeZone)));
    const [text, setText] = useState('');
    const [parsed, setParsed] = useState(null);
    const [q, setQ] = useState('');
    const [pick, setPick] = useState(null);
    const [edit, setEdit] = useState(null);
    const [copyFrom, setCopyFrom] = useState(C.addDays(date, -1));
    const foods = FT.allFoods(s);
    const base = () => ({ id: C.uid('food'), date, time, meal, notes: '', createdAt: new Date().toISOString() });
    const addEntries = (arr, msg) => commit([date], (d) => { const day = (d.days[date] = d.days[date] || C.emptyDay()); day.food.push(...arr); }, msg);

    const doParse = () => setParsed(C.parseFoodText(text, foods));
    const updParsed = (i, patch) => setParsed((p) => p.map((r, j) => { if (j !== i) return r; const n = { ...r, ...patch }; const f = foods.find((x) => x.id === n.foodId); if (f) { if (patch.foodId) n.unit = C.foodUnits(f).includes(n.unit) ? n.unit : C.defaultUnit(f); n.name = f.name; n.grams = C.unitGrams(f, n.qty, n.unit); Object.assign(n, C.nutrientsFor(f, n.grams)); } return n; }));
    const saveParsed = () => {
      const ok = parsed.filter((r) => r.foodId);
      addEntries(ok.map((r) => ({ ...base(), id: C.uid('food'), name: r.name, foodId: r.foodId, qty: r.qty, unit: r.unit, grams: r.grams, ...Object.fromEntries(C.NUTRIENTS.map((k) => [k, r[k]])), source: 'Library estimate (text entry)', verified: false })), `Added ${ok.length} items`);
      setParsed(null); setText('');
    };
    const results = useMemo(() => { const t = q.trim().toLowerCase(); if (!t) return foods.slice(0, 0); return foods.filter((f) => [f.name, ...(f.aliases || []), f.cat].join(' ').toLowerCase().includes(t)).slice(0, 12); }, [q, s.foods, s.recipes]);
    const recentMeals = useMemo(() => {
      const out = []; Object.keys(s.days).sort().reverse().forEach((d) => { if (d === date) return; FT.MEALS.forEach(([k, l]) => { const it = s.days[d].food.filter((f) => f.meal === k); if (it.length) out.push({ d, k, l, it }); }); });
      return out.slice(0, 8);
    }, [s.days, date]);
    const fromTemplate = (tpl) => {
      const rows = tpl.entries ? tpl.entries.map((e) => ({ ...e })) : C.templateItems(tpl, foods);
      addEntries(rows.map((r) => ({ ...r, ...base(), id: C.uid('food'), meal: tpl.entries ? meal : (tpl.meal || meal), source: r.source || 'Library estimate (template)', verified: !!r.verified })), `Added “${tpl.name}”`);
    };
    const copyDay = (d, mealKey) => {
      const src = C.getDay(s, d).food.filter((f) => !mealKey || f.meal === mealKey);
      if (!src.length) return toast('Nothing logged there');
      addEntries(src.map((f) => ({ ...f, id: C.uid('food'), date, createdAt: new Date().toISOString() })), `Copied ${src.length} items from ${C.short(d)}`);
    };

    return html`<${UI.Panel} title="Add food" cls="adder">
      <div class="row wrap">
        <${UI.Field} label="Meal"><${UI.Sel} id="add-meal" value=${meal} onChange=${setMeal} options=${FT.MEALS} /></${UI.Field}>
        <${UI.Field} label="Time"><input id="add-time" type="time" value=${time} onChange=${(e) => setTime(e.target.value)} /></${UI.Field}>
      </div>
      <${UI.Tabs} value=${tab} onChange=${setTab} items=${[['text', 'Describe'], ['search', 'Search'], ['manual', 'Manual'], ['fav', 'Favourites'], ['copy', 'Reuse / copy']]} />
      ${tab === 'text' && html`<div>
        <textarea id="nl-input" rows="3" placeholder="e.g. 250 ml milk, 4 spoons muesli, 4 almonds, 1 banana, 2 eggs, 1 spoon honey" value=${text} onInput=${(e) => setText(e.target.value)}></textarea>
        <div class="row"><button type="button" class="btn pri" disabled=${!text.trim()} onClick=${doParse}>Parse</button><span class="fine">Local rule-based parser matched against your food library. “Spoon” is read as a level tablespoon. Check each line before saving.</span></div>
        ${parsed && html`<div class="scroll"><table class="tbl parsed"><thead><tr><th>You wrote</th><th>Matched food</th><th>Qty</th><th>Unit</th><th class="n">g</th><th class="n">kcal</th><th class="n">P</th><th></th></tr></thead><tbody>
          ${parsed.map((r, i) => { const f = foods.find((x) => x.id === r.foodId); return html`<tr key=${i} class=${r.foodId ? '' : 'miss'}>
            <td>${r.raw}${r.assumed && html`<small class="warnt"> assumed qty/unit</small>`}</td>
            <td><select value=${r.foodId || ''} onChange=${(e) => updParsed(i, { foodId: e.target.value || null })}><option value="">— no match —</option>${foods.map((x) => html`<option key=${x.id} value=${x.id}>${x.name}</option>`)}</select></td>
            <td><input class="qty" type="number" step="any" value=${r.qty} onInput=${(e) => updParsed(i, { qty: C.num(e.target.value) })} /></td>
            <td><select value=${r.unit} onChange=${(e) => updParsed(i, { unit: e.target.value })}>${(f ? C.foodUnits(f) : FT.UNITS).map((u) => html`<option key=${u}>${u}</option>`)}</select></td>
            <td class="n">${C.fmt(r.grams)}</td><td class="n">${C.fmt(r.kcal)}</td><td class="n">${C.fmt(r.p, 1)}</td>
            <td><button type="button" class="ib" aria-label="Remove line" onClick=${() => setParsed((p) => p.filter((_, j) => j !== i))}><${Icon} n="x" s=${16} /></button></td></tr>`; })}
          </tbody><tfoot><tr><td colspan="5">Total of matched lines</td><td class="n">${C.fmt(C.sum(parsed.map((r) => r.kcal || 0)))}</td><td class="n">${C.fmt(C.sum(parsed.map((r) => r.p || 0)), 1)}</td><td></td></tr></tfoot></table></div>
          ${parsed.some((r) => !r.foodId) && html`<p class="warnt">Unmatched lines are skipped. Pick a food, or add it to the Food Library first.</p>`}
          <div class="row"><button type="button" class="btn pri" disabled=${!parsed.some((r) => r.foodId)} onClick=${saveParsed}>Save ${parsed.filter((r) => r.foodId).length} items to ${FT.MEAL_LABEL[meal]}</button><button type="button" class="btn" onClick=${() => setParsed(null)}>Discard</button></div>`}
      </div>`}
      ${tab === 'search' && html`<div>
        <div class="search"><${Icon} n="search" s=${18} /><input id="food-search" type="search" placeholder="Search foods, e.g. idli, paneer, whey" value=${q} onInput=${(e) => { setQ(e.target.value); setPick(null); }} /></div>
        ${pick ? (() => { const f = foods.find((x) => x.id === pick.id); const e = FT.entryFromFood(f, pick.qty, pick.unit, {}); return html`<div class="pick">
          <b>${f.name}</b> <small class="muted">${f.state !== 'n/a' ? f.state : ''} ${f.brand ? '· ' + f.brand : ''}</small>
          <div class="row wrap"><${UI.Field} label="Quantity"><${UI.Num} value=${pick.qty} onChange=${(v) => setPick({ ...pick, qty: v })} /></${UI.Field}>
          <${UI.Field} label="Unit"><${UI.Sel} value=${pick.unit} onChange=${(v) => setPick({ ...pick, unit: v })} options=${C.foodUnits(f)} /></${UI.Field}></div>
          <p class="nw">${C.fmt(e.grams)} g · <b>${C.fmt(e.kcal)} kcal</b> · P ${C.fmt(e.p, 1)} · C ${C.fmt(e.c, 1)} · F ${C.fmt(e.f, 1)} · fibre ${C.fmt(e.fib, 1)}</p>
          <div class="row"><button type="button" class="btn pri" onClick=${() => { addEntries([FT.entryFromFood(f, pick.qty, pick.unit, base())], `Added ${f.name}`); setPick(null); }}>Add</button><button type="button" class="btn" onClick=${() => setPick(null)}>Back</button></div></div>`; })()
          : html`<ul class="results">${results.map((f) => html`<li key=${f.id}><button type="button" onClick=${() => setPick({ id: f.id, qty: 1, unit: C.defaultUnit(f) })}><span>${f.name}<small class="muted"> ${f.cat}${f.state !== 'n/a' ? ' · ' + f.state : ''}</small></span><span class="nw muted">${C.fmt(f.kcal)} kcal/100 g</span></button></li>`)}
            ${q && !results.length && html`<li class="muted">No match. Use Manual, or add it in the Food Library.</li>`}</ul>`}
      </div>`}
      ${tab === 'manual' && html`<div><p class="muted">Enter any food with your own values. Unknown nutrients can stay blank.</p><button type="button" class="btn pri" onClick=${() => setEdit({ ...FT.blankEntry(date, time, meal), id: null })}>Open manual entry form</button></div>`}
      ${tab === 'fav' && html`<div>
        ${s.favourites.length === 0 && html`<p class="muted">No favourite meals yet. Use “Save as favourite” on any meal in your diary.</p>`}
        <ul class="results">${s.favourites.map((t) => html`<li key=${t.id}><button type="button" onClick=${() => fromTemplate(t)}><span><${Icon} n="star" s=${14} /> ${t.name}<small class="muted"> ${t.entries.length} items</small></span><span class="nw">${C.fmt(C.totals(t.entries).kcal)} kcal</span></button></li>`)}</ul>
        <h4>Meal templates</h4>
        <ul class="results">${s.templates.map((t) => { const tt = C.totals(C.templateItems(t, foods)); return html`<li key=${t.id}><button type="button" onClick=${() => fromTemplate(t)}><span>${t.name}<small class="muted"> ${FT.MEAL_LABEL[t.meal]}</small></span><span class="nw">${C.fmt(tt.kcal)} kcal · ${C.fmt(tt.p)} g P</span></button></li>`; })}</ul>
      </div>`}
      ${tab === 'copy' && html`<div>
        <h4>Reuse a recent meal</h4>
        ${recentMeals.length === 0 && html`<p class="muted">No other days logged yet.</p>`}
        <ul class="results">${recentMeals.map((m) => html`<li key=${m.d + m.k}><button type="button" onClick=${() => commit([date], (d) => { const day = (d.days[date] = d.days[date] || C.emptyDay()); day.food.push(...m.it.map((f) => ({ ...f, id: C.uid('food'), date, meal, time, createdAt: new Date().toISOString() }))); }, `Reused ${m.l} from ${C.short(m.d)}`)}>
          <span>${m.l} · ${C.short(m.d)}<small class="muted"> ${m.it.map((x) => x.name).slice(0, 4).join(', ')}${m.it.length > 4 ? '…' : ''}</small></span><span class="nw">${C.fmt(C.totals(m.it).kcal)} kcal</span></button></li>`)}</ul>
        <h4>Copy from another day</h4>
        <div class="row wrap"><${UI.Field} label="From date"><input type="date" value=${copyFrom} onChange=${(e) => setCopyFrom(e.target.value)} /></${UI.Field}>
          <button type="button" class="btn" onClick=${() => copyDay(copyFrom, meal)}>Copy ${FT.MEAL_LABEL[meal]}</button><button type="button" class="btn" onClick=${() => copyDay(copyFrom, null)}>Copy whole day</button></div>
      </div>`}
      ${edit && html`<${FT.FoodEditor} s=${s} entry=${edit} onClose=${() => setEdit(null)} onSave=${(e) => { const id = C.uid('food'); commit([e.date], (d) => { const day = (d.days[e.date] = d.days[e.date] || C.emptyDay()); day.food.push({ ...e, id, createdAt: new Date().toISOString() }); }, `Added ${e.name}`); setEdit(null); }} />`}
    </${UI.Panel}>`;
  };

  /* ---------- diary view ---------- */
  FT.views.food = ({ s, date, setDate, today, commit, toast, confirm }) => {
    const [edit, setEdit] = useState(null);
    const [favName, setFavName] = useState(null);
    const day = C.getDay(s, date); const tgt = C.targetFor(s, date); const t = C.totals(day.food);
    const saveEdit = (e) => commit([date, e.date], (d) => {
      const src = d.days[date]; src.food = src.food.filter((x) => x.id !== e.id);
      const dst = (d.days[e.date] = d.days[e.date] || C.emptyDay()); dst.food.push(e);
    }, 'Entry updated');
    const del = (e) => commit([date], (d) => { d.days[date].food = d.days[date].food.filter((x) => x.id !== e.id); }, `Deleted ${e.name}`, true);
    const dup = (e) => commit([date], (d) => { d.days[date].food.push({ ...e, id: C.uid('food'), createdAt: new Date().toISOString() }); }, `Duplicated ${e.name}`);
    const delMeal = async (k, items) => { if (await confirm('Delete meal?', `Remove all ${items.length} items from ${FT.MEAL_LABEL[k]} on ${C.short(date)}?`)) commit([date], (d) => { d.days[date].food = d.days[date].food.filter((x) => x.meal !== k); }, 'Meal deleted', true); };
    const saveFav = () => { const items = day.food.filter((f) => f.meal === favName.meal); commit(['lib'], (d) => { d.favourites.push({ id: C.uid('fav'), name: favName.name || FT.MEAL_LABEL[favName.meal], meal: favName.meal, entries: items.map(({ id, date: _d, createdAt, ...r }) => r) }); }, 'Saved as favourite'); setFavName(null); };
    const row = (k) => html`<div class="tot-row">${['kcal', 'p', 'c', 'f', 'fib', 'sat', 'sug', 'addSug', 'na'].map((n) => html`<div key=${n}><small>${C.NUT_LABEL[n]}</small><b>${C.fmt(k[n], n === 'kcal' || n === 'na' ? 0 : 1)}</b>${k.unknown?.[n] ? html`<small class="warnt">${k.unknown[n]} unknown</small>` : null}</div>`)}</div>`;

    return html`<div class="view">
      <${UI.DateBar} date=${date} setDate=${setDate} today=${today} />
      <div class="grid-food">
        <div>
          <${UI.Panel} title="Day totals">
            <div class="macro-line">
              <${UI.Meter} label="Calories" value=${t.kcal} max=${tgt.kcal} unit="kcal" color="var(--kcal)" />
              <${UI.Meter} label="Protein" value=${t.p} max=${tgt.p} color="var(--pro)" />
              <${UI.Meter} label="Carbs" value=${t.c} max=${tgt.c} color="var(--carb)" />
              <${UI.Meter} label="Fat" value=${t.f} max=${tgt.f} color="var(--fat)" />
            </div>
            ${row(t)}
          </${UI.Panel}>
          ${day.food.length === 0 && html`<${UI.Empty} icon="food" title="Nothing logged on this day" text="Describe what you ate, search the library, or copy a meal from another day." />`}
          ${FT.MEALS.map(([k, l]) => { const items = day.food.filter((f) => f.meal === k).sort((a, b) => (a.time || '').localeCompare(b.time || '')); if (!items.length) return null; const mt = C.totals(items);
            return html`<${UI.Panel} key=${k} title=${html`${l} <small class="muted nw">${items[0].time || ''}</small>`} right=${html`
                <span class="nw"><b>${C.fmt(mt.kcal)}</b> kcal · P ${C.fmt(mt.p)} · C ${C.fmt(mt.c)} · F ${C.fmt(mt.f)}</span>
                <button type="button" class="ib" title="Save as favourite" aria-label="Save as favourite" onClick=${() => setFavName({ meal: k, name: `${l} ${C.short(date)}` })}><${Icon} n="star" s=${18} /></button>
                <button type="button" class="ib" title="Delete meal" aria-label="Delete meal" onClick=${() => delMeal(k, items)}><${Icon} n="trash" s=${18} /></button>`}>
              <div class="scroll"><table class="tbl stack food-tbl"><thead><tr><th>Food</th><th>Amount</th><th class="n">kcal</th><th class="n">P</th><th class="n">C</th><th class="n">F</th><th class="n">Fibre</th><th></th></tr></thead>
              <tbody>${items.map((e) => html`<tr key=${e.id}>
                <td><b>${e.name}</b>${!e.verified && html`<small class="muted"> est.</small>`}${e.notes && html`<small class="muted note">${e.notes}</small>`}</td>
                <td class="nw">${C.fmt(e.qty, 2)} ${e.unitLabel || e.unit}${e.grams != null && e.unit !== 'g' && e.unit !== 'ml' ? html`<small class="muted"> (${C.fmt(e.grams)} g)</small>` : ''}</td>
                <td class="n">${C.fmt(e.kcal)}</td><td class="n">${C.fmt(e.p, 1)}</td><td class="n">${C.fmt(e.c, 1)}</td><td class="n">${C.fmt(e.f, 1)}</td><td class="n">${C.fmt(e.fib, 1)}</td>
                <td class="acts"><button type="button" class="ib" aria-label="Edit" onClick=${() => setEdit(e)}><${Icon} n="edit" s=${16} /></button><button type="button" class="ib" aria-label="Duplicate" onClick=${() => dup(e)}><${Icon} n="copy" s=${16} /></button><button type="button" class="ib" aria-label="Delete" onClick=${() => del(e)}><${Icon} n="trash" s=${16} /></button></td></tr>`)}</tbody></table></div>
              <p class="fine">Macro energy ${C.fmt(C.macroKcal(mt))} kcal vs listed ${C.fmt(mt.kcal)} kcal: small gaps come from estimation and rounding.</p>
            </${UI.Panel}>`; })}
        </div>
        <${FT.FoodAdder} s=${s} date=${date} commit=${commit} toast=${toast} />
      </div>
      <datalist id="food-names">${s.foods.map((f) => html`<option key=${f.id} value=${f.name} />`)}</datalist>
      ${edit && html`<${FT.FoodEditor} s=${s} entry=${edit} onClose=${() => setEdit(null)} onSave=${(e) => { saveEdit(e); setEdit(null); }} />`}
      <${UI.Modal} open=${!!favName} title="Save meal as favourite" onClose=${() => setFavName(null)} foot=${html`<button type="button" class="btn" onClick=${() => setFavName(null)}>Cancel</button><button type="button" class="btn pri" onClick=${saveFav}>Save</button>`}>
        <${UI.Field} label="Name" wide=${true}><${UI.Txt} value=${favName?.name} onChange=${(v) => setFavName({ ...favName, name: v })} /></${UI.Field}>
      </${UI.Modal}>
    </div>`;
  };
})();
