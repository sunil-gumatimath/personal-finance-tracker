const REC_API = "/api/recurring";

const FREQUENCY_LABELS = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  YEARLY: "Yearly"
};

const MONTHLY_FACTORS = {
  DAILY: 30,
  WEEKLY: 4.3333,
  MONTHLY: 1,
  YEARLY: 1 / 12
};

const form = document.getElementById("recurringForm");
const formHeading = document.getElementById("formHeading");
const rows = document.getElementById("rows");
const empty = document.getElementById("empty");
const idInput = document.getElementById("recurringId");
const activeInput = document.getElementById("activeState");
const titleInput = document.getElementById("title");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const frequencyInput = document.getElementById("frequency");
const nextDateInput = document.getElementById("nextDate");
const saveBtn = document.getElementById("save");
const cancelBtn = document.getElementById("cancel");
const processDueBtn = document.getElementById("processDue");

const filterStatus = document.getElementById("filterStatus");
const filterType = document.getElementById("filterType");
const filterSearch = document.getElementById("filterSearch");

let allSchedules = [];
let customCategories = [];

nextDateInput.value = today();

function isDue(item) {
  return item.active && item.nextDate && item.nextDate <= today();
}

function getCategoryList() {
  const type = typeInput.value;
  const saved = customCategories
    .filter((c) => c.type === type && c.name)
    .map((c) => c.name);
  const defaults = saved.length ? [] : (DEFAULT_CATEGORIES[type] || []);
  const existing = allSchedules
    .filter((r) => r.type === type && r.category)
    .map((r) => r.category);
  return [...new Set([...saved, ...defaults, ...existing])];
}

const syncPickerDot = attachCategoryPicker(
  categoryInput,
  getCategoryList,
  () => typeInput.value
);

function syncCategoryOptions() {
  syncPickerDot();
}

function resetForm() {
  form.reset();
  idInput.value = "";
  activeInput.value = "true";
  nextDateInput.value = today();
  if (formHeading) formHeading.textContent = "Add schedule";
  saveBtn.textContent = "Add";
  cancelBtn.hidden = true;
  rows.querySelectorAll("tr.editing").forEach((tr) => tr.classList.remove("editing"));
  syncCategoryOptions();
}

