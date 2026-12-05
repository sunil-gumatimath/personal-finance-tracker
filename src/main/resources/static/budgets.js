const monthInput = document.getElementById("month");
const prevMonthBtn = document.getElementById("prevMonth");
const nextMonthBtn = document.getElementById("nextMonth");
const copyPrevBtn = document.getElementById("copyPrevMonth");
const form = document.getElementById("budgetForm");
const formHeading = document.getElementById("formHeading");
const rows = document.getElementById("rows");
const idInput = document.getElementById("budgetId");
const categoryInput = document.getElementById("category");
const saveBtn = document.getElementById("save");
const cancelBtn = document.getElementById("cancel");
const empty = document.getElementById("empty");
const unbudgetedPanel = document.getElementById("unbudgetedPanel");
const unbudgetedList = document.getElementById("unbudgetedList");

let transactions = [];
let customCategories = [];
let currentBudgets = [];

function activeMonth() {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthInput.value)) {
    monthInput.value = today().slice(0, 7);
  }
  return monthInput.value;
}

function shiftMonth(ym, delta) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

activeMonth();

function getBudgetCategoryOptions() {
  const saved = customCategories
    .filter((c) => c.type === "EXPENSE" && c.name)
    .map((c) => c.name);
  const defaults = saved.length ? [] : DEFAULT_CATEGORIES.EXPENSE;
  const fromTx = transactions
    .filter((t) => t.type === "EXPENSE" && t.category)
    .map((t) => t.category);
  const fromBudgets = currentBudgets.map((b) => b.category).filter(Boolean);
  return [...new Set([...saved, ...defaults, ...fromTx, ...fromBudgets])];
}

const syncPickerDot = attachCategoryPicker(
  categoryInput,
  getBudgetCategoryOptions,
  () => "EXPENSE"
);

function spentIn(month, category) {
  const target = String(category || "").trim().toLowerCase();
  return transactions
    .filter(
      (t) =>
        t.type === "EXPENSE" &&
        monthKey(t.date) === month &&
        String(t.category || "").trim().toLowerCase() === target
    )
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
}

function resetForm() {
  form.reset();
  idInput.value = "";
  if (formHeading) formHeading.textContent = "Set a budget";
  saveBtn.textContent = "Save";
  cancelBtn.hidden = true;
  rows.querySelectorAll("tr.editing").forEach((tr) => tr.classList.remove("editing"));
  syncPickerDot();
}

function renderUnbudgeted(month, budgets) {
  const budgetedSet = new Set(
    budgets.map((b) => String(b.category || "").trim().toLowerCase())
  );
  const totals = new Map();
  transactions.forEach((t) => {
    if (t.type !== "EXPENSE" || monthKey(t.date) !== month) return;
    const raw = String(t.category || "").trim();
    if (!raw) return;
    const key = raw.toLowerCase();
    if (budgetedSet.has(key)) return;
    const entry = totals.get(key) || { category: raw, total: 0 };
    entry.total += Number(t.amount) || 0;
    totals.set(key, entry);
  });

  const list = [...totals.values()].sort((a, b) => b.total - a.total);
  unbudgetedList.innerHTML = "";
  unbudgetedPanel.hidden = list.length === 0;

  list.forEach((item) => {
    const chip = document.createElement("div");
    chip.className = "unbudgeted-chip";
    chip.appendChild(categoryBadge(item.category, "EXPENSE"));

    const amt = document.createElement("strong");
    amt.className = "money";
    amt.textContent = money(item.total);
    chip.appendChild(amt);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-secondary";
    btn.textContent = "Set limit";
    btn.addEventListener("click", () => {
      resetForm();
      categoryInput.value = item.category;
      syncPickerDot();
      const limitEl = document.getElementById("limit");
      limitEl.value = Math.ceil(item.total);
      form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      limitEl.focus();
      limitEl.select();
    });
    chip.appendChild(btn);
    unbudgetedList.appendChild(chip);
  });
}

