// frontend/screens/EventFormScreen.js
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Modal,
  FlatList,
  Image,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";

const API_BASE = "http://10.0.2.2:5000/api";


const PEXELS_API_KEY =
  "2EnchYLCBhmfTsDlXXbDK07ssdOwhCOFS9xvJzRZaKSXAZZCWCXkGCek";

export default function EventFormScreen({ route, navigation }) {
  const event = route.params?.event || null;

  const [title, setTitle] = useState(event?.title || "");
  const [description, setDescription] = useState(event?.description || "");
  const [venue, setVenue] = useState(event?.venue || "");
  const [city, setCity] = useState(event?.city || "");
  const [date, setDate] = useState(event?.date ? new Date(event.date) : new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [price, setPrice] = useState(String(event?.price ?? ""));
  const [totalTickets, setTotalTickets] = useState(String(event?.totalTickets ?? ""));
  const [remainingTickets, setRemainingTickets] = useState(
    event?.remainingTickets != null ? String(event.remainingTickets) : ""
  );
  const [imageUrl, setImageUrl] = useState(event?.imageUrl || "");

  const [loading, setLoading] = useState(false);

  // errores inline 
  const [error, setError] = useState("");

  // TIPOS DE ENTRADA
  const [ticketTypes, setTicketTypes] = useState(
    Array.isArray(event?.ticketTypes) && event.ticketTypes.length > 0
      ? event.ticketTypes
      : [
          {
            name: "General",
            price: event?.price || 0,
            description: "Entrada general.",
          },
        ]
  );

  // eSTADO PARA BUSCADOR DE IMÁGENES (PEXELS)
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [imageSearchQuery, setImageSearchQuery] = useState("");
  const [imageResults, setImageResults] = useState([]);
  const [searchingImages, setSearchingImages] = useState(false);

  
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const onChangeDate = (_event, selectedDate) => {
    setShowDatePicker(false);

    if (!selectedDate) return;

   
    const selectedStart = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate()
    );

    if (selectedStart < todayStart) {
      setError("La fecha no puede ser anterior a hoy.");
     
      return;
    }

    setDate(selectedDate);
    if (error) setError("");
  };

  const handleSave = async () => {
    
    if (!title || !venue || !city || !price || !totalTickets) {
      setError("Rellena todos los campos obligatorios");
      return;
    }

    
    const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    if (dateStart < todayStart) {
      setError("La fecha no puede ser anterior a hoy.");
      return;
    }

    try {
      setError("");
      setLoading(true);

      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setLoading(false);
        setError("Sesión expirada. Inicia sesión de nuevo.");
        return;
      }

      const payload = {
        title,
        description,
        venue,
        city,
        date,
        price: Number(price),
        totalTickets: Number(totalTickets),
        remainingTickets:
          remainingTickets !== "" ? Number(remainingTickets) : undefined,
        imageUrl,
        ticketTypes: ticketTypes.map((tt) => ({
          name: tt.name || "General",
          price: Number(tt.price) || 0,
          description: tt.description || "",
        })),
      };

      if (event?._id) {
        // EDITAR
        await axios.put(`${API_BASE}/events/${event._id}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } else {
        // CREAR
        await axios.post(`${API_BASE}/events`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }

      
      setTimeout(() => {
        setLoading(false);
        navigation.goBack();
      }, 800);
    } catch (err) {
      console.log("Error guardando evento:", err.response?.data || err.message);
      setLoading(false);
      setError(err.response?.data?.message || "No se pudo guardar el evento");
    }
  };

  // gestión de tipos de entrada

  const handleChangeTicketType = (index, field, value) => {
    setTicketTypes((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleAddTicketType = () => {
    setTicketTypes((prev) => [...prev, { name: "Nuevo tipo", price: 0, description: "" }]);
  };

  const handleRemoveTicketType = (index) => {
    if (ticketTypes.length === 1) {
      setError("Debe existir al menos un tipo de entrada para el evento.");
      return;
    }
    setTicketTypes((prev) => prev.filter((_, i) => i !== index));
  };

  // BUSQUEDA PEXELS

  const handleSearchImages = async () => {
    if (!imageSearchQuery.trim()) {
      setError("Escribe algo para buscar imágenes (ej: 'madrid stadium night').");
      return;
    }

    try {
      setError("");
      setSearchingImages(true);
      setImageResults([]);

      const res = await fetch(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(
          imageSearchQuery.trim()
        )}&per_page=30`,
        {
          headers: {
            Authorization: PEXELS_API_KEY,
          },
        }
      );

      const data = await res.json();
      const urls =
        data?.photos?.map((p) => p.src.landscape || p.src.medium || p.src.large) ||
        [];

      setImageResults(urls);
    } catch (err) {
      console.log("Error buscando imágenes Pexels:", err);
      setError("No se pudieron cargar imágenes de Pexels. Revisa la API key o tu conexión.");
    } finally {
      setSearchingImages(false);
    }
  };

  const handlePickImageFromResult = (url) => {
    setImageUrl(url);
    setImageModalVisible(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{event ? "Editar evento" : "Nuevo evento"}</Text>

        {/* Datos básicos */}
        <Text style={styles.label}>Título</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={(v) => {
            setTitle(v);
            if (error) setError("");
          }}
          placeholder=""
        />

        <Text style={styles.label}>Descripción</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Descripción del evento..."
          multiline
        />

        <Text style={styles.label}>Recinto</Text>
        <TextInput
          style={styles.input}
          value={venue}
          onChangeText={(v) => {
            setVenue(v);
            if (error) setError("");
          }}
          placeholder=""
        />

        <Text style={styles.label}>Ciudad</Text>
        <TextInput
          style={styles.input}
          value={city}
          onChangeText={(v) => {
            setCity(v);
            if (error) setError("");
          }}
          placeholder=""
        />

        {/* Fecha con DatePicker */}
        <Text style={styles.label}>Fecha</Text>
        <TouchableOpacity style={styles.dateButton} onPress={() => setShowDatePicker(true)}>
          <Text style={styles.dateButtonText}>
            {date.toLocaleDateString("es-ES", {
              weekday: "long",
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display={Platform.OS === "ios" ? "inline" : "default"}
            onChange={onChangeDate}
            minimumDate={todayStart} // evita seleccionar fechas pasadas
          />
        )}

        {/* Datos numéricos */}
        <Text style={styles.label}>Precio base (desde)</Text>
        <TextInput
          style={styles.input}
          value={price}
          onChangeText={(v) => {
            setPrice(v);
            if (error) setError("");
          }}
          placeholder="95"
          keyboardType="numeric"
        />

        <Text style={styles.label}>Aforo total</Text>
        <TextInput
          style={styles.input}
          value={totalTickets}
          onChangeText={(v) => {
            setTotalTickets(v);
            if (error) setError("");
          }}
          placeholder="50000"
          keyboardType="numeric"
        />

        <Text style={styles.label}>Entradas restantes (opcional)</Text>
        <TextInput
          style={styles.input}
          value={remainingTickets}
          onChangeText={setRemainingTickets}
          placeholder="(dejar vacío para igualar aforo total)"
          keyboardType="numeric"
        />

        {/* Imagen */}
        <Text style={styles.label}>Imagen</Text>

        {/* Si ya hay imagen, mostramos preview */}
        {imageUrl ? (
          <View style={{ marginTop: 8, marginBottom: 8 }}>
            <Text style={styles.subLabel}>Vista previa:</Text>
            <Image
              source={imageUrl.startsWith("http") ? { uri: imageUrl } : require("../assets/img/madrid.jpg")}
              style={{
                width: "100%",
                height: 160,
                borderRadius: 10,
                backgroundColor: "#eee",
              }}
              resizeMode="cover"
            />
          </View>
        ) : null}

        <TouchableOpacity style={styles.pexelsButton} onPress={() => setImageModalVisible(true)}>
          <Text style={styles.pexelsButtonText}>Buscar imagen en Pexels</Text>
        </TouchableOpacity>

        {/* TIPOS DE ENTRADA */}
        <Text style={[styles.label, { marginTop: 20 }]}>Tipos de entrada</Text>
        <Text style={styles.helperText}>
          Estos tipos se usarán en la pantalla de detalle (General, VIP, etc.).
        </Text>

        {ticketTypes.map((tt, index) => (
          <View key={index} style={styles.ticketTypeCard}>
            <View style={styles.ticketTypeHeader}>
              <Text style={styles.ticketTypeTitle}>Tipo #{index + 1}</Text>
              <TouchableOpacity onPress={() => handleRemoveTicketType(index)}>
                <Text style={styles.removeTypeText}>Eliminar</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.subLabel}>Nombre</Text>
            <TextInput
              style={styles.input}
              value={tt.name}
              onChangeText={(text) => handleChangeTicketType(index, "name", text)}
              placeholder="General / VIP / Golden Circle…"
            />

            <Text style={styles.subLabel}>Precio</Text>
            <TextInput
              style={styles.input}
              value={String(tt.price)}
              onChangeText={(text) => handleChangeTicketType(index, "price", text)}
              placeholder="120"
              keyboardType="numeric"
            />

            <Text style={styles.subLabel}>Descripción</Text>
            <TextInput
              style={[styles.input, styles.textAreaSmall]}
              value={tt.description}
              onChangeText={(text) => handleChangeTicketType(index, "description", text)}
              placeholder="Descripción breve del tipo de entrada…"
              multiline
            />
          </View>
        ))}

        <TouchableOpacity style={styles.addTypeButton} onPress={handleAddTicketType}>
          <Text style={styles.addTypeButtonText}>+ Añadir tipo de entrada</Text>
        </TouchableOpacity>

        {/* ✅ error inline (sin alerts) */}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {/* BOTÓN GUARDAR */}
        <TouchableOpacity
          style={[styles.saveButton, loading && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={loading}
        >
          <Text style={styles.saveButtonText}>{loading ? "Guardando..." : "Guardar"}</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* MODAL PEXELS */}
      <Modal
        visible={imageModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setImageModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Buscar imagen en Pexels</Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Ej: madrid stadium night"
              value={imageSearchQuery}
              onChangeText={setImageSearchQuery}
            />

            <TouchableOpacity
              style={styles.modalSearchButton}
              onPress={handleSearchImages}
              disabled={searchingImages}
            >
              {searchingImages ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.modalSearchButtonText}>Buscar</Text>
              )}
            </TouchableOpacity>

            <FlatList
              data={imageResults}
              keyExtractor={(item, index) => `${item}-${index}`}
              numColumns={2}
              style={{ marginTop: 10, maxHeight: 320 }}
              columnWrapperStyle={{ justifyContent: "space-between" }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.thumbWrapper}
                  onPress={() => handlePickImageFromResult(item)}
                >
                  <Image source={{ uri: item }} style={styles.thumb} resizeMode="cover" />
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                !searchingImages && (
                  <Text style={styles.modalEmptyText}>
                    Escribe algo y pulsa "Buscar" para ver imágenes.
                  </Text>
                )
              }
            />

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setImageModalVisible(false)}
            >
              <Text style={styles.modalCloseButtonText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 4,
  },
  subLabel: {
    fontSize: 13,
    fontWeight: "500",
    marginTop: 8,
    marginBottom: 4,
  },
  helperText: {
    fontSize: 12,
    color: "#777",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    backgroundColor: "#fff",
  },
  textArea: {
    minHeight: 70,
    textAlignVertical: "top",
  },
  textAreaSmall: {
    minHeight: 50,
    textAlignVertical: "top",
  },
  dateButton: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 12,
    backgroundColor: "#fff",
  },
  dateButtonText: {
    fontSize: 14,
    color: "#333",
  },
  pexelsButton: {
    marginTop: 8,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#9D69A3",
  },
  pexelsButtonText: {
    color: "#9D69A3",
    fontWeight: "600",
    fontSize: 13,
  },
  ticketTypeCard: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    backgroundColor: "#fafafa",
  },
  ticketTypeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  ticketTypeTitle: {
    fontSize: 14,
    fontWeight: "600",
  },
  removeTypeText: {
    color: "#c62828",
    fontSize: 12,
    fontWeight: "600",
  },
  addTypeButton: {
    marginTop: 12,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#9D69A3",
  },
  addTypeButtonText: {
    color: "#9D69A3",
    fontWeight: "600",
    fontSize: 13,
  },
  errorText: {
    marginTop: 14,
    color: "#c62828",
    fontSize: 13,
    fontWeight: "600",
  },
  saveButton: {
    marginTop: 12,
    backgroundColor: "#9D69A3",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },

  // Modal Pexels
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "90%",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    marginTop: 4,
  },
  modalSearchButton: {
    marginTop: 8,
    backgroundColor: "#9D69A3",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  modalSearchButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
  },
  thumbWrapper: {
    width: "48%",
    height: 120,
    marginBottom: 8,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#eee",
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  modalEmptyText: {
    textAlign: "center",
    marginTop: 12,
    fontSize: 12,
    color: "#777",
  },
  modalCloseButton: {
    marginTop: 10,
    alignSelf: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ccc",
  },
  modalCloseButtonText: {
    fontSize: 13,
    color: "#555",
  },
});