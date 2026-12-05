const API = "/api/transactions";
const THEME_KEY = "theme";
const RAIL_KEY = "rail";
const PRIVACY_KEY = "privacy";
const DEFAULT_CATEGORIES = {
  INCOME: ["Salary", "Freelance"],
  EXPENSE: ["Rent", "Groceries", "Dining", "Transport", "Utilities", "Shopping", "Health", "Entertainment"]
};

function isAmountsMasked() {
  return document.documentElement.classList.contains("amounts-masked");
}

function applyPrivacy(masked) {
  document.documentElement.classList.toggle("amounts-masked", masked);
  const label = masked ? "Show amounts" : "Hide amounts";
  document.querySelectorAll(".privacy-toggle").forEach((button) => {
    button.setAttribute("aria-pressed", String(masked));
    button.setAttribute("aria-label", label);
    button.title = label;
  });
  document.dispatchEvent(new CustomEvent("privacychange", { detail: { masked } }));
}

function initPrivacy() {
  const masked = localStorage.getItem(PRIVACY_KEY) === "masked";
  document.documentElement.classList.toggle("amounts-masked", masked);
}

initPrivacy();

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  document.querySelectorAll(".theme-toggle").forEach((button) => {
    button.setAttribute("aria-label", label);
    button.title = label;
  });
  document.dispatchEvent(new CustomEvent("themechange", { detail: { theme } }));
}

function initTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  const theme = stored || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  applyTheme(theme);

  document.querySelectorAll(".theme-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  });
}

initTheme();

function syncRailTitles(collapsed) {
  document.querySelectorAll(".sidenav nav a, .sidenav .logout").forEach((item) => {
    if (!item.dataset.label) {
      item.dataset.label = item.getAttribute("title") || item.querySelector(".label")?.textContent?.trim() || "";
    }
    if (item.dataset.label && !item.getAttribute("aria-label")) {
      item.setAttribute("aria-label", item.dataset.label);
    }
    if (collapsed) {
      item.removeAttribute("title");
    } else if (item.dataset.label) {
      item.setAttribute("title", item.dataset.label);
    }
  });
}

function initRailTooltips() {
  const sidenav = document.querySelector(".sidenav");
  if (!sidenav) return;

  const tooltip = document.createElement("div");
  tooltip.className = "rail-tooltip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.hidden = true;
  document.body.appendChild(tooltip);

  const hide = () => {
    tooltip.classList.remove("visible");
    tooltip.hidden = true;
  };

  const show = (target) => {
    const collapsed = document.documentElement.classList.contains("rail-collapsed");
    if (!collapsed || window.innerWidth <= 1024) return;
    const text = target.dataset.label || target.getAttribute("aria-label");
    if (!text) return;
    const rect = target.getBoundingClientRect();
    tooltip.textContent = text;
    tooltip.style.left = `${rect.right + 10}px`;
    tooltip.style.top = `${rect.top + rect.height / 2}px`;
    tooltip.hidden = false;
    requestAnimationFrame(() => tooltip.classList.add("visible"));
  };

  sidenav.querySelectorAll("nav a, .logout").forEach((item) => {
    item.addEventListener("mouseenter", () => show(item));
    item.addEventListener("focusin", () => show(item));
    item.addEventListener("mouseleave", hide);
    item.addEventListener("focusout", hide);
  });

  sidenav.querySelector("nav")?.addEventListener("scroll", hide, { passive: true });
  window.addEventListener("resize", hide);
  return hide;
}

function syncNavScrollIndicators(nav) {
  if (!nav) return;
  if (window.innerWidth > 1024) {
    nav.classList.remove("can-scroll-left", "can-scroll-right");
    return;
  }
  const maxScroll = nav.scrollWidth - nav.clientWidth;
  nav.classList.toggle("can-scroll-left", nav.scrollLeft > 4);
  nav.classList.toggle("can-scroll-right", maxScroll - nav.scrollLeft > 4);
}

function applyRail(open, hideTooltip) {
  document.documentElement.classList.toggle("rail-collapsed", !open);
  syncRailTitles(!open && window.innerWidth > 1024);
  if (open && hideTooltip) hideTooltip();
  const button = document.querySelector(".rail-toggle");
  if (!button) return;
  const label = open ? "Collapse navigation" : "Expand navigation";
  button.setAttribute("aria-expanded", String(open));
  button.setAttribute("aria-label", label);
  button.title = label;
}

