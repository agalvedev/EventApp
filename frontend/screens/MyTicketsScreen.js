import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

import ConfirmModal from "../components/ConfirmModal";
import LoadingModal from "../components/LoadingModal";

const API_BASE = "http://10.0.2.2:5000/api";

function isExpiredByEndOfDay(dateValue) {
  if (!dateValue) return false;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return false;
  d.setHours(23, 59, 59, 999);
  return d.getTime() < Date.now();
}

export default function MyTicketsScreen({ navigation }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  const [clearing, setClearing] = useState(false);

  const [confirmVisible, setConfirmVisible] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({
    title: "",
    message: "",
    destructive: false,
    confirmText: "LIMPIAR",
    cancelText: "VOLVER",
    onConfirm: () => {},
  });

  const fetchTickets = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setGroups([]);
        setLoading(false);
        return;
      }

      const res = await axios.get(`${API_BASE}/tickets/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setGroups(res.data || []);
    } catch (err) {
      console.log("Error cargando tickets:", err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      setLoading(true);
      fetchTickets();
    });
    return unsubscribe;
  }, [navigation, fetchTickets]);

  const openConfirm = ({ title, message, destructive, confirmText, cancelText, onConfirm }) => {
    setConfirmConfig({
      title,
      message,
      destructive: !!destructive,
      confirmText: confirmText || "LIMPIAR",
      cancelText: cancelText || "VOLVER",
      onConfirm,
    });
    setConfirmVisible(true);
  };

  const closeConfirm = () => setConfirmVisible(false);

  const clearableExists = useMemo(() => {
    return groups.some((g) => {
      const ev = g.event;
      const tickets = g.tickets || [];

      const expired = isExpiredByEndOfDay(ev?.date);
      const deleted = !!ev?.deleted;

      const activeCount = tickets.filter((t) => t.status !== "CANCELLED").length;
      const allCancelled = tickets.length > 0 && activeCount === 0;

      return expired || deleted || allCancelled;
    });
  }, [groups]);

  const handleClear = async () => {
    try {
      setClearing(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      await axios.delete(`${API_BASE}/tickets/me/clear`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      
      setLoading(true);
      await fetchTickets();
    } catch (err) {
      console.log("Error limpiando historial:", err.response?.data || err.message);
    } finally {
      setClearing(false);
      setLoading(false);
    }
  };

  const renderGroup = ({ item }) => {
    const { event, tickets } = item;

    const expired = isExpiredByEndOfDay(event?.date);
    const deleted = !!event?.deleted;

    const activeTickets = (tickets || []).filter((t) => t.status !== "CANCELLED");
    const activeCount = activeTickets.length;

    const allCancelled = (tickets || []).length > 0 && activeCount === 0;

    const lastActive = activeTickets[0];
    const lastType = lastActive?.ticketTypeName;

    const rightLabel = activeCount > 0 ? `x${activeCount}` : "Sin activas";

    let pill = null;
    if (deleted) pill = { text: "CANCELADO", style: styles.pillCancelled, textStyle: styles.pillCancelledText};
    else if (expired) pill = { text: "EXPIRADO", style: styles.pillExpired, textStyle: styles.pillExpiredText };
    else if (allCancelled) pill = { text: "CANCELADO", style: styles.pillCancelled, textStyle: styles.pillCancelledText };

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() =>
          navigation.navigate("TicketGroupDetail", {
            event,
            tickets,
          })
        }
      >
        <View style={styles.headerRow}>
          <Text style={styles.title} numberOfLines={2}>
            {event?.title || "Evento"}
          </Text>

          {pill ? (
            <View style={[styles.pillBase, pill.style]}>
              <Text style={[styles.pillTextBase, pill.textStyle]}>{pill.text}</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.sub}>
          {event?.city || "-"} · {event?.venue || "-"}
        </Text>

        {!!event?.date ? (
          <Text style={styles.date}>
            {new Date(event.date).toLocaleDateString("es-ES", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </Text>
        ) : null}

        {!!deleted && (
          <Text style={styles.deletedHint}>Evento cancelado</Text>
        )}

        {lastType && (
          <Text style={styles.lastType}>{lastType}</Text>
        )}

        <View style={styles.footerRow}>
          <View />
          <Text
            style={[
              styles.rightLabel,
              activeCount === 0 && styles.rightLabelNoActive,
            ]}
          >
            {rightLabel}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const ListFooter = () => {
    if (!clearableExists) return <View style={{ height: 6 }} />;

    return (
      <View style={styles.footerWrap}>
        <TouchableOpacity
          onPress={() =>
            openConfirm({
              title: "Limpiar historial",
              message:
                "Esto borrará definitivamente las entradas expiradas, de eventos eliminados, o grupos sin entradas activas. ¿Continuar?",
              destructive: false, 
              confirmText: "LIMPIAR",
              cancelText: "VOLVER",
              onConfirm: async () => {
                closeConfirm();
                await handleClear();
              },
            })
          }
          disabled={clearing}
          style={{ paddingVertical: 12 }}
        >
          <Text style={styles.clearText}>LIMPIAR</Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text style={{ marginTop: 8 }}>Cargando entradas...</Text>
      </SafeAreaView>
    );
  }

  if (!groups.length) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={{ color: "#777" }}>Todavía no tienes entradas</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={groups}
        keyExtractor={(item) => String(item.event?._id || Math.random())}
        renderItem={renderGroup}
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        ListFooterComponent={<ListFooter />}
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

      
      <LoadingModal visible={clearing} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    shadowColor: "#693668",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },

  title: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#693668",
    flex: 1,
    paddingRight: 6,
  },

  sub: { fontSize: 14, color: "#666", marginTop: 2 },
  date: { fontSize: 13, color: "#777", marginTop: 4 },
  deletedHint: { fontSize: 12, color: "#999", marginTop: 6, fontWeight: "600" },
  lastType: { fontSize: 12, color: "#999", marginTop: 4 },

  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  rightLabel: { fontSize: 14, fontWeight: "600", color: "#693668" },
  rightLabelNoActive: { color: "#999" },

  
 
  pillTextBase: { fontSize: 11, fontWeight: "800" },

  pillExpired: { borderColor: "#9e9e9e" },
  pillExpiredText: { color: "#9e9e9e" },

  pillDeleted: { borderColor: "#" },
  pillDeletedText: { color: "" },

  pillCancelled: { borderColor: "#9e9e9e" },
  pillCancelledText: { color: "#9e9e9e" },

  // Footer LIMPIAR
  footerWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 6,
    paddingBottom: 18,
  },
  clearText: {
    color: "#9e9e9e",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1,
  },
});