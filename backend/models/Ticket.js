const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },

    
    eventSnapshot: {
      title: { type: String, default: "" },
      city: { type: String, default: "" },
      venue: { type: String, default: "" },
      date: { type: Date, default: null },
      imageUrl: { type: String, default: "" },
      price: { type: Number, default: null },
    },

   
    ticketTypeName: {
      type: String,
      default: "General",
    },

   
    unitPrice: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "CANCELLED"],
      default: "ACTIVE",
    },

    
    qrCode: {
      type: String,
      unique: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Generar un qrCode único si no existe
ticketSchema.pre("validate", function (next) {
  if (!this.qrCode) {
    this.qrCode = `${this._id.toString()}-${Date.now()}`;
  }
  next();
});

module.exports = mongoose.model("Ticket", ticketSchema);