require("dotenv").config();
const readline = require("readline");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");

// Pose une question dans le terminal (hidden = true : le texte tapé s'affiche en étoiles)
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.stdoutMuted = false;
    rl._writeToOutput = (str) => {
      if (rl.stdoutMuted) rl.output.write("*");
      else rl.output.write(str);
    };
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) console.log();
      resolve(answer);
    });
    rl.stdoutMuted = hidden;
  });
}

(async () => {
  try {
    const email = (await ask("Email de l'admin : ")).trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      console.error("Email invalide.");
      process.exit(1);
    }

    const password = await ask("Mot de passe (12 caractères minimum) : ", true);
    if (password.length < 12) {
      console.error("Mot de passe trop court (12 caractères minimum).");
      process.exit(1);
    }
    const confirm = await ask("Confirmez le mot de passe : ", true);
    if (confirm !== password) {
      console.error("Les deux mots de passe sont différents.");
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connecté à", mongoose.connection.name);

    const passwordHash = await bcrypt.hash(password, 12);

    let admin = await User.findOne({ role: "gerant" });
    if (!admin) {
      admin = new User({
        role: "gerant",
        nom: "Gérant Imprimerie Atheer",
        login: "gerant.atheer",
        actif: true,
      });
    }
    admin.passwordHash = passwordHash;
    admin.set("contact.email", email);
    admin.actif = true;
    await admin.save();

    console.log("Admin enregistré :", email);
    await mongoose.disconnect();
  } catch (err) {
    if (err.code === 11000) console.error("Cet email est déjà utilisé par un autre compte.");
    else console.error("Erreur :", err.message);
    process.exit(1);
  }
})();