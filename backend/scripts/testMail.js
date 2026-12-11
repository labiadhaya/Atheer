require("dotenv").config();
const nodemailer = require("nodemailer");

(async () => {
  const port = Number(process.env.SMTP_PORT || 465);
  const t = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await t.verify();
  console.log("Connexion SMTP OK");
  await t.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: process.env.SMTP_USER,
    subject: "Test Atheer",
    text: "Si vous lisez ceci, l'envoi fonctionne.",
  });
  console.log("Email envoyé à", process.env.SMTP_USER);
})().catch((e) => {
  console.error("Erreur SMTP :", e.message);
  process.exit(1);
});