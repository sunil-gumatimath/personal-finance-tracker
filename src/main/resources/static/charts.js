const SVG_NS = "http://www.w3.org/2000/svg";
const barResizeObservers = new WeakMap();

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v !== undefined && v !== null) el.setAttribute(k, String(v));
  });
  return el;
}

function attachChartTooltip(box) {
  let tip = box.querySelector(".chart-tooltip");
  if (!tip) {
    tip = document.createElement("div");
    tip.className = "chart-tooltip";
    tip.hidden = true;
    box.appendChild(tip);
  }

  const show = (clientX, clientY, lines) => {
    tip.innerHTML = "";
    lines.forEach((line, idx) => {
      const row = document.createElement("div");
      if (idx === 0) row.style.fontWeight = "600";
      row.textContent = line;
      tip.appendChild(row);
    });
    const rect = box.getBoundingClientRect();
    const x = Math.max(64, Math.min(rect.width - 64, clientX - rect.left));
    const y = Math.max(40, clientY - rect.top);
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
    tip.hidden = false;
  };

  const hide = () => {
    tip.hidden = true;
  };

  return { show, hide };
}

function niceTicks(minVal, maxVal, targetCount = 4) {
  const rawRange = Math.max(1, maxVal - minVal);
  const roughStep = rawRange / targetCount;
  const mag = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const norm = roughStep / mag;
  const niceNorm = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  const step = niceNorm * mag;
  const lo = minVal < 0 ? Math.floor(minVal / step) * step : 0;
  const hi = Math.max(step, Math.ceil(maxVal / step) * step);
  const ticks = [];
  for (let v = lo; v <= hi + step * 0.001; v += step) {
    ticks.push(Math.round(v * 100) / 100);
  }
  return { lo, hi, ticks };
}

