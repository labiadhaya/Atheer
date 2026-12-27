const router = require("express").Router();
const mongoose = require("mongoose");
const rateLimit = require("express-rate-limit");
const Commande = require("../models/Commande");
const Service = require("../models/Service");
const { authenticate, requireRole } = require("../middleware/auth");

const commandeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { message: "Trop de tentatives, réessayez dans quelques minutes." },
});

// Le prix peut être un nombre ou un Decimal128 : on le convertit en nombre (null = sur devis)
function toNumber(value) {
  if (value === undefined || value === null || value === "") return null;
  const n = parseFloat(String(value));
  return Number.isNaN(n) ? null : n;
}

// Numéro de commande : CMD-2026-0001, CMD-2026-0002, ...
async function nextNumero() {
  const year = new Date().getFullYear();
  const result = await mongoose.connection
    .collection("counters")
    .findOneAndUpdate(
      { _id: `commande-${year}` },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: "after" }
    );
  const doc = result && result.value !== undefined ? result.value : result;
  return `CMD-${year}-${String(doc.seq).padStart(4, "0")}`;
}

// POST /api/commandes : le client valide son panier
router.post("/", commandeLimiter, authenticate, requireRole("client"), async (req, res) => {
  try {
    const lignesIn = Array.isArray(req.body?.lignes) ? req.body.lignes : [];
    if (lignesIn.length === 0 || lignesIn.length > 30) {
      return res.status(400).json({ message: "Votre panier est vide ou trop volumineux." });
    }

    // On regroupe les lignes par service et on vérifie chaque ligne
    const wanted = new Map();
    for (const ligne of lignesIn) {
      const id = String(ligne?.serviceId || "");
      const quantite = Number(ligne?.quantite);
      if (!mongoose.isValidObjectId(id) || !Number.isInteger(quantite) || quantite < 1 || quantite > 10000) {
        return res.status(400).json({ message: "Ligne de commande invalide." });
      }
      const key = new mongoose.Types.ObjectId(id).toString();
      wanted.set(key, (wanted.get(key) || 0) + quantite);
    }

    // Les prix viennent de la base, jamais du navigateur
    const services = await Service.find({ _id: { $in: [...wanted.keys()] }, actif: true });
    if (services.length !== wanted.size) {
      return res.status(400).json({ message: "Un des services n'est plus disponible. Actualisez la page." });
    }

    let total = 0;
    let devis = false;
    const lignes = services.map((service) => {
      const prixUnitaire = toNumber(service.prixIndicatif);
      const quantite = wanted.get(String(service._id));
      if (prixUnitaire === null) devis = true;
      else total += prixUnitaire * quantite;
      return {
        serviceId: service._id,
        nom: service.nom,
        unite: service.unite || "",
        prixUnitaire,
        quantite,
      };
    });
    total = Math.round(total * 1000) / 1000;

    const note = String(req.body?.note || "").trim().slice(0, 1000);
    const numero = await nextNumero();

    const commande = await Commande.create({
      numero,
      clientId: req.user.id,
      lignes,
      note,
      total,
      devis,
    });

    res.status(201).json(commande);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// GET /api/commandes/mes : les commandes du client connecté (les plus récentes d'abord)
router.get("/mes", authenticate, requireRole("client"), async (req, res) => {
  try {
    const commandes = await Commande.find({ clientId: req.user.id }).sort({ createdAt: -1 });
    res.json(commandes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// POST /api/commandes/:id/annuler : le client annule sa commande tant qu'elle est « en attente »
router.post("/:id/annuler", commandeLimiter, authenticate, requireRole("client"), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Commande invalide." });
    }
    const commande = await Commande.findOneAndUpdate(
      { _id: req.params.id, clientId: req.user.id, statut: "en_attente" },
      { statut: "annulee" },
      { new: true }
    );
    if (!commande) {
      return res.status(404).json({ message: "Commande introuvable ou déjà en cours de traitement." });
    }
    res.json(commande);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

module.exports = router;