function render(budgets) {
  rows.innerHTML = "";
  empty.hidden = budgets.length > 0;
  let budgeted = 0;
  let spent = 0;

  const enriched = budgets.map((budget) => {
    const limit = Number(budget.limitAmount) || 0;
    const used = spentIn(budget.month, budget.category);
    const remaining = limit - used;
    const percent = limit > 0 ? (used / limit) * 100 : 0;
    return { budget, limit, used, remaining, percent };
  }).sort((a, b) => b.percent - a.percent);

  const labels = ["Category", "Limit", "Spent", "Remaining", "Progress"];
  enriched.forEach(({ budget, limit, used, remaining, percent }) => {
    budgeted += limit;
    spent += used;

    const tr = document.createElement("tr");
    if (String(budget.id) === idInput.value) tr.classList.add("editing");
    [budget.category, money(limit), money(used), money(remaining)].forEach((value, i) => {
      const td = document.createElement("td");
      td.dataset.label = labels[i];
      if (i === 0) {
        td.appendChild(categoryBadge(budget.category, "EXPENSE"));
      } else {
        td.textContent = value;
      }
      if (i === 1 || i === 2) td.className = "num money";
      if (i === 3) td.className = `num money ${remaining > 0 ? "INCOME" : remaining < 0 ? "EXPENSE" : ""}`.trim();
      tr.appendChild(td);
    });

    const progressCell = document.createElement("td");
    progressCell.className = "share-cell";
    progressCell.dataset.label = labels[4];
    const track = document.createElement("div");
    const statusClass = percent > 100 ? "over" : percent >= 80 ? "warn" : "budget";
    track.className = `share ${statusClass}`;
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(Math.round(percent)));
    track.setAttribute("aria-label", `${budget.category} budget used`);
    const fill = document.createElement("span");
    fill.style.width = `${Math.min(percent, 100)}%`;
    track.appendChild(fill);
    progressCell.append(track, document.createTextNode(` ${Math.round(percent)}%`));
    if (percent > 100) {
      const pill = document.createElement("span");
      pill.className = "pill due";
      pill.textContent = "Over";
      progressCell.appendChild(pill);
    } else if (percent >= 80) {
      const pill = document.createElement("span");
      pill.className = "pill warn";
      pill.textContent = "Near limit";
      progressCell.appendChild(pill);
    }
    tr.appendChild(progressCell);

    const actions = document.createElement("td");
    actions.className = "actions";
    [["Edit", "edit"], ["Delete", "del"]].forEach(([label, kind]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.dataset[kind] = budget.id;
      button.setAttribute("aria-label", `${label} ${budget.category} budget`);
      if (kind === "del") button.className = "danger";
      actions.appendChild(button);
    });
    tr.appendChild(actions);
    tr.dataset.item = JSON.stringify(budget);
    rows.appendChild(tr);
  });

  document.getElementById("budgeted").textContent = money(budgeted);
  document.getElementById("spent").textContent = money(spent);
  const remainingEl = document.getElementById("remaining");
  const totalRemaining = budgeted - spent;
  remainingEl.textContent = money(totalRemaining);
  remainingEl.classList.toggle("INCOME", totalRemaining > 0);
  remainingEl.classList.toggle("EXPENSE", totalRemaining < 0);

  renderUnbudgeted(activeMonth(), budgets);
}

async function fetchBudgets(month) {
  try {
    return await request(`/api/budgets?month=${encodeURIComponent(month)}`);
  } catch (error) {
    showError(error);
    return null;
  }
}

async function load() {
  const month = activeMonth();
  const [items, budgets] = await Promise.all([fetchTransactions(), fetchBudgets(month)]);
  if (!items || !budgets) return;
  transactions = items;
  currentBudgets = budgets;
  syncPickerDot();
  render(budgets);
}

async function changeMonth(targetMonth) {
  monthInput.value = targetMonth;
  clearError();
  clearStatus();
  if (idInput.value) resetForm();
  await load();
}

