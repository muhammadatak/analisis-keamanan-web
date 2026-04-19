const bcrypt = require("bcryptjs");
const express = require("express");
const { all, get, run } = require("../db");
const { requireRole } = require("../middleware/auth");

const router = express.Router();
const allowedRoles = new Set(["admin", "user"]);

router.use(requireRole("admin"));

function parseUserId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

router.get("/", async (req, res, next) => {
  try {
    const users = await all(
      "SELECT id, username, role, created_at FROM users ORDER BY id DESC"
    );
    res.json({ items: users });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { username, password, role } = req.body;
    if (!username || !password || !role) {
      res.status(400).json({ message: "Username, password, dan role wajib diisi." });
      return;
    }

    if (!allowedRoles.has(role)) {
      res.status(400).json({ message: "Role tidak valid." });
      return;
    }

    const exists = await get("SELECT id FROM users WHERE username = ?", [username]);
    if (exists) {
      res.status(409).json({ message: "Username sudah digunakan." });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const created = await run(
      "INSERT INTO users (username, password, role) VALUES (?, ?, ?)",
      [username, hashedPassword, role]
    );

    res.status(201).json({ message: "User berhasil ditambahkan.", id: created.id });
  } catch (error) {
    next(error);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const userId = parseUserId(req.params.id);
    if (!userId) {
      res.status(400).json({ message: "ID user tidak valid." });
      return;
    }

    const { username, password, role } = req.body;
    const target = await get("SELECT id FROM users WHERE id = ?", [userId]);

    if (!target) {
      res.status(404).json({ message: "User tidak ditemukan." });
      return;
    }

    const updates = [];
    const params = [];

    if (username) {
      const usernameOwner = await get(
        "SELECT id FROM users WHERE username = ? AND id != ?",
        [username, userId]
      );
      if (usernameOwner) {
        res.status(409).json({ message: "Username sudah digunakan." });
        return;
      }
      updates.push("username = ?");
      params.push(username);
    }
    if (role) {
      if (!allowedRoles.has(role)) {
        res.status(400).json({ message: "Role tidak valid." });
        return;
      }
      updates.push("role = ?");
      params.push(role);
    }
    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      updates.push("password = ?");
      params.push(hashed);
    }

    if (updates.length === 0) {
      res.status(400).json({ message: "Tidak ada data yang diperbarui." });
      return;
    }

    params.push(userId);
    await run(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, params);

    res.json({ message: "User berhasil diperbarui." });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const userId = parseUserId(req.params.id);
    if (!userId) {
      res.status(400).json({ message: "ID user tidak valid." });
      return;
    }

    if (userId === req.session.user.id) {
      res.status(400).json({ message: "Akun aktif tidak dapat dihapus." });
      return;
    }

    const target = await get("SELECT id FROM users WHERE id = ?", [userId]);
    if (!target) {
      res.status(404).json({ message: "User tidak ditemukan." });
      return;
    }

    await run("DELETE FROM users WHERE id = ?", [userId]);
    res.json({ message: "User berhasil dihapus." });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
