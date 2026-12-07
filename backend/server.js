require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const connectDB = require("./config/db");

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
  console.error("Il manque MONGODB_URI ou JWT_SECRET dans le fichier .env");
  process.exit(1);
}

const app = express();
app.use(helmet());
app.use(cors());                       // à restreindre quand le frontend existera
app.use(express.json({ limit: "100kb" }));

app.get("/", (req, res) => res.json({ message: "API Imprimerie Atheer" }));
app.use("/api", require("./routes/catalogue"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/admin", require("./routes/admin"));

app.use((req, res) => res.status(404).json({ message: "Route introuvable." }));
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "JSON invalide." });
  }
  console.error(err);
  res.status(500).json({ message: "Erreur serveur." });
});

const PORT = process.env.PORT || 3000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Serveur démarré sur http://localhost:${PORT}`));
});