import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import LoadingModal from "../components/LoadingModal";
import { Image } from "react-native";

const API_BASE = "http://10.0.2.2:5000/api";

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (!email || !password) {
      setError("Rellena correo y contraseña");
      return;
    }

    try {
      setError("");
      setLoading(true);

      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      console.log("Login response:", data);

      if (response.ok) {
        if (data.token) {
          await AsyncStorage.setItem("token", data.token);
        }
        if (data.user) {
          await AsyncStorage.setItem("user", JSON.stringify(data.user));
        }

       
        setTimeout(() => {
          setLoading(false);
          navigation.replace("AppTabs");
        }, 2000);
      } else {
        setLoading(false);
        setError(data.message || "Credenciales incorrectas");
      }
    } catch (error) {
      console.log("Login error:", error);
      setLoading(false);
      setError("No se pudo conectar con el servidor");
    }
  };

  return (
    <View style={styles.container}>
      
      <View style={styles.logoContainer}>
        <Image
          source={require("../assets/img/logo.jpeg")}
          style={styles.logo}
        />
      </View>

      {/* FORMULARIO */}
      <View style={styles.formContainer}>
        <TextInput
          style={styles.input}
          placeholder="Correo"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (error) setError("");
          }}
        />

        <TextInput
          style={styles.input}
          placeholder="Contraseña"
          secureTextEntry
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            if (error) setError("");
          }}
        />

        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Entrar</Text>
        </TouchableOpacity>

        {/* ERROR INLINE */}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity onPress={() => navigation.navigate("Register")}>
          <Text style={styles.link}>¿No tienes cuenta? Regístrate</Text>
        </TouchableOpacity>
      </View>

      {/* Loader */}
      <LoadingModal visible={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 24,
  },
  logoContainer: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 40,
  },
  logo: {
    width: 200,
    height: 200,
    resizeMode: "contain",
  },
  formContainer: {
    flex: 1,
    alignItems: "center",
  },
  input: {
    width: "100%",
    padding: 12,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    marginBottom: 15,
    backgroundColor: "#fafafa",
  },
  button: {
    backgroundColor: "#693668",
    padding: 15,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
    marginTop: 5,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  errorText: {
    marginTop: 12,
    color: "#c62828",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  link: {
    marginTop: 16,
    color: "#693668",
    textAlign: "center",
    fontSize: 13,
  },
});