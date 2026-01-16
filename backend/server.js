const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Ruta de prueba
app.get("/", (req, res) => {
  res.send("Backend funcionando");
});

// Rutas (importadas)
const authRoutes = require("./routes/auth");
const eventRoutes = require("./routes/events");
const ticketRoutes = require("./routes/tickets");

// Conexión a MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Conectado a MongoDB");

    // Rutas principales
    app.use("/api/auth", authRoutes);
    app.use("/api/events", eventRoutes);
    app.use("/api/tickets", ticketRoutes);

    // Inicio del servidor
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () =>
      console.log("Servidor corriendo en http://localhost:${PORT}")
    );
  })
  .catch(err => console.error("Error conectando a MongoDB:", err));