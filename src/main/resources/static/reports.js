const categoryRows = document.getElementById("categoryRows");
const monthRows = document.getElementById("monthRows");
const categoryEmpty = document.getElementById("categoryEmpty");
const monthEmpty = document.getElementById("monthEmpty");
const rangeFilter = document.getElementById("rangeFilter");
const monthField = document.getElementById("monthField");
const monthFilter = document.getElementById("monthFilter");
const fromField = document.getElementById("fromField");
const fromDate = document.getElementById("fromDate");
const toField = document.getElementById("toField");
const toDate = document.getElementById("toDate");
const typeFilter = document.getElementById("typeFilter");

const repCatChartBox = document.getElementById("repCatChartBox");
const repCatChartEmpty = document.getElementById("repCatChartEmpty");
const repMonthChartBox = document.getElementById("repMonthChartBox");
const repMonthChartEmpty = document.getElementById("repMonthChartEmpty");

let reportItems = [];

function csvCell(value, allowLeadingNumber) {
  let text = String(value ?? "");
  if (!allowLeadingNumber && /^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

function toCsv(items) {
  const rows = [["Date", "Type", "Category", "Amount", "Note"]];
  items.forEach((t) => {
    rows.push([
      csvCell(t.date || "", false),
      csvCell(t.type === "INCOME" ? "Income" : "Expense", false),
      csvCell(t.category || "", false),
      csvCell(Number(t.amount ?? 0).toFixed(2), true),
      csvCell(t.note || "", false)
    ]);
  });
  return rows.map((row) => row.join(",")).join("\r\n");
}

function downloadCsv(filename, text) {
  const blob = new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function populateMonths(items) {
  const prev = monthFilter.value;
  const months = [...new Set(items.map((t) => monthKey(t.date)).filter(Boolean))].sort((a, b) => b.localeCompare(a));
  monthFilter.innerHTML = '<option value="">All months</option>';
  months.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = m;
    opt.textContent = monthLabel(m);
    monthFilter.appendChild(opt);
  });
  if (months.includes(prev)) monthFilter.value = prev;
  else if (!monthFilter.value && months.length) monthFilter.value = months[0];
}

function syncRangeInputs() {
  const mode = rangeFilter.value;
  monthField.hidden = mode !== "MONTH";
  fromField.hidden = mode !== "CUSTOM";
  toField.hidden = mode !== "CUSTOM";
}

function dateBounds() {
  const mode = rangeFilter.value;
  const nowStr = today();
  if (mode === "THIS_MONTH") {
    return { month: nowStr.slice(0, 7) };
  }
  if (mode === "LAST_30") {
    return { from: offsetDate(-29), to: nowStr };
  }
  if (mode === "LAST_90") {
    return { from: offsetDate(-89), to: nowStr };
  }
  if (mode === "THIS_YEAR") {
    return { from: `${nowStr.slice(0, 4)}-01-01`, to: nowStr };
  }
  if (mode === "MONTH") {
    return monthFilter.value ? { month: monthFilter.value } : {};
  }
  if (mode === "CUSTOM") {
    return { from: fromDate.value || "", to: toDate.value || "" };
  }
  return {};
}

function dateScopedItems() {
  const bounds = dateBounds();
  return reportItems.filter((t) => {
    if (bounds.month && monthKey(t.date) !== bounds.month) return false;
    if (bounds.from && t.date < bounds.from) return false;
    if (bounds.to && t.date > bounds.to) return false;
    return true;
  });
}

function activeItems() {
  const type = typeFilter.value;
  return dateScopedItems().filter((t) => !type || t.type === type);
}

document.getElementById("exportCsv").addEventListener("click", () => {
  const items = activeItems();
  if (!items.length) {
    showError("There is nothing to export yet");
    return;
  }
  clearError();
  const suffix = rangeFilter.value === "MONTH" && monthFilter.value
    ? monthFilter.value
    : `${rangeFilter.value.toLowerCase()}-${today()}`;
  downloadCsv(`transactions-${suffix}.csv`, toCsv(items));
});

function renderKpis(scoped) {
  let income = 0;
  let expense = 0;
  scoped.forEach((t) => {
    const amt = Number(t.amount) || 0;
    if (t.type === "INCOME") income += amt;
    else expense += amt;
  });
  const net = income - expense;
  document.getElementById("repIncome").textContent = money(income);
  document.getElementById("repExpense").textContent = money(expense);
  const netEl = document.getElementById("repNet");
  netEl.textContent = money(net);
  netEl.classList.toggle("INCOME", net > 0);
  netEl.classList.toggle("EXPENSE", net < 0);

  const srEl = document.getElementById("repSavingsRate");
  if (income > 0) {
    const rate = (net / income) * 100;
    srEl.textContent = `${rate.toFixed(1)}%`;
    srEl.className = rate >= 0 ? "INCOME" : "EXPENSE";
  } else {
    srEl.textContent = "—";
    srEl.className = "";
  }
}

function renderCategoryChart(groups) {
  const activeType = typeFilter.value || "EXPENSE";
  const scoped = groups.filter((g) => typeFilter.value ? g.type === typeFilter.value : g.type === "EXPENSE");
  const fallback = scoped.length ? scoped : groups;
  const top = fallback.slice(0, 7);
  if (fallback.length > 7) {
    const rest = fallback.slice(7).reduce((s, g) => s + g.total, 0);
    top.push({ category: "Other", type: activeType, total: rest });
  }

  const hasData = top.length > 0;
  repCatChartEmpty.hidden = hasData;
  repCatChartBox.hidden = !hasData;
  if (!hasData) {
    repCatChartBox.innerHTML = "";
    return;
  }

  const slices = top.map((g) => ({
    label: g.category,
    value: g.total,
    color: categoryColor(g.category, g.type)
  }));
  renderDoughnutChart(repCatChartBox, slices);
}

function renderMonthChart(monthsMap) {
  const keys = [...monthsMap.keys()].sort((a, b) => a.localeCompare(b));
  const hasData = keys.length > 0;
  repMonthChartEmpty.hidden = hasData;
  repMonthChartBox.hidden = !hasData;
  if (!hasData) {
    repMonthChartBox.innerHTML = "";
    return;
  }

  const labels = keys.map(monthLabel);
  const income = keys.map((k) => monthsMap.get(k).income);
  const expense = keys.map((k) => monthsMap.get(k).expense);
  const net = keys.map((k) => monthsMap.get(k).income - monthsMap.get(k).expense);
  renderBarComboChart(repMonthChartBox, { labels, income, expense, net });
}

function renderCategories(items) {
  const totals = { INCOME: 0, EXPENSE: 0 };
  const groups = new Map();

  items.forEach((t) => {
    const amount = Number(t.amount) || 0;
    const rawCategory = String(t.category || "").trim();
    const key = `${t.type}|${rawCategory.toLowerCase()}`;
    const group = groups.get(key) || { type: t.type, category: rawCategory, total: 0, count: 0 };
    group.total += amount;
    group.count += 1;
    groups.set(key, group);
    totals[t.type] = (totals[t.type] || 0) + amount;
  });

  const sorted = [...groups.values()].sort((a, b) => b.total - a.total);
  categoryRows.innerHTML = "";
  if (reportItems.length === 0) {
    categoryEmpty.textContent = "No transactions yet.";
    categoryEmpty.hidden = false;
  } else if (sorted.length === 0) {
    categoryEmpty.textContent = "No transactions match the selected filters.";
    categoryEmpty.hidden = false;
  } else {
    categoryEmpty.hidden = true;
  }

  const bounds = dateBounds();
  const labels = ["Category", "Type", "Entries", "Total", "Share"];
  sorted.forEach((group) => {
    const share = totals[group.type] ? (group.total / totals[group.type]) * 100 : 0;
    const tr = document.createElement("tr");
    tr.className = "clickable-row";
    tr.title = `View ${group.category} transactions`;
    [group.category, group.type === "INCOME" ? "Income" : "Expense", String(group.count), money(group.total)]
      .forEach((value, i) => {
        const td = document.createElement("td");
        td.dataset.label = labels[i];
        if (i === 0) {
          td.appendChild(categoryBadge(group.category, group.type));
        } else {
          td.textContent = value;
        }
        if (i === 1) td.className = group.type;
        if (i === 2) td.className = "num";
        if (i === 3) td.className = "num money";
        tr.appendChild(td);
      });

    const shareCell = document.createElement("td");
    shareCell.className = "share-cell";
    shareCell.dataset.label = labels[4];
    const track = document.createElement("div");
    track.className = `share ${group.type === "INCOME" ? "income" : "expense"}`;
    const fill = document.createElement("span");
    fill.style.width = `${share}%`;
    track.appendChild(fill);
    shareCell.append(track, document.createTextNode(` ${share.toFixed(0)}%`));
    tr.appendChild(shareCell);

    tr.addEventListener("click", () => {
      const params = new URLSearchParams({
        category: group.category,
        type: group.type
      });
      if (bounds.month) params.set("month", bounds.month);
      window.location.href = `transactions.html?${params.toString()}`;
    });

    categoryRows.appendChild(tr);
  });

  renderCategoryChart(sorted);
}

function renderMonths(items) {
  const months = new Map();
  items.forEach((t) => {
    const key = monthKey(t.date);
    if (!key) return;
    const entry = months.get(key) || { income: 0, expense: 0 };
    const amount = Number(t.amount) || 0;
    if (t.type === "INCOME") entry.income += amount;
    else entry.expense += amount;
    months.set(key, entry);
  });

  const keys = [...months.keys()].sort((a, b) => b.localeCompare(a));
  monthRows.innerHTML = "";
  monthEmpty.hidden = keys.length > 0;

  const labels = ["Month", "Income", "Expense", "Net"];
  keys.forEach((key) => {
    const { income, expense } = months.get(key);
    const net = income - expense;
    const tr = document.createElement("tr");
    tr.className = "clickable-row";
    tr.title = `View ${monthLabel(key)} transactions`;
    [monthLabel(key), money(income), money(expense), money(net)].forEach((value, i) => {
      const td = document.createElement("td");
      td.dataset.label = labels[i];
      td.textContent = value;
      if (i === 1) td.className = "num money INCOME";
      if (i === 2) td.className = "num money EXPENSE";
      if (i === 3) td.className = `num money ${net >= 0 ? "INCOME" : "EXPENSE"}`;
      tr.appendChild(td);
    });
    tr.addEventListener("click", () => {
      window.location.href = `transactions.html?month=${encodeURIComponent(key)}`;
    });
    monthRows.appendChild(tr);
  });

  renderMonthChart(months);
}

function render() {
  syncRangeInputs();
  const scoped = dateScopedItems();
  renderKpis(scoped);
  renderCategories(activeItems());
  renderMonths(scoped);
}

[rangeFilter, monthFilter, fromDate, toDate, typeFilter].forEach((el) => el.addEventListener("change", () => {
  clearError();
  render();
}));

document.addEventListener("privacychange", render);

async function refreshData() {
  const items = await fetchTransactions();
  if (!items) return;
  reportItems = items;
  populateMonths(items);
  render();
}

window.addEventListener("transactions:changed", refreshData);

async function start() {
  const [ok, items] = await Promise.all([initPage(), fetchTransactions(), fetchCategories()]);
  if (!ok) return;
  if (!items) return;
  reportItems = items;
  populateMonths(items);
  render();
}

start();
