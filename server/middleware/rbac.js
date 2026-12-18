function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'Belum login' });
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    const user = req.session && req.session.user;
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ error: 'Tidak diizinkan untuk role ini' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
