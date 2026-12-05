const form = document.getElementById("form");
const formPanel = document.getElementById("formPanel");
const toggleFormBtn = document.getElementById("toggleFormBtn");
const closeFormBtn = document.getElementById("closeFormBtn");
const formHeading = document.getElementById("formHeading");
const rows = document.getElementById("rows");
const empty = document.getElementById("empty");
const idInput = document.getElementById("id");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const saveBtn = document.getElementById("save");
const cancelBtn = document.getElementById("cancel");

const filterType = document.getElementById("filterType");
const filterCategory = document.getElementById("filterCategory");
const filterMonth = document.getElementById("filterMonth");
const filterSearch = document.getElementById("filterSearch");
const clearFiltersBtn = document.getElementById("clearFilters");
const resultCount = document.getElementById("resultCount");
const tableFooter = document.getElementById("tableFooter");
const pageInfo = document.getElementById("pageInfo");
const showMoreBtn = document.getElementById("showMoreBtn");
const showAllBtn = document.getElementById("showAllBtn");

const PAGE_SIZE = 25;

let allTransactions = [];
let budgetCategories = [];
let customCategories = [];
let sortField = "date";
let sortDir = "desc";
let visibleLimit = PAGE_SIZE;

dateInput.max = today();
dateInput.value = today();

function getCategoryList() {
  const type = typeInput.value;
  const saved = customCategories
    .filter((c) => c.type === type && c.name)
    .map((c) => c.name);
  const defaults = saved.length ? [] : (DEFAULT_CATEGORIES[type] || []);
  const existing = allTransactions
    .filter((t) => t.type === type && t.category)
    .map((t) => t.category);
  const extra = type === "EXPENSE" ? budgetCategories : [];
  return [...new Set([...saved, ...defaults, ...existing, ...extra])];
}

const syncPickerDot = attachCategoryPicker(
  categoryInput,
  getCategoryList,
  () => typeInput.value
);

function setFormOpen(open) {
  formPanel.hidden = !open;
  toggleFormBtn.setAttribute("aria-expanded", String(open));
  toggleFormBtn.textContent = open ? "Hide form" : "+ Add transaction";
  if (open) dateInput.max = today();
}

toggleFormBtn.addEventListener("click", () => {
  const open = formPanel.hidden;
  setFormOpen(open);
  if (open) categoryInput.focus();
});

closeFormBtn.addEventListener("click", () => {
  if (idInput.value) resetForm();
  setFormOpen(false);
});

function payload() {
  return {
    type: typeInput.value,
    category: categoryInput.value.trim(),
    amount: document.getElementById("amount").value,
    date: document.getElementById("date").value,
    note: document.getElementById("note").value
  };
}

function resetForm() {
  form.reset();
  idInput.value = "";
  dateInput.max = today();
  dateInput.value = today();
  if (formHeading) formHeading.textContent = "Add transaction";
  saveBtn.textContent = "Add";
  cancelBtn.hidden = true;
  rows.querySelectorAll("tr.editing").forEach((tr) => tr.classList.remove("editing"));
  syncPickerDot();
}

function populateFilters(items) {
  const prevCat = filterCategory.value;
  const prevMonth = filterMonth.value;

  const categories = [...new Set(items.map((t) => t.category).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  filterCategory.innerHTML = '<option value="">All categories</option>';
  categories.forEach((cat) => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    filterCategory.appendChild(opt);
  });
  if (categories.includes(prevCat)) filterCategory.value = prevCat;

  const months = [...new Set(items.map((t) => monthKey(t.date)).filter(Boolean))].sort((a, b) => b.localeCompare(a));
  filterMonth.innerHTML = '<option value="">All months</option>';
  months.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = m;
    opt.textContent = monthLabel(m);
    filterMonth.appendChild(opt);
  });
  if (months.includes(prevMonth)) filterMonth.value = prevMonth;
}

function applyUrlFilters() {
  const params = new URLSearchParams(window.location.search);
  const type = params.get("type");
  const category = params.get("category");
  const month = params.get("month");
  const search = params.get("search");
  if (type && [...filterType.options].some((o) => o.value === type)) {
    filterType.value = type;
  }
  if (category && [...filterCategory.options].some((o) => o.value === category)) {
    filterCategory.value = category;
  }
  if (month && [...filterMonth.options].some((o) => o.value === month)) {
    filterMonth.value = month;
  }
  if (search) {
    filterSearch.value = search;
  }
}

