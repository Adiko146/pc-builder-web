require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Проверка работы сервера
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Бэкенд работает!' });
});

app.get('/', (req, res) => {
  res.send('API для PC Builder успешно запущен!');
});

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});

