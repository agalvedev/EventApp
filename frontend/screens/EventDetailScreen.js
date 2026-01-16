import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const API_BASE = "http://10.0.2.2:5000/api";

export default function EventDetailScreen({ route, navigation }) {
  const { event } = route.params;

  const ticketTypes = Array.isArray(event.ticketTypes)
    ? event.ticketTypes
    : [];

  // cantidades por tipo
  const [quantities, setQuantities] = useState(
    ticketTypes.map(() => 0)
  );

  const [selectedIndex, setSelectedIndex] = useState(0);

  // error 
  const [errorMsg, setErrorMsg] = useState("");

  const remaining =
    typeof event.remainingTickets === "number"
      ? event.remainingTickets
      : null;

  const totalQuantity = useMemo(
    () => quantities.reduce((acc, q) => acc + q, 0),
    [quantities]
  );

  const totalAmount = useMemo(() => {
    if (!ticketTypes.length) {
      return (event.price || 0) * totalQuantity;
    }
    return ticketTypes.reduce(
      (sum, tt, idx) => sum + (quantities[idx] || 0) * (tt.price || 0),
      0
    );
  }, [ticketTypes, quantities, event.price, totalQuantity]);

  const changeQty = (index, delta) => {
    setErrorMsg(""); // limpiar error al tocar cantidades
    setQuantities((prev) => {
      const next = [...prev];
      const current = next[index] || 0;
      const newValue = current + delta;
      next[index] = newValue < 0 ? 0 : newValue;
      return next;
    });
  };

  const handleReserve = () => {
    setErrorMsg("");

    let items = [];

    if (ticketTypes.length) {
      items = ticketTypes
        .map((tt, idx) => {
          const qty = quantities[idx] || 0;
          if (qty <= 0) return null;
          return {
            ticketTypeName: tt.name,
            quantity: qty,
            unitPrice: tt.price,
          };
        })
        .filter(Boolean);
    } else {
      if (totalQuantity <= 0) {
        setErrorMsg("Selecciona al menos una entrada.");
        return;
      }
      items = [
        {
          ticketTypeName: "General",
          quantity: totalQuantity,
          unitPrice: event.price || 0,
        },
      ];
    }

    if (!items.length) {
      setErrorMsg("Selecciona al menos una entrada.");
      return;
    }

    const totalRequested = items.reduce(
      (acc, it) => acc + it.quantity,
      0
    );

    if (remaining != null && totalRequested > remaining) {
      setErrorMsg(
        `No hay suficientes entradas disponibles. Quedan ${remaining}.`
      );
      return;
    }

    navigation.navigate("Checkout", {
      event,
      items,
      totalAmount,
    });
  };

  const getLocalImage = (name) => {
    if (!name) return require("../assets/img/madrid.jpg");

    const value = String(name).trim();
    if (value.startsWith("http://") || value.startsWith("https://")) {
      return { uri: value };
    }

    switch (value.toLowerCase()) {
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

  const selectedType =
    ticketTypes[selectedIndex] || ticketTypes[0] || null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Image
          source={getLocalImage(event.imageUrl)}
          style={styles.image}
        />

        <View style={styles.content}>
          <Text style={styles.title}>{event.title}</Text>
          <Text style={styles.city}>{event.city}</Text>
          <Text style={styles.venue}>{event.venue}</Text>

          {event.date && (
            <Text style={styles.date}>
              {new Date(event.date).toLocaleDateString("es-ES", {
                weekday: "long",
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </Text>
          )}

          {remaining != null && (
            <Text
              style={[
                styles.stock,
                remaining === 0 ? styles.stockEmpty : styles.stockOk,
              ]}
            >
              {remaining === 0
                ? "No quedan entradas"
                : `Entradas disponibles: ${remaining}`}
            </Text>
          )}

          {ticketTypes.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Tipo de entrada</Text>

              <View style={styles.typeChipsRow}>
                {ticketTypes.map((tt, index) => {
                  const isSelected = index === selectedIndex;
                  return (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.chip,
                        isSelected && styles.chipSelected,
                      ]}
                      onPress={() => setSelectedIndex(index)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          isSelected && styles.chipTextSelected,
                        ]}
                      >
                        {tt.name}
                      </Text>
                      <Text
                        style={[
                          styles.chipPrice,
                          isSelected && styles.chipTextSelected,
                        ]}
                      >
                        {tt.price} €
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {selectedType && (
                <Text style={styles.typeDescription}>
                  {selectedType.description}
                </Text>
              )}

              <Text style={styles.sectionTitle}>Cantidad por tipo</Text>

              {ticketTypes.map((tt, index) => (
                <View key={index} style={styles.typeRow}>
                  <View>
                    <Text style={styles.typeRowName}>{tt.name}</Text>
                    <Text style={styles.typeRowPrice}>{tt.price} €</Text>
                  </View>
                  <View style={styles.qtyControl}>
                    <TouchableOpacity
                      style={styles.qtyButton}
                      onPress={() => changeQty(index, -1)}
                    >
                      <Text style={styles.qtyButtonText}>-</Text>
                    </TouchableOpacity>
                    <Text style={styles.qtyValue}>
                      {quantities[index] || 0}
                    </Text>
                    <TouchableOpacity
                      style={styles.qtyButton}
                      onPress={() => changeQty(index, 1)}
                    >
                      <Text style={styles.qtyButtonText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </>
          )}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total:</Text>
            <Text style={styles.totalValue}>
              {totalAmount.toFixed(2)} €
            </Text>
          </View>

          
          {!!errorMsg && (
            <Text style={styles.errorText}>{errorMsg}</Text>
          )}

          <TouchableOpacity
            style={[
              styles.button,
              (remaining === 0 || totalQuantity === 0) && {
                backgroundColor: "#ccc",
              },
            ]}
            onPress={handleReserve}
            disabled={remaining === 0 || totalQuantity === 0}
          >
            <Text style={styles.buttonText}>
              {remaining === 0 ? "Sin entradas" : "Ir a pagar"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 24 },
  image: { width: "100%", height: 230 },
  content: { padding: 20 },

  title: { fontSize: 22, fontWeight: "bold", marginBottom: 4 },
  city: { fontSize: 15, color: "#555" },
  venue: { fontSize: 14, color: "#777", marginBottom: 6 },
  date: {
    fontSize: 14,
    color: "#444",
    marginBottom: 10,
    textTransform: "capitalize",
  },

  stock: { marginBottom: 8, fontSize: 14 },
  stockOk: { color: "#2e7d32" },
  stockEmpty: { color: "#c62828" },

  sectionTitle: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },

  typeChipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
  },
  chipSelected: {
    backgroundColor: "#9D69A3",
    borderColor: "#9D69A3",
  },
  chipText: { color: "#333", fontWeight: "600" },
  chipPrice: { color: "#666", fontSize: 12 },
  chipTextSelected: { color: "#fff" },

  typeDescription: { marginTop: 8, color: "#555", fontSize: 13 },

  typeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  typeRowName: { fontSize: 14, fontWeight: "500" },
  typeRowPrice: { fontSize: 13, color: "#666" },

  qtyControl: { flexDirection: "row", alignItems: "center", gap: 8 },
  qtyButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#ccc",
    justifyContent: "center",
    alignItems: "center",
  },
  qtyButtonText: { fontSize: 18, color: "#333" },
  qtyValue: { minWidth: 20, textAlign: "center", fontSize: 15 },

  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    marginBottom: 8,
  },
  totalLabel: { fontSize: 16, fontWeight: "600" },
  totalValue: { fontSize: 18, fontWeight: "700", color: "#9D69A3" },

  errorText: {
    color: "#c62828",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 10,
  },

  button: {
    backgroundColor: "#9D69A3",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
});