function drawBarCombo(box, data) {
  const { labels, income, expense, net } = data;
  box.innerHTML = "";

  const legend = document.createElement("div");
  legend.className = "chart-legend";
  const legendEntries = [
    ["Income", "var(--income)"],
    ["Expense", "var(--expense)"]
  ];
  if (Array.isArray(net)) legendEntries.push(["Net", "var(--accent)"]);

  legendEntries.forEach(([label, color]) => {
    const item = document.createElement("span");
    item.className = "chart-legend-item";
    const dot = document.createElement("span");
    dot.className = "chart-legend-dot";
    dot.style.background = color;
    const text = document.createElement("span");
    text.textContent = label;
    item.append(dot, text);
    legend.appendChild(item);
  });

  const W = Math.max(300, Math.round(box.clientWidth) || 560);
  const H = 240;
  const pad = { top: 14, right: 14, bottom: 28, left: 54 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const allVals = [...income, ...expense, ...(Array.isArray(net) ? net : []), 0];
  const { lo, hi, ticks } = niceTicks(Math.min(...allVals), Math.max(...allVals), 4);
  const span = Math.max(1, hi - lo);
  const yOf = (v) => pad.top + ((hi - v) / span) * plotH;
  const yZero = yOf(0);

  const svg = svgEl("svg", {
    class: "svg-chart svg-bar-chart",
    viewBox: `0 0 ${W} ${H}`,
    preserveAspectRatio: "xMidYMid meet"
  });

  ticks.forEach((t) => {
    const y = yOf(t);
    svg.appendChild(svgEl("line", {
      x1: pad.left,
      y1: y,
      x2: W - pad.right,
      y2: y,
      class: t === 0 ? "zero-line" : "grid-line"
    }));
    const lbl = svgEl("text", {
      x: pad.left - 8,
      y: y + 4,
      "text-anchor": "end",
      class: "axis-label"
    });
    lbl.textContent = isAmountsMasked() ? "••••" : shortMoney(t);
    svg.appendChild(lbl);
  });

  const n = Math.max(1, labels.length);
  const slotW = plotW / n;
  const barW = Math.min(26, Math.max(6, slotW * 0.28));
  const gap = Math.min(6, slotW * 0.08);
  const maxLabels = Math.max(3, Math.floor(plotW / 68));
  const step = Math.max(1, Math.ceil(n / maxLabels));
  const netPoints = [];

  box.append(legend, svg);
  const tip = attachChartTooltip(box);

  labels.forEach((label, i) => {
    const cx = pad.left + slotW * (i + 0.5);
    const incVal = Number(income[i]) || 0;
    const expVal = Number(expense[i]) || 0;

    if (incVal > 0) {
      const y = yOf(incVal);
      svg.appendChild(svgEl("rect", {
        x: cx - barW - gap / 2,
        y,
        width: barW,
        height: Math.max(2, yZero - y),
        rx: 4,
        fill: "var(--income)",
        class: "chart-bar"
      }));
    }

    if (expVal > 0) {
      const y = yOf(expVal);
      svg.appendChild(svgEl("rect", {
        x: cx + gap / 2,
        y,
        width: barW,
        height: Math.max(2, yZero - y),
        rx: 4,
        fill: "var(--expense)",
        class: "chart-bar"
      }));
    }

    if (Array.isArray(net)) {
      netPoints.push([cx, yOf(Number(net[i]) || 0)]);
    }

    if (i % step === 0) {
      const xl = svgEl("text", {
        x: cx,
        y: H - 8,
        "text-anchor": "middle",
        class: "axis-label"
      });
      xl.textContent = label;
      svg.appendChild(xl);
    }

    const hit = svgEl("rect", {
      x: pad.left + slotW * i,
      y: pad.top,
      width: slotW,
      height: plotH,
      fill: "transparent",
      style: "cursor: pointer;"
    });
    const showForSlot = (e) => {
      const lines = [
        label,
        `Income: ${isAmountsMasked() ? "••••" : money(incVal)}`,
        `Expense: ${isAmountsMasked() ? "••••" : money(expVal)}`
      ];
      if (Array.isArray(net)) {
        lines.push(`Net: ${isAmountsMasked() ? "••••" : money(Number(net[i]) || 0)}`);
      }
      tip.show(e.clientX, e.clientY, lines);
    };
    hit.addEventListener("mouseenter", showForSlot);
    hit.addEventListener("mousemove", showForSlot);
    hit.addEventListener("mouseleave", tip.hide);
    svg.appendChild(hit);
  });

  if (netPoints.length > 1) {
    svg.appendChild(svgEl("polyline", {
      fill: "none",
      stroke: "var(--accent)",
      "stroke-width": 2.5,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      points: netPoints.map(([x, y]) => `${x},${y}`).join(" ")
    }));
  }
  netPoints.forEach(([x, y]) => {
    svg.appendChild(svgEl("circle", {
      cx: x,
      cy: y,
      r: 3.5,
      fill: "var(--accent)",
      stroke: "var(--surface)",
      "stroke-width": 1.5,
      style: "pointer-events: none;"
    }));
  });
}

function renderBarComboChart(box, data) {
  box._barChartData = data;
  drawBarCombo(box, data);

  if (typeof ResizeObserver !== "undefined" && !barResizeObservers.has(box)) {
    let lastW = box.clientWidth;
    const ro = new ResizeObserver(() => {
      const w = box.clientWidth;
      if (!w || Math.abs(w - lastW) < 4 || box.hidden) return;
      lastW = w;
      if (box._barChartData) drawBarCombo(box, box._barChartData);
    });
    ro.observe(box);
    barResizeObservers.set(box, ro);
  }
}

function renderDoughnutChart(box, slices) {
  box.innerHTML = "";
  const total = slices.reduce((s, item) => s + (Number(item.value) || 0), 0);
  const svg = svgEl("svg", {
    class: "svg-chart svg-donut-chart",
    viewBox: "0 0 200 200"
  });

  const cx = 100;
  const cy = 100;
  const r = 68;
  const strokeWidth = 28;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  box.appendChild(svg);
  const tip = attachChartTooltip(box);

  slices.forEach((slice) => {
    const val = Number(slice.value) || 0;
    if (val <= 0 || total <= 0) return;
    const len = (val / total) * circ;
    const gap = slices.length > 1 ? Math.min(2, len * 0.25) : 0;
    const seg = svgEl("circle", {
      cx,
      cy,
      r,
      fill: "none",
      stroke: slice.color,
      "stroke-width": strokeWidth,
      "stroke-dasharray": `${Math.max(0.5, len - gap)} ${circ}`,
      "stroke-dashoffset": -offset,
      transform: `rotate(-90 ${cx} ${cy})`,
      class: "donut-seg"
    });
    const pct = Math.round((val / total) * 100);
    const onHover = (e) => {
      const text = isAmountsMasked()
        ? `${slice.label}: ••••`
        : `${slice.label}: ${money(val)} (${pct}%)`;
      tip.show(e.clientX, e.clientY, [text]);
    };
    seg.addEventListener("mouseenter", onHover);
    seg.addEventListener("mousemove", onHover);
    seg.addEventListener("mouseleave", tip.hide);
    svg.appendChild(seg);
    offset += len;
  });

  const labelEl = svgEl("text", {
    x: cx,
    y: cy - 6,
    "text-anchor": "middle",
    class: "donut-total-label"
  });
  labelEl.textContent = "Total";
  const valEl = svgEl("text", {
    x: cx,
    y: cy + 14,
    "text-anchor": "middle",
    class: "donut-total-value"
  });
  valEl.textContent = isAmountsMasked() ? "••••" : shortMoney(total);
  svg.append(labelEl, valEl);

  const legend = document.createElement("div");
  legend.className = "chart-legend";
  slices.forEach((slice) => {
    const item = document.createElement("span");
    item.className = "chart-legend-item";
    const dot = document.createElement("span");
    dot.className = "chart-legend-dot";
    dot.style.background = slice.color;
    const text = document.createElement("span");
    text.textContent = slice.label;
    item.append(dot, text);
    legend.appendChild(item);
  });
  box.appendChild(legend);
}