function initRail() {
  const button = document.querySelector(".rail-toggle");
  if (!button) return;
  const hideTooltip = initRailTooltips();
  const nav = document.querySelector(".sidenav nav");
  applyRail(localStorage.getItem(RAIL_KEY) !== "collapsed", hideTooltip);
  button.addEventListener("click", () => {
    const collapsed = document.documentElement.classList.contains("rail-collapsed");
    localStorage.setItem(RAIL_KEY, collapsed ? "open" : "collapsed");
    applyRail(collapsed, hideTooltip);
  });

  if (window.innerWidth <= 1024) {
    const active = nav?.querySelector("a.active");
    active?.scrollIntoView({ inline: "center", block: "nearest", behavior: "instant" });
  }
  syncNavScrollIndicators(nav);
  nav?.addEventListener("scroll", () => syncNavScrollIndicators(nav), { passive: true });
  window.addEventListener("resize", () => {
    const collapsed = document.documentElement.classList.contains("rail-collapsed");
    syncRailTitles(collapsed && window.innerWidth > 1024);
    syncNavScrollIndicators(nav);
  });
}

initRail();

function initPasswordToggles() {
  document.querySelectorAll(".password-toggle").forEach((button) => {
    const input = button.closest(".password-wrap")?.querySelector("input");
    if (!input) return;
    button.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.setAttribute("aria-pressed", String(show));
      const label = show ? "Hide password" : "Show password";
      button.setAttribute("aria-label", label);
      button.title = label;
    });
  });
}

initPasswordToggles();

function money(n) {
  return "\u20b9" + Number(n ?? 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function shortMoney(value) {
  const amount = Number(value) || 0;
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1e7) {
    return `${sign}\u20b9${(abs / 1e7).toFixed(1).replace(/\.0$/, "")}Cr`;
  }
  if (abs >= 1e5) {
    return `${sign}\u20b9${(abs / 1e5).toFixed(1).replace(/\.0$/, "")}L`;
  }
  if (abs >= 1e3) {
    return `${sign}\u20b9${(abs / 1e3).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return `${sign}\u20b9${Math.round(abs * 100) / 100}`;
}

const customCategoryColors = new Map();

function setCategoryColors(categories) {
  customCategoryColors.clear();
  (categories || []).forEach((c) => {
    if (!c || !c.name || !c.color) return;
    const key = String(c.name).trim().toLowerCase();
    if (c.type) customCategoryColors.set(`${c.type}|${key}`, c.color);
    if (!customCategoryColors.has(key)) customCategoryColors.set(key, c.color);
  });
}

function categoryHue(category) {
  const text = String(category || "");
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) % 9973;
  }
  // golden-angle step keeps neighbouring hashes far apart on the colour wheel
  return (hash * 137) % 360;
}

function categoryColor(category, type) {
  const key = String(category || "").trim().toLowerCase();
  if (type && customCategoryColors.has(`${type}|${key}`)) {
    return customCategoryColors.get(`${type}|${key}`);
  }
  if (customCategoryColors.has(key)) {
    return customCategoryColors.get(key);
  }
  return `hsl(${categoryHue(category)} 62% 45%)`;
}

function categoryTint(category, type) {
  const color = categoryColor(category, type);
  if (/^#[0-9a-fA-F]{6}$/.test(color)) {
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, 0.1)`;
  }
  return `hsla(${categoryHue(category)}, 62%, 50%, 0.1)`;
}

function categoryBadge(category, type) {
  const wrap = document.createElement("span");
  wrap.className = "category";

  const dot = document.createElement("span");
  dot.className = "cat-dot";
  dot.style.background = categoryColor(category, type);

  const label = document.createElement("span");
  label.textContent = category;

  wrap.append(dot, label);
  return wrap;
}

async function fetchCategories(type) {
  try {
    const query = type ? `?type=${encodeURIComponent(type)}` : "";
    const list = await request(`/api/categories${query}`);
    if (!type && Array.isArray(list)) setCategoryColors(list);
    return list || [];
  } catch (ignored) {
    return [];
  }
}

function today() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function monthKey(date) {
  return date ? String(date).slice(0, 7) : "";
}

function monthLabel(key) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleString("en-US", { month: "short", year: "numeric" });
}

