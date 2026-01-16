
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import LoadingModal from "../components/LoadingModal";

const API_BASE = "http://10.0.2.2:5000/api";


const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ProfileScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");

  
  const [saving, setSaving] = useState(false);

 
  const [errorMsg, setErrorMsg] = useState("");


  const [confirmLogoutVisible, setConfirmLogoutVisible] = useState(false);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }

      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (res.ok) {
        setUser(data);
        setEditName(data?.name || "");
        setEditEmail(data?.email || "");
      } else {
        console.log("Error perfil:", data);
      }
    } catch (err) {
      console.log("Error cargando usuario:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", fetchProfile);
    return unsubscribe;
  }, [navigation]);

  const handleLogout = async () => {
    
    setConfirmLogoutVisible(false);

    await AsyncStorage.removeItem("token");
    await AsyncStorage.removeItem("user");
    navigation.reset({
      index: 0,
      routes: [{ name: "Login" }],
    });
  };

  const handleSaveProfile = async () => {
    setErrorMsg("");

    const name = String(editName || "").trim();
    const email = String(editEmail || "").trim();

    if (!name || !email) {
      setErrorMsg("Nombre y correo no pueden estar vacíos.");
      return;
    }

    if (!EMAIL_REGEX.test(email)) {
      setErrorMsg("Introduce un correo eléctronico válido");
      return;
    }

    try {
      setSaving(true);

      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setErrorMsg("Sesión expirada. Inicia sesión de nuevo.");
        return;
      }

      const res = await fetch(`${API_BASE}/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, email }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data?.message || "No se pudo actualizar el perfil.");
        return;
      }

      const serverUser = data?.user || data || {};
      const updatedUser = {
        ...(user || {}),
        ...serverUser,
        name,
        email,
        role: serverUser?.role || user?.role, 
      };

      setUser(updatedUser);
      await AsyncStorage.setItem("user", JSON.stringify(updatedUser));

      setIsEditing(false);
      setErrorMsg("");
    } catch (err) {
      console.log("Error actualizando perfil:", err);
      setErrorMsg("No se pudo actualizar el perfil. Revisa tu conexión.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const isAdmin = user?.role === "admin";

  return (
    <SafeAreaView style={styles.container}>
      
      <LoadingModal visible={saving} />

      
      <Modal
        visible={confirmLogoutVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmLogoutVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Cerrar sesión</Text>
            <Text style={styles.modalText}>
              ¿Seguro que quieres cerrar sesión?
            </Text>

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalBtnSecondary]}
                onPress={() => setConfirmLogoutVisible(false)}
              >
                <Text style={styles.modalBtnSecondaryText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.modalBtnDanger]}
                onPress={handleLogout}
              >
                <Text style={styles.modalBtnDangerText}>Cerrar sesión</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      
      <View style={styles.avatarCircle}>
        <Text style={styles.avatarText}>
          {user?.name ? user.name.charAt(0).toUpperCase() : "?"}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Perfil</Text>

      
      <View style={styles.infoCard}>
        <Text style={styles.label}>Nombre</Text>
        {isEditing ? (
          <TextInput
            style={styles.editInput}
            value={editName}
            onChangeText={(t) => {
              setEditName(t);
              if (errorMsg) setErrorMsg("");
            }}
            placeholder="Tu nombre"
          />
        ) : (
          <Text style={styles.value}>{user?.name || "-"}</Text>
        )}

        <Text style={styles.label}>Correo</Text>
        {isEditing ? (
          <TextInput
            style={styles.editInput}
            value={editEmail}
            onChangeText={(t) => {
              setEditEmail(t);
              if (errorMsg) setErrorMsg("");
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="tu@email.com"
          />
        ) : (
          <Text style={styles.value}>{user?.email || "-"}</Text>
        )}

        {isAdmin && !isEditing && (
          <>
            <Text style={styles.label}>Rol</Text>
            <Text style={[styles.value, { color: "#e91e63" }]}>
              Administrador
            </Text>
          </>
        )}

        {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
      </View>

      <Text style={styles.sectionTitle}>Mi cuenta</Text>

      {/* Menú tipo Ajustes */}
      <View style={styles.menuCard}>
        <TouchableOpacity
          style={styles.row}
          onPress={() => {
            if (isEditing) {
              if (!saving) handleSaveProfile();
            } else {
              setErrorMsg("");
              setIsEditing(true);
            }
          }}
          disabled={saving}
        >
          <Text style={styles.rowText}>
            {isEditing ? "Guardar cambios" : "Editar perfil"}
          </Text>
          <Text style={styles.rowArrow}>{isEditing ? "✔" : ">"}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.row}
          onPress={() => navigation.navigate("ChangePassword")}
        >
          <Text style={styles.rowText}>Cambiar contraseña</Text>
          <Text style={styles.rowArrow}>{">"}</Text>
        </TouchableOpacity>

        {isAdmin && (
          <TouchableOpacity
            style={styles.row}
            onPress={() => navigation.navigate("AdminEvents")}
          >
            <Text style={styles.rowText}>Panel de administrador</Text>
            <Text style={styles.rowArrow}>{">"}</Text>
          </TouchableOpacity>
        )}

        
        <TouchableOpacity
          style={[styles.row, { marginTop: 12, borderTopWidth: 1 }]}
          onPress={() => setConfirmLogoutVisible(true)}
        >
          <Text style={[styles.rowText, { color: "#C62828" }]}>
            Cerrar sesión
          </Text>
          <Text style={[styles.rowArrow, { color: "#C62828" }]}>{">"}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    backgroundColor: "#f5f5f5",
  },
  avatarCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#9D69A3",
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 10,
    color: "#333",
  },
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    elevation: 2,
  },
  label: {
    fontSize: 13,
    color: "#888",
    marginTop: 4,
  },
  value: {
    fontSize: 16,
    color: "#333",
    marginBottom: 6,
  },
  editInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 6,
    marginTop: 2,
    backgroundColor: "#fafafa",
    fontSize: 15,
  },
  errorText: {
    marginTop: 10,
    color: "#C62828",
    fontSize: 13,
    fontWeight: "600",
  },
  menuCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    elevation: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },
  rowText: {
    fontSize: 16,
    color: "#333",
  },
  rowArrow: {
    fontSize: 18,
    color: "#693668",
  },

  
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
    marginBottom: 6,
  },
  modalText: {
    fontSize: 14,
    color: "#555",
  },
  modalButtonsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 16,
    gap: 10,
  },
  modalButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  modalBtnSecondary: {
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
  },
  modalBtnSecondaryText: {
    color: "#555",
    fontWeight: "600",
  },
  modalBtnDanger: {
    backgroundColor: "#C62828",
  },
  modalBtnDangerText: {
    color: "#fff",
    fontWeight: "700",
  },
});