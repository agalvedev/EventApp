// frontend/screens/CheckoutScreen.js
import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

const API_BASE = "http://10.0.2.2:5000/api";

const CheckoutScreen = ({ route, navigation }) => {
  const { event, items, totalAmount } = route.params;

  const [method, setMethod] = useState("card"); 
  const [cardHolder, setCardHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [loading, setLoading] = useState(false);

  
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentDone, setPaymentDone] = useState(false);

  
  const [formError, setFormError] = useState("");

  const totalTickets = useMemo(
    () => items.reduce((acc, it) => acc + it.quantity, 0),
    [items]
  );

  
  const formatCardNumber = (text) => {
    
    const digits = String(text).replace(/\D/g, "").slice(0, 16);
    
    const groups = digits.match(/.{1,4}/g) || [];
    return groups.join(" ");
  };

  const formatExpiry = (text) => {
    
    const digits = String(text).replace(/\D/g, "").slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };

  const formatCvv = (text) => {
    return String(text).replace(/\D/g, "").slice(0, 3);
  };

  const handlePay = async () => {
    if (loading || processingPayment || paymentDone) return;

    
    if (method === "card") {
      const holder = cardHolder.trim();
      const cardDigits = cardNumber.replace(/\s/g, ""); 
      const exp = expiry.trim();
      const cvvDigits = cvv.trim();

      if (!holder || !cardDigits || !exp || !cvvDigits) {
        setFormError("Todos los campos son necesarios.");
        return;
      }
      const month = Number(expiry.slice(0, 2));
if (month < 1 || month > 12) {
  setFormError("El mes de caducidad debe estar entre 01 y 12.");
  return;
}
const [mm, yy] = expiry.split("/");
const expMonth = Number(mm);
const expYear = Number("20" + yy);

const now = new Date();
const currentMonth = now.getMonth() + 1; 
const currentYear = now.getFullYear();

if (
  expYear < currentYear ||
  (expYear === currentYear && expMonth < currentMonth)
) {
  setFormError("La tarjeta está expirada.");
  return;
}

      if (cardDigits.length < 12 || cvvDigits.length < 3 || exp.length < 5) {
        setFormError("Revisa los datos de la tarjeta.");
        return;
      }
    }

    setFormError("");
    setLoading(true);

    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setLoading(false);
        
        return;
      }

      const res = await axios.post(
        `${API_BASE}/tickets`,
        {
          eventId: event._id,
          items,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      console.log("Pago + reserva OK:", res.data);

      setLoading(false);

    
      setProcessingPayment(true);

     
      setTimeout(() => {
        setProcessingPayment(false);
        setPaymentDone(true);

        
        setTimeout(() => {
          navigation.reset({
            index: 0,
            routes: [{ name: "AppTabs", params: { screen: "MyTickets" } }],
          });
        }, 1500);
      }, 2500);
    } catch (err) {
      console.log("Error en pago/reserva:", err.response?.data || err.message);
      setLoading(false);
      
    }
  };

  const renderMethodButton = (id, label, icon) => {
    const active = method === id;
    return (
      <TouchableOpacity
        style={[styles.methodButton, active && styles.methodButtonActive]}
        onPress={() => setMethod(id)}
      >
        {icon}
        <Text style={[styles.methodLabel, active && styles.methodLabelActive]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  if (processingPayment) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <View style={styles.loaderCircle}>
          <ActivityIndicator size="large" color="#9D69A3" />
        </View>
        <Text style={styles.loadingText}>Procesando pago...</Text>
      </SafeAreaView>
    );
  }

 
  if (paymentDone) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <View style={[styles.loaderCircle, { backgroundColor: "#2e7d32" }]}>
          <Ionicons name="checkmark" size={40} color="#fff" />
        </View>
        <Text style={styles.successText}>Pago completado</Text>
      </SafeAreaView>
    );
  }

 
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        
        <View style={styles.eventCard}>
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

          <Text style={styles.eventSummary}>
            Entradas: {totalTickets} · Importe: {totalAmount.toFixed(2)} €
          </Text>
        </View>

       
        <Text style={styles.sectionTitle}>Método de pago</Text>
        <View style={styles.methodsRow}>
          {renderMethodButton(
            "card",
            "Tarjeta",
            <Ionicons
              name="card-outline"
              size={22}
              color={method === "card" ? "#fff" : "#555"}
            />
          )}
          {renderMethodButton(
            "paypal",
            "PayPal",
            <Ionicons
              name="logo-paypal"
              size={22}
              color={method === "paypal" ? "#fff" : "#555"}
            />
          )}
          {renderMethodButton(
            "transfer",
            "Transferencia",
            <MaterialCommunityIcons
              name="bank-transfer"
              size={22}
              color={method === "transfer" ? "#fff" : "#555"}
            />
          )}
        </View>

       
        {method === "card" && (
          <View style={styles.cardForm}>
            <Text style={styles.sectionSubtitle}>Datos de la tarjeta</Text>

            <TextInput
              style={styles.input}
              placeholder="Titular (como aparece en la tarjeta)"
              value={cardHolder}
              onChangeText={(t) => {
                setCardHolder(t);
                if (formError) setFormError("");
              }}
              maxLength={30}
            />

            <TextInput
              style={styles.input}
              placeholder="Número de tarjeta"
              keyboardType="number-pad"
              value={cardNumber}
              onChangeText={(t) => {
                setCardNumber(formatCardNumber(t));
                if (formError) setFormError("");
              }}
              maxLength={19} // 16 dígitos + 3 espacios
            />

            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.inputHalf]}
                placeholder="MM/AA"
                keyboardType="number-pad"
                value={expiry}
                onChangeText={(t) => {
                  setExpiry(formatExpiry(t));
                  if (formError) setFormError("");
                }}
                maxLength={5} 
              />

              <TextInput
                style={[styles.input, styles.inputHalf]}
                placeholder="CVV"
                keyboardType="number-pad"
                secureTextEntry
                value={cvv}
                onChangeText={(t) => {
                  setCvv(formatCvv(t));
                  if (formError) setFormError("");
                }}
                maxLength={3}
              />
            </View>

            {!!formError && <Text style={styles.errorText}>{formError}</Text>}

            <View style={styles.cardLogosRow}>
              <MaterialCommunityIcons name="credit-card-chip" size={28} color="#555" />
              <MaterialCommunityIcons name="credit-card-outline" size={32} color="#444" />
              <MaterialCommunityIcons name="contactless-payment" size={32} color="#444" />
            </View>
          </View>
        )}

        
        {method === "paypal" && (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              Serás redirigido a una pantalla simulada de PayPal. En una app
              real aquí se abriría el flujo oficial de PayPal.
            </Text>
          </View>
        )}

        {method === "transfer" && (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              Para la transferencia bancaria se mostrarían los datos de la
              cuenta y un plazo para realizar el pago. Aquí lo trataremos como
              pagado al pulsar el botón.
            </Text>
          </View>
        )}

       
        <View style={{ marginTop: 24 }}>
          <TouchableOpacity
            style={[
              styles.payButton,
              (loading || processingPayment || paymentDone) && { opacity: 0.7 },
            ]}
            onPress={handlePay}
            disabled={loading || processingPayment || paymentDone}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.payButtonText}>Pagar y reservar</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.secureText}>
            <Ionicons name="lock-closed" size={14} /> Pago simulado seguro
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default CheckoutScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },
  scrollContent: { padding: 16, paddingBottom: 32 },
  eventCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  eventTitle: { fontSize: 18, fontWeight: "bold", color: "#222" },
  eventSub: { fontSize: 14, color: "#666", marginTop: 2 },
  eventDate: {
    fontSize: 13,
    color: "#777",
    marginTop: 4,
    textTransform: "capitalize",
  },
  eventSummary: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "600",
    color: "green",
  },
  sectionTitle: { fontSize: 16, fontWeight: "600", marginBottom: 8 },
  methodsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  methodButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    marginHorizontal: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
  },
  methodButtonActive: {
    backgroundColor: "#9D69A3",
    borderColor: "#9D69A3",
  },
  methodLabel: { marginLeft: 6, color: "#555", fontWeight: "600" },
  methodLabelActive: { color: "#fff" },

  cardForm: { backgroundColor: "#fff", borderRadius: 12, padding: 14, marginBottom: 16 },
  sectionSubtitle: { fontSize: 14, fontWeight: "600", marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    backgroundColor: "#fafafa",
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  inputHalf: { flex: 1, marginRight: 6 },

  errorText: {
    marginTop: 2,
    marginBottom: 8,
    color: "#C62828",
    fontSize: 13,
    fontWeight: "600",
  },

  cardLogosRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 12,
    marginTop: 4,
  },
  infoBox: {
    backgroundColor: "#fff3cd",
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: "#ffeeba",
    marginBottom: 16,
  },
  infoText: { fontSize: 13, color: "#856404" },
  payButton: {
    backgroundColor: "#9D69A3",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  payButtonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  secureText: { marginTop: 8, fontSize: 12, color: "#777", textAlign: "center" },

  // pantallas de estado
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#fff" },
  loaderCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#e0e0e0",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  loadingText: { fontSize: 16, fontWeight: "500", color: "#555" },
  successText: { fontSize: 18, fontWeight: "700", color: "#2e7d32", marginTop: 12 },
});