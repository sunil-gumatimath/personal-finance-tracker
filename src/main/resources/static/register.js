const registerForm = document.getElementById("registerForm");
const submitBtn = document.getElementById("submitBtn");

registerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  clearError();

  const username = document.getElementById("username").value.trim();
  if (username.length < 3 || username.length > 40) {
    showError("Username must be 3-40 characters");
    return;
  }

  const password = document.getElementById("password").value;
  if (password.length < 6) {
    showError("Password must be at least 6 characters");
    return;
  }
  if (password !== document.getElementById("confirm").value) {
    showError("Passwords do not match");
    return;
  }

  withBusy(submitBtn, async () => {
    try {
      await request("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      window.location.replace("index.html");
    } catch (error) {
      showError(error);
    }
  });
});

currentUser().then((user) => {
  if (user) window.location.replace("index.html");
});
