const currentUser = document.getElementById("currentUser");
const logoutBtn = document.getElementById("logoutBtn");
const articleList = document.getElementById("articleList");
const userSection = document.getElementById("userSection");
const userForm = document.getElementById("userForm");
const userList = document.getElementById("userList");

async function ensureLoggedIn() {
  const response = await fetch("/api/auth/me");
  if (!response.ok) {
    window.location.href = "/pages/login.html";
    return null;
  }
  const data = await response.json();
  return data.user;
}

function renderArticles(items) {
  articleList.innerHTML = items
    .map(
      (item) => `
      <article class="item-card">
        <h3>${item.title}</h3>
        <p>${item.content}</p>
        <div class="meta">Author: ${item.author || "-"} | ID: ${item.id}</div>
        <div class="comment">Komentar terakhir: ${item.latest_comment || "-"}</div>
      </article>
    `
    )
    .join("");
}

function renderUsers(items) {
  userList.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Username</th>
          <th>Role</th>
          <th>Aksi</th>
        </tr>
      </thead>
      <tbody>
        ${items
          .map(
            (user) => `
            <tr>
              <td>${user.id}</td>
              <td>${user.username}</td>
              <td>${user.role}</td>
              <td>
                <button data-promote-id="${user.id}">Toggle Role</button>
                <button class="danger" data-delete-user-id="${user.id}">Hapus</button>
              </td>
            </tr>
          `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

async function loadArticles() {
  const response = await fetch("/api/articles");
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Gagal memuat artikel.");
  }
  renderArticles(data.items);
}

async function loadUsers() {
  const response = await fetch("/api/users");
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Gagal memuat user.");
  }
  renderUsers(data.items);
}

async function init() {
  try {
    const user = await ensureLoggedIn();
    if (!user) {
      return;
    }

    currentUser.textContent = `${user.username} (${user.role})`;
    if (user.role !== "admin") {
      userSection.classList.add("hidden");
    }

    await Promise.all([loadArticles(), loadUsers()]);
  } catch (error) {
    alert(error.message);
  }
}

logoutBtn.addEventListener("click", async () => {
  await fetch("/api/auth/logout", { method: "POST" });
  window.location.href = "/pages/login.html";
});

userForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(userForm);

  const payload = {
    username: formData.get("username"),
    password: formData.get("password"),
    role: formData.get("role"),
  };

  const response = await fetch("/api/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.message || "Gagal menambah user.");
    return;
  }

  userForm.reset();
  await loadUsers();
});

userList.addEventListener("click", async (event) => {
  const promoteId = event.target.dataset.promoteId;
  const deleteUserId = event.target.dataset.deleteUserId;

  if (promoteId) {
    const role = window.prompt("Role baru (admin/user):", "user");
    if (!role) {
      return;
    }
    const response = await fetch(`/api/users/${promoteId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const data = await response.json();
    if (!response.ok) {
      alert(data.message || "Gagal update role.");
      return;
    }
    await loadUsers();
  }

  if (deleteUserId) {
    const response = await fetch(`/api/users/${deleteUserId}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) {
      alert(data.message || "Gagal hapus user.");
      return;
    }
    await loadUsers();
  }
});

init();
