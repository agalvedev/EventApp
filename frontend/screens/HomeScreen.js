import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import Ionicons from "@expo/vector-icons/Ionicons";
import axios from "axios";
import DateTimePicker from "@react-native-community/datetimepicker";

const API_URL = "http://10.0.2.2:5000/api/events";

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfDay(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export default function HomeScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // búsqueda / filtros / orden
  const [search, setSearch] = useState("");
  const [filterCity, setFilterCity] = useState("");
  const [filterHasTickets, setFilterHasTickets] = useState(false);

  // rango fechas
  const [fromDate, setFromDate] = useState(null); // Date | null
  const [toDate, setToDate] = useState(null); // Date | null
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  const [sortOption, setSortOption] = useState(null);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);

  const getLocalImage = (name) => {
    if (!name) return require("../assets/img/madrid.jpg");

    const value = String(name).trim();
    if (value.startsWith("http://") || value.startsWith("https://")) {
      return { uri: value };
    }

    const clean = value.toLowerCase();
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

  const fetchEvents = useCallback(async () => {
    try {
      const res = await axios.get(API_URL);

      const unique = res.data.filter(
        (ev, i, arr) => i === arr.findIndex((e) => e._id === ev._id)
      );

      setEvents(unique);
    } catch (err) {
      console.error("Error cargando eventos:", err.message);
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

  const filteredAndSortedEvents = useMemo(() => {
    let list = [...events];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (ev) =>
          ev.title.toLowerCase().includes(q) ||
          ev.city.toLowerCase().includes(q) ||
          ev.venue.toLowerCase().includes(q)
      );
    }

    if (filterCity.trim()) {
      const c = filterCity.toLowerCase();
      list = list.filter((ev) => ev.city.toLowerCase() === c);
    }

    // rango fechas 
    if (fromDate || toDate) {
      const fromMs = fromDate ? startOfDay(fromDate).getTime() : null;
      const toMs = toDate ? endOfDay(toDate).getTime() : null;

      list = list.filter((ev) => {
        const t = new Date(ev.date || 0).getTime();
        if (!t) return false;
        if (fromMs !== null && t < fromMs) return false;
        if (toMs !== null && t > toMs) return false;
        return true;
      });
    }

    if (filterHasTickets) {
      list = list.filter(
        (ev) =>
          typeof ev.remainingTickets === "number" &&
          ev.remainingTickets > 0
      );
    }

    if (sortOption === "priceAsc") {
      list.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortOption === "priceDesc") {
      list.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (sortOption === "dateAsc") {
      list.sort(
        (a, b) =>
          new Date(a.date || 0).getTime() - new Date(b.date || 0).getTime()
      );
    } else if (sortOption === "dateDesc") {
      list.sort(
        (a, b) =>
          new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
      );
    }

    return list;
  }, [events, search, filterCity, fromDate, toDate, filterHasTickets, sortOption]);

  const renderItem = ({ item }) => {
    const dateStr = item.date
      ? new Date(item.date).toLocaleDateString("es-ES", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "";

    const remaining =
      typeof item.remainingTickets === "number" ? item.remainingTickets : null;

    const noTickets = remaining !== null && remaining <= 0;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("EventDetail", { event: item })}
      >
        <Image source={getLocalImage(item.imageUrl)} style={styles.image} resizeMode="cover" />
        <View style={styles.cardBody}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.city}>
            {item.city} · {item.venue}
          </Text>
          {dateStr ? <Text style={styles.date}>{dateStr}</Text> : null}

          <View style={styles.bottomRow}>
            <Text style={styles.price}>{(item.price || 0).toFixed(2)} €</Text>

            {remaining !== null ? (
              noTickets ? (
                <Text style={styles.noTickets}>No hay entradas</Text>
              ) : (
                <Text style={styles.remaining}>{remaining} entradas</Text>
              )
            ) : null}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2196F3" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#693668" style={{ marginRight: 6 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar eventos..."
            color="#693668"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
        </View>

        <TouchableOpacity style={styles.iconButton} onPress={() => setFilterModalVisible(true)}>
          <Ionicons name="funnel-outline" size={20} color="#693668" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.iconButton} onPress={() => setSortModalVisible(true)}>
          <Ionicons name="swap-vertical-outline" size={20} color="#693668" />
        </TouchableOpacity>
      </View>

      {filteredAndSortedEvents.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No hay eventos que coincidan con la búsqueda.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredAndSortedEvents}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}

      {/* MODAL FILTRO */}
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

            {/* ✅ rango fechas */}
            <Text style={styles.modalLabel}>Desde</Text>
            <TouchableOpacity
              style={styles.modalDateButton}
              onPress={() => setShowFromPicker(true)}
            >
              <Text style={styles.modalDateButtonText}>
                {fromDate
                  ? fromDate.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })
                  : "Cualquier fecha"}
              </Text>
            </TouchableOpacity>

            {showFromPicker && (
              <DateTimePicker
                value={fromDate || new Date()}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                onChange={(_e, selectedDate) => {
                  setShowFromPicker(false);
                  if (!selectedDate) return;
                  setFromDate(selectedDate);

                  // si desde > hasta, ajustamos hasta = desde
                  if (toDate && startOfDay(selectedDate).getTime() > endOfDay(toDate).getTime()) {
                    setToDate(selectedDate);
                  }
                }}
              />
            )}

            <Text style={styles.modalLabel}>Hasta</Text>
            <TouchableOpacity
              style={styles.modalDateButton}
              onPress={() => setShowToPicker(true)}
            >
              <Text style={styles.modalDateButtonText}>
                {toDate
                  ? toDate.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })
                  : "Cualquier fecha"}
              </Text>
            </TouchableOpacity>

            {showToPicker && (
              <DateTimePicker
                value={toDate || fromDate || new Date()}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                onChange={(_e, selectedDate) => {
                  setShowToPicker(false);
                  if (!selectedDate) return;
                  setToDate(selectedDate);

                  // si hasta < desde, ajustamos desde = hasta
                  if (fromDate && endOfDay(selectedDate).getTime() < startOfDay(fromDate).getTime()) {
                    setFromDate(selectedDate);
                  }
                }}
              />
            )}

            <View style={styles.modalCheckboxRow}>
              <TouchableOpacity style={styles.checkbox} onPress={() => setFilterHasTickets((v) => !v)}>
                <View style={[styles.checkboxInner, filterHasTickets && styles.checkboxInnerActive]} />
              </TouchableOpacity>
              <Text>Solo con entradas disponibles</Text>
            </View>

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => {
                  setFilterCity("");
                  setFilterHasTickets(false);
                  setFromDate(null);
                  setToDate(null);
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

      {/* MODAL ORDENAR */}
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
                  name={sortOption === opt.key ? "radio-button-on-outline" : "radio-button-off-outline"}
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
  container: { flex: 1, backgroundColor: "#f5f5f5" },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
    backgroundColor: "#fff",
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
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f1f3f4",
    marginLeft: 4,
  },

  listContent: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 16,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 14,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  image: { width: "100%", height: 190, backgroundColor: "#eee" },
  cardBody: { padding: 12 },
  title: { fontSize: 16, fontWeight: "bold", marginBottom: 2, color: "#693668" },
  city: { fontSize: 13, color: "#666" },
  date: { fontSize: 13, color: "#777", marginTop: 2 },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  price: { fontSize: 15, fontWeight: "600", color: "#693668" },
  remaining: { fontSize: 12, color: "#777" },
  noTickets: { fontSize: 12, color: "#999", fontWeight: "600" },

  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  emptyText: { textAlign: "center", color: "#777" },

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

  modalDateButton: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: "#fff",
  },
  modalDateButtonText: { fontSize: 14, color: "#333" },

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
  modalButton: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, marginLeft: 8 },
  modalButtonSecondary: { borderWidth: 1, borderColor: "#ccc" },
  modalButtonSecondaryText: { color: "#555", fontSize: 13 },
  modalButtonPrimary: { backgroundColor: "#693668" },
  modalButtonPrimaryText: { color: "#fff", fontWeight: "600", fontSize: 13 },

  sortOption: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
});