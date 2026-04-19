const path = require("path");
const express = require("express");
const session = require("express-session");
const { run } = require("./db");
const { requireLogin } = require("./middleware/auth");
const { seedData } = require("./seed");
const authRoutes = require("./routes/auth");
const articleRoutes = require("./routes/articles");
const userRoutes = require("./routes/users");

const app = express();
const PORT = process.env.PORT || 3000;
const publicDir = path.join(__dirname, "..", "public");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: "demo-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

app.use(express.static(publicDir));

app.get("/", (req, res) => {
  res.redirect("/pages/login.html");
});

app.get("/dashboard", requireLogin, (req, res) => {
  res.sendFile(path.join(publicDir, "pages", "dashboard.html"));
});

app.get("/edit", requireLogin, (req, res) => {
  res.sendFile(path.join(publicDir, "pages", "article-form.html"));
});

app.get("/delete", requireLogin, async (req, res, next) => {
  try {
    const articleId = Number(req.query.id);
    if (!articleId) {
      res.status(400).send("Parameter id wajib diisi.");
      return;
    }

    await run("DELETE FROM comments WHERE article_id = ?", [articleId]);
    await run("DELETE FROM articles WHERE id = ?", [articleId]);
    res.redirect("/dashboard");
  } catch (error) {
    next(error);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/articles", articleRoutes);
app.use("/api/users", userRoutes);

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  res.status(500).json({
    message: "Terjadi kesalahan pada server.",
    detail: error.message,
  });
});

async function start() {
  await seedData();
  app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Gagal menjalankan server:", error);
  process.exitCode = 1;
});