function filteredItems() {
  const type = filterType.value;
  const category = filterCategory.value;
  const month = filterMonth.value;
  const search = filterSearch.value.trim().toLowerCase();

  const list = allTransactions.filter((t) => {
    if (type && t.type !== type) return false;
    if (category && t.category !== category) return false;
    if (month && monthKey(t.date) !== month) return false;
    if (search) {
      const hay = `${t.category || ""} ${t.note || ""}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const dir = sortDir === "asc" ? 1 : -1;
  list.sort((a, b) => {
    if (sortField === "amount") {
      return ((Number(a.amount) || 0) - (Number(b.amount) || 0)) * dir;
    }
    if (sortField === "category") {
      return String(a.category || "").localeCompare(String(b.category || "")) * dir;
    }
    if (sortField === "type") {
      return String(a.type || "").localeCompare(String(b.type || "")) * dir;
    }
    const cmp = String(a.date || "").localeCompare(String(b.date || "")) * dir;
    return cmp !== 0 ? cmp : ((Number(b.id) || 0) - (Number(a.id) || 0));
  });

  return list;
}

function updateSortIndicators() {
  document.querySelectorAll(".sort-btn").forEach((btn) => {
    const active = btn.dataset.sort === sortField;
    btn.classList.toggle("active", active);
    const ind = btn.querySelector(".sort-ind");
    if (ind) ind.textContent = active ? (sortDir === "asc" ? "↑" : "↓") : "";
  });
}

function render() {
  const items = filteredItems();
  const hasFilters = Boolean(filterType.value || filterCategory.value || filterMonth.value || filterSearch.value.trim());
  clearFiltersBtn.hidden = !hasFilters;
  resultCount.textContent = allTransactions.length
    ? (hasFilters ? `Showing ${items.length} of ${allTransactions.length}` : `${allTransactions.length} total`)
    : "";

  let income = 0;
  let expense = 0;
  items.forEach((t) => {
    const amount = Number(t.amount) || 0;
    if (t.type === "INCOME") income += amount;
    else expense += amount;
  });

  const pageItems = items.slice(0, visibleLimit);
  rows.innerHTML = "";

  if (allTransactions.length === 0) {
    empty.textContent = "No transactions yet. Add your first entry above.";
    empty.hidden = false;
  } else if (items.length === 0) {
    empty.textContent = "No transactions match the current filters.";
    empty.hidden = false;
  } else {
    empty.hidden = true;
  }

  const labels = ["Date", "Type", "Category", "Amount", "Note"];
  pageItems.forEach((t) => {
    const amount = Number(t.amount) || 0;
    const tr = document.createElement("tr");
    tr.className = "category-row";
    if (String(t.id) === idInput.value) tr.classList.add("editing");
    tr.style.setProperty("--row-tint", categoryTint(t.category, t.type));
    [t.date, t.type === "INCOME" ? "Income" : "Expense", t.category, money(amount), t.note || "—"].forEach((value, i) => {
      const td = document.createElement("td");
      td.dataset.label = labels[i];
      if (i === 2) {
        td.appendChild(categoryBadge(t.category, t.type));
      } else {
        td.textContent = value;
      }
      if (i === 1) td.className = t.type;
      if (i === 3) td.className = "num money";
      if (i === 4) td.className = "note-cell";
      tr.appendChild(td);
    });

    const actions = document.createElement("td");
    actions.className = "actions";
    [["Copy", "copy", "neutral"], ["Edit", "edit", ""], ["Delete", "del", "danger"]].forEach(([label, kind, cls]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.dataset[kind] = t.id;
      button.setAttribute("aria-label", `${label} ${t.category} on ${t.date}`);
      if (cls) button.className = cls;
      actions.appendChild(button);
    });
    tr.appendChild(actions);
    tr.dataset.item = JSON.stringify(t);
    rows.appendChild(tr);
  });

  const remaining = items.length - pageItems.length;
  tableFooter.hidden = items.length <= PAGE_SIZE && remaining <= 0;
  if (!tableFooter.hidden) {
    pageInfo.textContent = `Showing ${pageItems.length} of ${items.length}`;
    showMoreBtn.hidden = remaining <= 0;
    showMoreBtn.textContent = `Show ${Math.min(PAGE_SIZE, remaining)} more`;
    showAllBtn.hidden = remaining <= 0;
  }

  document.getElementById("income").textContent = money(income);
  document.getElementById("expense").textContent = money(expense);
  const balance = income - expense;
  const balanceEl = document.getElementById("balance");
  balanceEl.textContent = money(balance);
  balanceEl.classList.toggle("INCOME", balance > 0);
  balanceEl.classList.toggle("EXPENSE", balance < 0);
  updateSortIndicators();
}

async function load() {
  const items = await fetchTransactions();
  if (!items) return;
  allTransactions = items;
  populateFilters(items);
  syncPickerDot();
  render();
}

typeInput.addEventListener("change", () => {
  clearCategoryOnTypeSwitch(typeInput, categoryInput, customCategories, Boolean(idInput.value));
  syncPickerDot();
});

[filterType, filterCategory, filterMonth].forEach((el) => el.addEventListener("change", () => {
  visibleLimit = PAGE_SIZE;
  render();
}));

filterSearch.addEventListener("input", () => {
  visibleLimit = PAGE_SIZE;
  render();
});

clearFiltersBtn.addEventListener("click", () => {
  filterType.value = "";
  filterCategory.value = "";
  filterMonth.value = "";
  filterSearch.value = "";
  visibleLimit = PAGE_SIZE;
  render();
});

document.querySelectorAll(".sort-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const field = btn.dataset.sort;
    if (sortField === field) {
      sortDir = sortDir === "asc" ? "desc" : "asc";
    } else {
      sortField = field;
      sortDir = field === "date" || field === "amount" ? "desc" : "asc";
    }
    render();
  });
});

showMoreBtn.addEventListener("click", () => {
  visibleLimit += PAGE_SIZE;
  render();
});

showAllBtn.addEventListener("click", () => {
  visibleLimit = Infinity;
  render();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  clearError();
  clearStatus();
  const id = idInput.value;
  withBusy(saveBtn, async () => {
    try {
      await request(id ? `${API}/${id}` : API, {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload())
      });
      resetForm();
      await load();
      showStatus(id ? "Transaction updated." : "Transaction added.");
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

rows.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;

  const copyId = button.dataset.copy;
  const editId = button.dataset.edit;
  const delId = button.dataset.del;
  clearError();
  clearStatus();

  if (copyId) {
    const item = JSON.parse(button.closest("tr").dataset.item);
    resetForm();
    setFormOpen(true);
    typeInput.value = item.type;
    categoryInput.value = item.category;
    document.getElementById("amount").value = item.amount;
    dateInput.value = today();
    document.getElementById("note").value = item.note || "";
    syncPickerDot();
    formPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    document.getElementById("amount").focus();
  }

  if (editId) {
    const row = button.closest("tr");
    const item = JSON.parse(row.dataset.item);
    setFormOpen(true);
    rows.querySelectorAll("tr.editing").forEach((tr) => tr.classList.remove("editing"));
    row.classList.add("editing");
    idInput.value = item.id;
    typeInput.value = item.type;
    categoryInput.value = item.category;
    syncPickerDot();
    document.getElementById("amount").value = item.amount;
    dateInput.value = item.date;
    document.getElementById("note").value = item.note || "";
    if (formHeading) formHeading.textContent = "Edit transaction";
    saveBtn.textContent = "Update";
    cancelBtn.hidden = false;
    formPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    categoryInput.focus();
  }

  if (delId) {
    const item = JSON.parse(button.closest("tr").dataset.item);
    armDeleteButton(button, `${item.category} on ${item.date}`, async () => {
      button.disabled = true;
      try {
        await request(`${API}/${delId}`, { method: "DELETE" });
        if (idInput.value === delId) resetForm();
        await load();
        showStatus("Transaction deleted.");
      } catch (error) {
        button.disabled = false;
        showError(error);
      }
    });
  }
});

async function fetchBudgetCategories() {
  try {
    const budgets = await request("/api/budgets");
    return [...new Set((budgets || []).map((b) => b.category).filter(Boolean))];
  } catch (ignored) {
    return [];
  }
}

window.addEventListener("transactions:changed", load);

async function start() {
  const [ok, items, categories, savedCategories] = await Promise.all([
    initPage(),
    fetchTransactions(),
    fetchBudgetCategories(),
    fetchCategories()
  ]);
  if (!ok) return;
  budgetCategories = categories;
  customCategories = savedCategories;
  if (items) {
    allTransactions = items;
    populateFilters(items);
    applyUrlFilters();
    setFormOpen(items.length === 0);
    render();
  }
  syncPickerDot();
}

start();