function filteredItems() {
  const status = filterStatus.value;
  const type = filterType.value;
  const search = filterSearch.value.trim().toLowerCase();

  return allSchedules.filter((item) => {
    if (status === "ACTIVE" && !item.active) return false;
    if (status === "PAUSED" && item.active) return false;
    if (status === "DUE" && !isDue(item)) return false;
    if (type && item.type !== type) return false;
    if (search) {
      const hay = `${item.title || ""} ${item.category || ""} ${item.note || ""}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });
}

function renderSummary() {
  let monthlyIncome = 0;
  let monthlyExpense = 0;
  let activeCount = 0;
  let dueCount = 0;

  allSchedules.forEach((item) => {
    if (!item.active) return;
    activeCount += 1;
    if (isDue(item)) dueCount += 1;
    const factor = MONTHLY_FACTORS[item.frequency] ?? 1;
    const monthly = (Number(item.amount) || 0) * factor;
    if (item.type === "INCOME") monthlyIncome += monthly;
    else monthlyExpense += monthly;
  });

  document.getElementById("monthlyIncome").textContent = money(monthlyIncome);
  document.getElementById("monthlyExpense").textContent = money(monthlyExpense);
  document.getElementById("activeCount").textContent = `${activeCount} / ${allSchedules.length}`;
  document.getElementById("dueCount").textContent = dueCount;

  processDueBtn.hidden = dueCount === 0;
  processDueBtn.textContent = `Log due (${dueCount})`;
  refreshNavDueBadge(allSchedules);
}

function render() {
  renderSummary();
  const items = filteredItems();
  rows.innerHTML = "";

  if (allSchedules.length === 0) {
    empty.textContent = "No recurring schedules yet. Add one above to track subscriptions or regular income.";
    empty.hidden = false;
  } else if (items.length === 0) {
    empty.textContent = "No schedules match the current filters.";
    empty.hidden = false;
  } else {
    empty.hidden = true;
  }

  items.forEach((item) => {
    const tr = document.createElement("tr");
    tr.className = "category-row";
    if (String(item.id) === idInput.value) tr.classList.add("editing");
    tr.style.setProperty("--row-tint", categoryTint(item.category, item.type));

    const dateCell = document.createElement("td");
    dateCell.dataset.label = "Next date";
    dateCell.textContent = item.nextDate;
    if (isDue(item)) {
      const badge = document.createElement("span");
      badge.className = "pill due";
      badge.textContent = "Due";
      dateCell.appendChild(badge);
    }
    tr.appendChild(dateCell);

    const titleCell = document.createElement("td");
    titleCell.dataset.label = "Title";
    const titleWrap = document.createElement("div");
    const titleText = document.createElement("div");
    titleText.textContent = item.title;
    titleWrap.appendChild(titleText);
    if (item.note) {
      const sub = document.createElement("div");
      sub.className = "sub-note";
      sub.textContent = item.note;
      titleWrap.appendChild(sub);
    }
    titleCell.appendChild(titleWrap);
    tr.appendChild(titleCell);

    const typeCell = document.createElement("td");
    typeCell.dataset.label = "Type";
    typeCell.textContent = item.type === "INCOME" ? "Income" : "Expense";
    typeCell.className = item.type;
    tr.appendChild(typeCell);

    const catCell = document.createElement("td");
    catCell.dataset.label = "Category";
    catCell.appendChild(categoryBadge(item.category, item.type));
    tr.appendChild(catCell);

    const freqCell = document.createElement("td");
    freqCell.dataset.label = "Frequency";
    freqCell.textContent = FREQUENCY_LABELS[item.frequency] || item.frequency;
    tr.appendChild(freqCell);

    const amountCell = document.createElement("td");
    amountCell.dataset.label = "Amount";
    amountCell.className = "num money";
    amountCell.textContent = money(item.amount);
    tr.appendChild(amountCell);

    const statusCell = document.createElement("td");
    statusCell.dataset.label = "Status";
    const pill = document.createElement("span");
    pill.className = `pill ${item.active ? "active" : ""}`;
    pill.textContent = item.active ? "Active" : "Paused";
    statusCell.appendChild(pill);
    tr.appendChild(statusCell);

    const actions = document.createElement("td");
    actions.className = "actions";
    [
      ["Log now", "run", "primary"],
      [item.active ? "Pause" : "Resume", "toggle", "neutral"],
      ["Edit", "edit", ""],
      ["Delete", "del", "danger"]
    ].forEach(([label, kind, cls]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.dataset[kind] = item.id;
      button.setAttribute("aria-label", `${label} ${item.title}`);
      if (cls) button.className = cls;
      actions.appendChild(button);
    });
    tr.appendChild(actions);
    tr.dataset.item = JSON.stringify(item);
    rows.appendChild(tr);
  });
}

function syncEditingSchedule(updatedId, syncDate) {
  if (!idInput.value) return;
  const current = allSchedules.find((s) => String(s.id) === idInput.value);
  if (!current) {
    resetForm();
    return;
  }
  if (updatedId === undefined || String(updatedId) === idInput.value) {
    activeInput.value = String(current.active);
    if (syncDate) nextDateInput.value = current.nextDate;
  }
}

async function load() {
  try {
    const list = await request(REC_API);
    allSchedules = list || [];
    syncCategoryOptions();
    render();
  } catch (error) {
    showError(error);
  }
}

typeInput.addEventListener("change", () => {
  clearCategoryOnTypeSwitch(typeInput, categoryInput, customCategories, Boolean(idInput.value));
  syncCategoryOptions();
});

[filterStatus, filterType].forEach((el) => el.addEventListener("change", render));
filterSearch.addEventListener("input", render);

form.addEventListener("submit", (e) => {
  e.preventDefault();
  clearError();
  clearStatus();
  const id = idInput.value;
  withBusy(saveBtn, async () => {
    try {
      await request(id ? `${REC_API}/${id}` : REC_API, {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: titleInput.value.trim(),
          type: typeInput.value,
          category: categoryInput.value.trim(),
          amount: document.getElementById("amount").value,
          frequency: frequencyInput.value,
          nextDate: nextDateInput.value,
          active: activeInput.value !== "false",
          note: document.getElementById("note").value
        })
      });
      resetForm();
      await load();
      showStatus(id ? "Schedule updated." : "Schedule added.");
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

processDueBtn.addEventListener("click", () => {
  clearError();
  clearStatus();
  withBusy(processDueBtn, async () => {
    try {
      const result = await request(`${REC_API}/process-due`, { method: "POST" });
      await load();
      syncEditingSchedule(undefined, true);
      const count = result?.logged ?? 0;
      showStatus(`Logged ${count} due transaction${count === 1 ? "" : "s"}.`);
    } catch (error) {
      showError(error);
    }
  });
});

rows.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;

  const runId = button.dataset.run;
  const toggleId = button.dataset.toggle;
  const editId = button.dataset.edit;
  const delId = button.dataset.del;
  clearError();
  clearStatus();

  if (runId) {
    const item = JSON.parse(button.closest("tr").dataset.item);
    withBusy(button, async () => {
      try {
        await request(`${REC_API}/${runId}/run`, { method: "POST" });
        await load();
        syncEditingSchedule(runId, true);
        showStatus(`Logged "${item.title}" to Transactions and advanced next date.`);
      } catch (error) {
        showError(error);
      }
    });
  }

  if (toggleId) {
    withBusy(button, async () => {
      try {
        const updated = await request(`${REC_API}/${toggleId}/toggle`, { method: "POST" });
        await load();
        syncEditingSchedule(toggleId, false);
        showStatus(`"${updated.title}" ${updated.active ? "resumed" : "paused"}.`);
      } catch (error) {
        showError(error);
      }
    });
  }

  if (editId) {
    const row = button.closest("tr");
    const item = JSON.parse(row.dataset.item);
    rows.querySelectorAll("tr.editing").forEach((tr) => tr.classList.remove("editing"));
    row.classList.add("editing");
    idInput.value = item.id;
    activeInput.value = String(item.active);
    titleInput.value = item.title;
    typeInput.value = item.type;
    syncCategoryOptions();
    categoryInput.value = item.category;
    document.getElementById("amount").value = item.amount;
    frequencyInput.value = item.frequency;
    nextDateInput.value = item.nextDate;
    document.getElementById("note").value = item.note || "";
    if (formHeading) formHeading.textContent = "Edit schedule";
    saveBtn.textContent = "Update";
    cancelBtn.hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
    titleInput.focus();
  }

  if (delId) {
    const item = JSON.parse(button.closest("tr").dataset.item);
    armDeleteButton(button, item.title, async () => {
      button.disabled = true;
      try {
        await request(`${REC_API}/${delId}`, { method: "DELETE" });
        if (idInput.value === delId) resetForm();
        await load();
        showStatus("Schedule deleted.");
      } catch (error) {
        button.disabled = false;
        showError(error);
      }
    });
  }
});

async function start() {
  syncCategoryOptions();
  const [ok, schedules, categories] = await Promise.all([
    initPage(),
    request(REC_API).catch((error) => {
      showError(error);
      return null;
    }),
    fetchCategories()
  ]);
  if (!ok) return;
  customCategories = categories;
  if (schedules) {
    allSchedules = schedules;
    render();
  }
  syncCategoryOptions();
}

start();
