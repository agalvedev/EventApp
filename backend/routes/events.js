const express = require("express");
const Event = require("../models/Event");
const Ticket = require("../models/Ticket");
const { isAuth, isAdmin } = require("../middleware/auth");

const router = express.Router();

// Crear evento 
router.post("/", isAuth, isAdmin, async (req, res) => {
  try {
    const ev = await Event.create(req.body);
    res.status(201).json(ev);
  } catch (e) {
    res.status(400).json({ message: "No se pudo crear el evento", error: e });
  }
});

// Listar eventos 
router.get("/", async (_req, res) => {
  const events = await Event.find().sort({ date: 1 }).lean();
  res.json(events);
});

// Obtener evento por id 
router.get("/:id", async (req, res) => {
  try {
    const ev = await Event.findById(req.params.id).lean();
    if (!ev) return res.status(404).json({ message: "Evento no encontrado" });
    res.json(ev);
  } catch (e) {
    res.status(400).json({ message: "ID inválido" });
  }
});

// Actualizar evento 
router.put("/:id", isAuth, isAdmin, async (req, res) => {
  try {
    const ev = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!ev) return res.status(404).json({ message: "Evento no encontrado" });
    res.json(ev);
  } catch (e) {
    res.status(400).json({ message: "No se pudo actualizar", error: e });
  }
});

// Eliminar evento 
router.delete("/:id", isAuth, isAdmin, async (req, res) => {
  try {
    const eventId = req.params.id;

    // 1) Cancelar todas las entradas activas de ese evento
    await Ticket.updateMany(
      { event: eventId, status: "ACTIVE" },
      { $set: { status: "CANCELLED" } }
    );

    
    const ev = await Event.findByIdAndDelete(eventId);
    if (!ev) return res.status(404).json({ message: "Evento no encontrado" });

    res.json({ message: "Evento eliminado" });
  } catch (e) {
    res.status(400).json({ message: "No se pudo eliminar", error: e });
  }
});

// Seed de ejemplo
router.post("/__seed", async (_req, res) => {
  try {
    await Event.deleteMany({});

    const sample = [
      {
        title: "Coldplay – Moon Music Tour",
        description: "Gira mundial",
        venue: "Wanda Metropolitano",
        city: "Madrid",
        date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
        price: 95,
        totalTickets: 50000,
        remainingTickets: 50000,
        imageUrl: "madrid.jpg",
        ticketTypes: [
          { name: "General", price: 95, description: "Asiento estándar en grada lateral." },
          { name: "VIP", price: 150, description: "Zona cercana al escenario y acceso prioritario." },
          { name: "Palco", price: 220, description: "Palco privado con mejor visibilidad y servicios extra." },
        ],
      },
      {
        title: "Arctic Monkeys – Live",
        description: "Noche indie",
        venue: "Palau Sant Jordi",
        city: "Barcelona",
        date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 45),
        price: 60,
        totalTickets: 18000,
        remainingTickets: 18000,
        imageUrl: "barcelona.jpg",
        ticketTypes: [
          { name: "General", price: 60, description: "Pista general, de pie." },
          { name: "VIP", price: 100, description: "Acceso a zona elevada con mejor sonido y visibilidad." },
        ],
      },
      {
        title: "The Weeknd – After Hours Tour",
        description: "After Hours til Dawn",
        venue: "Estadio da Luz",
        city: "Lisboa",
        date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 80),
        price: 120,
        totalTickets: 65000,
        remainingTickets: 65000,
        imageUrl: "estadiodaluz.jpg",
        ticketTypes: [
          { name: "General", price: 120, description: "Gradas superiores, buena visibilidad general." },
          { name: "VIP", price: 190, description: "Zona central baja, sonido y visión premium." },
          { name: "Golden Circle", price: 260, description: "Justo delante del escenario, experiencia completa." },
        ],
      },
    ];

    const inserted = await Event.insertMany(sample);
    res.json(inserted);
  } catch (e) {
    console.error("Seed error:", e);
    res.status(500).json({ message: "Seed error", error: e });
  }
});

module.exports = router;