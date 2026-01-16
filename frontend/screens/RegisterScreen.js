import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import LoadingModal from "../components/LoadingModal";

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const validateEmail = (mail) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(mail);
  };

  const handleRegister = async () => {
    setErrorMessage("");

    if (!name || !email || !password) {
      setErrorMessage("Rellena todos los campos.");
      return;
    }

    if (!validateEmail(email)) {
      setErrorMessage("Introduce un correo válido.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("http://10.0.2.2:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        // Guardamos token y usuario
        if (data.token) await AsyncStorage.setItem("token", data.token);
        if (data.user)
          await AsyncStorage.setItem("user", JSON.stringify(data.user));

        // Mostrar loader y ENVIAR AL LOGIN
        setTimeout(() => {
          setLoading(false);
          navigation.replace("Login");
        }, 1500);
      } else {
        setLoading(false);
        setErrorMessage(data.message || "No se pudo registrar.");
      }
    } catch (error) {
      console.error(error);
      setLoading(false);
      setErrorMessage("No se pudo conectar con el servidor.");
    }
  };

  return (
    <View style={styles.container}>
     
      <Image
        source={require("../assets/img/logo.jpeg")}
        style={styles.logo}
      />

      
      <TextInput
        style={styles.input}
        placeholder="Nombre"
        value={name}
        onChangeText={setName}
      />
      <TextInput
        style={styles.input}
        placeholder="Correo"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Contraseña"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

    
      {errorMessage !== "" && (
        <Text style={styles.error}>{errorMessage}</Text>
      )}

     
      <TouchableOpacity style={styles.button} onPress={handleRegister}>
        <Text style={styles.buttonText}>Registrarse</Text>
      </TouchableOpacity>

      
      <TouchableOpacity onPress={() => navigation.navigate("Login")}>
        <Text style={styles.link}>¿Ya tienes cuenta? Inicia sesión</Text>
      </TouchableOpacity>

      <LoadingModal visible={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-start",
    paddingTop: 60,
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
  },
  logo: {
    width: 200,
    height: 200,
    resizeMode: "contain",
    marginBottom: 15,
    marginTop: 20,
  },
  input: {
    width: "100%",
    padding: 12,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    marginBottom: 15,
  },
  error: {
    width: "100%",
    color: "red",
    marginBottom: 10,
    textAlign: "left",
    fontSize: 13,
  },
  button: {
    backgroundColor: "#693668",
    padding: 15,
    borderRadius: 8,
    width: "100%",
    alignItems: "center",
    marginTop: 5,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  link: {
    marginTop: 10,
    color: "#693668",
  },
});