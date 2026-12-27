const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const Otp = require("../models/Otp");
const { sendOtpEmail } = require("../config/mailer");

const OTP_TTL_MS = 10 * 60 * 1000;        // validité du code : 10 minutes
const RESEND_COOLDOWN_MS = 60 * 1000;     // délai minimum entre deux envois
const MAX_ATTEMPTS = 5;                   // essais autorisés par code

// Génère un code, le stocke haché et l'envoie par e-mail.
// purpose : "verify" (inscription) ou "reset" (mot de passe oublié)
async function issueOtp(user, purpose = "verify") {
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  const codeHash = await bcrypt.hash(code, 10);
  const email = user.contact.email;

  await Otp.findOneAndUpdate(
    { userId: user._id, purpose },
    {
      userId: user._id,
      purpose,
      email,
      codeHash,
      attempts: 0,
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      lastSentAt: new Date(),
    },
    { upsert: true }
  );

  await sendOtpEmail(email, user.nom, code, purpose);
}

// Vérifie un code. Retourne { otp } si correct, sinon { error: { status, message } }.
async function checkOtp(userId, purpose, code) {
  // On compte la tentative avant de comparer (opération atomique)
  const otp = await Otp.findOneAndUpdate(
    { userId, purpose },
    { $inc: { attempts: 1 } },
    { returnDocument: "after" }
  );
  if (!otp || otp.expiresAt < new Date()) {
    return { error: { status: 400, message: "Code expiré. Demandez un nouveau code." } };
  }
  if (otp.attempts > MAX_ATTEMPTS) {
    return { error: { status: 429, message: "Trop d'essais. Demandez un nouveau code." } };
  }
  const ok = await bcrypt.compare(code, otp.codeHash);
  if (!ok) return { error: { status: 400, message: "Code incorrect." } };
  return { otp };
}

module.exports = { issueOtp, checkOtp, OTP_TTL_MS, RESEND_COOLDOWN_MS, MAX_ATTEMPTS };