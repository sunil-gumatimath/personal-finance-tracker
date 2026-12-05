const loginForm = document.getElementById("loginForm");
const submitBtn = document.getElementById("submitBtn");

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  clearError();
  withBusy(submitBtn, async () => {
    try {
      await request("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: document.getElementById("username").value.trim(),
          password: document.getElementById("password").value
        })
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
