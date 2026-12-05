const recentRows = document.getElementById("recent");
const recentEmpty = document.getElementById("recentEmpty");
const viewAllLink = document.getElementById("viewAll");
const chartBox = document.getElementById("chartBox");
const chartEmpty = document.getElementById("chartEmpty");
const catChartBox = document.getElementById("categoryChartBox");
const catChartEmpty = document.getElementById("categoryChartEmpty");
const budgetHealthList = document.getElementById("budgetHealthList");
const budgetHealthEmpty = document.getElementById("budgetHealthEmpty");
const dueBanner = document.getElementById("dueBanner");
const dueBannerText = document.getElementById("dueBannerText");
const dashLogDue = document.getElementById("dashLogDue");
const dashQuickAdd = document.getElementById("dashQuickAdd");

let cachedTransactions = [];
let cachedBudgets = [];

function lastMonths(count) {
  const keys = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

function previousMonthKey() {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function clearSkeletons() {
  document.querySelectorAll(".skeleton").forEach((el) => el.classList.remove("skeleton"));
}

function renderDelta(elId, current, previous, higherIsGood) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (!previous || previous <= 0) {
    el.hidden = true;
    return;
  }
  const pct = ((current - previous) / previous) * 100;
  const rounded = Math.round(Math.abs(pct));
  const arrow = pct > 0.5 ? "↑" : pct < -0.5 ? "↓" : "→";
  el.textContent = pct > 0.5 || pct < -0.5 ? `${arrow} ${rounded}% vs last mo` : "Same as last mo";
  el.className = "delta-badge";
  if (Math.abs(pct) > 0.5) {
    const good = higherIsGood ? pct > 0 : pct < 0;
    el.classList.add(good ? "good" : "bad");
  }
  el.hidden = false;
}

function renderRecent(items, totalCount) {
  recentRows.innerHTML = "";
  recentEmpty.hidden = items.length > 0;
  viewAllLink.hidden = totalCount === 0;
  const labels = ["Date", "Category", "Type", "Amount"];
  items.forEach((t) => {
    const tr = document.createElement("tr");
    [t.date, t.category, t.type === "INCOME" ? "Income" : "Expense", money(t.amount)].forEach((value, i) => {
      const td = document.createElement("td");
      td.dataset.label = labels[i];
      if (i === 1) {
        const wrap = document.createElement("div");
        wrap.appendChild(categoryBadge(t.category, t.type));
        if (t.note) {
          const sub = document.createElement("div");
          sub.className = "sub-note";
          sub.textContent = t.note;
          wrap.appendChild(sub);
        }
        td.appendChild(wrap);
      } else {
        td.textContent = value;
      }
      if (i === 3) td.className = `num money ${t.type}`;
      tr.appendChild(td);
    });
    recentRows.appendChild(tr);
  });
}

function renderChart(items) {
  const months = lastMonths(6);
  const totals = new Map(months.map((m) => [m, { income: 0, expense: 0 }]));

  items.forEach((t) => {
    const bucket = totals.get(monthKey(t.date));
    if (!bucket) return;
    const amount = Number(t.amount) || 0;
    if (t.type === "INCOME") bucket.income += amount;
    else bucket.expense += amount;
  });

  const labels = months.map(monthLabel);
  const income = months.map((m) => totals.get(m).income);
  const expense = months.map((m) => totals.get(m).expense);
  const hasData = income.some((value) => value > 0) || expense.some((value) => value > 0);

  chartEmpty.hidden = hasData;
  chartBox.hidden = !hasData;

  if (!hasData) {
    chartBox.innerHTML = "";
    return;
  }

  renderBarComboChart(chartBox, { labels, income, expense });
}

function renderCategoryChart(items) {
  const thisMonth = today().slice(0, 7);
  const byCat = new Map();

  items.forEach((t) => {
    if (t.type !== "EXPENSE" || monthKey(t.date) !== thisMonth) return;
    const cat = String(t.category || "Other").trim() || "Other";
    byCat.set(cat, (byCat.get(cat) || 0) + (Number(t.amount) || 0));
  });

  const sorted = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 6);
  if (sorted.length > 6) {
    const rest = sorted.slice(6).reduce((s, [, v]) => s + v, 0);
    top.push(["Other", rest]);
  }

  const hasData = top.length > 0;
  catChartEmpty.hidden = hasData;
  catChartBox.hidden = !hasData;

  if (!hasData) {
    catChartBox.innerHTML = "";
    return;
  }

  const slices = top.map(([label, value]) => ({
    label,
    value,
    color: categoryColor(label, "EXPENSE")
  }));
  renderDoughnutChart(catChartBox, slices);
}

