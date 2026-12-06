const { Schema, model } = require("mongoose");

const serviceSchema = new Schema(
  {
    categoryId: Schema.Types.ObjectId,
    categorySlug: String,
    nom: String,
    slug: String,
    description: String,
    unite: String,
    prixIndicatif: Schema.Types.Decimal128,
    options: [String],
    imageUrl: String,
    actif: Boolean,
  },
  {
    collection: "services",
    versionKey: false,
    toJSON: {
      // Decimal128 -> nombre normal dans la réponse JSON
      transform: (doc, ret) => {
        if (ret.prixIndicatif) ret.prixIndicatif = parseFloat(ret.prixIndicatif.toString());
        return ret;
      },
    },
  }
);

module.exports = model("Service", serviceSchema);