const bcrypt = require("bcryptjs");
const express = require("express");
const { get } = require("../db");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();

router.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ message: "Username dan password wajib diisi." });
      return;
    }

    const user = await get("SELECT * FROM users WHERE username = ?", [username]);
    if (!user) {
      res.status(401).json({ message: "Username atau password salah." });
      return;
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      res.status(401).json({ message: "Username atau password salah." });
      return;
    }

    req.session.regenerate((error) => {
      if (error) {
        next(error);
        return;
      }

      req.session.user = {
        id: user.id,
        username: user.username,
        role: user.role,
      };

      res.json({
        message: "Login berhasil.",
        user: req.session.user,
      });
    });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", requireLogin, (req, res, next) => {
  req.session.destroy((error) => {
    if (error) {
      next(error);
      return;
    }
    res.json({ message: "Logout berhasil." });
  });
});

router.get("/me", requireLogin, (req, res) => {
  res.json({ user: req.session.user });
});

module.exports = router;
