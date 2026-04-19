function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    res.status(401).json({ message: "Silakan login terlebih dahulu." });
    return;
  }
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      res.status(401).json({ message: "Silakan login terlebih dahulu." });
      return;
    }

    if (req.session.user.role !== role) {
      res.status(403).json({ message: "Anda tidak memiliki hak akses." });
      return;
    }

    next();
  };
}

module.exports = {
  requireLogin,
  requireRole,
};
