const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function isAuth(req, res, next) {
  try {
    const auth = req.headers.authorization || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
    if (!token) return res.status(401).json({ message: "No token" });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { id, email }
    next();
  } catch (e) {
    return res.status(401).json({ message: "Token inválido" });
  }
}

async function isAdmin(req, res, next) {
  try {
    const u = await User.findById(req.user.id).lean();
    if (!u) return res.status(401).json({ message: "Usuario no encontrado" });
    if (u.role !== "admin")
      return res.status(403).json({ message: "Solo admin" });
    next();
  } catch (e) {
    return res.status(500).json({ message: "Error validando rol" });
  }
}

module.exports = { isAuth, isAdmin };