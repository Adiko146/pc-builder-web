const express = require('express');
const router = express.Router();
const { pool, getAllComponentsWithOffers } = require('../db');
const { validateBuild } = require('../services/compatibility.service');
const { analyzePerformanceAndPower } = require('../services/analytics.service');
const { optimizeBuildForBudget } = require('../services/optimizer.service');

// In-Memory кэш с TTL (аналог Redis для мгновенного отклика < 2 мс)
let catalogCache = { data: null, expiresAt: 0 };
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 часов, как в ТЗ Модуля 3

async function getCachedCatalog() {
  if (catalogCache.data && Date.now() < catalogCache.expiresAt) {
    return { items: catalogCache.data, source: 'CACHE_HIT' };
  }
  const items = await getAllComponentsWithOffers();
  catalogCache = { data: items, expiresAt: Date.now() + CACHE_TTL_MS };
  return { items, source: 'DB_QUERY' };
}

// 1. Получить каталог комплектующих (с фильтрацией по категории, сокету, типу памяти и поиску)
router.get('/components', async (req, res) => {
  try {
    const start = performance.now();
    const { category, socket, ramType, search } = req.query;
    const { items, source } = await getCachedCatalog();

    let filtered = items;
    if (category) {
      filtered = filtered.filter((c) => c.category === category.toUpperCase());
    }
    if (socket) {
      filtered = filtered.filter((c) => !c.socket || c.socket.includes(socket));
    }
    if (ramType) {
      filtered = filtered.filter((c) => !c.ramType || c.ramType === ramType);
    }
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (c) => c.name.toLowerCase().includes(q) || c.brand.toLowerCase().includes(q)
      );
    }

    const latencyMs = +(performance.now() - start).toFixed(2);
    res.json({ source, latencyMs, count: filtered.length, components: filtered });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки каталога комплектующих' });
  }
});

// 2. Комплексная проверка сборки: Совместимость (Модуль 2) + Питание и FPS (Модуль 4)
router.post('/evaluate', async (req, res) => {
  try {
    const { componentIds = [] } = req.body;
    const { items } = await getCachedCatalog();
    const selected = items.filter((c) => componentIds.includes(c.id));

    const compatibility = validateBuild(selected);
    const analytics = analyzePerformanceAndPower(selected);

    res.json({
      selected,
      compatibility,
      analytics,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка анализа конфигурации' });
  }
});

// 3. Автоподбор сборки под бюджет в тенге KZT (Модуль 3)
router.post('/optimize', async (req, res) => {
  try {
    const start = performance.now();
    const budgetKZT = Number(req.body.budgetKZT) || 500000;
    const purpose = req.body.purpose || 'gaming';

    const { items } = await getCachedCatalog();
    const result = optimizeBuildForBudget(items, budgetKZT, purpose);
    const latencyMs = +(performance.now() - start).toFixed(2);

    res.json({ latencyMs, ...result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка оптимизации бюджета' });
  }
});

// 4. Сохранить сборку и получить ссылку/ID
router.post('/builds', async (req, res) => {
  try {
    const { name = 'Сборка PCBuilder.KZ', componentIds = [] } = req.body;
    const { items } = await getCachedCatalog();
    const selected = items.filter((c) => componentIds.includes(c.id));
    const compatibility = validateBuild(selected);

    const id = require('crypto').randomUUID();
    const result = await pool.query(
      `INSERT INTO "SavedBuild" ("id", "name", "componentIds", "totalPrice", "isCompatible")
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [id, name, componentIds, compatibility.totalPriceKZT, compatibility.isCompatible]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка сохранения сборки' });
  }
});

// 5. Загрузить сохраненную сборку по ID
router.get('/builds/:id', async (req, res) => {
  try {
    const resBuild = await pool.query('SELECT * FROM "SavedBuild" WHERE id = $1', [req.params.id]);
    if (resBuild.rows.length === 0) {
      return res.status(404).json({ error: 'Сборка не найдена' });
    }
    res.json(resBuild.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения сборки' });
  }
});

module.exports = router;

// 6. Получить список всех сохранённых сборок для раздела "Мои сборки"
router.get('/builds', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM "SavedBuild" ORDER BY "createdAt" DESC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки списка сборок' });
  }
});

// 7. Удалить сохранённую сборку
router.delete('/builds/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM "SavedBuild" WHERE id = $1', [req.params.id]);
    res.json({ deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка удаления сборки' });
  }
});