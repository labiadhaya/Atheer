const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const User = require("../models/User");
const Service = require("../models/Service");
const Category = require("../models/Category");
const { authenticate, requireRole } = require("../middleware/auth");

// Limite pour la connexion de l'administrateur
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { message: "Trop de tentatives, réessayez dans quelques minutes." },
});

// POST /api/admin/login : connexion du gérant avec son e-mail et son mot de passe
router.post("/login", adminLoginLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    if (!email || !password) {
      return res.status(400).json({ message: "E-mail et mot de passe requis." });
    }

    const user = await User.findOne({ "contact.email": email, role: "gerant", actif: true });
    const ok = user ? await bcrypt.compare(password, user.passwordHash).catch(() => false) : false;

    // Même message dans tous les cas d'échec
    if (!ok) return res.status(401).json({ message: "Identifiants incorrects." });

    user.derniereConnexion = new Date();
    await user.save();

    // Session courte (1 h) pour le gérant, comme dans routes/auth.js
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.json({
      token,
      user: {
        id: user._id,
        login: user.login,
        nom: user.nom,
        role: user.role,
        contact: user.contact,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// GET /api/admin/ping : réservée au gérant (sert à tester la protection)
router.get("/ping", authenticate, requireRole("gerant"), (req, res) => {
  res.json({ message: "Bienvenue dans l'espace gérant." });
});

function slugify(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// GET /api/admin/services : liste tous les services (actifs et inactifs)
router.get("/services", authenticate, requireRole("gerant"), async (req, res) => {
  try {
    const services = await Service.find().sort({ categorySlug: 1, nom: 1 });
    res.json(services);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// POST /api/admin/services : créer un nouveau service
router.post("/services", authenticate, requireRole("gerant"), async (req, res) => {
  try {
    const nom = String(req.body.nom || "").trim();
    let categorySlug = String(req.body.categorySlug || "").trim();
    const newCategoryName = String(req.body.newCategoryName || "").trim();

    if (!nom || (!categorySlug && !newCategoryName)) {
      return res.status(400).json({ message: "Le nom et la catégorie sont obligatoires." });
    }

    let category = null;
    if (newCategoryName) {
      const catSlug = slugify(newCategoryName) || `categorie-${Date.now()}`;
      category = await Category.findOne({ slug: catSlug });
      if (!category) {
        const count = await Category.countDocuments();
        category = await Category.create({
          nom: newCategoryName,
          slug: catSlug,
          ordre: count + 1,
        });
      }
      categorySlug = category.slug;
    } else {
      category = await Category.findOne({ slug: categorySlug });
      if (!category) {
        return res.status(400).json({ message: "Catégorie introuvable." });
      }
    }

    const baseSlug = slugify(req.body.slug || nom) || `service-${Date.now()}`;
    const existingSlug = await Service.findOne({ slug: baseSlug });
    const slug = existingSlug ? `${baseSlug}-${Date.now()}` : baseSlug;

    const prixRaw = req.body.prixIndicatif;
    const prixIndicatif =
      prixRaw !== undefined && prixRaw !== null && prixRaw !== ""
        ? Number(prixRaw)
        : undefined;

    if (prixIndicatif !== undefined && Number.isNaN(prixIndicatif)) {
      return res.status(400).json({ message: "Prix indicatif invalide." });
    }

    const service = await Service.create({
      categoryId: category._id,
      categorySlug: category.slug,
      nom,
      slug,
      description: String(req.body.description || "").trim(),
      unite: String(req.body.unite || "").trim(),
      ...(prixIndicatif !== undefined ? { prixIndicatif } : {}),
      options: Array.isArray(req.body.options)
        ? req.body.options.map((o) => String(o).trim()).filter(Boolean)
        : [],
      imageUrl: String(req.body.imageUrl || "").trim(),
      actif: req.body.actif !== undefined ? Boolean(req.body.actif) : true,
    });

    res.status(201).json(service);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// PUT /api/admin/services/:id : modifier un service existant
router.put("/services/:id", authenticate, requireRole("gerant"), async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ message: "Service introuvable." });
    }

    if (req.body.nom !== undefined) {
      const nom = String(req.body.nom).trim();
      if (!nom) return res.status(400).json({ message: "Le nom ne peut pas être vide." });
      service.nom = nom;
    }

    if (req.body.newCategoryName && String(req.body.newCategoryName).trim()) {
      const newCatName = String(req.body.newCategoryName).trim();
      const catSlug = slugify(newCatName) || `categorie-${Date.now()}`;
      let category = await Category.findOne({ slug: catSlug });
      if (!category) {
        const count = await Category.countDocuments();
        category = await Category.create({
          nom: newCatName,
          slug: catSlug,
          ordre: count + 1,
        });
      }
      service.categoryId = category._id;
      service.categorySlug = category.slug;
    } else if (req.body.categorySlug !== undefined) {
      const categorySlug = String(req.body.categorySlug).trim();
      const category = await Category.findOne({ slug: categorySlug });
      if (!category) return res.status(400).json({ message: "Catégorie introuvable." });
      service.categoryId = category._id;
      service.categorySlug = category.slug;
    }

    if (req.body.description !== undefined) service.description = String(req.body.description).trim();
    if (req.body.unite !== undefined) service.unite = String(req.body.unite).trim();
    if (req.body.imageUrl !== undefined) service.imageUrl = String(req.body.imageUrl).trim();
    if (req.body.actif !== undefined) service.actif = Boolean(req.body.actif);

    if (req.body.prixIndicatif !== undefined) {
      if (req.body.prixIndicatif === "" || req.body.prixIndicatif === null) {
        service.prixIndicatif = undefined;
      } else {
        const prix = Number(req.body.prixIndicatif);
        if (Number.isNaN(prix)) return res.status(400).json({ message: "Prix indicatif invalide." });
        service.prixIndicatif = prix;
      }
    }

    if (req.body.options !== undefined && Array.isArray(req.body.options)) {
      service.options = req.body.options.map((o) => String(o).trim()).filter(Boolean);
    }

    await service.save();
    res.json(service);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// DELETE /api/admin/services/:id : supprimer un service
router.delete("/services/:id", authenticate, requireRole("gerant"), async (req, res) => {
  try {
    const deleted = await Service.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Service introuvable." });
    }
    res.json({ message: "Service supprimé.", id: req.params.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// PUT /api/admin/categories/:slug : modifier le nom d'une catégorie
router.put("/categories/:slug", authenticate, requireRole("gerant"), async (req, res) => {
  try {
    const nom = String(req.body.nom || "").trim();
    if (!nom) return res.status(400).json({ message: "Le nom de la catégorie est obligatoire." });

    const category = await Category.findOneAndUpdate(
      { slug: String(req.params.slug) },
      { nom },
      { new: true }
    );
    if (!category) return res.status(404).json({ message: "Catégorie introuvable." });
    res.json(category);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

module.exports = router;