prevMonthBtn.addEventListener("click", () => changeMonth(shiftMonth(activeMonth(), -1)));
nextMonthBtn.addEventListener("click", () => changeMonth(shiftMonth(activeMonth(), 1)));

copyPrevBtn.addEventListener("click", () => {
  clearError();
  clearStatus();
  const targetMonth = activeMonth();
  const prevMonth = shiftMonth(targetMonth, -1);

  withBusy(copyPrevBtn, async () => {
    try {
      const [prevBudgets, existingBudgets] = await Promise.all([
        request(`/api/budgets?month=${encodeURIComponent(prevMonth)}`),
        request(`/api/budgets?month=${encodeURIComponent(targetMonth)}`)
      ]);
      if (!prevBudgets || !prevBudgets.length) {
        showError(`No budgets found for ${monthLabel(prevMonth)}.`);
        return;
      }
      const existingCats = new Set(
        (existingBudgets || []).map((b) => String(b.category || "").trim().toLowerCase())
      );
      const toCreate = prevBudgets.filter(
        (b) => !existingCats.has(String(b.category || "").trim().toLowerCase())
      );
      if (!toCreate.length) {
        showStatus(`All budgets from ${monthLabel(prevMonth)} already exist here.`);
        return;
      }
      await Promise.all(
        toCreate.map((b) =>
          request("/api/budgets", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              month: targetMonth,
              category: b.category,
              limitAmount: b.limitAmount
            })
          })
        )
      );
      await load();
      showStatus(`Copied ${toCreate.length} budget${toCreate.length === 1 ? "" : "s"} from ${monthLabel(prevMonth)}.`);
    } catch (error) {
      showError(error);
    }
  });
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  clearError();
  clearStatus();
  const id = idInput.value;
  const month = activeMonth();
  withBusy(saveBtn, async () => {
    try {
      await request(id ? `/api/budgets/${id}` : "/api/budgets", {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          category: categoryInput.value.trim(),
          limitAmount: document.getElementById("limit").value
        })
      });
      resetForm();
      await load();
      showStatus(id ? "Budget updated." : "Budget saved.");
    } catch (error) {
      showError(error);
    }
  });
});

cancelBtn.addEventListener("click", () => {
  clearError();
  clearStatus();
  resetForm();
});

monthInput.addEventListener("change", () => changeMonth(activeMonth()));

rows.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;

  const editId = button.dataset.edit;
  const delId = button.dataset.del;
  clearError();
  clearStatus();

  if (editId) {
    const row = button.closest("tr");
    const budget = JSON.parse(row.dataset.item);
    rows.querySelectorAll("tr.editing").forEach((tr) => tr.classList.remove("editing"));
    row.classList.add("editing");
    idInput.value = budget.id;
    categoryInput.value = budget.category;
    syncPickerDot();
    document.getElementById("limit").value = budget.limitAmount;
    if (formHeading) formHeading.textContent = "Edit budget";
    saveBtn.textContent = "Update";
    cancelBtn.hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
    categoryInput.focus();
  }

  if (delId) {
    const budget = JSON.parse(button.closest("tr").dataset.item);
    armDeleteButton(button, `${budget.category} budget`, async () => {
      button.disabled = true;
      try {
        await request(`/api/budgets/${delId}`, { method: "DELETE" });
        if (idInput.value === delId) resetForm();
        await load();
        showStatus("Budget deleted.");
      } catch (error) {
        button.disabled = false;
        showError(error);
      }
    });
  }
});

window.addEventListener("transactions:changed", load);

async function start() {
  const month = activeMonth();
  const [ok, items, budgets, savedCategories] = await Promise.all([
    initPage(),
    fetchTransactions(),
    fetchBudgets(month),
    fetchCategories()
  ]);
  if (!ok) return;
  customCategories = savedCategories;
  if (items && budgets) {
    transactions = items;
    currentBudgets = budgets;
    syncPickerDot();
    render(budgets);
  }
}

start();
