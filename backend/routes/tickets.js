const express = require("express");
const { isAuth } = require("../middleware/auth");
const Event = require("../models/Event");
const Ticket = require("../models/Ticket");

const router = express.Router();

function isExpiredByEndOfDay(dateValue) {
  if (!dateValue) return false;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return false;
  d.setHours(23, 59, 59, 999);
  return d.getTime() < Date.now();
}


router.post("/", isAuth, async (req, res) => {
  try {
    const { eventId, items } = req.body;

    if (!eventId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Petición inválida" });
    }

    const ev = await Event.findById(eventId);
    if (!ev) return res.status(404).json({ message: "Evento no encontrado" });

    const totalRequested = items.reduce(
      (acc, it) => acc + (Number(it.quantity) || 0),
      0
    );

    if (!totalRequested) {
      return res.status(400).json({ message: "Cantidad inválida" });
    }

    if (
      typeof ev.remainingTickets === "number" &&
      ev.remainingTickets < totalRequested
    ) {
      return res
        .status(400)
        .json({ message: "No hay suficientes entradas disponibles" });
    }

    const createdTickets = [];

    
    const snap = {
      title: ev.title || "",
      city: ev.city || "",
      venue: ev.venue || "",
      date: ev.date || null,
      imageUrl: ev.imageUrl || "",
      price: typeof ev.price === "number" ? ev.price : null,
    };

    for (const it of items) {
      const qty = Number(it.quantity) || 0;
      if (qty <= 0) continue;

      for (let i = 0; i < qty; i++) {
        const tk = await Ticket.create({
          user: req.user.id,
          event: ev._id,
          eventSnapshot: snap,
          ticketTypeName: it.ticketTypeName || "General",
          unitPrice: it.unitPrice ?? ev.price,
        });
        createdTickets.push(tk);
      }
    }

   
    if (typeof ev.remainingTickets === "number" && createdTickets.length > 0) {
      ev.remainingTickets -= createdTickets.length;
      if (ev.remainingTickets < 0) ev.remainingTickets = 0;
      await ev.save();
    }

    res.status(201).json({
      message: "Reserva realizada",
      tickets: createdTickets,
    });
  } catch (e) {
    console.error("Error creando tickets:", e);
    res.status(500).json({
      message: "No se pudo realizar la compra",
      error: e,
    });
  }
});


router.get("/me", isAuth, async (req, res) => {
  try {
    const tickets = await Ticket.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    const eventIds = Array.from(
      new Set(tickets.map((t) => String(t.event)).filter(Boolean))
    );

    const events = await Event.find({ _id: { $in: eventIds } }).lean();
    const eventMap = new Map(events.map((ev) => [String(ev._id), ev]));

    const groupsMap = new Map();

    for (const tk of tickets) {
      const evId = String(tk.event || "");
      if (!evId) continue;

      const ev = eventMap.get(evId) || null;

      let eventPayload;
      let deleted = false;

      if (ev) {
        eventPayload = {
          _id: ev._id,
          title: ev.title,
          city: ev.city,
          venue: ev.venue,
          date: ev.date,
          price: ev.price,
          totalTickets: ev.totalTickets,
          remainingTickets: ev.remainingTickets,
          imageUrl: ev.imageUrl,
          ticketTypes: ev.ticketTypes,
          deleted: false,
        };
      } else {
        deleted = true;
        const snap = tk.eventSnapshot || {};
        eventPayload = {
          _id: evId,
          title: snap.title || "Evento eliminado",
          city: snap.city || "-",
          venue: snap.venue || "-",
          date: snap.date || null,
          imageUrl: snap.imageUrl || "",
          price: typeof snap.price === "number" ? snap.price : null,
          deleted: true,
        };
      }

      if (!groupsMap.has(evId)) {
        groupsMap.set(evId, { event: eventPayload, tickets: [] });
      }

     
      const tkOut = { ...tk };
      if (deleted) {
        tkOut.status = "CANCELLED";
      }

      groupsMap.get(evId).tickets.push(tkOut);
    }

    res.json(Array.from(groupsMap.values()));
  } catch (e) {
    console.error("Error listando tickets:", e);
    res.status(500).json({
      message: "No se pudieron obtener las entradas",
      error: e,
    });
  }
});


router.post("/:id/cancel", isAuth, async (req, res) => {
  try {
    const tk = await Ticket.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!tk) return res.status(404).json({ message: "Ticket no encontrado" });

    if (tk.status === "CANCELLED") {
      return res.status(400).json({ message: "Ticket ya cancelado" });
    }

    tk.status = "CANCELLED";
    await tk.save();

    const ev = await Event.findById(tk.event);
    if (ev && typeof ev.remainingTickets === "number") {
      ev.remainingTickets += 1;
      if (ev.remainingTickets > ev.totalTickets) ev.remainingTickets = ev.totalTickets;
      await ev.save();
    }

    res.json({ message: "Ticket cancelado", ticket: tk });
  } catch (e) {
    console.error("Error cancelando ticket:", e);
    res.status(500).json({
      message: "No se pudo cancelar el ticket",
      error: e,
    });
  }
});


router.delete("/me/clear", isAuth, async (req, res) => {
  try {
    const tickets = await Ticket.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    const eventIds = Array.from(
      new Set(tickets.map((t) => String(t.event)).filter(Boolean))
    );

    const events = await Event.find({ _id: { $in: eventIds } }).lean();
    const eventMap = new Map(events.map((ev) => [String(ev._id), ev]));

    const perEvent = new Map();
    for (const tk of tickets) {
      const evId = String(tk.event || "");
      if (!evId) continue;
      if (!perEvent.has(evId)) perEvent.set(evId, []);
      perEvent.get(evId).push(tk);
    }

    const idsToDelete = [];

    for (const [evId, list] of perEvent.entries()) {
      const ev = eventMap.get(evId) || null;

      const eventDeleted = !ev;
      const eventExpired = ev?.date ? isExpiredByEndOfDay(ev.date) : false;

      const activeCount = list.filter((t) => t.status !== "CANCELLED").length;
      const allCancelled = list.length > 0 && activeCount === 0;

      const groupClearable = eventDeleted || eventExpired || allCancelled;

      if (groupClearable) {
        for (const tk of list) idsToDelete.push(tk._id);
      }
    }

    if (!idsToDelete.length) {
      return res.json({ message: "Nada que limpiar", deleted: 0 });
    }

    const result = await Ticket.deleteMany({
      _id: { $in: idsToDelete },
      user: req.user.id,
    });

    res.json({
      message: "Historial limpiado",
      deleted: result.deletedCount || 0,
    });
  } catch (e) {
    console.error("Error limpiando historial:", e);
    res.status(500).json({ message: "No se pudo limpiar el historial" });
  }
});

module.exports = router;