function clearCategoryOnTypeSwitch(typeInput, categoryInput, customCategories, isEditing) {
  if (isEditing) return;
  const current = categoryInput.value.trim();
  if (!current) return;
  const nextType = typeInput.value;
  const otherType = nextType === "INCOME" ? "EXPENSE" : "INCOME";
  const lower = current.toLowerCase();
  const inNext = customCategories.some((c) => c.type === nextType && c.name?.trim().toLowerCase() === lower)
    || (DEFAULT_CATEGORIES[nextType] || []).some((name) => name.toLowerCase() === lower);
  if (inNext) return;
  const inOther = customCategories.some((c) => c.type === otherType && c.name?.trim().toLowerCase() === lower)
    || (DEFAULT_CATEGORIES[otherType] || []).some((name) => name.toLowerCase() === lower);
  if (inOther) categoryInput.value = "";
}

function ensureToastStack() {
  let stack = document.querySelector(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    stack.setAttribute("aria-live", "polite");
    document.body.appendChild(stack);
  }
  return stack;
}

function showToast(text, kind = "success") {
  const stack = ensureToastStack();
  const toast = document.createElement("div");
  toast.className = `toast ${kind === "error" ? "toast-error" : kind === "warn" ? "toast-warn" : "toast-success"}`;
  toast.setAttribute("role", kind === "error" ? "alert" : "status");

  const msg = document.createElement("span");
  msg.textContent = text;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "toast-close";
  close.setAttribute("aria-label", "Dismiss notification");
  close.textContent = "×";

  let timer = null;
  const dismiss = () => {
    if (timer) clearTimeout(timer);
    toast.classList.add("leaving");
    setTimeout(() => toast.remove(), 190);
  };
  close.addEventListener("click", dismiss);
  toast.append(msg, close);
  stack.appendChild(toast);
  timer = setTimeout(dismiss, 3800);
}

function showError(error) {
  const text = typeof error === "string" ? error : error.message;
  const el = document.getElementById("message");
  if (el) {
    el.textContent = text;
    el.hidden = false;
  } else {
    showToast(text, "error");
  }
}

function clearError() {
  const el = document.getElementById("message");
  if (!el) return;
  el.textContent = "";
  el.hidden = true;
}

function showStatus(text) {
  showToast(text, "success");
  const el = document.getElementById("status");
  if (el) {
    el.textContent = text;
    el.hidden = true;
  }
}

function clearStatus() {
  const el = document.getElementById("status");
  if (!el) return;
  el.textContent = "";
  el.hidden = true;
}

function offsetDate(days) {
  const now = new Date();
  now.setDate(now.getDate() + days);
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function wireDateChips(root = document) {
  root.querySelectorAll("[data-date-target][data-date-offset]").forEach((btn) => {
    if (btn.dataset.wired) return;
    btn.dataset.wired = "true";
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.dateTarget);
      if (!target) return;
      target.value = offsetDate(Number(btn.dataset.dateOffset) || 0);
      target.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });
}