function renderBudgetHealth(budgets, items) {
  budgetHealthList.innerHTML = "";
  if (!budgets || !budgets.length) {
    budgetHealthEmpty.hidden = false;
    return;
  }
  budgetHealthEmpty.hidden = true;

  const thisMonth = today().slice(0, 7);
  const spentByCat = new Map();
  items.forEach((t) => {
    if (t.type !== "EXPENSE" || monthKey(t.date) !== thisMonth) return;
    const key = String(t.category || "").trim().toLowerCase();
    spentByCat.set(key, (spentByCat.get(key) || 0) + (Number(t.amount) || 0));
  });

  const enriched = budgets
    .map((b) => {
      const limit = Number(b.limitAmount) || 0;
      const spent = spentByCat.get(String(b.category || "").trim().toLowerCase()) || 0;
      const pct = limit > 0 ? (spent / limit) * 100 : 0;
      return { ...b, limit, spent, pct };
    })
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 4);

  enriched.forEach((b) => {
    const card = document.createElement("div");
    card.className = "budget-mini-item";

    const top = document.createElement("div");
    top.className = "budget-mini-top";
    top.appendChild(categoryBadge(b.category, "EXPENSE"));

    const pctText = document.createElement("strong");
    const rounded = Math.round(b.pct);
    pctText.textContent = `${rounded}%`;
    if (b.pct > 100) pctText.className = "EXPENSE";
    else if (b.pct >= 80) pctText.style.color = "var(--warning)";
    top.appendChild(pctText);

    const track = document.createElement("div");
    track.className = `share ${b.pct > 100 ? "over" : b.pct >= 80 ? "warn" : "budget"}`;
    const fill = document.createElement("span");
    fill.style.width = `${Math.min(b.pct, 100)}%`;
    track.appendChild(fill);

    const meta = document.createElement("div");
    meta.className = "budget-mini-meta";
    const spentSpan = document.createElement("span");
    spentSpan.innerHTML = `<span class="money">${money(b.spent)}</span> spent`;
    const limitSpan = document.createElement("span");
    limitSpan.innerHTML = `of <span class="money">${money(b.limit)}</span>`;
    meta.append(spentSpan, limitSpan);

    card.append(top, track, meta);
    budgetHealthList.appendChild(card);
  });
}

function renderDueBanner(schedules) {
  const current = today();
  const due = (schedules || []).filter((s) => s.active && s.nextDate && s.nextDate <= current);
  refreshNavDueBadge(schedules);
  if (!due.length) {
    dueBanner.hidden = true;
    return;
  }
  dueBannerText.textContent = `${due.length} recurring schedule${due.length === 1 ? " is" : "s are"} due today.`;
  dueBanner.hidden = false;
}

document.addEventListener("privacychange", () => {
  renderChart(cachedTransactions);
  renderCategoryChart(cachedTransactions);
});

function setBalanceEl(id, amount) {
  const el = document.getElementById(id);
  el.textContent = money(amount);
  el.classList.toggle("INCOME", amount > 0);
  el.classList.toggle("EXPENSE", amount < 0);
}

function renderDashboard(items, budgets) {
  if (!items) return;
  clearSkeletons();

  const thisMonth = today().slice(0, 7);
  const lastMonth = previousMonthKey();
  let income = 0;
  let expense = 0;
  let monthIncome = 0;
  let monthExpense = 0;
  let prevIncome = 0;
  let prevExpense = 0;

  items.forEach((t) => {
    const amount = Number(t.amount) || 0;
    const mk = monthKey(t.date);
    const inMonth = mk === thisMonth;
    const inPrev = mk === lastMonth;
    if (t.type === "INCOME") {
      income += amount;
      if (inMonth) monthIncome += amount;
      if (inPrev) prevIncome += amount;
    } else {
      expense += amount;
      if (inMonth) monthExpense += amount;
      if (inPrev) prevExpense += amount;
    }
  });

  document.getElementById("income").textContent = money(income);
  document.getElementById("expense").textContent = money(expense);
  setBalanceEl("balance", income - expense);
  document.getElementById("count").textContent = items.length;
  document.getElementById("monthIncome").textContent = money(monthIncome);
  document.getElementById("monthExpense").textContent = money(monthExpense);
  setBalanceEl("monthBalance", monthIncome - monthExpense);

  renderDelta("monthIncomeDelta", monthIncome, prevIncome, true);
  renderDelta("monthExpenseDelta", monthExpense, prevExpense, false);

  const savingsEl = document.getElementById("monthSavingsRate");
  if (monthIncome > 0) {
    const rate = ((monthIncome - monthExpense) / monthIncome) * 100;
    savingsEl.textContent = `${rate.toFixed(1)}%`;
    savingsEl.className = rate >= 0 ? "INCOME" : "EXPENSE";
  } else {
    savingsEl.textContent = "—";
    savingsEl.className = "";
  }

  renderRecent(items.slice(0, 5), items.length);
  renderChart(items);
  renderCategoryChart(items);
  renderBudgetHealth(budgets, items);
}

async function refreshData() {
  const thisMonth = today().slice(0, 7);
  const [items, budgets, schedules] = await Promise.all([
    fetchTransactions(),
    request(`/api/budgets?month=${encodeURIComponent(thisMonth)}`).catch(() => []),
    request("/api/recurring").catch(() => [])
  ]);
  if (!items) return;
  cachedTransactions = items;
  cachedBudgets = budgets || [];
  renderDashboard(cachedTransactions, cachedBudgets);
  renderDueBanner(schedules || []);
}

if (dashQuickAdd) {
  dashQuickAdd.addEventListener("click", openQuickAddModal);
}

if (dashLogDue) {
  dashLogDue.addEventListener("click", () => {
    clearError();
    withBusy(dashLogDue, async () => {
      try {
        const result = await request("/api/recurring/process-due", { method: "POST" });
        const count = result?.logged ?? 0;
        showToast(`Logged ${count} due transaction${count === 1 ? "" : "s"}.`);
        await refreshData();
      } catch (error) {
        showError(error);
      }
    });
  });
}

window.addEventListener("transactions:changed", refreshData);

async function start() {
  const thisMonth = today().slice(0, 7);
  const [ok, items, , budgets, schedules] = await Promise.all([
    initPage(),
    fetchTransactions(),
    fetchCategories(),
    request(`/api/budgets?month=${encodeURIComponent(thisMonth)}`).catch(() => []),
    request("/api/recurring").catch(() => [])
  ]);
  if (!ok) return;
  cachedTransactions = items || [];
  cachedBudgets = budgets || [];
  renderDashboard(cachedTransactions, cachedBudgets);
  renderDueBanner(schedules || []);
}

start();
