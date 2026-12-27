const { Schema, model } = require("mongoose");

// Une ligne de commande : on garde une copie du nom et du prix au moment de la commande,
// pour que l'historique reste correct même si le service est modifié ou supprimé plus tard.
const ligneSchema = new Schema(
  {
    serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    nom: { type: String, required: true },
    unite: { type: String, default: "" },
    prixUnitaire: { type: Number, default: null }, // null = sur devis
    quantite: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const commandeSchema = new Schema(
  {
    numero: { type: String, required: true, unique: true }, // ex. CMD-2026-0001
    clientId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    lignes: {
      type: [ligneSchema],
      validate: [(v) => v.length > 0, "Une commande doit contenir au moins une ligne."],
    },
    note: { type: String, default: "", maxlength: 1000 },
    total: { type: Number, default: 0 },        // somme des lignes qui ont un prix
    devis: { type: Boolean, default: false },   // true si au moins une ligne est sur devis
    statut: {
      type: String,
      enum: ["en_attente", "en_cours", "terminee", "annulee"],
      default: "en_attente",
    },
  },
  { collection: "commandes", versionKey: false, timestamps: true }
);

module.exports = model("Commande", commandeSchema);