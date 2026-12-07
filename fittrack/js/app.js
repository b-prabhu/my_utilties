/* FitTrack — application root: state, persistence, navigation, quick actions. */
(() => {
  const FT = window.FT; const { html, calc: C, ui: UI } = FT; const { Icon } = UI;
  const { useState, useEffect, useRef, useCallback } = React;

  const NAV = [
    ['dashboard', 'Dashboard', 'home'], ['food', 'Food diary', 'food'], ['exercise', 'Exercise', 'dumbbell'],
    ['body', 'Body measurements', 'ruler'], ['progress', 'Progress', 'chart'], ['planner', 'Meal planner', 'plan'],
    ['library', 'Food library', 'book'], ['wellness', 'Recovery & wellness', 'moon'], ['calendar', 'Calendar', 'cal'],
    ['profile', 'Profile & settings', 'user'], ['data', 'Data management', 'data']
  ];
  const MOBILE = ['dashboard', 'food', 'exercise', 'progress'];
  const VIEW_OF = { profile: 'settings' };
  const hashView = () => { const h = (location.hash || '').slice(1); return NAV.some((n) => n[0] === h) ? h : 'dashboard'; };

  const App = () => {
    const [s, setS] = useState(null);
    const [mode, setMode] = useState('memory'); const [msg, setMsg] = useState('Loading…');
    const [view, setView] = useState(hashView());
    const [date, setDate] = useState(null);
    const [more, setMore] = useState(false);
    const [quick, setQuick] = useState(null);
    const [toast, toastNode] = UI.useToast();
    const [confirm, confirmNode] = UI.useConfirm();
    const store = useRef(null); const sRef = useRef(null);

    useEffect(() => {
      store.current = FT.createStore((m, t) => { setMode(m); setMsg(t); });
      store.current.load().then((st) => { if (!st) return; sRef.current = st; setS(st); setDate(C.todayISO(st.profile.timeZone)); });
      const onHash = () => setView(hashView()); window.addEventListener('hashchange', onHash);
      return () => window.removeEventListener('hashchange', onHash);
    }, []);
    useEffect(() => {
      const t = s?.settings?.theme; const r = document.documentElement;
      r.style.colorScheme = t === 'light' || t === 'dark' ? t : '';
      if (t === 'light' || t === 'dark') r.setAttribute('data-ft-theme', t); else r.removeAttribute('data-ft-theme');
    }, [s?.settings?.theme]);

    // commit(keys, mutator, message?, undoable?) — keys: 'meta' | 'lib' | ISO date
    const commit = useCallback((keys, mutator, message, undoable) => {
      const prev = sRef.current; const next = structuredClone(prev);
      mutator(next);
      const ks = [...new Set(keys)];
      for (const k of ks) if (/^\d{4}-/.test(k) && next.days[k]) { const d = next.days[k]; if (!d.food.length && !d.exercise.length && !d.water.length && !d.sleep && !d.wellness && !d.measures.length && !(d.plan || []).length) delete next.days[k]; }
      sRef.current = next; setS(next); store.current.save(next, ks);
      if (message) toast(message, undoable ? () => { sRef.current = prev; setS(prev); store.current.save(prev, ks); } : null);
    }, []);
    const replaceAll = useCallback((next) => { sRef.current = next; setS(next); store.current.replaceAll(next); }, []);
    const go = (v) => { setView(v); setMore(false); try { history.replaceState(null, '', '#' + v); } catch (e) { location.hash = v; } window.scrollTo(0, 0); };

    if (!s || !date) return html`<div class="boot"><div class="brand"><${Icon} n="shuttle" s=${28} /> FitTrack</div><p>${msg}</p></div>`;
    const today = C.todayISO(s.profile.timeZone);
    const V = FT.views[VIEW_OF[view] || view] || FT.views.dashboard;
    const props = { s, date, setDate, today, go, commit, replaceAll, toast, confirm, storeMode: mode, storeMsg: msg, openQuick: setQuick };
    const qTime = C.nowTime(s.profile.timeZone);

    return html`<div class="app">
      <aside class="side" aria-label="Sections">
        <div class="brand"><${Icon} n="shuttle" s=${24} /><div><b>FitTrack</b><small>Fitness & body recomposition</small></div></div>
        <nav>${NAV.map(([k, l, i]) => html`<button type="button" key=${k} class=${view === k ? 'on' : ''} aria-current=${view === k ? 'page' : undefined} onClick=${() => go(k)}><${Icon} n=${i} s=${18} />${l}</button>`)}</nav>
        <div class=${'save ' + mode}><i></i>${mode === 'cloud' ? msg : mode === 'local' ? 'Browser only' : 'Not saved'}</div>
      </aside>
      <main class="main">
        <header class="top"><div class="brand sm"><${Icon} n="shuttle" s=${20} /><b>FitTrack</b></div><span class="grow"></span>
          <button type="button" class=${'save-pill ' + mode} onClick=${() => go('data')} title=${msg}><i></i>${mode === 'cloud' ? (msg === 'Saving…' ? 'Saving…' : 'Saved') : mode === 'local' ? 'Browser only' : 'Not saved'}</button></header>
        ${mode !== 'cloud' && html`<div class="banner"><${Icon} n="alert" s=${18} /><span>${msg}</span><button type="button" class="btn sm" onClick=${() => go('data')}>Backup</button></div>`}
        <${V} ...${props} />
        <footer class="foot">FitTrack is a personal tracking tool. Nutrition, calorie and body-fat figures are estimates, not medical advice.</footer>
      </main>
      <nav class="bottom" aria-label="Sections">
        ${MOBILE.map((k) => { const n = NAV.find((x) => x[0] === k); return html`<button type="button" key=${k} class=${view === k ? 'on' : ''} onClick=${() => go(k)}><${Icon} n=${n[2]} s=${22} /><span>${k === 'dashboard' ? 'Home' : k === 'food' ? 'Food' : k === 'exercise' ? 'Exercise' : 'Progress'}</span></button>`; })}
        <button type="button" class=${!MOBILE.includes(view) ? 'on' : ''} onClick=${() => setMore(true)}><${Icon} n="more" s=${22} /><span>More</span></button>
      </nav>
      ${more && html`<div class="scrim" onClick=${(e) => e.target === e.currentTarget && setMore(false)}><div class="sheet" role="dialog" aria-label="More sections">
        ${NAV.filter((n) => !MOBILE.includes(n[0])).map(([k, l, i]) => html`<button type="button" key=${k} class=${view === k ? 'on' : ''} onClick=${() => go(k)}><${Icon} n=${i} s=${20} />${l}</button>`)}
      </div></div>`}
      ${quick === 'food' && html`<${UI.Modal} open=${true} title=${`Log food · ${C.short(date)}`} onClose=${() => setQuick(null)} wide=${true}><${FT.FoodAdder} s=${s} date=${date} commit=${commit} toast=${toast} /></${UI.Modal}>`}
      ${quick === 'exercise' && html`<${FT.ExerciseEditor} s=${s} ex=${FT.newExercise(date, { start: qTime, end: C.addMin(qTime, 60), duration: 60 })} onClose=${() => setQuick(null)} onSave=${(e) => { const x = { ...e, id: C.uid('ex') }; commit([x.date], (d) => { (d.days[x.date] = d.days[x.date] || C.emptyDay()).exercise.push(x); }, 'Session logged'); setQuick(null); }} />`}
      ${(quick === 'weight' || quick === 'measure') && html`<${FT.MeasureEditor} s=${s} m=${FT.blankMeasure(date, qTime)} weightOnly=${quick === 'weight'} onClose=${() => setQuick(null)} onSave=${(e) => { FT.saveMeasure(commit, null)(e); setQuick(null); }} />`}
      ${quick === 'sleep' && html`<${FT.SleepEditor} s=${s} date=${date} commit=${commit} onClose=${() => setQuick(null)} />`}
      ${quick === 'water' && html`<${UI.Modal} open=${true} title=${`Add water · ${C.short(date)}`} onClose=${() => setQuick(null)}>
        <p>${C.fmt(C.daySummary(s, date).water, 2)} L of ${C.fmt(C.waterTarget(s, date), 1)} L logged.</p><${FT.WaterAdder} s=${s} date=${date} commit=${commit} /></${UI.Modal}>`}
      ${toastNode}${confirmNode}
    </div>`;
  };

  ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
})();
