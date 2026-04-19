const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = isError ? "message error" : "message success";
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(loginForm);
  const payload = {
    username: formData.get("username"),
    password: formData.get("password"),
  };

  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || "Login gagal.", true);
      return;
    }

    showMessage("Login berhasil, mengarahkan ke dashboard...");
    window.location.href = "/dashboard";
  } catch (error) {
    showMessage(`Terjadi kesalahan: ${error.message}`, true);
  }
});
