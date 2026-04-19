const form = document.getElementById("articleForm");
const formTitle = document.getElementById("formTitle");
const message = document.getElementById("message");
const preview = document.getElementById("preview");

const params = new URLSearchParams(window.location.search);
const articleId = params.get("id");

function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = isError ? "message error" : "message success";
}

function renderPreview() {
  const formData = new FormData(form);
  const title = formData.get("title") || "";
  const content = formData.get("content") || "";
  const comment = formData.get("comment") || "";

 preview.innerHTML = `
    <article class="item-card">
      <h3>${title}</h3>
      <p>${content}</p>
      <div class="comment">${comment}</div>
    </article>
  `;
}

async function loadArticleForEdit(id) {
  const response = await fetch(`/api/articles/${id}`);
  if (response.status === 401) {
    window.location.href = "/pages/login.html";
    return;
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Gagal memuat data artikel.");
  }

  form.title.value = data.item.title;
  form.content.value = data.item.content;
  form.comment.value = data.comments[0]?.body || "";
  renderPreview();
}

async function init() {
  const meResponse = await fetch("/api/auth/me");
  if (!meResponse.ok) {
    window.location.href = "/pages/login.html";
    return;
  }

  if (articleId) {
    formTitle.textContent = `Edit Artikel #${articleId}`;
    await loadArticleForEdit(articleId);
  }

  renderPreview();
}

form.addEventListener("input", renderPreview);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const payload = {
    title: formData.get("title"),
    content: formData.get("content"),
    comment: formData.get("comment"),
  };

  const isEdit = Boolean(articleId);
  const endpoint = isEdit ? `/api/articles/${articleId}` : "/api/articles";
  const method = isEdit ? "PUT" : "POST";

  try {
    const response = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      showMessage(data.message || "Gagal menyimpan artikel.", true);
      return;
    }
    showMessage("Artikel berhasil disimpan.");
    window.setTimeout(() => {
      window.location.href = "/dashboard";
    }, 700);
  } catch (error) {
    showMessage(`Terjadi kesalahan: ${error.message}`, true);
  }
});

init().catch((error) => {
  showMessage(error.message, true);
});