function attachCategoryPicker(input, getOptions, getType) {
  if (!input || input.dataset.pickerAttached) return () => {};
  input.dataset.pickerAttached = "true";
  input.removeAttribute("list");
  input.setAttribute("autocomplete", "off");
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-expanded", "false");

  const wrap = document.createElement("div");
  wrap.className = "cat-picker";
  const inputWrap = document.createElement("div");
  inputWrap.className = "cat-picker-input-wrap";
  const dot = document.createElement("span");
  dot.className = "cat-picker-dot";

  const menu = document.createElement("div");
  menu.className = "cat-menu";
  menu.setAttribute("role", "listbox");
  menu.hidden = true;

  input.parentNode.insertBefore(wrap, input);
  inputWrap.append(dot, input);
  wrap.append(inputWrap, menu);

  let activeIndex = -1;

  const syncDot = () => {
    const val = input.value.trim();
    const type = getType ? getType() : undefined;
    dot.style.background = val ? categoryColor(val, type) : "var(--border-strong)";
  };

  const closeMenu = () => {
    menu.hidden = true;
    input.setAttribute("aria-expanded", "false");
    activeIndex = -1;
  };

  const renderMenu = () => {
    const query = input.value.trim().toLowerCase();
    const type = getType ? getType() : undefined;
    const all = (getOptions() || []).filter(Boolean);
    const filtered = query ? all.filter((name) => name.toLowerCase().includes(query)) : all;

    menu.innerHTML = "";
    activeIndex = -1;

    filtered.forEach((name) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-option";
      btn.dataset.value = name;
      btn.setAttribute("role", "option");
      const d = document.createElement("span");
      d.className = "cat-dot";
      d.style.background = categoryColor(name, type);
      const label = document.createElement("span");
      label.textContent = name;
      btn.append(d, label);
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        input.value = name;
        syncDot();
        closeMenu();
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
      menu.appendChild(btn);
    });

    if (query && !all.some((name) => name.toLowerCase() === query)) {
      const hint = document.createElement("div");
      hint.className = "cat-option-hint";
      hint.textContent = `Use custom: "${input.value.trim()}"`;
      menu.appendChild(hint);
    }

    menu.hidden = menu.childElementCount === 0;
    input.setAttribute("aria-expanded", String(!menu.hidden));
  };

  const setActiveOption = (index) => {
    const opts = [...menu.querySelectorAll(".cat-option")];
    if (!opts.length) return;
    activeIndex = (index + opts.length) % opts.length;
    opts.forEach((o, i) => o.classList.toggle("active", i === activeIndex));
    opts[activeIndex].scrollIntoView({ block: "nearest" });
  };

  input.addEventListener("focus", () => {
    renderMenu();
    syncDot();
  });
  input.addEventListener("input", () => {
    syncDot();
    renderMenu();
  });
  input.addEventListener("change", syncDot);
  input.addEventListener("blur", () => {
    setTimeout(closeMenu, 120);
  });
  input.addEventListener("keydown", (e) => {
    if (menu.hidden) {
      if (e.key === "ArrowDown") {
        renderMenu();
        setActiveOption(0);
        e.preventDefault();
      }
      return;
    }
    const opts = [...menu.querySelectorAll(".cat-option")];
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveOption(activeIndex + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveOption(activeIndex - 1);
    } else if (e.key === "Enter" && activeIndex >= 0 && opts[activeIndex]) {
      e.preventDefault();
      input.value = opts[activeIndex].dataset.value || opts[activeIndex].textContent;
      syncDot();
      closeMenu();
      input.dispatchEvent(new Event("change", { bubbles: true }));
    } else if (e.key === "Escape") {
      closeMenu();
    }
  });

  syncDot();
  return syncDot;
}

function refreshNavDueBadge(schedules) {
  const link = document.querySelector('.sidenav nav a[href="recurring.html"]');
  if (!link) return;
  const current = today();
  const dueCount = Array.isArray(schedules)
    ? schedules.filter((s) => s.active && s.nextDate && s.nextDate <= current).length
    : 0;
  let badge = link.querySelector(".nav-badge");
  if (dueCount > 0) {
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "nav-badge";
      link.appendChild(badge);
    }
    badge.textContent = String(dueCount);
    badge.setAttribute("aria-label", `${dueCount} due`);
  } else if (badge) {
    badge.remove();
  }
}

let quickAddModal = null;
let quickAddSyncDot = null;
let quickAddCategories = [];

function openQuickAddModal() {
  if (!quickAddModal) return;
  const errEl = quickAddModal.querySelector("#qaMessage");
  if (errEl) {
    errEl.textContent = "";
    errEl.hidden = true;
  }
  const dateEl = quickAddModal.querySelector("#qaDate");
  if (dateEl) {
    dateEl.max = today();
    if (!dateEl.value) dateEl.value = today();
  }
  if (quickAddSyncDot) quickAddSyncDot();
  if (!quickAddModal.open) quickAddModal.showModal();
  quickAddModal.querySelector("#qaAmount")?.focus();
}

