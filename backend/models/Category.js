const { Schema, model } = require("mongoose");

const categorySchema = new Schema(
  { nom: String, slug: String, description: String, ordre: Number },
  { collection: "categories", versionKey: false }
);

module.exports = model("Category", categorySchema);