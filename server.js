const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');

const app = express();
const PORT = 3000;

// Подключение к MongoDB
mongoose.connect('mongodb://localhost:27017/url_shortener', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Проверка подключения
mongoose.connection.on('connected', () => {
  console.log('✅ Подключено к MongoDB');
});
mongoose.connection.on('error', (err) => {
  console.error('❌ Ошибка подключения к MongoDB:', err);
});

// Схема и модель
const urlSchema = new mongoose.Schema({
  original_url: { type: String, required: true },
  short_code: { type: String, required: true, unique: true },
});

const Url = mongoose.model('Url', urlSchema);

/**
 * Генерация короткого кода
 */
function generateShortCode() {
  return crypto.randomBytes(3).toString('base64url'); // Пример: 'aZ9_fQ'
}

/**
 * Маршрут: создание короткой ссылки
 * Пример: /create?url=https://google.com
 */
app.get('/create', async (req, res) => {
  const originalUrl = req.query.url;
  if (!originalUrl) {
    return res.status(400).send('Ошибка: не указан параметр url');
  }

  try {
    // Проверяем, есть ли уже
    let existing = await Url.findOne({ original_url: originalUrl });
    if (existing) {
      return res.send(`Ваш короткий URL: http://localhost:${PORT}/${existing.short_code}`);
    }

    // Генерация уникального кода
    let shortCode;
    do {
      shortCode = generateShortCode();
    } while (await Url.findOne({ short_code: shortCode }));

    // Сохраняем в MongoDB
    const newUrl = new Url({ original_url: originalUrl, short_code: shortCode });
    await newUrl.save();

    res.send(`Ваш короткий URL: http://localhost:${PORT}/${shortCode}`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Ошибка при создании короткой ссылки');
  }
});

/**
 * Маршрут: переход по короткой ссылке
 * Пример: /aZ9_fQ
 */
app.get('/:shortCode', async (req, res) => {
  try {
    const entry = await Url.findOne({ short_code: req.params.shortCode });

    if (!entry) {
      return res.status(404).send('Короткий URL не найден');
    }

    res.redirect(entry.original_url);
  } catch (err) {
    console.error(err);
    res.status(500).send('Ошибка при обработке запроса');
  }
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`🚀 Сервис сокращения URL запущен на http://localhost:${PORT}`);
});
