const { Schema, model } = require("mongoose");

const userSchema = new Schema(
  {
    login: { type: String, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["client", "gerant"], required: true },
    nom: { type: String, required: true, trim: true },
    clientType: {
      type: String,
      enum: ["lycee", "college", "ecole_primaire", "association",
             "administration", "auto_ecole", "garderie", "citoyen"],
    },
    secteur: { type: String, enum: ["public", "prive"] },
    creePar: { type: String, enum: ["inscription", "gerant"] },
    contact: {
      telephone: String,
      email: { type: String, lowercase: true, trim: true },
      adresse: String,
      ville: String,
    },
    actif: { type: Boolean, default: true },
    // false tant que le client n'a pas confirmé son e-mail (le défaut true garde les anciens comptes valides)
    emailVerifie: { type: Boolean, default: true },
    derniereConnexion: Date,
  },
  { collection: "users", versionKey: false, timestamps: true }
);

module.exports = model("User", userSchema);