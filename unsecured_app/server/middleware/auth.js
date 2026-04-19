function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    res.status(401).json({ message: "Silakan login terlebih dahulu." });
    return;
  }
  next();
}

function weakRoleOnly(req, res, next) {
  if (!req.session || !req.session.user) {
    res.status(401).json({ message: "Silakan login terlebih dahulu." });
    return;
  }

  // Sengaja lemah: hanya memastikan login, tidak memvalidasi role.
  next();
}

module.exports = {
  requireLogin,
  weakRoleOnly,
};
