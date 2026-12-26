const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function ensureAdminAccount() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email && !password) {
    console.info("Compte administrateur non initialisé : configurez ADMIN_EMAIL et ADMIN_PASSWORD.");
    return;
  }
  if (!email || typeof password !== "string") {
    throw new Error("ADMIN_EMAIL et ADMIN_PASSWORD doivent être configurés ensemble.");
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    throw new Error("ADMIN_EMAIL doit être une adresse email valide.");
  }
  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD doit contenir au moins 12 caractères.");
  }

  const existingAdmin = await User.findOne({ "contact.email": email });
  if (existingAdmin && existingAdmin.role !== "gerant") {
    throw new Error("ADMIN_EMAIL est déjà associé à un compte non administrateur.");
  }

  if (existingAdmin) {
    let updated = false;
    if (!await bcrypt.compare(password, existingAdmin.passwordHash)) {
      existingAdmin.passwordHash = await bcrypt.hash(password, 12);
      updated = true;
    }
    if (!existingAdmin.nom) {
      existingAdmin.nom = "Administrateur";
      updated = true;
    }
    if (!existingAdmin.actif) {
      existingAdmin.actif = true;
      updated = true;
    }
    if (updated) await existingAdmin.save();
    console.info("Compte administrateur configuré.");
    return;
  }

  await User.create({
    passwordHash: await bcrypt.hash(password, 12),
    role: "gerant",
    nom: "Administrateur",
    creePar: "gerant",
    contact: { email },
    actif: true,
  });
  console.info("Compte administrateur créé.");
}

module.exports = ensureAdminAccount;
