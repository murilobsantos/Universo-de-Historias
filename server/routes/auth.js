const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Registrar usuário
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, role = 'reader' } = req.body;
    const normalizedUsername = typeof username === 'string' ? username.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalizedUsername || !/^\S+@\S+\.\S+$/.test(normalizedEmail) || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ message: 'Informe nome de usuário, e-mail válido e senha com ao menos 8 caracteres' });
    }

    if (!['reader', 'author'].includes(role)) {
      return res.status(400).json({ message: 'Papel de usuário inválido' });
    }

    // Verificar se usuário já existe
    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }]
    });

    if (existingUser) {
      const duplicateField = existingUser.email === normalizedEmail ? 'email' : 'username';
      return res.status(409).json({
        code: 'ACCOUNT_FIELD_IN_USE',
        field: duplicateField,
        message: duplicateField === 'email' ? 'Este e-mail já está associado a uma conta' : 'Este nome de usuário já está em uso'
      });
    }

    // Criar novo usuário
    const user = new User({
      username: normalizedUsername,
      email: normalizedEmail,
      password,
      role
    });

    await user.save();

    // Gerar token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Usuário criado com sucesso',
      token,
      user: user.getPublicProfile()
    });
  } catch (error) {
    console.error('Erro no registro:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'E-mail e senha são obrigatórios' });
    }

    // Encontrar usuário
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Credenciais inválidas' });
    }

    // Verificar senha
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Credenciais inválidas' });
    }

    // Verificar se conta está ativa
    if (!user.isActive) {
      return res.status(401).json({ message: 'Conta desativada' });
    }

    // Gerar token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login realizado com sucesso',
      token,
      user: user.getPublicProfile()
    });
  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Verificar token
router.get('/verify', auth, async (req, res) => {
  res.json({
    user: req.user.getPublicProfile()
  });
});

// Logout (cliente remove token)
router.post('/logout', (req, res) => {
  res.json({ message: 'Logout realizado com sucesso' });
});

module.exports = router;
