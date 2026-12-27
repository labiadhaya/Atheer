const { Schema, model } = require("mongoose");

const otpSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // "verify" = confirmation de l'e-mail à l'inscription, "reset" = mot de passe oublié
    purpose: { type: String, enum: ["verify", "reset"], required: true },
    email: { type: String, lowercase: true, trim: true, required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
    lastSentAt: { type: Date, default: Date.now },
  },
  { collection: "otps", versionKey: false, timestamps: true }
);

// Un seul code par utilisateur et par usage
otpSchema.index({ userId: 1, purpose: 1 }, { unique: true });

// MongoDB supprime automatiquement le document une fois expiresAt dépassé
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = model("Otp", otpSchema);