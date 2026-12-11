const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const User = require("../models/User");
const { authenticate } = require("../middleware/auth");

const TYPES_CLIENT = ["lycee", "college", "ecole_primaire", "association",
                      "administration", "auto_ecole", "garderie", "citoyen"];

// Limite pour l'inscription
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { message: "Trop de tentatives, réessayez dans quelques minutes." },
});

// Limite pour la connexion (client et gérant)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { message: "Trop de tentatives, réessayez dans quelques minutes." },
});

// Le gérant a une session courte (1 h), les clients 7 jours
const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: user.role === "gerant" ? "1h" : "7d",
  });

const publicUser = (u) => ({
  id: u._id, login: u.login, nom: u.nom, role: u.role,
  clientType: u.clientType, secteur: u.secteur, contact: u.contact,
});

// POST /api/auth/register  (visiteur -> client)
router.post("/register", registerLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const { login, password, nom, clientType, secteur, telephone, email, adresse, ville } = body;

    const loginNorm = String(login || "").trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(loginNorm)) {
      return res.status(400).json({ message: "Login invalide (3 à 30 caractères : lettres, chiffres, . _ -)." });
    }
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères." });
    }
    if (!nom || !String(nom).trim()) {
      return res.status(400).json({ message: "Le nom est obligatoire." });
    }
    if (!TYPES_CLIENT.includes(clientType)) {
      return res.status(400).json({ message: "Type de client invalide." });
    }
    if (secteur && !["public", "prive"].includes(secteur)) {
      return res.status(400).json({ message: "Secteur invalide." });
    }

    const contact = {};
    if (telephone) contact.telephone = String(telephone).trim();
    if (adresse) contact.adresse = String(adresse).trim();
    if (ville) contact.ville = String(ville).trim();
    if (email) {
      const emailNorm = String(email).trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(emailNorm)) {
        return res.status(400).json({ message: "Email invalide." });
      }
      contact.email = emailNorm;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Le rôle est TOUJOURS "client" : on ignore tout "role" envoyé dans le corps
    const user = await User.create({
      login: loginNorm,
      passwordHash,
      role: "client",
      nom: String(nom).trim(),
      clientType,
      secteur,
      creePar: "inscription",
      contact,
      actif: true,
    });

    res.status(201).json({ message: "Compte créé.", token: signToken(user), user: publicUser(user) });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Ce login ou cet email est déjà utilisé." });
    }
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// POST /api/auth/login  (client : login ; gérant : email)
router.post("/login", loginLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    // "identifiant" est le nouveau champ ; "login" reste accepté pour ne rien casser
    const identifiant = String(body.identifiant ?? body.login ?? "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!identifiant || !password) {
      return res.status(400).json({ message: "Identifiant et mot de passe requis." });
    }

    const parEmail = identifiant.includes("@");
    const user = await User.findOne(
      parEmail ? { "contact.email": identifiant, actif: true } : { login: identifiant, actif: true }
    );

    // Le gérant ne peut se connecter qu'avec son email (son login est facile à deviner)
    const autorise = user && !(user.role === "gerant" && !parEmail);
    const ok = autorise ? await bcrypt.compare(password, user.passwordHash).catch(() => false) : false;

    // Même message dans tous les cas d'échec
    if (!ok) return res.status(401).json({ message: "Identifiants incorrects." });

    user.derniereConnexion = new Date();
    await user.save();

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// GET /api/auth/me  (protégée : utile pour tester le token)
router.get("/me", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || !user.actif) return res.status(401).json({ message: "Compte introuvable." });
    res.json(publicUser(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

module.exports = router;