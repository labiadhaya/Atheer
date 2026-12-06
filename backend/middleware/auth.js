const jwt = require("jsonwebtoken");

// Vérifie le token : sans token valide -> 401
function authenticate(req, res, next) {
  const [type, token] = (req.headers.authorization || "").split(" ");
  if (type !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentification requise." });
  }
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, role }
    next();
  } catch {
    return res.status(401).json({ message: "Session invalide ou expirée." });
  }
}

// Vérifie le rôle : mauvais rôle -> 403
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ message: "Accès refusé." });

module.exports = { authenticate, requireRole };