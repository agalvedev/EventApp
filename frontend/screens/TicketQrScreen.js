
import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";

export default function TicketQrScreen({ route }) {
  const { ticket, event } = route.params;

  // Valor único del QR, ligado al ticket
  const qrValue = useMemo(
    () =>
      JSON.stringify({
        ticketId: ticket._id,
        eventId: event._id,
        userId: ticket.user,
        type: ticket.ticketTypeName || "General",
        createdAt: ticket.createdAt,
        status: ticket.status,
      }),
    [ticket, event]
  );

  const created =
    ticket.createdAt &&
    new Date(ticket.createdAt).toLocaleString("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const isCancelled = ticket.status === "CANCELLED";

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.eventTitle}>{event.title}</Text>
        <Text style={styles.eventSub}>
          {event.city} · {event.venue}
        </Text>

        {event.date ? (
          <Text style={styles.eventDate}>
            {new Date(event.date).toLocaleDateString("es-ES", {
              weekday: "long",
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </Text>
        ) : null}
      </View>

      <View style={styles.qrContainer}>
        <View style={styles.qrCard}>
          <QRCode value={qrValue} size={220} />

          <Text style={styles.ticketLabel}>
            Entrada · {ticket.ticketTypeName || "General"}
          </Text>
          <Text style={styles.ticketPrice}>
            {ticket.unitPrice?.toFixed(2) || "--"} €
          </Text>

          {created ? (
            <Text style={styles.createdAt}>Comprada el {created}</Text>
          ) : null}

          <Text
            style={[
              styles.status,
              isCancelled ? styles.statusCancelled : styles.statusActive,
            ]}
          >
            {isCancelled ? "CANCELADA" : "ACTIVA"}
          </Text>

          <Text style={styles.helpText}>
            Muestra este código en la entrada del evento.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  card: {
    backgroundColor: "#fff",
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  eventTitle: { fontSize: 18, fontWeight: "bold", color: "#693668" },
  eventSub: { fontSize: 14, color: "#666", marginTop: 4 },
  eventDate: {
    fontSize: 14,
    color: "#444",
    marginTop: 6,
    textTransform: "capitalize",
  },
  qrContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  qrCard: {
    backgroundColor: "#fff",
    padding: 24,
    borderRadius: 16,
    alignItems: "center",
    width: "100%",
    shadowColor: "#693668",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  ticketLabel: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: "600",
    color: "#222",
  },
  ticketPrice: {
    marginTop: 4,
    fontSize: 16,
    color: "#693668",
    fontWeight: "700",
  },
  createdAt: {
    marginTop: 8,
    fontSize: 12,
    color: "#777",
  },
  status: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "700",
  },
  statusActive: {
    color: "#2e7d32",
  },
  statusCancelled: {
    color: "#c62828",
  },
  helpText: {
    marginTop: 12,
    fontSize: 12,
    color: "#666",
    textAlign: "center",
  },
});