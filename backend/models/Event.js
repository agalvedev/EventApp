// backend/models/Event.js
const mongoose = require("mongoose");

const ticketTypeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },       // General etc
    price: { type: Number, required: true },      // precio de ese tipo
    description: { type: String, default: "" },   // ventajas / zona
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: "" },
    venue: { type: String, required: true },
    city: { type: String, required: true },
    date: { type: Date, required: true },
    price: { type: Number, required: true },      // precio base / referencia
    totalTickets: { type: Number, required: true },
    imageUrl: { type: String, default: "" },
    remainingTickets: { type: Number, required: true },
    ticketTypes: { type: [ticketTypeSchema], default: [] },
  },
  { timestamps: true }
);

// Defaults
eventSchema.pre("validate", function (next) {
  if (!this.ticketTypes || this.ticketTypes.length === 0) {
    this.ticketTypes = [
      {
        name: "General",
        price: this.price || 0,
        description: "Entrada general.",
      },
    ];
  }
  if (this.remainingTickets == null) {
    this.remainingTickets = this.totalTickets;
  }
  next();
});

module.exports = mongoose.model("Event", eventSchema);