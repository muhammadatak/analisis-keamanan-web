const express = require("express");
const { all, get, run } = require("../db");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();

router.use(requireLogin);

function parseArticleId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function canAccessArticle(user, article) {
  return user.role === "admin" || article.owner_id === user.id;
}

router.get("/", async (req, res, next) => {
  try {
    const baseQuery = `
      SELECT
        a.id,
        a.title,
        a.content,
        a.owner_id,
        a.created_at,
        u.username AS author,
        (
          SELECT c.body
          FROM comments c
          WHERE c.article_id = a.id
          ORDER BY c.id DESC
          LIMIT 1
        ) AS latest_comment
      FROM articles a
      LEFT JOIN users u ON u.id = a.owner_id
    `;

    const articles =
      req.session.user.role === "admin"
        ? await all(`${baseQuery} ORDER BY a.id DESC`)
        : await all(`${baseQuery} WHERE a.owner_id = ? ORDER BY a.id DESC`, [
            req.session.user.id,
          ]);

    res.json({ items: articles });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const articleId = parseArticleId(req.params.id);
    if (!articleId) {
      res.status(400).json({ message: "ID artikel tidak valid." });
      return;
    }

    const article = await get(
      `
      SELECT a.id, a.title, a.content, a.owner_id, a.created_at, u.username AS author
      FROM articles a
      LEFT JOIN users u ON u.id = a.owner_id
      WHERE a.id = ?
      `,
      [articleId]
    );

    if (!article) {
      res.status(404).json({ message: "Artikel tidak ditemukan." });
      return;
    }

    if (!canAccessArticle(req.session.user, article)) {
      res.status(403).json({ message: "Anda tidak memiliki hak akses." });
      return;
    }

    const comments = await all(
      `
      SELECT c.id, c.body, c.created_at, u.username
      FROM comments c
      LEFT JOIN users u ON u.id = c.user_id
      WHERE c.article_id = ?
      ORDER BY c.id DESC
      `,
      [articleId]
    );

    res.json({ item: article, comments });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { title, content, comment } = req.body;
    if (!title || !content || typeof title !== "string" || typeof content !== "string") {
      res.status(400).json({ message: "Judul dan isi artikel wajib diisi." });
      return;
    }

    const created = await run(
      "INSERT INTO articles (title, content, owner_id) VALUES (?, ?, ?)",
      [title, content, req.session.user.id]
    );

    if (comment && typeof comment === "string") {
      await run(
        "INSERT INTO comments (article_id, user_id, body) VALUES (?, ?, ?)",
        [created.id, req.session.user.id, comment]
      );
    }

    res.status(201).json({ message: "Artikel berhasil ditambahkan.", id: created.id });
  } catch (error) {
    next(error);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const articleId = parseArticleId(req.params.id);
    if (!articleId) {
      res.status(400).json({ message: "ID artikel tidak valid." });
      return;
    }

    const { title, content, comment } = req.body;
    if (!title || !content || typeof title !== "string" || typeof content !== "string") {
      res.status(400).json({ message: "Judul dan isi artikel wajib diisi." });
      return;
    }

    const article = await get("SELECT id, owner_id FROM articles WHERE id = ?", [articleId]);
    if (!article) {
      res.status(404).json({ message: "Artikel tidak ditemukan." });
      return;
    }

    if (!canAccessArticle(req.session.user, article)) {
      res.status(403).json({ message: "Anda tidak memiliki hak akses." });
      return;
    }

    await run("UPDATE articles SET title = ?, content = ? WHERE id = ?", [
      title,
      content,
      articleId,
    ]);

    if (comment && typeof comment === "string") {
      await run(
        "INSERT INTO comments (article_id, user_id, body) VALUES (?, ?, ?)",
        [articleId, req.session.user.id, comment]
      );
    }

    res.json({ message: "Artikel berhasil diperbarui." });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const articleId = parseArticleId(req.params.id);
    if (!articleId) {
      res.status(400).json({ message: "ID artikel tidak valid." });
      return;
    }

    const article = await get("SELECT id, owner_id FROM articles WHERE id = ?", [articleId]);
    if (!article) {
      res.status(404).json({ message: "Artikel tidak ditemukan." });
      return;
    }

    if (!canAccessArticle(req.session.user, article)) {
      res.status(403).json({ message: "Anda tidak memiliki hak akses." });
      return;
    }

    await run("DELETE FROM comments WHERE article_id = ?", [articleId]);
    await run("DELETE FROM articles WHERE id = ?", [articleId]);

    res.json({ message: "Artikel berhasil dihapus." });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
