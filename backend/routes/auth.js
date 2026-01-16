// backend/routes/auth.js
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { isAuth } = require("../middleware/auth");

const router = express.Router();

// 👉 helper para generar token
function generateToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email }, // aquí puedes añadir role si lo tienes
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
}

/**
 * POST /api/auth/register
 * Registro de usuario: crea usuario, devuelve token + user (como login)
 */
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Nombre, email y contraseña son obligatorios" });
    }

    // comprobar si ya existe
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "El usuario ya existe" });
    }

    // encriptar contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // guardar usuario
    const newUser = new User({ name, email, password: hashedPassword });
    await newUser.save();

    // generar token
    const token = generateToken(newUser);

    res.status(201).json({
      message: "Usuario registrado correctamente",
      token,
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        // role: newUser.role,
      },
    });
  } catch (error) {
    console.error("Error en /register:", error);
    res.status(500).json({ message: "Error en el servidor", error });
  }
});

/**
 * POST /api/auth/login
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // buscar usuario
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Usuario no encontrado" });
    }

    // comparar contraseña
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Contraseña incorrecta" });
    }

    // generar token
    const token = generateToken(user);

    res.json({
      message: "Login correcto",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        // role: user.role,
      },
    });
  } catch (error) {
    console.error("Error en /login:", error);
    res.status(500).json({ message: "Error en el servidor", error });
  }
});

/**
 * 
 * Devuelve info del usuario actual
 */
router.get("/me", isAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,

    });
  } catch (err) {
    console.error("Error en /me:", err);
    res.status(500).json({ message: "Error al obtener el usuario", error: err });
  }
});

/**
 * 
 * Actualizar datos de perfi
 */
router.put("/profile", isAuth, async (req, res) => {
  try {
    const { name, email, ...rest } = req.body;

    const update = {};
    if (name) update.name = name;
    if (email) update.email = email;

    
    Object.assign(update, rest);

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      update,
      { new: true }
    ).lean();

    if (!updatedUser) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    res.json({
      message: "Perfil actualizado",
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        
      },
    });
  } catch (err) {
    console.error("Error en /profile:", err);
    res.status(500).json({ message: "No se pudo actualizar el perfil", error: err });
  }
});


 
router.post("/change-password", isAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: "Debes enviar la contraseña actual y la nueva" });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "La contraseña actual no es correcta" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: "Contraseña actualizada correctamente" });
  } catch (err) {
    console.error("Error en /change-password:", err);
    res.status(500).json({ message: "No se pudo cambiar la contraseña", error: err });
  }
});

module.exports = router;