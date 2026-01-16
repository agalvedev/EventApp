import React from "react";
import { Modal, View, Text, StyleSheet, TouchableOpacity } from "react-native";

export default function ConfirmModal({
  visible,
  title = "Confirmar",
  message = "",
  confirmText = "Sí",
  cancelText = "No",
  onConfirm,
  onCancel,
  destructive = false,
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          {!!message && <Text style={styles.message}>{message}</Text>}

          <View style={styles.row}>
            <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={onCancel}>
              <Text style={styles.btnSecondaryText}>{cancelText}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.btn,
                destructive ? styles.btnDanger : styles.btnPrimary,
              ]}
              onPress={onConfirm}
            >
              <Text style={styles.btnPrimaryText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 18,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
  },
  title: { fontSize: 16, fontWeight: "700", color: "#222" },
  message: { marginTop: 8, fontSize: 14, color: "#555", lineHeight: 20 },
  row: { flexDirection: "row", gap: 10, marginTop: 16 },
  btn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  btnSecondary: { backgroundColor: "#f2f2f2" },
  btnSecondaryText: { color: "#333", fontWeight: "700" },
  btnPrimary: { backgroundColor: "#9D69A3" },
  btnDanger: { backgroundColor: "#C62828" },
  btnPrimaryText: { color: "#fff", fontWeight: "800" },
});