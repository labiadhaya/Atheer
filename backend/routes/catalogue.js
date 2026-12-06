const router = require("express").Router();
const Category = require("../models/Category");
const Service = require("../models/Service");

// GET /api/categories
router.get("/categories", async (req, res) => {
  try {
    res.json(await Category.find().sort({ ordre: 1 }));
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// GET /api/services?categorie=presse-a-chaud&q=mug
router.get("/services", async (req, res) => {
  try {
    const filtre = { actif: true };
    // String(...) empêche d'envoyer des objets à MongoDB (?categorie[$ne]=x)
    if (req.query.categorie) filtre.categorySlug = String(req.query.categorie);
    if (req.query.q) filtre.$text = { $search: String(req.query.q) };

    const services = await Service.find(filtre).sort({ categorySlug: 1, nom: 1 });
    res.json(services);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// GET /api/services/:slug
router.get("/services/:slug", async (req, res) => {
  try {
    const service = await Service.findOne({ slug: String(req.params.slug), actif: true });
    if (!service) return res.status(404).json({ message: "Service introuvable." });
    res.json(service);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur." });
  }
});

module.exports = router;