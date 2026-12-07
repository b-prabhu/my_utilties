/* FitTrack — Food Library & Recipes */
(() => {
  const FT = window.FT; const { html, calc: C, ui: UI } = FT; const { Icon } = UI;
  const { useState } = React;
  FT.views = FT.views || {};

  const FoodForm = ({ food, onSave, onClose, onDelete }) => {
    const [f, setF] = useState({ ...food, unitsText: Object.entries(food.units || {}).map(([k, v]) => `${k}=${v}`).join(', '), aliasText: (food.aliases || []).join(', ') });
    const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
    const save = () => {
      const units = {}; f.unitsText.split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => { const [k, v] = x.split('=').map((y) => y.trim()); if (k && Number(v) > 0) units[k] = Number(v); });
      const { unitsText, aliasText, ...rest } = f;
      onSave({ ...rest, units, aliases: aliasText.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean) });
    };
    return html`<${UI.Modal} open=${true} title=${food.id ? 'Edit food' : 'New food'} onClose=${onClose} wide=${true}
      foot=${html`${onDelete && html`<button type="button" class="btn danger" onClick=${onDelete}>Delete</button>`}<span class="grow"></span><button type="button" class="btn" onClick=${onClose}>Cancel</button><button type="button" class="btn pri" disabled=${!f.name} onClick=${save}>Save</button>`}>
      <div class="form">
        <${UI.Field} label="Name" wide=${true}><${UI.Txt} value=${f.name} onChange=${set('name')} /></${UI.Field}>
        <${UI.Field} label="Category"><${UI.Txt} value=${f.cat} onChange=${set('cat')} /></${UI.Field}>
        <${UI.Field} label="Weight basis"><${UI.Sel} value=${f.state} onChange=${set('state')} options=${[['raw', 'Raw / dry weight'], ['cooked', 'Cooked weight'], ['n/a', 'Not applicable']]} /></${UI.Field}>
        <${UI.Field} label="Brand"><${UI.Txt} value=${f.brand} onChange=${set('brand')} /></${UI.Field}>
        <${UI.Field} label="Preparation"><${UI.Txt} value=${f.prep} onChange=${set('prep')} placeholder="e.g. with 1 tsp oil" /></${UI.Field}>
        <${UI.Field} label="Liquid (ml ≈ g)"><${UI.Sel} value=${f.liquid ? 'y' : 'n'} onChange=${(v) => set('liquid')(v === 'y')} options=${[['n', 'No'], ['y', 'Yes']]} /></${UI.Field}>
      </div>
      <h4>Per 100 g ${f.liquid ? '/ 100 ml' : ''} <small class="muted">blank = unknown</small></h4>
      <div class="form nut">${C.NUTRIENTS.map((k) => html`<${UI.Field} key=${k} label=${`${C.NUT_LABEL[k]} (${C.NUT_UNIT[k]})`}><${UI.Num} value=${f[k]} onChange=${set(k)} /></${UI.Field}>`)}</div>
      <div class="form">
        <${UI.Field} label="Serving sizes in grams" wide=${true} hint="Comma-separated unit=grams, e.g. piece=45, cup=200, tbsp=15, serving=150"><${UI.Txt} value=${f.unitsText} onChange=${set('unitsText')} /></${UI.Field}>
        <${UI.Field} label="Other names (for search and text entry)" wide=${true}><${UI.Txt} value=${f.aliasText} onChange=${set('aliasText')} /></${UI.Field}>
        <${UI.Field} label="Source"><${UI.Txt} value=${f.source} onChange=${set('source')} /></${UI.Field}>
        <${UI.Field} label="Values are"><${UI.Sel} value=${f.verified ? 'v' : 'e'} onChange=${(v) => set('verified')(v === 'v')} options=${[['e', 'Estimated'], ['v', 'Verified (label)']]} /></${UI.Field}>
      </div>
    </${UI.Modal}>`;
  };

  const RecipeForm = ({ s, recipe, onSave, onClose, onDelete }) => {
    const [r, setR] = useState(recipe);
    const set = (k) => (v) => setR((o) => ({ ...o, [k]: v }));
    const setIng = (i, k, v) => setR((o) => ({ ...o, ingredients: o.ingredients.map((x, j) => { if (j !== i) return x; const n = { ...x, [k]: v }; if (k === 'foodId') { const f = s.foods.find((y) => y.id === v); n.unit = f ? C.defaultUnit(f) : 'g'; } return n; }) }));
    const n = C.recipeNutrition(r, s.foods);
    return html`<${UI.Modal} open=${true} title=${recipe.name ? 'Edit recipe' : 'New recipe'} onClose=${onClose} wide=${true}
      foot=${html`${onDelete && html`<button type="button" class="btn danger" onClick=${onDelete}>Delete</button>`}<span class="grow"></span><button type="button" class="btn" onClick=${onClose}>Cancel</button><button type="button" class="btn pri" disabled=${!r.name || !r.ingredients.length} onClick=${() => onSave(r)}>Save recipe</button>`}>
      <div class="form">
        <${UI.Field} label="Recipe name" wide=${true}><${UI.Txt} value=${r.name} onChange=${set('name')} /></${UI.Field}>
        <${UI.Field} label="Servings"><${UI.Num} value=${r.servings} onChange=${set('servings')} /></${UI.Field}>
        <${UI.Field} label="Total cooked weight (g)" hint=${`Raw ingredients: ${C.fmt(n.rawWeight)} g`}><${UI.Num} value=${r.cookedWeight} onChange=${set('cookedWeight')} /></${UI.Field}>
      </div>
      <h4>Ingredients <small class="muted">(raw weights; include cooking oil)</small></h4>
      <div class="scroll"><table class="tbl"><thead><tr><th>Food</th><th>Qty</th><th>Unit</th><th class="n">kcal</th><th></th></tr></thead><tbody>
        ${r.ingredients.map((ing, i) => { const f = s.foods.find((y) => y.id === ing.foodId); const g = C.unitGrams(f, ing.qty, ing.unit); return html`<tr key=${i}>
          <td><select value=${ing.foodId} onChange=${(e) => setIng(i, 'foodId', e.target.value)}>${s.foods.map((x) => html`<option key=${x.id} value=${x.id}>${x.name}</option>`)}</select></td>
          <td><input class="qty" type="number" step="any" value=${ing.qty ?? ''} onInput=${(e) => setIng(i, 'qty', C.num(e.target.value))} /></td>
          <td><select value=${ing.unit} onChange=${(e) => setIng(i, 'unit', e.target.value)}>${C.foodUnits(f).map((u) => html`<option key=${u}>${u}</option>`)}</select></td>
          <td class="n">${C.fmt(C.nutrientsFor(f, g).kcal)}</td>
          <td><button type="button" class="ib" aria-label="Remove" onClick=${() => setR((o) => ({ ...o, ingredients: o.ingredients.filter((_, j) => j !== i) }))}><${Icon} n="x" s=${16} /></button></td></tr>`; })}
      </tbody></table></div>
      <div class="row wrap"><button type="button" class="btn sm" onClick=${() => setR((o) => ({ ...o, ingredients: [...o.ingredients, { foodId: s.foods[0].id, qty: 100, unit: 'g' }] }))}><${Icon} n="plus" s=${16} /> Ingredient</button>
        <button type="button" class="btn sm" onClick=${() => setR((o) => ({ ...o, ingredients: [...o.ingredients, { foodId: 'oil', qty: 1, unit: 'tbsp' }] }))}>+ 1 tbsp oil</button>
        <button type="button" class="btn sm" onClick=${() => setR((o) => ({ ...o, ingredients: [...o.ingredients, { foodId: 'ghee', qty: 1, unit: 'tsp' }] }))}>+ 1 tsp ghee</button></div>
      <div class="derived">
        <div><small>Whole recipe</small><b>${C.fmt(n.total.kcal)} kcal</b></div>
        <div><small>Per serving</small><b>${C.fmt(n.perServing.kcal)} kcal · ${C.fmt(n.perServing.p, 1)} g P</b></div>
        <div><small>Per 100 g cooked</small><b>${C.fmt(n.per100.kcal)} kcal</b></div>
        <div><small>Carbs / fat per serving</small><b>${C.fmt(n.perServing.c, 1)} / ${C.fmt(n.perServing.f, 1)} g</b></div>
      </div>
      <p class="fine">Saved recipes appear in search and text entry as “${r.name || 'Name'} (recipe)”, by serving or by gram of cooked food.</p>
    </${UI.Modal}>`;
  };

  FT.views.library = ({ s, commit, confirm }) => {
    const [q, setQ] = useState(''); const [cat, setCat] = useState('');
    const [edit, setEdit] = useState(null); const [recipe, setRecipe] = useState(null);
    const cats = [...new Set(s.foods.map((f) => f.cat))].sort();
    const list = s.foods.filter((f) => (!cat || f.cat === cat) && (!q || [f.name, ...(f.aliases || []), f.brand].join(' ').toLowerCase().includes(q.toLowerCase())));
    const saveFood = (f) => { commit(['lib'], (d) => { if (f.id && d.foods.some((x) => x.id === f.id)) d.foods = d.foods.map((x) => (x.id === f.id ? f : x)); else d.foods.push({ ...f, id: C.uid('food') }); }, 'Food saved'); setEdit(null); };
    const delFood = async (f) => { if (await confirm('Delete food?', `Remove “${f.name}” from the library? Diary entries already logged keep their values.`)) { commit(['lib'], (d) => { d.foods = d.foods.filter((x) => x.id !== f.id); }, 'Food deleted', true); setEdit(null); } };
    const restore = () => { const missing = FT.seedFoods().filter((f) => !s.foods.some((x) => x.id === f.id)); if (!missing.length) return; commit(['lib'], (d) => { d.foods.push(...missing); }, `Restored ${missing.length} default foods`); };
    const missingN = FT.seedFoods().filter((f) => !s.foods.some((x) => x.id === f.id)).length;
    return html`<div class="view">
      <div class="row wrap"><h2 class="vt">Food library</h2><span class="grow"></span>
        <button type="button" class="btn" onClick=${() => setRecipe({ id: null, name: '', servings: 4, cookedWeight: null, ingredients: [] })}><${Icon} n="plus" s=${16} /> Recipe</button>
        <button type="button" class="btn pri" onClick=${() => setEdit({ id: null, name: '', cat: 'Custom', state: 'n/a', kcal: null, p: null, c: null, f: null, fib: null, sat: null, sug: null, addSug: null, na: null, units: { serving: 100 }, aliases: [], brand: '', prep: '', source: 'Manual', verified: false })}><${Icon} n="plus" s=${16} /> Food</button></div>
      ${s.recipes.length > 0 && html`<${UI.Panel} title="Recipes"><ul class="results">${s.recipes.map((r) => { const n = C.recipeNutrition(r, s.foods); return html`<li key=${r.id}><button type="button" onClick=${() => setRecipe(r)}><span>${r.name}<small class="muted"> ${r.servings} servings · ${r.ingredients.length} ingredients</small></span><span class="nw">${C.fmt(n.perServing.kcal)} kcal · ${C.fmt(n.perServing.p)} g P / serving</span></button></li>`; })}</ul></${UI.Panel}>`}
      <${UI.Panel} title=${`${list.length} foods`} right=${missingN > 0 && html`<button type="button" class="btn sm" onClick=${restore}>Restore ${missingN} default foods</button>`}>
        <div class="row wrap"><div class="search grow"><${Icon} n="search" s=${18} /><input type="search" placeholder="Search name, alias or brand" value=${q} onInput=${(e) => setQ(e.target.value)} /></div>
          <${UI.Sel} value=${cat} onChange=${setCat} options=${[['', 'All categories'], ...cats.map((c) => [c, c])]} /></div>
        <div class="scroll"><table class="tbl stack lib"><thead><tr><th>Food</th><th>Basis</th><th class="n">kcal</th><th class="n">P</th><th class="n">C</th><th class="n">F</th><th class="n">Fibre</th><th>Servings</th><th></th></tr></thead><tbody>
          ${list.map((f) => html`<tr key=${f.id}><td><b>${f.name}</b>${f.brand && html`<small class="muted"> ${f.brand}</small>`}<small class="muted note">${f.cat}${f.verified ? ' · verified' : ' · estimate'}</small></td>
            <td>${f.state === 'n/a' ? 'per 100 g' : `100 g ${f.state}`}</td><td class="n">${C.fmt(f.kcal)}</td><td class="n">${C.fmt(f.p, 1)}</td><td class="n">${C.fmt(f.c, 1)}</td><td class="n">${C.fmt(f.f, 1)}</td><td class="n">${C.fmt(f.fib, 1)}</td>
            <td><small>${Object.entries(f.units || {}).map(([k, v]) => `${k} ${C.fmt(v, 1)} g`).join(' · ')}</small></td>
            <td class="acts"><button type="button" class="ib" aria-label="Edit" onClick=${() => setEdit(f)}><${Icon} n="edit" s=${16} /></button></td></tr>`)}
        </tbody></table></div>
        <p class="fine">Approximate values per 100 g compiled from common composition tables (USDA FoodData Central, Indian Food Composition Tables 2017). Home-cooked dishes vary with recipe and oil: edit values or build a recipe for accuracy.</p>
      </${UI.Panel}>
      ${edit && html`<${FoodForm} food=${edit} onClose=${() => setEdit(null)} onSave=${saveFood} onDelete=${edit.id ? () => delFood(edit) : null} />`}
      ${recipe && html`<${RecipeForm} s=${s} recipe=${recipe} onClose=${() => setRecipe(null)}
        onSave=${(r) => { commit(['lib'], (d) => { if (r.id) d.recipes = d.recipes.map((x) => (x.id === r.id ? r : x)); else d.recipes.push({ ...r, id: C.uid('rec') }); }, 'Recipe saved'); setRecipe(null); }}
        onDelete=${recipe.id ? async () => { if (await confirm('Delete recipe?', `Remove “${recipe.name}”?`)) { commit(['lib'], (d) => { d.recipes = d.recipes.filter((x) => x.id !== recipe.id); }, 'Recipe deleted', true); setRecipe(null); } } : null} />`}
    </div>`;
  };
})();
