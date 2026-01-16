import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  RefreshControl,
  TextInput,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import Ionicons from "@expo/vector-icons/Ionicons";

import ConfirmModal from "../components/ConfirmModal";
import LoadingModal from "../components/LoadingModal";

const API_BASE = "http://10.0.2.2:5000/api";

export default function AdminEventsScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Loader para acciones (delete)
  const [actionLoading, setActionLoading] = useState(false);

  // Confirm modal state
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [toDeleteId, setToDeleteId] = useState(null);

  //  búsqueda / filtros / orden 
  const [search, setSearch] = useState("");
  const [filterCity, setFilterCity] = useState("");
  const [filterHasTickets, setFilterHasTickets] = useState(false);
  const [sortOption, setSortOption] = useState(null); // "priceAsc" | "priceDesc" | "dateAsc" | "dateDesc"
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);

  const fetchEvents = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/events`);
      setEvents(res.data || []);
    } catch (err) {
      console.log(
        "Error cargando eventos admin:",
        err.response?.data || err.message
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useFocusEffect(
    useCallback(() => {
      fetchEvents();
    }, [fetchEvents])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchEvents();
  };

  const getImageSource = (name) => {
    if (!name) return require("../assets/img/madrid.jpg");

    if (typeof name === "string" && name.startsWith("http")) {
      return { uri: name };
    }

    const clean = String(name).toLowerCase().trim();
    switch (clean) {
      case "madrid.jpg":
        return require("../assets/img/madrid.jpg");
      case "barcelona.jpg":
        return require("../assets/img/barcelona.jpg");
      case "estadiodaluz.jpg":
        return require("../assets/img/estadiodaluz.jpg");
      default:
        return require("../assets/img/madrid.jpg");
    }
  };

  //Abrir confirm modal 
  const handleDelete = (eventId) => {
    setToDeleteId(eventId);
    setConfirmVisible(true);
  };

  const closeConfirm = () => {
    setConfirmVisible(false);
    setToDeleteId(null);
  };

  const doDelete = async () => {
    if (!toDeleteId) return;

    try {
      setActionLoading(true);

      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setActionLoading(false);
        closeConfirm();
        return;
      }

      await axios.delete(`${API_BASE}/events/${toDeleteId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setEvents((prev) => prev.filter((ev) => ev._id !== toDeleteId));
    } catch (err) {
      console.log("Error eliminando evento:", err.response?.data || err.message);
    } finally {
      setActionLoading(false);
      closeConfirm();
    }
  };

  
  const filteredAndSortedEvents = useMemo(() => {
    let list = [...events];

    // buscar por título / ciudad etc
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (ev) =>
          String(ev.title || "").toLowerCase().includes(q) ||
          String(ev.city || "").toLowerCase().includes(q) ||
          String(ev.venue || "").toLowerCase().includes(q)
      );
    }

    // filtrar por ciudad concreta
    if (filterCity.trim()) {
      const c = filterCity.toLowerCase();
      list = list.filter((ev) => String(ev.city || "").toLowerCase() === c);
    }

    // solo eventos con entradas disponibles
    if (filterHasTickets) {
      list = list.filter(
        (ev) =>
          typeof ev.remainingTickets === "number" &&
          ev.remainingTickets > 0
      );
    }

    // ordenar
    if (sortOption === "priceAsc") {
      list.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortOption === "priceDesc") {
      list.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (sortOption === "dateAsc") {
      list.sort(
        (a, b) =>
          new Date(a.date || 0).getTime() -
          new Date(b.date || 0).getTime()
      );
    } else if (sortOption === "dateDesc") {
      list.sort(
        (a, b) =>
          new Date(b.date || 0).getTime() -
          new Date(a.date || 0).getTime()
      );
    }

    return list;
  }, [events, search, filterCity, filterHasTickets, sortOption]);

  const renderItem = ({ item }) => {
    const dateFormatted = item.date
      ? new Date(item.date).toLocaleDateString("es-ES", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "";

    return (
      <View style={styles.card}>
        <Image
          source={getImageSource(item.imageUrl)}
          style={styles.image}
          resizeMode="cover"
        />

        <View style={styles.cardContent}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.city}>
            {item.city} · {item.venue}
          </Text>
          {dateFormatted ? <Text style={styles.date}>{dateFormatted}</Text> : null}

          <View style={styles.row}>
            <Text style={styles.label}>Precio base: </Text>
            <Text style={styles.value}>{item.price} €</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Aforo total: </Text>
            <Text style={styles.value}>{item.totalTickets}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Restantes: </Text>
            <Text style={styles.value}>{item.remainingTickets}</Text>
          </View>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => navigation.navigate("EventForm", { event: item })}
            >
              <Text style={styles.editText}>Editar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDelete(item._id)}
            >
              <Text style={styles.deleteText}>Eliminar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView edges>
        <ActivityIndicator size="large" color="#693668" />
        <Text style={{ marginTop: 8 }}>Cargando eventos...</Text>
      </SafeAreaView>
    );
  }

  return (
  <SafeAreaView style={styles.screen} edges={["bottom"]}>
     
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={18}
            color="#693668"
            style={{ marginRight: 6 }}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar eventos..."
            color="#693668"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
        </View>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => setFilterModalVisible(true)}
        >
          <Ionicons name="funnel-outline" size={20} color="#693668" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => setSortModalVisible(true)}
        >
          <Ionicons name="swap-vertical-outline" size={20} color="#693668" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredAndSortedEvents}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 12, paddingBottom: 80 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={{ padding: 24, alignItems: "center" }}>
            <Text style={{ color: "#777" }}>
              No hay eventos que coincidan con la búsqueda.
            </Text>
          </View>
        }
      />

      
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate("EventForm")}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

    
      <ConfirmModal
        visible={confirmVisible}
        title="Eliminar evento"
        message="¿Seguro que quieres eliminar este evento? Esta acción no se puede deshacer."
        confirmText="Eliminar"
        cancelText="Cancelar"
        destructive
        onCancel={closeConfirm}
        onConfirm={doDelete}
      />

      <LoadingModal visible={actionLoading} />

      
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Filtrar</Text>

            <Text style={styles.modalLabel}>Ciudad exacta</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Ej: Madrid"
              value={filterCity}
              onChangeText={setFilterCity}
            />

            <View style={styles.modalCheckboxRow}>
              <TouchableOpacity
                style={styles.checkbox}
                onPress={() => setFilterHasTickets((v) => !v)}
              >
                <View
                  style={[
                    styles.checkboxInner,
                    filterHasTickets && styles.checkboxInnerActive,
                  ]}
                />
              </TouchableOpacity>
              <Text>Solo con entradas disponibles</Text>
            </View>

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => {
                  setFilterCity("");
                  setFilterHasTickets(false);
                }}
              >
                <Text style={styles.modalButtonSecondaryText}>Limpiar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={() => setFilterModalVisible(false)}
              >
                <Text style={styles.modalButtonPrimaryText}>Aplicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

   
      <Modal
        visible={sortModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSortModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Ordenar por</Text>

            {[
              { key: "priceAsc", label: "Precio: más barato primero" },
              { key: "priceDesc", label: "Precio: más caro primero" },
              { key: "dateAsc", label: "Fecha: más cercano" },
              { key: "dateDesc", label: "Fecha: más lejano" },
            ].map((opt) => (
              <TouchableOpacity
                key={opt.key}
                style={styles.sortOption}
                onPress={() => {
                  setSortOption(opt.key);
                  setSortModalVisible(false);
                }}
              >
                <Ionicons
                  name={
                    sortOption === opt.key
                      ? "radio-button-on-outline"
                      : "radio-button-off-outline"
                  }
                  size={18}
                  color="#693668"
                  style={{ marginRight: 8 }}
                />
                <Text>{opt.label}</Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={[styles.modalButton, styles.modalButtonSecondary]}
              onPress={() => {
                setSortOption(null);
                setSortModalVisible(false);
              }}
            >
              <Text style={styles.modalButtonSecondaryText}>Quitar orden</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f5f5f5" },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 6,
    paddingTop:6,
    backgroundColor: "#fff",
    marginTop:0
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f3f4",
    borderRadius: 999,
    paddingHorizontal: 10,
    height: 40,
    marginRight: 8,
  },
  searchInput: { flex: 1, fontSize: 14 },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f1f3f4",
    marginLeft: 4,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 12,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  image: { width: "100%", height: 140, backgroundColor: "#eee" },
  cardContent: { padding: 12 },
  title: { fontSize: 16, fontWeight: "700", marginBottom: 2 },
  city: { fontSize: 13, color: "#666" },
  date: { fontSize: 13, color: "#444", marginTop: 2, marginBottom: 6 },
  row: { flexDirection: "row", marginTop: 2 },
  label: { fontSize: 12, color: "#555", fontWeight: "600" },
  value: { fontSize: 12, color: "#333" },

  actionsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
    gap: 8,
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "orange",
  },
  editText: { color: "orange", fontSize: 13, fontWeight: "600" },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#c62828",
  },
  deleteText: { color: "#c62828", fontSize: 13, fontWeight: "600" },

  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#693668",
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
  },
  fabText: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "bold",
    marginTop: -2,
  },

  
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
  },
  modalTitle: { fontSize: 16, fontWeight: "600", marginBottom: 10 },
  modalLabel: { fontSize: 13, marginTop: 8, marginBottom: 4 },
  modalInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  modalCheckboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#999",
    marginRight: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxInner: { width: 10, height: 10, borderRadius: 2 },
  checkboxInnerActive: { backgroundColor: "#693668" },
  modalButtonsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 16,
  },
  modalButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 8,
  },
  modalButtonSecondary: { borderWidth: 1, borderColor: "#ccc" },
  modalButtonSecondaryText: { color: "#555", fontSize: 13 },
  modalButtonPrimary: { backgroundColor: "#693668" },
  modalButtonPrimaryText: { color: "#fff", fontWeight: "600", fontSize: 13 },

  sortOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
});