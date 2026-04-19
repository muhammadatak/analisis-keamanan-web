const path = require("path");
const express = require("express");
const session = require("express-session");
const { get } = require("./db");
const { requireLogin } = require("./middleware/auth");
const { seedData } = require("./seed");
const authRoutes = require("./routes/auth");
const articleRoutes = require("./routes/articles");
const userRoutes = require("./routes/users");

const app = express();
const PORT = process.env.PORT || 3000;
const publicDir = path.join(__dirname, "..", "public");
const isProduction = process.env.NODE_ENV === "production";

app.disable("x-powered-by");
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: "demo-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:;"
  );
  next();
});

app.use(express.static(publicDir));

app.get("/", (req, res) => {
  res.redirect("/pages/login.html");
});

app.get("/dashboard", requireLogin, (req, res) => {
  res.sendFile(path.join(publicDir, "pages", "dashboard.html"));
});

app.get("/edit", requireLogin, async (req, res, next) => {
  try {
    const rawId = req.query.id;
    if (!rawId) {
      res.sendFile(path.join(publicDir, "pages", "article-form.html"));
      return;
    }

    if (!/^\d+$/.test(String(rawId))) {
      res.status(400).send("ID artikel tidak valid.");
      return;
    }

    const articleId = Number(rawId);

    const article = await get("SELECT id, owner_id FROM articles WHERE id = ?", [articleId]);
    if (!article) {
      res.status(404).send("Artikel tidak ditemukan.");
      return;
    }

    const isAllowed =
      req.session.user.role === "admin" || req.session.user.id === article.owner_id;
    if (!isAllowed) {
      res.status(403).send("Anda tidak memiliki hak akses.");
      return;
    }

    res.sendFile(path.join(publicDir, "pages", "article-form.html"));
  } catch (error) {
    next(error);
  }
});

app.get("/delete", requireLogin, (req, res) => {
  res.status(405).send("Delete via URL dinonaktifkan. Gunakan endpoint API DELETE.");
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
