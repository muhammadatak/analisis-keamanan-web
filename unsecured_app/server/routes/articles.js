const express = require("express");
const { all, get, run } = require("../db");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();

router.use(requireLogin);

router.get("/", async (req, res, next) => {
  try {
    const articles = await all(
      `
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
      ORDER BY a.id DESC
      `
    );
    res.json({ items: articles });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const article = await get(
      `
      SELECT a.id, a.title, a.content, a.owner_id, a.created_at, u.username AS author
      FROM articles a
      LEFT JOIN users u ON u.id = a.owner_id
      WHERE a.id = ?
      `,
      [req.params.id]
    );

    if (!article) {
      res.status(404).json({ message: "Artikel tidak ditemukan." });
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
      [req.params.id]
    );

    res.json({ item: article, comments });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { title, content, comment } = req.body;
    if (!title || !content) {
      res.status(400).json({ message: "Judul dan isi artikel wajib diisi." });
      return;
    }

    const created = await run(
      "INSERT INTO articles (title, content, owner_id) VALUES (?, ?, ?)",
      [title, content, req.session.user.id]
    );

    if (comment) {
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
    const { title, content, comment } = req.body;
    if (!title || !content) {
      res.status(400).json({ message: "Judul dan isi artikel wajib diisi." });
      return;
    }

    const article = await get("SELECT id FROM articles WHERE id = ?", [req.params.id]);
    if (!article) {
      res.status(404).json({ message: "Artikel tidak ditemukan." });
      return;
    }

    await run("UPDATE articles SET title = ?, content = ? WHERE id = ?", [
      title,
      content,
      req.params.id,
    ]);

    if (comment) {
      await run(
        "INSERT INTO comments (article_id, user_id, body) VALUES (?, ?, ?)",
        [req.params.id, req.session.user.id, comment]
      );
    }

    res.json({ message: "Artikel berhasil diperbarui." });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const article = await get("SELECT id FROM articles WHERE id = ?", [req.params.id]);
    if (!article) {
      res.status(404).json({ message: "Artikel tidak ditemukan." });
      return;
    }

    await run("DELETE FROM comments WHERE article_id = ?", [req.params.id]);
    await run("DELETE FROM articles WHERE id = ?", [req.params.id]);

    res.json({ message: "Artikel berhasil dihapus." });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
