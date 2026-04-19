const currentUser = document.getElementById("currentUser");
const logoutBtn = document.getElementById("logoutBtn");
const articleList = document.getElementById("articleList");
const userSection = document.getElementById("userSection");
const userForm = document.getElementById("userForm");
const userList = document.getElementById("userList");
let currentUserData = null;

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
  articleList.replaceChildren();
  for (const item of items) {
    const article = document.createElement("article");
    article.className = "item-card";

    const title = document.createElement("h3");
    title.textContent = item.title;

    const content = document.createElement("p");
    content.textContent = item.content;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = `Author: ${item.author || "-"} | ID: ${item.id}`;

    const comment = document.createElement("div");
    comment.className = "comment";
    comment.textContent = `Komentar terakhir: ${item.latest_comment || "-"}`;

    article.append(title, content, meta, comment);
    articleList.appendChild(article);
  }
}

function renderUsers(items) {
  const table = document.createElement("table");
  table.className = "table";

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const label of ["ID", "Username", "Role", "Aksi"]) {
    const th = document.createElement("th");
    th.textContent = label;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);

  const tbody = document.createElement("tbody");
  for (const user of items) {
    const row = document.createElement("tr");

    const idCell = document.createElement("td");
    idCell.textContent = String(user.id);

    const usernameCell = document.createElement("td");
    usernameCell.textContent = user.username;

    const roleCell = document.createElement("td");
    roleCell.textContent = user.role;

    const actionCell = document.createElement("td");
    const promoteButton = document.createElement("button");
    promoteButton.dataset.promoteId = String(user.id);
    promoteButton.textContent = "Toggle Role";

    const deleteButton = document.createElement("button");
    deleteButton.className = "danger";
    deleteButton.dataset.deleteUserId = String(user.id);
    deleteButton.textContent = "Hapus";

    actionCell.append(promoteButton, deleteButton);
    row.append(idCell, usernameCell, roleCell, actionCell);
    tbody.appendChild(row);
  }

  table.append(thead, tbody);
  userList.replaceChildren(table);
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
  if (!currentUserData || currentUserData.role !== "admin") {
    userSection.classList.add("hidden");
    return;
  }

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
    currentUserData = user;

    currentUser.textContent = `${user.username} (${user.role})`;
    if (user.role !== "admin") {
      userSection.classList.add("hidden");
    }

    await loadArticles();
    await loadUsers();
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
  if (!currentUserData || currentUserData.role !== "admin") {
    alert("Anda tidak memiliki hak akses.");
    return;
  }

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
  if (!currentUserData || currentUserData.role !== "admin") {
    return;
  }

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
