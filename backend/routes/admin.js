const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const User = require("../models/User");
const { authenticate, requireRole } = require("../middleware/auth");

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: { message: "Trop de tentatives, réessayez dans 15 minutes." },
});

// POST /api/admin/login  { email, password }
router.post("/login", adminLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    const admin = await User.findOne({ "contact.email": email, role: "gerant", actif: true });
    const ok = admin ? await bcrypt.compare(password, admin.passwordHash).catch(() => false) : false;
    if (!ok) return res.status(401).json({ message: "Identifiants incorrects." });

    admin.derniereConnexion = new Date();
    await admin.save();

    // Session courte pour l'admin
    const token = jwt.sign({ id: admin._id, role: admin.role }, process.env.JWT_SECRET, { expiresIn: "1h" });
    res.json({ token, user: { id: admin._id, nom: admin.nom, role: admin.role } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// GET /api/admin/ping : réservée au gérant (sert à tester la protection)
router.get("/ping", authenticate, requireRole("gerant"), (req, res) => {
  res.json({ message: "Bienvenue dans l'espace gérant." });
});

module.exports = router;