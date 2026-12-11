const router = require("express").Router();
const { authenticate, requireRole } = require("../middleware/auth");

// GET /api/admin/ping : réservée au gérant (sert à tester la protection)
router.get("/ping", authenticate, requireRole("gerant"), (req, res) => {
  res.json({ message: "Bienvenue dans l'espace gérant." });
});

module.exports = router;