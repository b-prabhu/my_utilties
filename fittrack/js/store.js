/* FitTrack — persistence. Primary: the artifact's private per-person database
   (data/users/<id>/…; private even from the artifact owner). Fallback: this browser's
   localStorage. Last resort: memory only, with JSON export as the backup path.
   Documents: meta (profile, targets, schedule, settings), lib (foods, recipes,
   templates, favourites) and one document per day: d-YYYY-MM-DD. */
(() => {
  const FT = (window.FT = window.FT || {});
  const C = FT.calc;
  const LS_KEY = 'fittrack-v1';

  FT.seedState = () => ({
    schemaVersion: FT.SCHEMA_VERSION,
    seededAt: new Date().toISOString(),
    profile: FT.seedProfile(),
    targets: FT.seedTargets(),
    schedule: FT.seedSchedule(),
    mealSchedule: FT.seedMealSchedule(),
    settings: { theme: 'auto', exerciseKcalMode: 'net', bfMethod: 'navy' },
    reviews: {},
    foods: FT.seedFoods(),
    recipes: [],
    templates: FT.seedTemplates(),
    favourites: [],
    days: { '2026-12-07': { ...C.emptyDay(), food: FT.seedBreakfast() } }
  });

  // Split state into storage documents and back.
  FT.toDocs = (s) => {
    const docs = {
      meta: { schemaVersion: s.schemaVersion, seededAt: s.seededAt, profile: s.profile, targets: s.targets, schedule: s.schedule, mealSchedule: s.mealSchedule, settings: s.settings, reviews: s.reviews },
      lib: { foods: s.foods, recipes: s.recipes, templates: s.templates, favourites: s.favourites }
    };
    for (const [d, day] of Object.entries(s.days)) docs[`d-${d}`] = day;
    return docs;
  };
  FT.fromDocs = (docs) => {
    const seed = FT.seedState();
    const m = docs.meta || {}; const l = docs.lib || {};
    const s = {
      schemaVersion: m.schemaVersion || FT.SCHEMA_VERSION, seededAt: m.seededAt || null,
      profile: { ...seed.profile, ...(m.profile || {}) }, targets: m.targets || seed.targets, schedule: m.schedule || seed.schedule,
      mealSchedule: m.mealSchedule || seed.mealSchedule, settings: { ...seed.settings, ...(m.settings || {}) }, reviews: m.reviews || {},
      foods: l.foods || seed.foods, recipes: l.recipes || [], templates: l.templates || seed.templates, favourites: l.favourites || [], days: {}
    };
    for (const [k, v] of Object.entries(docs)) if (k.startsWith('d-')) s.days[k.slice(2)] = { ...C.emptyDay(), ...v };
    return FT.migrate(s);
  };
  FT.migrate = (s) => { s.schemaVersion = FT.SCHEMA_VERSION; return s; };
  FT.docKey = (k) => (k === 'meta' || k === 'lib' ? k : `d-${k}`);

  const lsGet = () => { try { const t = window.localStorage.getItem(LS_KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; } };
  const lsSet = (s) => { try { window.localStorage.setItem(LS_KEY, JSON.stringify(s)); return true; } catch (e) { return false; } };

  /* Store object: load(), save(state, keys), replaceAll(state). onStatus(mode, msg). */
  FT.createStore = (onStatus) => {
    let db = null; let uid = null; let mode = 'memory'; let known = new Set();
    const pending = new Map(); let timer = null; let writing = false; let latest = null;
    const status = (m, msg) => { mode = m; onStatus(m, msg); };
    const col = () => db.collection(`data/users/${uid}`);

    const flush = async () => {
      if (writing || !db || mode !== 'cloud') return;
      writing = true;
      try {
        while (pending.size) {
          const [k, body] = pending.entries().next().value; pending.delete(k);
          try {
            if (body === null) { await col().doc(k).delete(); known.delete(k); }
            else { await col().doc(k).set(JSON.parse(JSON.stringify(body))); known.add(k); }
          } catch (e) {
            if (e?.code === 'unavailable') { await new Promise((r) => setTimeout(r, 800 + Math.random() * 800)); try { body === null ? await col().doc(k).delete() : await col().doc(k).set(JSON.parse(JSON.stringify(body))); continue; } catch (e2) { /* fall through */ } }
            if (e?.code === 'quota_exceeded') { status('local', 'Cloud storage is full. Saving in this browser; export a JSON backup.'); break; }
            status('local', 'Cloud save failed. Saving in this browser only; export a JSON backup.'); break;
          }
        }
        if (mode === 'cloud' && !pending.size) status('cloud', 'Saved privately to your account');
      } finally { writing = false; }
    };

    return {
      get mode() { return mode; },
      async load() {
        const cached = lsGet();
        let resolved = false;
        const done = (s, m, msg) => { if (resolved) return null; resolved = true; status(m, msg); return s; };
        const timeout = new Promise((res) => setTimeout(() => res('timeout'), 10000));
        const attempt = (async () => {
          const api = window.claude?.use ? window.claude : null;
          if (!api) return null;
          const [d, u] = await Promise.all([api.use('db'), api.use('user')]);
          if (!d || !u) return null;
          const id = await u.id(); if (!id) return null;
          db = d; uid = id;
          const snap = await col().get();
          const docs = {}; snap.docs.forEach((x) => { if (x.exists) docs[x.id] = x.data(); });
          known = new Set(Object.keys(docs));
          return docs;
        })().catch(() => null);
        const r = await Promise.race([attempt, timeout]);
        if (r && r !== 'timeout') {
          if (!r.meta) { // first run in cloud: seed once (or carry over a local copy)
            const s = cached ? FT.migrate(cached) : FT.seedState();
            mode = 'cloud'; const docs = FT.toDocs(s); for (const [k, v] of Object.entries(docs)) pending.set(k, v);
            flush(); lsSet(s);
            return done(s, 'cloud', cached ? 'Copied this browser’s data to your private storage' : 'Initial data loaded and saved privately');
          }
          const s = FT.fromDocs(r); lsSet(s);
          return done(s, 'cloud', 'Saved privately to your account');
        }
        db = null;
        if (cached) return done(FT.migrate(cached), lsSet(cached) ? 'local' : 'memory', 'Cloud storage unavailable here. Using this browser’s copy.');
        const s = FT.seedState();
        return done(s, lsSet(s) ? 'local' : 'memory', lsSet(s) ? 'Saving in this browser only. Export JSON backups regularly.' : 'Storage unavailable: data lasts only while this page is open. Export JSON to keep it.');
      },
      save(s, keys) {
        latest = s;
        if (!lsSet(s) && mode !== 'cloud') status('memory', 'Not saved. Export JSON to keep your data.');
        if (mode === 'cloud') {
          const docs = FT.toDocs(s);
          for (const k of keys) { const dk = FT.docKey(k); pending.set(dk, docs[dk] ?? null); }
          status('cloud', 'Saving…');
          clearTimeout(timer); timer = setTimeout(flush, 600);
        }
      },
      replaceAll(s) {
        lsSet(s); latest = s;
        if (mode === 'cloud') {
          const docs = FT.toDocs(s);
          for (const k of known) if (!(k in docs)) pending.set(k, null);
          for (const [k, v] of Object.entries(docs)) pending.set(k, v);
          status('cloud', 'Saving…'); clearTimeout(timer); timer = setTimeout(flush, 100);
        }
      }
    };
  };

  /* ---------- import / export ---------- */
  FT.exportJSON = (s) => JSON.stringify({ app: 'FitTrack', schemaVersion: FT.SCHEMA_VERSION, exportedAt: new Date().toISOString(), data: s }, null, 1);

  FT.validateImport = (text) => {
    let j; try { j = JSON.parse(text); } catch (e) { return { error: 'This is not valid JSON.' }; }
    const d = j?.data || j;
    if (!d || typeof d !== 'object') return { error: 'No data object found.' };
    if (j.app && j.app !== 'FitTrack') return { error: `This file is from “${j.app}”, not FitTrack.` };
    if (j.schemaVersion && j.schemaVersion > FT.SCHEMA_VERSION) return { error: `File schema v${j.schemaVersion} is newer than this app (v${FT.SCHEMA_VERSION}).` };
    if (!d.days || typeof d.days !== 'object') return { error: 'Missing “days” records.' };
    const bad = Object.keys(d.days).filter((k) => !/^\d{4}-\d{2}-\d{2}$/.test(k));
    if (bad.length) return { error: `Invalid dates: ${bad.slice(0, 3).join(', ')}` };
    const counts = { days: 0, food: 0, exercise: 0, measures: 0, water: 0 };
    for (const day of Object.values(d.days)) { counts.days++; counts.food += day.food?.length || 0; counts.exercise += day.exercise?.length || 0; counts.measures += day.measures?.length || 0; counts.water += day.water?.length || 0; }
    return { data: d, counts, schemaVersion: j.schemaVersion || 1 };
  };

  // Merge: keeps every existing record; adds imported records whose id is new.
  FT.mergeImport = (cur, inc) => {
    const s = structuredClone(cur); const stats = { added: 0, duplicates: 0, keys: new Set() };
    for (const [d, day] of Object.entries(inc.days || {})) {
      const t = s.days[d] || C.emptyDay();
      for (const kind of ['food', 'exercise', 'water', 'measures', 'plan']) {
        for (const r of day[kind] || []) {
          if (!r || typeof r !== 'object') continue;
          if (t[kind].some((x) => x.id === r.id)) stats.duplicates++; else { t[kind].push(r); stats.added++; stats.keys.add(d); }
        }
      }
      for (const kind of ['sleep', 'wellness']) if (day[kind] && !t[kind]) { t[kind] = day[kind]; stats.added++; stats.keys.add(d); } else if (day[kind]) stats.duplicates++;
      s.days[d] = t;
    }
    for (const kind of ['foods', 'recipes', 'templates', 'favourites']) {
      for (const r of inc[kind] || []) { if (s[kind].some((x) => x.id === r.id)) stats.duplicates++; else { s[kind].push(r); stats.added++; stats.keys.add('lib'); } }
    }
    return { state: s, stats };
  };
})();