function initQuickAddModal() {
  if (quickAddModal || !document.body.classList.contains("app")) return;
  const modal = document.createElement("dialog");
  modal.id = "quickAddModal";
  modal.className = "app-modal";
  modal.setAttribute("aria-labelledby", "qaHeading");
  modal.innerHTML = `
    <div class="modal-header">
      <h2 id="qaHeading">Quick add transaction</h2>
      <button type="button" class="modal-close" aria-label="Close">×</button>
    </div>
    <div class="modal-body">
      <p id="qaMessage" class="modal-error" role="alert" hidden></p>
      <form id="qaForm">
        <div class="field">
          <label for="qaType">Type</label>
          <select id="qaType" required>
            <option value="EXPENSE" selected>Expense</option>
            <option value="INCOME">Income</option>
          </select>
        </div>
        <div class="field">
          <label for="qaAmount">Amount</label>
          <input id="qaAmount" type="number" min="0.01" step="0.01" placeholder="0.00" required>
        </div>
        <div class="field">
          <label for="qaCategory">Category</label>
          <input id="qaCategory" maxlength="40" placeholder="Choose or type" required>
        </div>
        <div class="field">
          <div class="field-label-row">
            <label for="qaDate">Date</label>
            <span class="date-chips">
              <button type="button" class="chip-btn" data-date-target="qaDate" data-date-offset="0">Today</button>
              <button type="button" class="chip-btn" data-date-target="qaDate" data-date-offset="-1">Yesterday</button>
            </span>
          </div>
          <input id="qaDate" type="date" required>
        </div>
        <div class="field field-full">
          <label for="qaNote">Note</label>
          <input id="qaNote" maxlength="255" placeholder="Optional note">
        </div>
        <div class="form-actions">
          <button type="button" class="btn-secondary" id="qaCancel">Cancel</button>
          <button type="submit" id="qaSave">Add transaction</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);
  quickAddModal = modal;

  const qaForm = modal.querySelector("#qaForm");
  const qaType = modal.querySelector("#qaType");
  const qaCategory = modal.querySelector("#qaCategory");
  const qaDate = modal.querySelector("#qaDate");
  const qaAmount = modal.querySelector("#qaAmount");
  const qaNote = modal.querySelector("#qaNote");
  const qaSave = modal.querySelector("#qaSave");
  const qaMsg = modal.querySelector("#qaMessage");
  qaDate.max = today();
  qaDate.value = today();

  wireDateChips(modal);

  quickAddSyncDot = attachCategoryPicker(
    qaCategory,
    () => {
      const type = qaType.value;
      const saved = quickAddCategories.filter((c) => c.type === type && c.name).map((c) => c.name);
      const defaults = saved.length ? [] : (DEFAULT_CATEGORIES[type] || []);
      return [...new Set([...saved, ...defaults])];
    },
    () => qaType.value
  );

  qaType.addEventListener("change", () => {
    clearCategoryOnTypeSwitch(qaType, qaCategory, quickAddCategories, false);
    quickAddSyncDot();
  });

  const close = () => modal.close();
  modal.querySelector(".modal-close").addEventListener("click", close);
  modal.querySelector("#qaCancel").addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });

  qaForm.addEventListener("submit", (e) => {
    e.preventDefault();
    qaMsg.textContent = "";
    qaMsg.hidden = true;
    withBusy(qaSave, async () => {
      try {
        await request(API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: qaType.value,
            category: qaCategory.value.trim(),
            amount: qaAmount.value,
            date: qaDate.value,
            note: qaNote.value
          })
        });
        qaForm.reset();
        qaDate.max = today();
        qaDate.value = today();
        quickAddSyncDot();
        close();
        showToast("Transaction added.");
        window.dispatchEvent(new CustomEvent("transactions:changed"));
      } catch (error) {
        qaMsg.textContent = typeof error === "string" ? error : error.message;
        qaMsg.hidden = false;
      }
    });
  });
}

let appChromeReady = false;

function initAppChrome() {
  if (appChromeReady || !document.body.classList.contains("app")) return;
  appChromeReady = true;

  const session = document.querySelector(".topbar .session");
  if (session) {
    const quickBtn = document.createElement("button");
    quickBtn.type = "button";
    quickBtn.className = "quick-add-btn";
    quickBtn.title = "Quick add transaction (Shortcut: N)";
    quickBtn.setAttribute("aria-label", "Quick add transaction");
    quickBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span class="quick-add-label">Add</span>`;
    quickBtn.addEventListener("click", openQuickAddModal);

    const privacyBtn = document.createElement("button");
    privacyBtn.type = "button";
    privacyBtn.className = "privacy-toggle";
    privacyBtn.innerHTML = `
      <svg class="icon-eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
      <svg class="icon-eye-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.4 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 5c6.4 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/></svg>
    `;
    privacyBtn.addEventListener("click", () => {
      const next = !isAmountsMasked();
      localStorage.setItem(PRIVACY_KEY, next ? "masked" : "visible");
      applyPrivacy(next);
    });

    const themeBtn = session.querySelector(".theme-toggle");
    session.insertBefore(quickBtn, themeBtn);
    session.insertBefore(privacyBtn, themeBtn);
    applyPrivacy(isAmountsMasked());
  }

  initQuickAddModal();
  wireDateChips(document);

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable;
    const modalOpen = Boolean(document.querySelector("dialog[open]"));

    if (e.key === "Escape" && !modalOpen) {
      const cancelBtn = document.getElementById("cancel");
      if (cancelBtn && !cancelBtn.hidden) cancelBtn.click();
      return;
    }
    if (typing || modalOpen) return;

    if (e.key === "n" || e.key === "N") {
      e.preventDefault();
      openQuickAddModal();
    } else if (e.key === "/") {
      const search = document.getElementById("filterSearch");
      if (search) {
        e.preventDefault();
        search.focus();
      }
    }
  });
}

