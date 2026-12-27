const nodemailer = require("nodemailer");

const port = Number(process.env.SMTP_PORT || 465);
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port,
  secure: port === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const TEXTS = {
  verify: {
    subject: "Votre code de vérification Atheer",
    intro: "Votre code de vérification est :",
    outro: "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.",
  },
  reset: {
    subject: "Réinitialisation de votre mot de passe Atheer",
    intro: "Votre code pour réinitialiser votre mot de passe est :",
    outro: "Si vous n'avez pas demandé cette réinitialisation, ignorez ce message : votre mot de passe ne sera pas modifié.",
  },
};

async function sendOtpEmail(to, nom, code, purpose = "verify") {
  const t = TEXTS[purpose] || TEXTS.verify;
  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject: t.subject,
    text: `Bonjour ${nom},\n\n${t.intro} ${code}\nIl est valable 10 minutes.\n\n${t.outro}`,
    html: `<p>Bonjour ${escapeHtml(nom)},</p>
           <p>${t.intro}</p>
           <p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p>
           <p>Il est valable 10 minutes.</p>
           <p style="color:#888">${t.outro}</p>`,
  });
}

module.exports = { sendOtpEmail };