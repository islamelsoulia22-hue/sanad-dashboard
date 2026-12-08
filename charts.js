/* رسوم بيانية لسند: SVG للأعمدة الرأسية، وDOM للأعمدة الأفقية.
 * مفيش أي مكتبة خارجية، وكله بيشتغل على شاشة الموبايل.
 * أول نقطة على اليمين (زي اتجاه القراءة العربي). */

function esc(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* 1200 -> "1,200" بفواصل الآلاف */
export function plain(n) {
  return (Number(n) || 0).toLocaleString("en-US", { maximumFractionDigits: 0 });
}

/* 1200 -> "1.2ك" ، 3400000 -> "3.4م" */
export function compact(n) {
  const v = Number(n) || 0;
  const a = Math.abs(v);
  const f = (x, d) => {
    const s = x.toFixed(d);
    return s.endsWith(".0") ? s.slice(0, -2) : s;
  };
  if (a >= 1e6) return f(v / 1e6, 1) + "م";
  if (a >= 1e4) return f(v / 1e3, 0) + "ك";
  if (a >= 1e3) return f(v / 1e3, 1) + "ك";
  if (a > 0 && a < 1) return f(v, 2);
  return f(v, a % 1 ? 1 : 0);
}

/* ---------- أعمدة رأسية: مبيعات باليوم أو بالساعة ---------- */
export function barChartSvg(points, opts = {}) {
  const pts = (points || []).map((p) => ({ label: String(p.label == null ? "" : p.label), value: Number(p.value) || 0 }));
  const W = 320;
  const H = opts.height || 138;
  const L = 12;
  const R = 12;
  const T = 18;
  const B = 26;
  const plotW = W - L - R;
  const baseY = H - B;
  const n = pts.length;
  const total = pts.reduce((a, p) => a + p.value, 0);
  const max = pts.reduce((a, p) => Math.max(a, p.value), 0);
  const scaleMax = max > 0 ? max : 1;
  const slot = n ? plotW / n : plotW;
  const barW = n === 1 ? Math.min(52, slot * 0.5) : Math.max(5, Math.min(22, slot * 0.6));
  const cx = (i) => L + plotW - (i + 0.5) * slot;
  const hOf = (v) => (v > 0 ? Math.max(3, (v / scaleMax) * (baseY - T)) : 2);

  const grid = [0, 0.5, 1]
    .map((f) => {
      const y = (T + (1 - f) * (baseY - T)).toFixed(1);
      return `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" class="ch-grid${f === 0 ? " base" : ""}"/>`;
    })
    .join("");

  const bars = pts
    .map((p, i) => {
      const h = hOf(p.value);
      const x = cx(i) - barW / 2;
      const y = baseY - h;
      const cls = p.value > 0 ? "ch-bar" : "ch-bar zero";
      return `<rect class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(3, barW / 2).toFixed(1)}"/>`;
    })
    .join("");

  const showAllValues = n > 0 && n <= 8 && total > 0;
  const values = pts
    .map((p, i) => {
      if (p.value <= 0 || !showAllValues) return "";
      const y = baseY - hOf(p.value) - 4;
      const lbl = p.value >= 10000 ? compact(p.value) : plain(p.value);
      return `<text x="${cx(i).toFixed(1)}" y="${Math.max(T - 4, y).toFixed(1)}" class="ch-val">${esc(lbl)}</text>`;
    })
    .join("");

  const step = n <= 12 ? 1 : Math.ceil(n / 6);
  const labels = pts
    .map((p, i) => {
      if (i % step !== 0 && i !== n - 1) return "";
      return `<text x="${cx(i).toFixed(1)}" y="${H - 8}" class="ch-x">${esc(p.label)}</text>`;
    })
    .join("");

  const scale =
    showAllValues || max <= 0
      ? ""
      : `<text x="${W - R}" y="${T - 6}" class="ch-max">${esc(plain(max))}</text>`;

  const empty =
    total === 0
      ? `<text x="${W / 2}" y="${(T + baseY) / 2}" class="ch-empty">${esc(opts.emptyText || "مفيش بيانات في الفترة دي")}</text>`
      : "";

  return `<svg viewBox="0 0 ${W} ${H}" class="ch" role="img" aria-label="${esc(opts.aria || "أعمدة")}">
      ${grid}
      ${scale}
      ${bars}
      ${values}
      ${labels}
      ${empty}
    </svg>`;
}

/* ---------- أعمدة أفقية: أصناف ومخازن ---------- */
export function hBarRows(rows, opts = {}) {
  const list = (rows || []).map((r) => ({ ...r, value: Number(r.value) || 0 }));
  const max = list.reduce((a, r) => Math.max(a, r.value), 0);
  const scale = max > 0 ? max : 1;
  return list
    .map((r) => {
      const pct = r.value > 0 ? Math.max(3, (r.value / scale) * 100) : 0;
      const tag = r.storeId ? "button" : "div";
      const attrs = r.storeId ? ` data-act="open-store" data-id="${esc(r.storeId)}"` : "";
      return `<${tag} class="hbar${r.storeId ? " tap" : ""}"${attrs}>
          <span class="hbar-top">
            <span class="hbar-name">${esc(r.name)}</span>
            <b class="hbar-val">${r.valueText != null ? r.valueText : esc(compact(r.value))}</b>
          </span>
          ${r.subHtml != null ? `<span class="hbar-sub">${r.subHtml}</span>` : r.sub ? `<span class="hbar-sub">${esc(r.sub)}</span>` : ""}
          <span class="hbar-track"><span class="hbar-fill" style="width:${pct.toFixed(1)}%"></span></span>
        </${tag}>`;
    })
    .join("");
}

/* ---------- أعمدة متراكبة: أصناف بالسالب / بصفر ---------- */
export function stackRows(rows) {
  const list = (rows || []).map((r) => {
    const parts = (r.parts || []).map((p) => ({ ...p, value: Math.max(0, Number(p.value) || 0) }));
    const total = parts.reduce((a, p) => a + p.value, 0);
    return { ...r, parts, total };
  });
  const max = list.reduce((a, r) => Math.max(a, r.total), 0) || 1;
  return list
    .map((r) => {
      const w = (r.total / max) * 100;
      const segs = r.parts
        .map((p) => {
          const share = r.total ? (p.value / r.total) * 100 : 0;
          if (!p.value) return "";
          return `<span class="seg ${esc(p.cls || "")}" style="width:${share.toFixed(1)}%"></span>`;
        })
        .join("");
      const tag = r.storeId ? "button" : "div";
      const attrs = r.storeId ? ` data-act="alerts-toggle" data-id="${esc(r.storeId)}"` : "";
      return `<${tag} class="stack-row${r.storeId ? " tap" : ""}"${attrs}>
          <span class="stack-top">
            <span class="hbar-name">${esc(r.name)}</span>
            <b class="hbar-val">${r.valueText != null ? r.valueText : esc(String(r.total))}</b>
          </span>
          <span class="hbar-track"><span class="stack-wrap" style="width:${Math.max(w, 3).toFixed(1)}%">${segs}</span></span>
        </${tag}>`;
    })
    .join("");
}
