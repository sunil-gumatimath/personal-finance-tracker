const CAT_API = "/api/categories";

const form = document.getElementById("categoryForm");
const formHeading = document.getElementById("formHeading");
const rows = document.getElementById("rows");
const empty = document.getElementById("empty");
const idInput = document.getElementById("categoryId");
const typeInput = document.getElementById("type");
const nameInput = document.getElementById("name");
const colorInput = document.getElementById("color");
const saveBtn = document.getElementById("save");
const cancelBtn = document.getElementById("cancel");
const filterType = document.getElementById("filterType");
const seedBtn = document.getElementById("seedDefaults");

let allCategories = [];

function defaultColorFor(type) {
  return type === "INCOME" ? "#146c43" : "#2563eb";
}

function resetForm() {
  form.reset();
  idInput.value = "";
  colorInput.value = defaultColorFor(typeInput.value);
  if (formHeading) formHeading.textContent = "Add category";
  saveBtn.textContent = "Add";
  cancelBtn.hidden = true;
  rows.querySelectorAll("tr.editing").forEach((tr) => tr.classList.remove("editing"));
  syncPresetHighlight();
}

function render() {
  const type = filterType.value;
  const visible = type ? allCategories.filter((c) => c.type === type) : allCategories;

  document.getElementById("totalCount").textContent = allCategories.length;
  document.getElementById("incomeCount").textContent = allCategories.filter((c) => c.type === "INCOME").length;
  document.getElementById("expenseCount").textContent = allCategories.filter((c) => c.type === "EXPENSE").length;

  rows.innerHTML = "";
  if (allCategories.length === 0) {
    empty.textContent = "No custom categories yet. Add one above or click Load defaults.";
    empty.hidden = false;
  } else if (visible.length === 0) {
    empty.textContent = "No categories match the selected filter.";
    empty.hidden = false;
  } else {
    empty.hidden = true;
  }

  visible.forEach((cat) => {
    const tr = document.createElement("tr");
    tr.className = "category-row";
    if (String(cat.id) === idInput.value) tr.classList.add("editing");
    tr.style.setProperty("--row-tint", categoryTint(cat.name, cat.type));

    const nameCell = document.createElement("td");
    nameCell.dataset.label = "Category";
    nameCell.appendChild(categoryBadge(cat.name, cat.type));
    tr.appendChild(nameCell);

    const typeCell = document.createElement("td");
    typeCell.dataset.label = "Type";
    typeCell.textContent = cat.type === "INCOME" ? "Income" : "Expense";
    typeCell.className = cat.type;
    tr.appendChild(typeCell);

    const colorCell = document.createElement("td");
    colorCell.dataset.label = "Color";
    const chip = document.createElement("span");
    chip.className = "color-chip";
    const swatch = document.createElement("span");
    swatch.className = "color-swatch";
    swatch.style.background = cat.color;
    const code = document.createElement("code");
    code.textContent = cat.color;
    chip.append(swatch, code);
    colorCell.appendChild(chip);
    tr.appendChild(colorCell);

    const actions = document.createElement("td");
    actions.className = "actions";
    [["Edit", "edit"], ["Delete", "del"]].forEach(([label, kind]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.dataset[kind] = cat.id;
      button.setAttribute("aria-label", `${label} ${cat.name} category`);
      if (kind === "del") button.className = "danger";
      actions.appendChild(button);
    });
    tr.appendChild(actions);
    tr.dataset.item = JSON.stringify(cat);
    rows.appendChild(tr);
  });
}

async function load() {
  try {
    const list = await request(CAT_API);
    allCategories = list || [];
    setCategoryColors(allCategories);
    render();
  } catch (error) {
    showError(error);
  }
}

const colorPresets = document.getElementById("colorPresets");

function syncPresetHighlight() {
  if (!colorPresets) return;
  const val = String(colorInput.value || "").toLowerCase();
  colorPresets.querySelectorAll(".swatch-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.color.toLowerCase() === val);
  });
}

if (colorPresets) {
  colorPresets.addEventListener("click", (e) => {
    const btn = e.target.closest(".swatch-btn");
    if (!btn) return;
    colorInput.value = btn.dataset.color;
    syncPresetHighlight();
  });
  colorInput.addEventListener("input", syncPresetHighlight);
  syncPresetHighlight();
}

typeInput.addEventListener("change", () => {
  if (!idInput.value) {
    colorInput.value = defaultColorFor(typeInput.value);
    syncPresetHighlight();
  }
});

filterType.addEventListener("change", render);

form.addEventListener("submit", (e) => {
  e.preventDefault();
  clearError();
  clearStatus();
  const id = idInput.value;
  withBusy(saveBtn, async () => {
    try {
      await request(id ? `${CAT_API}/${id}` : CAT_API, {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: typeInput.value,
          name: nameInput.value.trim(),
          color: colorInput.value
        })
      });
      resetForm();
      await load();
      showStatus(id ? "Category updated." : "Category added.");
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

seedBtn.addEventListener("click", () => {
  clearError();
  clearStatus();
  withBusy(seedBtn, async () => {
    try {
      const list = await request(`${CAT_API}/defaults`, { method: "POST" });
      allCategories = list || [];
      setCategoryColors(allCategories);
      render();
      showStatus("Default categories loaded.");
    } catch (error) {
      showError(error);
    }
  });
});

rows.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;

  const editId = button.dataset.edit;
  const delId = button.dataset.del;
  clearError();
  clearStatus();

  if (editId) {
    const row = button.closest("tr");
    const cat = JSON.parse(row.dataset.item);
    rows.querySelectorAll("tr.editing").forEach((tr) => tr.classList.remove("editing"));
    row.classList.add("editing");
    idInput.value = cat.id;
    typeInput.value = cat.type;
    nameInput.value = cat.name;
    colorInput.value = cat.color || defaultColorFor(cat.type);
    syncPresetHighlight();
    if (formHeading) formHeading.textContent = "Edit category";
    saveBtn.textContent = "Update";
    cancelBtn.hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
    nameInput.focus();
  }

  if (delId) {
    const cat = JSON.parse(button.closest("tr").dataset.item);
    armDeleteButton(button, `${cat.name} category`, async () => {
      button.disabled = true;
      try {
        await request(`${CAT_API}/${delId}`, { method: "DELETE" });
        if (idInput.value === delId) resetForm();
        await load();
        showStatus("Category deleted.");
      } catch (error) {
        button.disabled = false;
        showError(error);
      }
    });
  }
});

async function start() {
  const [ok, list] = await Promise.all([
    initPage(),
    request(CAT_API).catch((error) => {
      showError(error);
      return null;
    })
  ]);
  if (!ok || !list) return;
  allCategories = list;
  setCategoryColors(allCategories);
  render();
}

start();
