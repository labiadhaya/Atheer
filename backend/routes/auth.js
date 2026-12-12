const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const User = require("../models/User");
const Otp = require("../models/Otp");
const { authenticate } = require("../middleware/auth");
const { issueOtp, checkOtp, RESEND_COOLDOWN_MS } = require("../services/otp");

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

// Limite pour la vérification / le renvoi / la réinitialisation par code
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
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

// Mêmes règles que le formulaire d'inscription (frontend/src/utils/authValidation.js)
function passwordRuleError(p) {
  if (typeof p !== "string" || p.length < 8) return "Le mot de passe doit contenir au moins 8 caractères.";
  if (!/[A-Z]/.test(p)) return "Ajoutez au moins une majuscule.";
  if (!/[a-z]/.test(p)) return "Ajoutez au moins une minuscule.";
  if (!/[0-9]/.test(p)) return "Ajoutez au moins un chiffre.";
  if (!/[@#!]/.test(p)) return "Ajoutez au moins un caractère spécial : @, # ou !.";
  return "";
}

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

    // L'e-mail est obligatoire : c'est là que le code est envoyé
    const emailNorm = String(email || "").trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(emailNorm)) {
      return res.status(400).json({ message: "Email invalide." });
    }
    contact.email = emailNorm;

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
      emailVerifie: false,
    });

    // Un échec d'envoi ne doit pas annuler la création du compte
    let emailSent = true;
    try {
      await issueOtp(user, "verify");
    } catch (mailErr) {
      emailSent = false;
      console.error("Envoi OTP échoué :", mailErr.message);
    }

    res.status(201).json({
      message: emailSent
        ? "Compte créé. Un code de vérification a été envoyé à votre e-mail."
        : "Compte créé, mais l'e-mail n'a pas pu être envoyé. Demandez un nouveau code.",
      needsVerification: true,
      login: user.login,
      emailSent,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Ce login ou cet email est déjà utilisé." });
    }
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// POST /api/auth/verify-otp  (confirme l'e-mail avec le code reçu)
router.post("/verify-otp", otpLimiter, async (req, res) => {
  try {
    const login = String(req.body?.login || "").trim().toLowerCase();
    const code = String(req.body?.code || "").trim();
    if (!login || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Code invalide." });
    }

    const user = await User.findOne({ login, role: "client" });
    if (!user || user.emailVerifie !== false) {
      return res.status(400).json({ message: "Code invalide ou expiré." });
    }

    const check = await checkOtp(user._id, "verify", code);
    if (check.error) return res.status(check.error.status).json({ message: check.error.message });

    user.emailVerifie = true;
    await user.save();
    await Otp.deleteOne({ _id: check.otp._id });

    res.json({ message: "E-mail vérifié. Vous pouvez vous connecter." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// POST /api/auth/resend-otp  (renvoie un nouveau code de vérification)
router.post("/resend-otp", otpLimiter, async (req, res) => {
  try {
    const login = String(req.body?.login || "").trim().toLowerCase();
    const user = login ? await User.findOne({ login, role: "client" }) : null;

    // Même réponse dans tous les cas, pour ne pas révéler quels comptes existent
    const generic = { message: "Si le compte existe, un nouveau code a été envoyé." };
    if (!user || user.emailVerifie !== false) return res.json(generic);

    const existing = await Otp.findOne({ userId: user._id, purpose: "verify" });
    if (existing) {
      const wait = RESEND_COOLDOWN_MS - (Date.now() - existing.lastSentAt.getTime());
      if (wait > 0) {
        return res.status(429).json({
          message: `Patientez ${Math.ceil(wait / 1000)} s avant de redemander un code.`,
        });
      }
    }

    await issueOtp(user, "verify");
    res.json(generic);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Impossible d'envoyer l'e-mail pour le moment." });
  }
});

// POST /api/auth/forgot-password  (envoie un code de réinitialisation)
router.post("/forgot-password", otpLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: "Email invalide." });
    }

    // Même réponse que le compte existe ou non, pour ne pas révéler les comptes
    const generic = { message: "Si un compte existe avec cet e-mail, un code vient d'être envoyé." };

    const user = await User.findOne({ "contact.email": email, role: "client", actif: true });
    if (!user || user.emailVerifie === false) return res.json(generic);

    // Délai entre deux envois : silencieux, pour ne rien révéler
    const existing = await Otp.findOne({ userId: user._id, purpose: "reset" });
    if (existing && Date.now() - existing.lastSentAt.getTime() < RESEND_COOLDOWN_MS) {
      return res.json(generic);
    }

    try {
      await issueOtp(user, "reset");
    } catch (mailErr) {
      console.error("Envoi du code de réinitialisation échoué :", mailErr.message);
    }
    res.json(generic);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur." });
  }
});

// POST /api/auth/reset-password  (code + nouveau mot de passe)
router.post("/reset-password", otpLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const code = String(req.body?.code || "").trim();
    const password = req.body?.password;

    if (!/^\S+@\S+\.\S+$/.test(email) || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Code invalide." });
    }
    const pwdError = passwordRuleError(password);
    if (pwdError) return res.status(400).json({ message: pwdError });

    const user = await User.findOne({ "contact.email": email, role: "client", actif: true });
    if (!user || user.emailVerifie === false) {
      return res.status(400).json({ message: "Code invalide ou expiré." });
    }

    const check = await checkOtp(user._id, "reset", code);
    if (check.error) return res.status(check.error.status).json({ message: check.error.message });

    user.passwordHash = await bcrypt.hash(password, 12);
    await user.save();
    await Otp.deleteOne({ _id: check.otp._id });

    res.json({ message: "Mot de passe modifié. Vous pouvez vous connecter." });
  } catch (err) {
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

    // Mot de passe correct mais e-mail pas encore vérifié
    if (user.emailVerifie === false) {
      return res.status(403).json({
        message: "Veuillez vérifier votre adresse e-mail avant de vous connecter.",
        needsVerification: true,
        login: user.login,
      });
    }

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