const bcrypt = require("bcryptjs");
const { all, get, initSchema, run } = require("./db");

async function seedData() {
  await initSchema();
  const countRow = await get("SELECT COUNT(*) AS total FROM users");

  if (countRow.total > 0) {
    return;
  }

  const adminPassword = await bcrypt.hash("admin123", 10);
  const userPassword = await bcrypt.hash("user123", 10);

  const admin = await run(
    "INSERT INTO users (username, password, role) VALUES (?, ?, ?)",
    ["admin", adminPassword, "admin"]
  );
  const user = await run(
    "INSERT INTO users (username, password, role) VALUES (?, ?, ?)",
    ["user1", userPassword, "user"]
  );

  const articleOne = await run(
    "INSERT INTO articles (title, content, owner_id) VALUES (?, ?, ?)",
    [
      "Selamat datang di portal artikel",
      "Ini adalah posting awal. Konten ini akan dirender apa adanya di dashboard.",
      admin.id,
    ]
  );
  const articleTwo = await run(
    "INSERT INTO articles (title, content, owner_id) VALUES (?, ?, ?)",
    [
      "Catatan user biasa",
      "User biasa juga bisa membuat posting dan nanti dapat diedit/hapus lewat URL berbasis id.",
      user.id,
    ]
  );

  await run(
    "INSERT INTO comments (article_id, user_id, body) VALUES (?, ?, ?)",
    [articleOne.id, user.id, "Komentar awal dari user1."]
  );
  await run(
    "INSERT INTO comments (article_id, user_id, body) VALUES (?, ?, ?)",
    [
      articleTwo.id,
      admin.id,
      "<b>Contoh payload:</b> <img src=x onerror=alert('XSS dari komentar')>",
    ]
  );
}

async function printSeedSummary() {
  const users = await all("SELECT id, username, role FROM users ORDER BY id");
  const articles = await all(
    "SELECT id, title, owner_id, created_at FROM articles ORDER BY id"
  );

  console.log("Seed selesai.");
  console.log("Users:", users);
  console.log("Articles:", articles);
  console.log("Kredensial dummy: admin/admin123 dan user1/user123");
}

if (require.main === module) {
  seedData()
    .then(printSeedSummary)
    .catch((error) => {
      console.error("Gagal seed database:", error);
      process.exitCode = 1;
    });
}

module.exports = { seedData };