async function request(url, options) {
  const response = await fetch(url, options);
  if (response.status === 401 && !url.startsWith("/api/auth/")) {
    window.location.replace("login.html");
    throw new Error("Your session ended. Please log in again.");
  }
  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.json();
      detail = body.message || "";
    } catch (ignored) {
      // error response has no JSON body
    }
    throw new Error(detail || `Request failed (${response.status})`);
  }
  return response.status === 204 ? null : response.json();
}

async function currentUser() {
  try {
    const response = await fetch("/api/auth/me");
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    return null;
  }
}

async function initPage() {
  const user = await currentUser();
  if (!user) {
    window.location.replace("login.html");
    return false;
  }
  initAppChrome();
  const who = document.getElementById("user");
  if (who) who.textContent = user.username;
  const accountWho = document.getElementById("accountUser");
  if (accountWho) accountWho.textContent = user.username;
  const logout = document.getElementById("logout");
  if (logout) {
    logout.addEventListener("click", async () => {
      try {
        await request("/api/auth/logout", { method: "POST" });
      } catch (ignored) {
        // already signed out
      }
      window.location.replace("login.html");
    });
  }
  // Background-fetch recurring due badge + categories for Quick-Add without blocking page render
  if (document.body.classList.contains("app")) {
    request("/api/recurring").then(refreshNavDueBadge).catch(() => {});
    fetchCategories().then((cats) => { quickAddCategories = cats || []; }).catch(() => {});
  }
  return true;
}

async function withBusy(button, fn) {
  if (!button) return fn();
  if (button.disabled) return;
  button.disabled = true;
  try {
    return await fn();
  } finally {
    button.disabled = false;
  }
}

function armDeleteButton(button, itemLabel, onConfirm) {
  if (button.dataset.armed === "true") {
    clearTimeout(Number(button.dataset.armTimer));
    button.dataset.armed = "";
    return onConfirm();
  }
  const originalText = button.textContent;
  const originalLabel = button.getAttribute("aria-label") || "";
  button.dataset.armed = "true";
  button.textContent = "Confirm?";
  button.classList.add("confirm-danger");
  button.setAttribute("aria-label", `Confirm delete ${itemLabel}`);

  const reset = () => {
    button.dataset.armed = "";
    button.textContent = originalText;
    button.classList.remove("confirm-danger");
    if (originalLabel) button.setAttribute("aria-label", originalLabel);
    else button.removeAttribute("aria-label");
  };

  const timer = setTimeout(reset, 4000);
  button.dataset.armTimer = String(timer);
}

async function fetchTransactions() {
  try {
    return await request(API);
  } catch (error) {
    showError(error);
    return null;
  }
}
