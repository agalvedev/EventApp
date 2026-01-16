
import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

import ConfirmModal from "../components/ConfirmModal";
import LoadingModal from "../components/LoadingModal";

const API_BASE = "http://10.0.2.2:5000/api";

export default function TicketGroupDetailScreen({ route, navigation }) {
  const { event, tickets: initialTickets } = route.params;
  const [tickets, setTickets] = useState(initialTickets || []);

  const [loading, setLoading] = useState(false);

  const [confirmVisible, setConfirmVisible] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({
    title: "",
    message: "",
    destructive: true,
    confirmText: "Aceptar",
    cancelText: "Cancelar",
    onConfirm: () => {},
  });

  const openConfirm = ({
    title,
    message,
    destructive = true,
    confirmText = "Aceptar",
    cancelText = "Cancelar",
    onConfirm,
  }) => {
    setConfirmConfig({ title, message, destructive, confirmText, cancelText, onConfirm });
    setConfirmVisible(true);
  };

  const closeConfirm = () => setConfirmVisible(false);

  const isExpired = useMemo(() => {
    if (!event?.date) return false;
    return new Date(event.date) < new Date();
  }, [event]);

 
  const stats = useMemo(() => {
    const total = tickets.length;

    const activeUsable = tickets.filter(
      (t) => t.status === "ACTIVE" && !isExpired
    ).length;

    const cancelled = tickets.filter((t) => t.status === "CANCELLED").length;

  
    return { total, activeUsable, cancelled };
  }, [tickets, isExpired]);

  const doCancel = async (ticketId) => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const res = await axios.post(
        `${API_BASE}/tickets/${ticketId}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const updated = res.data.ticket;

      setTickets((prev) =>
        prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t))
      );
    } catch (err) {
      console.log("Error cancelando ticket:", err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  const doCancelAllActiveUsable = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const activeUsableTickets = tickets.filter(
        (t) => t.status === "ACTIVE" && !isExpired
      );

      for (const tk of activeUsableTickets) {
        try {
          const res = await axios.post(
            `${API_BASE}/tickets/${tk._id}/cancel`,
            {},
            { headers: { Authorization: `Bearer ${token}` } }
          );
          const updated = res.data.ticket;

          setTickets((prev) =>
            prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t))
          );
        } catch (e) {
          console.log("Error cancelando una entrada:", e.response?.data || e.message);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const askCancelOne = (ticketId) => {
    openConfirm({
      title: "Cancelar entrada",
      message: "¿Seguro que quieres cancelar esta entrada? Esta acción no se puede deshacer.",
      destructive: true,
      confirmText: "Sí, cancelar",
      cancelText: "No, volver",
      onConfirm: async () => {
        closeConfirm();
        await doCancel(ticketId);
      },
    });
  };

  const askCancelAllActiveUsable = () => {
    if (!stats.activeUsable) return;

    openConfirm({
      title: "Cancelar entradas",
      message: `Vas a cancelar ${stats.activeUsable} entradas activas de este evento. ¿Continuar?`,
      destructive: true,
      confirmText: "Sí, cancelar",
      cancelText: "No, volver",
      onConfirm: async () => {
        closeConfirm();
        await doCancelAllActiveUsable();
      },
    });
  };

  const renderTicket = ({ item, index }) => {
    const created =
      item.createdAt &&
      new Date(item.createdAt).toLocaleString("es-ES", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

    const isCancelled = item.status === "CANCELLED";

  
    const effectiveExpired = isExpired && !isCancelled;
    const showCancel = !isCancelled && !isExpired;

    return (
      <View style={[styles.ticketCard, (isCancelled || effectiveExpired) && styles.ticketCardMuted]}>
        <View style={styles.ticketHeader}>
          <View>
            <Text style={styles.ticketTitle}>
              Entrada #{index + 1} · {item.ticketTypeName || "General"}
            </Text>
            {created ? <Text style={styles.ticketDate}>{created}</Text> : null}
          </View>
          <Text style={styles.ticketPrice}>
            {item.unitPrice?.toFixed(2) || "--"} €
          </Text>
        </View>

        <View style={styles.ticketFooter}>
          <Text
            style={[
              styles.status,
              isCancelled ? styles.statusCancelled : effectiveExpired ? styles.statusExpired : styles.statusActive,
            ]}
          >
            {isCancelled ? "CANCELADA" : effectiveExpired ? "EXPIRADA" : "ACTIVA"}
          </Text>

          <View style={styles.actionsRow}>
            <TouchableOpacity onPress={() => navigation.navigate("TicketQr", { ticket: item, event })}>
              <Text style={styles.qrLink}>Ver QR</Text>
            </TouchableOpacity>

            {showCancel && (
              <TouchableOpacity style={styles.cancelButton} onPress={() => askCancelOne(item._id)}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.eventCard}>
        <View style={styles.eventHeaderRow}>
          <Text style={styles.eventTitle}>{event?.title || "Evento"}</Text>
          {isExpired && (
            <View style={styles.expiredPill}>
              <Text style={styles.expiredPillText}>EXPIRADO</Text>
            </View>
          )}
        </View>

        <Text style={styles.eventSub}>
          {event?.city || "-"} · {event?.venue || "-"}
        </Text>

        {event?.date ? (
          <Text style={styles.eventDate}>
            {new Date(event.date).toLocaleDateString("es-ES", {
              weekday: "long",
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </Text>
        ) : null}

        <View style={styles.statsRow}>
          <Text style={styles.statsText}>Entradas totales: {stats.total}</Text>
          <Text style={styles.statsText}>
            Activas: {stats.activeUsable} · Canceladas: {stats.cancelled}
          </Text>
        </View>

        {stats.activeUsable > 0 && (
          <TouchableOpacity style={styles.cancelAllButton} onPress={askCancelAllActiveUsable}>
            <Text style={styles.cancelAllText}>Cancelar todas las activas</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={tickets}
        keyExtractor={(item) => item._id}
        renderItem={renderTicket}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
      />

      <ConfirmModal
        visible={confirmVisible}
        title={confirmConfig.title}
        message={confirmConfig.message}
        destructive={confirmConfig.destructive}
        confirmText={confirmConfig.confirmText}
        cancelText={confirmConfig.cancelText}
        onCancel={closeConfirm}
        onConfirm={confirmConfig.onConfirm}
      />

      <LoadingModal visible={loading} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },

  eventCard: {
    backgroundColor: "#fff",
    padding: 16,
    margin: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  eventHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  eventTitle: { fontSize: 18, fontWeight: "bold", color: "#9D69A3", flex: 1 },
  eventSub: { fontSize: 14, color: "#666", marginTop: 4 },
  eventDate: { fontSize: 14, color: "#444", marginTop: 6, textTransform: "capitalize" },

  expiredPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#9D69A3",
  },
  expiredPillText: {
    color: "#9D69A3",
    fontWeight: "800",
    fontSize: 11,
    letterSpacing: 0.6,
  },

  statsRow: { marginTop: 10 },
  statsText: { fontSize: 13, color: "#555" },

  cancelAllButton: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: "flex-start",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#C62828",
  },
  cancelAllText: { color: "#C62828", fontWeight: "600", fontSize: 13 },

  ticketCard: { backgroundColor: "#fff", borderRadius: 10, padding: 12, marginBottom: 10 },
  ticketCardMuted: { opacity: 0.6 },

  ticketHeader: { flexDirection: "row", justifyContent: "space-between" },
  ticketTitle: { fontSize: 15, fontWeight: "600", color: "#222" },
  ticketDate: { fontSize: 12, color: "#777", marginTop: 2 },
  ticketPrice: { fontSize: 15, color: "#9D69A3", fontWeight: "700" },

  ticketFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },

  status: { fontSize: 12, fontWeight: "700" },
  statusActive: { color: "#2e7d32" },
  statusCancelled: { color: "#c62828" },
  statusExpired: { color: "#9D69A3" },

  actionsRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  qrLink: { color: "#9D69A3", fontSize: 13, fontWeight: "600" },

  cancelButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#C62828",
  },
  cancelButtonText: { color: "#C62828", fontSize: 12, fontWeight: "600" },
});