/* FitTrack — reusable UI components (React + htm, no build step). */
(() => {
  const FT = (window.FT = window.FT || {});
  const { useState, useEffect, useRef, useMemo } = React;
  const html = (FT.html = htm.bind(React.createElement));
  const C = FT.calc;
  const UI = (FT.ui = {});

  /* ---------- icons (inline SVG, Lucide-style strokes) ---------- */
  const P = {
    home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
    food: 'M4 3v8a3 3 0 0 0 6 0V3M7 3v18M17 21V3c-2.5 1.5-3.5 4-3.5 7.5S15 15 17 15',
    dumbbell: 'M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12',
    ruler: 'M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    plan: 'M8 3v3M16 3v3M3 8h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 13h3M8 17h6',
    book: 'M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4zM18 20V8M8 8h6',
    moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
    cal: 'M3 8h18M8 3v4M16 3v4M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
    data: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
    plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', left: 'M15 18l-6-6 6-6', right: 'M9 18l6-6-6-6',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1', check: 'M5 12l5 5 9-10', x: 'M6 6l12 12M18 6 6 18',
    drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z', scale: 'M5 4h14l2 16H3zM9 9a3 3 0 0 1 6 0M12 9l1.5-2',
    more: 'M5 12h.01M12 12h.01M19 12h.01', star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z',
    bolt: 'M13 2 4 14h7l-1 8 9-12h-7z', heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
    shuttle: 'M12 21a3 3 0 0 0 3-3l3-14-6 4-6-4 3 14a3 3 0 0 0 3 3zM12 8v7M9 13.5h6', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
    info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 11v6M12 7h.01', alert: 'M12 3 2 20h20zM12 10v4M12 17h.01', up: 'M7 14l5-5 5 5', down: 'M7 10l5 5 5-5'
  };
  UI.Icon = ({ n, s = 20 }) => html`<svg class="ic" width=${s} height=${s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${P[n] || ''} /></svg>`;
  const Icon = UI.Icon;

  /* ---------- rings, meters, stats ---------- */
  UI.Ring = ({ value, max, color, size = 132, stroke = 12, children, over }) => {
    const r = (size - stroke) / 2; const c = 2 * Math.PI * r;
    const pct = max ? C.clamp((value || 0) / max, 0, 1) : 0;
    const ov = max && value > max;
    return html`<div class="ring" style=${{ width: size + 'px', height: size + 'px' }}>
      <svg width=${size} height=${size} viewBox=${`0 0 ${size} ${size}`}>
        <circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" stroke="var(--track)" stroke-width=${stroke} />
        <circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" stroke=${ov ? (over || 'var(--warn)') : color} stroke-width=${stroke} stroke-linecap="round"
          stroke-dasharray=${`${c * pct} ${c}`} transform=${`rotate(-90 ${size / 2} ${size / 2})`} class="ring-arc" />
      </svg><div class="ring-in">${children}</div></div>`;
  };
  UI.Meter = ({ label, value, max, unit = 'g', color, note, d = 0, range }) => {
    const pct = max ? C.clamp(((value || 0) / max) * 100, 0, 100) : 0;
    const left = max != null && value != null ? max - value : null;
    return html`<div class="meter">
      <div class="meter-top"><span class="meter-l"><i class="dot" style=${{ background: color }}></i>${label}</span>
        <span class="nw"><b>${C.fmt(value, d)}</b> / ${range || C.fmt(max, d)} ${unit}</span></div>
      <div class="bar"><span style=${{ width: pct + '%', background: value > max * 1.05 ? 'var(--warn)' : color }}></span></div>
      <div class="meter-sub">${note ?? (left == null ? '' : left >= 0 ? `${C.fmt(left, d)} ${unit} remaining` : `${C.fmt(-left, d)} ${unit} over`)}</div>
    </div>`;
  };
  UI.Stat = ({ label, value, unit, sub, trend, tone, onClick, icon }) => html`
    <${onClick ? 'button' : 'div'} class=${'stat' + (onClick ? ' click' : '')} onClick=${onClick} type=${onClick ? 'button' : undefined}>
      <div class="stat-l">${icon && html`<${Icon} n=${icon} s=${16} />`}${label}</div>
      <div class="stat-v">${value}${unit && html`<small> ${unit}</small>`}</div>
      ${sub && html`<div class=${'stat-s ' + (tone || '')}>${trend && html`<${Icon} n=${trend} s=${14} />`}${sub}</div>`}
    </${onClick ? 'button' : 'div'}>`;

  /* ---------- layout bits ---------- */
  UI.Panel = ({ title, right, children, cls = '', id }) => html`<section class=${'panel ' + cls} id=${id}>
    ${(title || right) && html`<header class="panel-h"><h3>${title}</h3><div class="row">${right}</div></header>`}${children}</section>`;
  UI.Fold = ({ title, children, open = false, right }) => html`<details class="fold" open=${open}><summary><span>${title}</span>${right}</summary><div class="fold-b">${children}</div></details>`;
  UI.Empty = ({ icon = 'info', title, text, action }) => html`<div class="empty"><${Icon} n=${icon} s=${28} /><b>${title}</b>${text && html`<p>${text}</p>`}${action}</div>`;
  UI.Badge = ({ tone = '', children }) => html`<span class=${'badge ' + tone}>${children}</span>`;
  UI.Tabs = ({ value, onChange, items }) => html`<div class="tabs" role="tablist">${items.map(([k, l]) => html`<button type="button" role="tab" aria-selected=${value === k} class=${value === k ? 'on' : ''} onClick=${() => onChange(k)} key=${k}>${l}</button>`)}</div>`;

  /* ---------- form fields ---------- */
  UI.Field = ({ label, children, hint, wide }) => html`<label class=${'fld' + (wide ? ' wide' : '')}><span>${label}</span>${children}${hint && html`<small>${hint}</small>`}</label>`;
  UI.Num = ({ value, onChange, step = 'any', min, max, placeholder, id }) => html`<input id=${id} type="number" inputmode="decimal" step=${step} min=${min} max=${max} placeholder=${placeholder ?? ''} value=${value ?? ''} onInput=${(e) => onChange(C.num(e.target.value))} />`;
  UI.Txt = ({ value, onChange, placeholder, id, type = 'text', list }) => html`<input id=${id} type=${type} list=${list} placeholder=${placeholder ?? ''} value=${value ?? ''} onInput=${(e) => onChange(e.target.value)} />`;
  UI.Sel = ({ value, onChange, options, id }) => html`<select id=${id} value=${value ?? ''} onChange=${(e) => onChange(e.target.value)}>${options.map((o) => (Array.isArray(o) ? html`<option value=${o[0]} key=${o[0]}>${o[1]}</option>` : html`<option value=${o} key=${o}>${o}</option>`))}</select>`;
  UI.Scale = ({ value, onChange, lo = 'Low', hi = 'High' }) => html`<div class="scale">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => html`<button type="button" key=${n} class=${value === n ? 'on' : ''} onClick=${() => onChange(value === n ? null : n)} aria-label=${`${n} of 10`}>${n}</button>`)}<div class="scale-ends"><span>${lo}</span><span>${hi}</span></div></div>`;

  /* ---------- modal & confirm ---------- */
  UI.Modal = ({ open, title, onClose, children, foot, wide }) => {
    useEffect(() => { if (!open) return; const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [open]);
    if (!open) return null;
    return html`<div class="scrim" onClick=${(e) => e.target === e.currentTarget && onClose()}>
      <div class=${'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label=${title}>
        <header class="modal-h"><h3>${title}</h3><button type="button" class="ib" onClick=${onClose} aria-label="Close"><${Icon} n="x" /></button></header>
        <div class="modal-b">${children}</div>${foot && html`<footer class="modal-f">${foot}</footer>`}
      </div></div>`;
  };
  UI.useConfirm = () => {
    const [q, setQ] = useState(null);
    const ask = (title, text, danger = true, okLabel = 'Confirm') => new Promise((res) => setQ({ title, text, danger, okLabel, res }));
    const close = (v) => { q?.res(v); setQ(null); };
    const node = html`<${UI.Modal} open=${!!q} title=${q?.title || ''} onClose=${() => close(false)}
      foot=${html`<button type="button" class="btn" onClick=${() => close(false)}>Cancel</button><button type="button" class=${'btn ' + (q?.danger ? 'danger' : 'pri')} onClick=${() => close(true)}>${q?.okLabel}</button>`}><p>${q?.text}</p></${UI.Modal}>`;
    return [ask, node];
  };

  /* ---------- charts (SVG drawn at real pixel size) ---------- */
  const useSize = () => {
    const ref = useRef(null); const [w, setW] = useState(600);
    useEffect(() => { if (!ref.current) return; const ro = new ResizeObserver((e) => setW(Math.max(260, Math.floor(e[0].contentRect.width)))); ro.observe(ref.current); return () => ro.disconnect(); }, []);
    return [ref, w];
  };
  const niceTicks = (lo, hi, n = 4) => {
    if (lo === hi) { lo -= 1; hi += 1; }
    const span = hi - lo; const step0 = span / n; const mag = 10 ** Math.floor(Math.log10(step0));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) || mag * 10;
    const a = Math.floor(lo / step) * step; const out = []; for (let v = a; v <= hi + step * 0.001; v += step) out.push(C.r(v, 4));
    if (out[out.length - 1] < hi) out.push(C.r(out[out.length - 1] + step, 4));
    return out;
  };
  /* Chart props:
     x: array of ISO dates (category axis)
     series: [{ name, color, values: [number|null], type: 'bar'|'line'|'dots', stack?: true, dash? }]
     target: [number|null] per x, drawn as a stepped line
     unit, d (decimals), height, zero (include zero) */
  UI.Chart = ({ x, series, target, unit = '', d = 0, height = 240, zero = true, note }) => {
    const [ref, W] = useSize();
    const H = height; const m = { l: 44, r: 14, t: 14, b: 28 };
    const vals = []; series.forEach((s) => s.values.forEach((v) => v != null && vals.push(v)));
    const stacked = series.filter((s) => s.stack);
    if (stacked.length) x.forEach((_, i) => vals.push(C.sum(stacked.map((s) => s.values[i] || 0))));
    const has = vals.length > 0;
    (target || []).forEach((v) => v != null && vals.push(v));
    let lo = has ? Math.min(...vals) : 0; let hi = has ? Math.max(...vals) : 1;
    if (zero) lo = Math.min(0, lo); else { const pad = (hi - lo) * 0.15 || Math.abs(hi) * 0.02 || 1; lo -= pad; hi += pad; }
    const ticks = niceTicks(lo, hi); lo = ticks[0]; hi = ticks[ticks.length - 1];
    const iw = W - m.l - m.r; const ih = H - m.t - m.b; const n = Math.max(1, x.length);
    const bw = iw / n; const X = (i) => m.l + bw * (i + 0.5); const Y = (v) => m.t + ih - ((v - lo) / (hi - lo || 1)) * ih;
    const [tip, setTip] = useState(null);
    const every = Math.ceil(n / Math.max(2, Math.floor(iw / (W < 520 ? 64 : 56))));
    const bars = series.filter((s) => s.type === 'bar' && !s.stack); const nb = bars.length;
    const paths = []; series.filter((s) => s.type === 'line').forEach((s, si) => {
      let seg = []; const segs = [];
      s.values.forEach((v, i) => { if (v == null) { if (seg.length) segs.push(seg); seg = []; } else seg.push([X(i), Y(v)]); });
      if (seg.length) segs.push(seg);
      segs.forEach((g, gi) => paths.push(html`<path key=${`l${si}-${gi}`} d=${'M' + g.map((p) => p.join(',')).join('L')} fill="none" stroke=${s.color} stroke-width=${s.width || 2.5} stroke-dasharray=${s.dash || ''} stroke-linejoin="round" />`));
    });
    return html`<div class="chart" ref=${ref}>
      ${!has ? html`<div class="chart-empty" style=${{ height: H + 'px' }}>No recorded data in this range</div>` : html`
      <svg width=${W} height=${H} role="img" onMouseLeave=${() => setTip(null)}>
        ${ticks.map((t) => html`<g key=${'t' + t}><line x1=${m.l} x2=${W - m.r} y1=${Y(t)} y2=${Y(t)} class="grid" /><text x=${m.l - 6} y=${Y(t) + 4} text-anchor="end" class="ax">${C.fmt(t, Math.abs(hi - lo) < 5 ? 1 : 0)}</text></g>`)}
        ${x.map((iso, i) => i % every === 0 && html`<text key=${'x' + i} x=${X(i)} y=${H - 8} text-anchor="middle" class="ax">${C.short(iso)}</text>`)}
        ${stacked.length > 0 && x.map((_, i) => { let acc = 0; return stacked.map((s, si) => { const v = s.values[i]; if (!v) return null; const y0 = Y(acc); acc += v; const y1 = Y(acc); return html`<rect key=${`s${i}-${si}`} x=${X(i) - bw * 0.36} width=${bw * 0.72} y=${y1} height=${Math.max(0, y0 - y1)} fill=${s.color} rx="2" />`; }); })}
        ${bars.map((s, si) => s.values.map((v, i) => v != null && html`<rect key=${`b${si}-${i}`} x=${X(i) - bw * 0.38 + (bw * 0.76 / nb) * si} width=${Math.max(1, bw * 0.76 / nb - 1)} y=${v >= 0 ? Y(v) : Y(0)} height=${Math.abs(Y(v) - Y(0))} fill=${typeof s.color === 'function' ? s.color(v, i) : s.color} rx="2" />`))}
        ${target && (() => { const pts = []; target.forEach((v, i) => v != null && pts.push(`${X(i) - bw / 2},${Y(v)} ${X(i) + bw / 2},${Y(v)}`)); return html`<polyline points=${pts.join(' ')} fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 3" opacity=".7" />`; })()}
        ${paths}
        ${series.filter((s) => s.type === 'line' || s.type === 'dots').map((s, si) => s.values.map((v, i) => v != null && (s.type === 'dots' || n <= 45) && html`<circle key=${`d${si}-${i}`} cx=${X(i)} cy=${Y(v)} r=${s.type === 'dots' ? 4.5 : 3} fill=${s.type === 'dots' ? s.color : 'var(--panel)'} stroke=${s.color} stroke-width="2" />`))}
        ${zero && lo < 0 && html`<line x1=${m.l} x2=${W - m.r} y1=${Y(0)} y2=${Y(0)} stroke="var(--ink)" opacity=".5" />`}
        ${x.map((iso, i) => html`<rect key=${'h' + i} x=${X(i) - bw / 2} width=${bw} y=${m.t} height=${ih} fill="transparent" onMouseEnter=${() => setTip(i)} onClick=${() => setTip(i)} />`)}
        ${tip != null && html`<line x1=${X(tip)} x2=${X(tip)} y1=${m.t} y2=${m.t + ih} stroke="var(--ink)" opacity=".25" />`}
      </svg>`}
      ${tip != null && has && html`<div class="tip" style=${{ left: Math.min(W - 170, Math.max(0, X(tip) - 80)) + 'px' }}>
        <b>${C.fmtDate(x[tip], { weekday: 'short', day: 'numeric', month: 'short' })}</b>
        ${series.map((s) => html`<div key=${s.name}><i class="dot" style=${{ background: typeof s.color === 'function' ? 'var(--ink)' : s.color }}></i>${s.name}: ${s.values[tip] == null ? 'not recorded' : C.fmt(s.values[tip], d) + ' ' + unit}</div>`)}
        ${target && target[tip] != null && html`<div>Target: ${C.fmt(target[tip], d)} ${unit}</div>`}
      </div>`}
      <div class="legend">${series.map((s) => html`<span key=${s.name}><i class="dot" style=${{ background: typeof s.color === 'function' ? 'var(--muted)' : s.color }}></i>${s.name}</span>`)}${target && html`<span><i class="dash"></i>Target</span>`}${note && html`<span class="muted">${note}</span>`}</div>
    </div>`;
  };

  /* ---------- toast ---------- */
  UI.useToast = () => {
    const [t, setT] = useState(null); const tm = useRef(null);
    const show = (msg, undo) => { clearTimeout(tm.current); setT({ msg, undo }); tm.current = setTimeout(() => setT(null), undo ? 6000 : 2600); };
    const node = t && html`<div class="toast" role="status">${t.msg}${t.undo && html`<button type="button" onClick=${() => { t.undo(); setT(null); }}>Undo</button>`}</div>`;
    return [show, node];
  };

  /* ---------- date bar ---------- */
  UI.DateBar = ({ date, setDate, today }) => html`<div class="datebar">
    <button type="button" class="ib" aria-label="Previous day" onClick=${() => setDate(C.addDays(date, -1))}><${Icon} n="left" /></button>
    <label class="date-pick"><span>${C.fmtDate(date)}</span><input type="date" value=${date} onChange=${(e) => e.target.value && setDate(e.target.value)} aria-label="Pick a date" /></label>
    <button type="button" class="ib" aria-label="Next day" onClick=${() => setDate(C.addDays(date, 1))}><${Icon} n="right" /></button>
    ${date !== today && html`<button type="button" class="btn sm" onClick=${() => setDate(today)}>Today</button>`}
  </div>`;

  /* ---------- copy / download helper ---------- */
  UI.saveFile = async (filename, data, show) => {
    try {
      const dl = await window.claude?.use?.('downloads');
      if (dl) { await dl.save({ filename, data }); show?.(`Saved ${filename}`); return true; }
    } catch (e) { if (e?.code === 'declined' || e?.name === 'AbortError') { show?.('Download cancelled'); return false; } }
    try { await navigator.clipboard.writeText(data); show?.(`Downloads unavailable here, so ${filename} was copied to the clipboard`); return true; }
    catch (e) { show?.('Could not download or copy. Use the text box below.'); return false; }
  };
})();
