const passwordForm = document.getElementById("passwordForm");
const submitBtn = document.getElementById("submitBtn");
const saved = document.getElementById("saved");

passwordForm.addEventListener("submit", (e) => {
  e.preventDefault();
  clearError();
  saved.hidden = true;

  const next = document.getElementById("newPassword").value;
  if (next.length < 6) {
    showError("New password must be at least 6 characters");
    return;
  }
  if (next !== document.getElementById("confirmPassword").value) {
    showError("New passwords do not match");
    return;
  }

  withBusy(submitBtn, async () => {
    try {
      await request("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: document.getElementById("currentPassword").value,
          newPassword: next
        })
      });
      passwordForm.reset();
      saved.hidden = false;
    } catch (error) {
      showError(error);
    }
  });
});

async function start() {
  if (!(await initPage())) return;
}

start();
