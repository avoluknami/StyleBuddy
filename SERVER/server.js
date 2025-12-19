console.log('🔥 ЭТОТ INDEX.JS ЗАПУЩЕН');
import express from 'express';
import cors from 'cors';
import { pool } from './db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Проверка JWT middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Требуется авторизация' 
    });
  }
  
  jwt.verify(token, process.env.JWT_SECRET || 'stylebuddy_secret_key_2024', (err, user) => {
    if (err) {
      return res.status(403).json({ 
        success: false, 
        message: 'Недействительный токен' 
      });
    }
    req.user = user;
    next();
  });
};

// Регистрация - ИСПРАВЛЕННЫЙ КОД
app.post('/api/register', async (req, res) => {
  try {
    console.log('Регистрация:', req.body);
    
    const { email, password, name, phone } = req.body;
    
    if (!email || !password || !name) {
      return res.status(400).json({ 
        success: false, 
        message: 'Заполните email, пароль и имя' 
      });
    }
    
    // Проверяем email
    const userExists = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    
    if (userExists.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Email уже используется'
      });
    }
    
    // Хешируем пароль
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Сохраняем пользователя
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, name, phone, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, email, name, phone, avatar_url`,
      [email, hashedPassword, name, phone || null]
    );
    
    const user = result.rows[0];
    
    // Создаем JWT токен - ВАЖНО: правильно закрываем скобки
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email
      },
      process.env.JWT_SECRET || 'stylebuddy_secret_key_2024',
      { expiresIn: '7d' }
    );
    
    console.log('✅ Пользователь зарегистрирован:', user.email);
    
    res.json({
      success: true,
      message: 'Регистрация успешна!',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        avatar_url: user.avatar_url
      }
    });
    
  } catch (error) {
    console.error('❌ Ошибка регистрации:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера'
    });
  }
});

// Вход
app.post('/api/login', async (req, res) => {
  try {
    console.log('Вход:', req.body.email);
    
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Заполните email и пароль'
      });
    }
    
    // Ищем пользователя
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    
    const user = result.rows[0];
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }
    
    // Проверяем пароль
    const validPassword = await bcrypt.compare(password, user.password_hash);
    
    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: 'Неверный пароль'
      });
    }
    
    // Создаем токен
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email
      },
      process.env.JWT_SECRET || 'stylebuddy_secret_key_2024',
      { expiresIn: '7d' }
    );
    
    console.log('✅ Пользователь вошел:', user.email);
    
    res.json({
      success: true,
      message: 'Вход выполнен успешно',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        avatar_url: user.avatar_url
      }
    });
    
  } catch (error) {
    console.error('❌ Ошибка входа:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера'
    });
  }
});

// Получение профиля (требует токен)
app.get('/api/me', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, name, phone, avatar_url FROM users WHERE id = $1',
      [req.user.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }
    
    const user = result.rows[0];
    
    res.json({
      success: true,
      user
    });
    
  } catch (error) {
    console.error('❌ Ошибка получения профиля:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера'
    });
  }
});

// Проверка токена (для отладки)
app.post('/api/verify-token', (req, res) => {
  const { token } = req.body;
  
  if (!token) {
    return res.json({ 
      valid: false, 
      message: 'Токен не предоставлен' 
    });
  }
  
  try {
    const decoded = jwt.verify(
      token, 
      process.env.JWT_SECRET || 'stylebuddy_secret_key_2024'
    );
    
    res.json({
      valid: true,
      message: 'Токен действителен',
      decoded,
      expiresIn: '7 дней'
    });
    
  } catch (error) {
    res.json({
      valid: false,
      message: 'Токен недействителен',
      error: error.message
    });
  }
});

// Товары
app.get('/api/products', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, c.name as category_name 
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.id
    `);
    
    res.json({
      success: true,
      count: result.rows.length,
      products: result.rows
    });
    
  } catch (error) {
    console.error('❌ Ошибка получения товаров:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка при загрузке товаров'
    });
  }
});

// Простой тестовый маршрут
app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'API работает!',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log('='.repeat(50));
  console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
  console.log(`📊 Тест API: http://localhost:${PORT}/api/test`);
  console.log(`🔐 JWT Secret: ${process.env.JWT_SECRET ? 'Установлен' : 'Используется fallback'}`);
  console.log('='.repeat(50));
});