import { useState, useEffect } from 'react';
import {
  fetchComponents,
  evaluateBuild,
  optimizeBudget,
  fetchSavedBuilds,
  saveBuild,
  deleteSavedBuild,
} from './api/client';

const SLOTS = [
  { key: 'CPU', label: 'Процессор (CPU)' },
  { key: 'MOTHERBOARD', label: 'Материнская плата' },
  { key: 'GPU', label: 'Видеокарта (GPU)' },
  { key: 'RAM', label: 'Оперативная память (RAM)' },
  { key: 'STORAGE', label: 'Накопитель (SSD)' },
  { key: 'PSU', label: 'Блок питания (PSU)' },
  { key: 'COOLER', label: 'Охлаждение (Cooler)' },
  { key: 'CASE', label: 'Корпус (Case)' },
];

// Готовые пресеты ссылаются на реальные названия из БД PostgreSQL
const PREBUILDS = [
  {
    id: 'cs2',
    category: 'cs2',
    theme: 'border-l-rose-500',
    badgeClass: 'bg-rose-500/15 text-rose-300',
    tag: 'Игры • Киберспорт (CS2 / Valorant)',
    title: 'Pro Esports Build',
    desc: 'Максимальная однопоточная производительность и 3D V-Cache для шутеров.',
    partsQuery: ['Ryzen 7 7800X3D', 'B650 GAMING PLUS', 'RTX 4060', '32GB (2x16GB) DDR5', 'Kingston NV2 1TB', 'PK650D', 'AK620', 'CC560'],
  },
  {
    id: 'aaa',
    category: 'aaa',
    theme: 'border-l-rose-500',
    badgeClass: 'bg-rose-500/15 text-rose-300',
    tag: 'Игры • AAA 1440p / 4K Ultra',
    title: 'Ultra Gaming RTX 4070 SUPER',
    desc: 'Для современных сюжетных игр на высоких настройках графики и трассировки лучей.',
    partsQuery: ['Ryzen 5 7600X', 'B650 GAMING PLUS', 'RTX 4070 SUPER', '32GB (2x16GB) DDR5', 'Kingston NV2 1TB', 'MAG A750GL', 'AK620', 'CC560'],
  },
  {
    id: 'stream',
    category: 'stream',
    theme: 'border-l-purple-500',
    badgeClass: 'bg-purple-500/15 text-purple-300',
    tag: 'Стриминг • OBS + Игры',
    title: 'Streamer Duo NVENC AV1',
    desc: 'Одновременная игра и трансляция с аппаратным кодированием AV1.',
    partsQuery: ['Core i5-13600K', 'B760-PLUS', 'RTX 4070 SUPER', '32GB (2x16GB) DDR5', 'Kingston NV2 1TB', 'MAG A750GL', 'AK620', 'CC560'],
  },
  {
    id: 'editing',
    category: 'editing',
    theme: 'border-l-amber-500',
    badgeClass: 'bg-amber-500/15 text-amber-300',
    tag: 'Видеомонтаж • Premiere / DaVinci',
    title: 'Creator Studio 4K Edit',
    desc: 'Быстрый рендер 4K-таймлайнов и быстрый NVMe-накопитель.',
    partsQuery: ['Core i5-13600K', 'B760-PLUS', 'RTX 4080 SUPER', '32GB (2x16GB) DDR5', 'Samsung 990 PRO', 'RM1000e', 'Liquid Freezer III', 'Lancool 216'],
  },
  {
    id: 'office',
    category: 'office',
    theme: 'border-l-blue-500',
    badgeClass: 'bg-blue-500/15 text-blue-300',
    tag: 'Офис • Документы / 1С / Учёба',
    title: 'Office & Study Compact',
    desc: 'Надёжный и доступный компьютер для работы, учёбы и браузера.',
    partsQuery: ['Core i3-12100F', 'H610M-E', 'RTX 4060', '16GB (2x8GB) DDR4', 'Kingston NV2 1TB', 'PF550', 'SE-214-XT', 'MATREXX 40'],
  },
];

export default function App() {
  const [view, setView] = useState('landing'); // landing | configurator | prebuilds | mybuilds | benchmark
  const [components, setComponents] = useState([]);
  const [apiStatus, setApiStatus] = useState({ loading: true, error: '', source: '', latencyMs: 0 });

  // Текущая сборка: изначально пустая, так как пользователь собирает сам
  const [build, setBuild] = useState({});
  // Ответ от бэкенда (/api/evaluate): compatibility + analytics
  const [evaluation, setEvaluation] = useState(null);

  // Режим конфигуратора: manual | budget
  const [builderMode, setBuilderMode] = useState('manual');
  const [budgetAmount, setBudgetAmount] = useState(650000);
  const [budgetPurpose, setBudgetPurpose] = useState('gaming');
  const [budgetNote, setBudgetNote] = useState('');
  const [isOptimizing, setIsOptimizing] = useState(false);

  // Модалка замены детали
  const [selectorSlot, setSelectorSlot] = useState(null);
  const [onlyCompatible, setOnlyCompatible] = useState(true);

  // Фильтр готовых сборок
  const [prebuildFilter, setPrebuildFilter] = useState('all');

  // Мои сборки из PostgreSQL
  const [savedBuilds, setSavedBuilds] = useState([]);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [newBuildName, setNewBuildName] = useState('');

  // 1. Загрузка каталога и сохранённых сборок с бэкенда при старте
  useEffect(() => {
    let cancelled = false;
    async function loadFromBackend() {
      try {
        const [catalogRes, buildsRes] = await Promise.all([
          fetchComponents(),
          fetchSavedBuilds().catch(() => []),
        ]);
        if (cancelled) return;

        const list = catalogRes.components || [];
        setComponents(list);
        setSavedBuilds(buildsRes || []);
        setApiStatus({
          loading: false,
          error: '',
          source: catalogRes.source,
          latencyMs: catalogRes.latencyMs,
        });
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setApiStatus({
            loading: false,
            error: 'Нет связи с бэкендом (убедись, что запущен npm run dev в apps/backend на порту 5000)',
            source: '',
            latencyMs: 0,
          });
        }
      }
    }
    loadFromBackend();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Каждый раз при изменении слотов отправляем IDs на бэкенд (/api/evaluate)
  useEffect(() => {
    let cancelled = false;
    const ids = Object.values(build).map((c) => c.id);
    if (ids.length === 0) return;

    evaluateBuild(ids)
      .then((res) => {
        if (!cancelled) setEvaluation(res);
      })
      .catch((err) => console.error('Ошибка /api/evaluate:', err));

    return () => {
      cancelled = true;
    };
  }, [build]);

  // Начать новую пустую сборку
  const handleStartEmptyBuild = () => {
    setBuild({});
    setEvaluation(null);
    setBudgetNote('');
    setBuilderMode('manual');
    setView('configurator');
  };

  // Автоподбор через бэкенд (/api/optimize)
  const handleRunAutoBuild = async () => {
    setIsOptimizing(true);
    setBudgetNote('');
    try {
      const res = await optimizeBudget(Number(budgetAmount), budgetPurpose);
      if (!res.found) {
        setBudgetNote(res.message || 'Не удалось подобрать сборку под указанный бюджет.');
      } else {
        const nextBuild = {};
        for (const item of res.components) {
          nextBuild[item.category] = item;
        }
        setBuild(nextBuild);
        setBudgetNote(
          `✓ Бэкенд подобрал сборку за ${res.latencyMs} мс на сумму ${res.totalPriceKZT.toLocaleString(
            'ru-RU'
          )} ₸ (остаток бюджета: ${res.remainingBudgetKZT.toLocaleString('ru-RU')} ₸).`
        );
      }
    } catch (err) {
      console.error(err);
      setBudgetNote('Ошибка запроса к /api/optimize');
    } finally {
      setIsOptimizing(false);
    }
  };

  // Загрузить готовую сборку из каталога БД
  const handleLoadPrebuild = (preset) => {
    const next = {};
    for (const q of preset.partsQuery) {
      const found = components.find((c) => c.name.includes(q));
      if (found) next[found.category] = found;
    }
    setBuild(next);
    setBuilderMode('manual');
    setView('configurator');
  };

  // Сохранить текущую сборку в PostgreSQL (таблица SavedBuild)
  const handleSaveToDb = async () => {
    const ids = Object.values(build).map((c) => c.id);
    if (ids.length === 0) return;
    try {
      const title = newBuildName.trim() || `Моя сборка #${savedBuilds.length + 1}`;
      const created = await saveBuild(title, ids);
      setSavedBuilds((prev) => [created, ...prev]);
      setSaveModalOpen(false);
      setNewBuildName('');
      setView('mybuilds');
    } catch (err) {
      console.error('Ошибка сохранения в БД:', err);
    }
  };

  const handleOpenSavedBuild = (saved) => {
    const restored = {};
    for (const id of saved.componentIds) {
      const comp = components.find((c) => c.id === id);
      if (comp) restored[comp.category] = comp;
    }
    setBuild(restored);
    setView('configurator');
  };

  const handleDeleteSavedBuild = async (id) => {
    try {
      await deleteSavedBuild(id);
      setSavedBuilds((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  // Фильтрация деталей в модалке выбора
  const getOptionsForSlot = (slotKey) => {
    let list = components.filter((c) => c.category === slotKey);
    if (onlyCompatible) {
      if (slotKey === 'MOTHERBOARD' && build.CPU) {
        list = list.filter((m) => m.socket === build.CPU.socket);
      }
      if (slotKey === 'CPU' && build.MOTHERBOARD) {
        list = list.filter((c) => c.socket === build.MOTHERBOARD.socket);
      }
      if (slotKey === 'RAM' && build.MOTHERBOARD) {
        list = list.filter((r) => r.ramType === build.MOTHERBOARD.ramType);
      }
    }
    return list;
  };

  const activeEvaluation = Object.keys(build).length > 0 ? evaluation : null;
  const compatibility = activeEvaluation?.compatibility;
  const analytics = activeEvaluation?.analytics;

  // Ссылки на открытые достоверные источники проверки FPS под выбранную связку CPU + GPU
  const fpsPairQuery = encodeURIComponent(
    [build.CPU?.name, build.GPU?.name].filter(Boolean).join(' ')
  );
  const pcBuildsCalcUrl = 'https://pc-builds.com/fps-calculator/';
  const technicalCityBenchmarkUrl = fpsPairQuery
    ? `https://technical.city/en/search?q=${fpsPairQuery}`
    : 'https://technical.city/en/can-i-run-it';

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-50 font-sans">
      {/* ВЕРХНЯЯ НАВИГАЦИЯ (скрыта на Landing, как в mockup_4.html) */}
      {view !== 'landing' && (
        <header className="sticky top-0 z-40 bg-[#090d16]/90 backdrop-blur border-b border-[#263248]">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
            <div
              onClick={() => setView('landing')}
              className="flex items-center gap-3 font-extrabold text-lg cursor-pointer select-none"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-emerald-400 text-slate-950 grid place-items-center font-black text-xs">
                PC
              </div>
              <div>
                PCBuilder<span className="text-cyan-400">.KZ</span>
              </div>
            </div>

            <nav className="flex bg-[#111827] p-1 rounded-xl border border-[#263248] gap-1">
              {[
                { id: 'configurator', label: 'Конфигуратор' },
                { id: 'prebuilds', label: 'Готовые сборки' },
                { id: 'mybuilds', label: 'Мои сборки', count: savedBuilds.length },
                { id: 'benchmark', label: 'Benchmark' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setView(tab.id)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                    view === tab.id
                      ? 'bg-[#161f33] text-cyan-400 shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span className="bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 text-[10px] px-1.5 py-0.2 rounded-full">
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>
        </header>
      )}

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Баннер состояния API */}
        {apiStatus.error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm">
            ⚠️ {apiStatus.error}
          </div>
        )}

        {/* ================= 1. ГЛАВНАЯ СТРАНИЦА (LANDING) ================= */}
        {view === 'landing' && (
          <div>
            <div className="flex justify-between items-center py-2">
              <div className="flex items-center gap-3 font-extrabold text-lg">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-emerald-400 text-slate-950 grid place-items-center font-black text-xs">
                  PC
                </div>
                <div>
                  PCBuilder<span className="text-cyan-400">.KZ</span>
                </div>
              </div>
              {!apiStatus.loading && !apiStatus.error && (
                <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  ● Backend подключён ({components.length} деталей в БД)
                </span>
              )}
            </div>

            <div className="max-w-3xl mx-auto text-center my-12">
              <div className="inline-block px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold mb-4">
                Интеллектуальный конфигуратор ПК для Казахстана
              </div>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-4">
                Соберите совместимый компьютер без технических ошибок
              </h1>
              <p className="text-slate-400 text-base mb-8">
                Платформа проверяет совместимость деталей на 3 уровнях через серверный движок,
                рассчитывает нагрузку БП и FPS, а также подтягивает актуальные цены из Kaspi.kz, DNS и Technodom.
              </p>
              <div className="flex justify-center gap-3 flex-wrap">
                <button
                  onClick={handleStartEmptyBuild}
                  className="px-6 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm transition cursor-pointer"
                >
                  Начать сборку ПК
                </button>
                <button
                  onClick={() => setView('prebuilds')}
                  className="px-6 py-3 rounded-xl bg-[#161f33] hover:bg-[#1e293b] border border-[#263248] text-white font-semibold text-sm transition cursor-pointer"
                >
                  Смотреть готовые сборки
                </button>
              </div>
            </div>

            <div className="max-w-4xl mx-auto space-y-5 mt-12">
              {[
                {
                  num: '01',
                  title: 'Соберите ПК вручную или по бюджету (₸)',
                  desc: 'Каждый выбор проверяется бэкендом по сокетам, габаритам и мощности БП. Цены и ссылки берутся из базы данных.',
                  link: 'Перейти в конфигуратор →',
                  action: handleStartEmptyBuild,
                },
                {
                  num: '02',
                  title: 'Выберите готовую сборку по задаче',
                  desc: 'Проверенные конфигурации для киберспорта, AAA-игр, стриминга, монтажа и офиса загружаются в один клик.',
                  link: 'Открыть готовые сборки →',
                  action: () => setView('prebuilds'),
                },
                {
                  num: '03',
                  title: 'Оцените FPS и баланс CPU + GPU',
                  desc: 'Серверный модуль аналитики рассчитывает прогнозируемый FPS в 1080p/1440p/4K и вычисляет процент ботлнека.',
                  link: 'Смотреть Benchmark →',
                  action: () => setView('benchmark'),
                },
              ].map((step) => (
                <div
                  key={step.num}
                  onClick={step.action}
                  className="bg-[#111827] hover:bg-[#161f33] border border-[#263248] hover:border-cyan-400 rounded-2xl p-6 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <span className="inline-block px-3 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-xs font-extrabold mb-3">
                      {step.num}
                    </span>
                    <h3 className="text-xl font-bold mb-1">{step.title}</h3>
                    <p className="text-sm text-slate-400">{step.desc}</p>
                  </div>
                  <span className="text-xs font-semibold text-cyan-400 shrink-0">{step.link}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= 2. КОНФИГУРАТОР ================= */}
        {view === 'configurator' && (
          <div>
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-extrabold">Конфигуратор системного блока</h2>
                <p className="text-xs text-slate-400">
                  Проверка совместимости на сервере • Актуальные цены магазинов Казахстана
                </p>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {Object.keys(build).length > 0 && (
                  <button
                    onClick={() => {
                      setBuild({});
                      setEvaluation(null);
                      setBudgetNote('');
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 text-rose-300 text-xs font-semibold transition cursor-pointer"
                  >
                    Очистить сборку
                  </button>
                )}

                <div className="inline-flex bg-[#111827] p-1 rounded-xl border border-[#263248] gap-1">
                  <button
                    onClick={() => setBuilderMode('manual')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      builderMode === 'manual' ? 'bg-cyan-400 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Ручной конфигуратор
                  </button>
                  <button
                    onClick={() => setBuilderMode('budget')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      builderMode === 'budget' ? 'bg-cyan-400 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Автоподбор по бюджету (₸)
                  </button>
                </div>
              </div>
            </div>

            {/* Панель автоподбора через POST /api/optimize */}
            {builderMode === 'budget' && (
              <div className="bg-gradient-to-r from-[#111827] to-cyan-950/30 border border-cyan-500/35 rounded-2xl p-5 mb-6">
                <div className="text-sm font-bold">Автоматический подбор сборки через серверный алгоритм</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Бэкенд найдёт совместимую связку из каталога PostgreSQL под указанный бюджет в тенге.
                </div>
                <div className="flex flex-wrap items-center gap-3 mt-3">
                  <div className="relative">
                    <input
                      type="number"
                      value={budgetAmount}
                      onChange={(e) => setBudgetAmount(e.target.value)}
                      min="200000"
                      step="10000"
                      className="bg-[#090d16] border border-[#263248] rounded-lg px-3.5 py-2 pr-8 text-sm font-semibold w-48 focus:outline-none focus:border-cyan-400"
                    />
                    <span className="absolute right-3 top-2 text-slate-400 font-bold text-sm">₸</span>
                  </div>
                  <select
                    value={budgetPurpose}
                    onChange={(e) => setBudgetPurpose(e.target.value)}
                    className="bg-[#090d16] border border-[#263248] rounded-lg px-3.5 py-2 text-sm font-semibold focus:outline-none focus:border-cyan-400"
                  >
                    <option value="gaming">Игровой ПК (приоритет GPU)</option>
                    <option value="workstation">Рабочая станция (приоритет CPU)</option>
                  </select>
                  <button
                    onClick={handleRunAutoBuild}
                    disabled={isOptimizing}
                    className="px-5 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm transition cursor-pointer"
                  >
                    {isOptimizing ? 'Подбор...' : 'Собрать автоматически'}
                  </button>
                </div>
                {budgetNote && (
                  <div className="mt-3 text-xs text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-3 py-2 rounded-lg">
                    {budgetNote}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Левая колонка: Слоты из БД */}
              <div className="lg:col-span-7 space-y-3">
                {SLOTS.map((slot) => {
                  const item = build[slot.key];
                  return (
                    <div
                      key={slot.key}
                      className="bg-[#111827] border border-[#263248] rounded-xl p-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                          {slot.label}
                        </div>
                        {item ? (
                          <>
                            <div className="text-base font-semibold mt-0.5">{item.name}</div>
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              {item.socket && (
                                <span className="text-[11px] bg-[#161f33] border border-[#263248] px-2 py-0.5 rounded text-slate-300">
                                  {item.socket}
                                </span>
                              )}
                              {item.ramType && (
                                <span className="text-[11px] bg-[#161f33] border border-[#263248] px-2 py-0.5 rounded text-slate-300">
                                  {item.ramType}
                                </span>
                              )}
                              {item.formFactor && (
                                <span className="text-[11px] bg-[#161f33] border border-[#263248] px-2 py-0.5 rounded text-slate-300">
                                  {item.formFactor}
                                </span>
                              )}
                              {item.tdp > 0 && (
                                <span className="text-[11px] bg-[#161f33] border border-[#263248] px-2 py-0.5 rounded text-amber-300">
                                  TDP: {item.tdp}W
                                </span>
                              )}
                              {item.bestPriceKZT > 0 && (
                                <span className="text-[11px] bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded text-emerald-300 font-semibold">
                                  от {item.bestPriceKZT.toLocaleString('ru-RU')} ₸
                                </span>
                              )}
                            </div>

                            {/* Ссылки на Kaspi, DNS, Technodom из таблицы RetailerOffer */}
                            {item.offers?.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {item.offers.map((offer) => (
                                  <a
                                    key={offer.id}
                                    href={offer.shopUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-md border border-[#263248] bg-[#161f33] hover:border-cyan-400 hover:text-cyan-400 transition"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                    {offer.retailerName}: {offer.priceKZT.toLocaleString('ru-RU')} ₸ ↗
                                  </a>
                                ))}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="text-sm text-slate-500 mt-1">Компонент не выбран</div>
                        )}
                      </div>

                      <button
                        onClick={() => setSelectorSlot(slot)}
                        className="px-4 py-2 rounded-lg bg-[#161f33] hover:bg-[#1e293b] border border-[#263248] text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        {item ? 'Заменить' : '+ Выбрать'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Правая колонка: Диагностика с сервера (/api/evaluate) */}
              <aside className="lg:col-span-5 sticky top-24 bg-[#111827] border border-[#263248] rounded-2xl p-5 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold">Диагностика сборки (Backend)</span>
                  <span className="text-xs bg-[#161f33] border border-[#263248] px-2.5 py-1 rounded">
                    {Object.keys(build).length} / 8 слотов
                  </span>
                </div>

                {/* Итоговая стоимость */}
                <div className="flex justify-between items-baseline bg-[#161f33] border border-[#263248] p-3.5 rounded-xl">
                  <span className="text-xs text-slate-400">Итого по лучшим ценам РК:</span>
                  <span className="text-xl font-extrabold text-emerald-400">
                    {(compatibility?.totalPriceKZT || 0).toLocaleString('ru-RU')} ₸
                  </span>
                </div>

                {/* Статус совместимости */}
                {compatibility && (
                  <>
                    <div
                      className={`p-3 rounded-xl border text-xs font-semibold ${
                        compatibility.isCompatible
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                          : 'bg-rose-500/15 border-rose-500/35 text-rose-400'
                      }`}
                    >
                      {compatibility.isCompatible
                        ? '✓ Все проверки совместимости пройдены'
                        : `✕ Найдено ошибок совместимости: ${compatibility.errors.length}`}
                    </div>

                    {compatibility.errors.map((err, i) => (
                      <div key={i} className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs">
                        <div className="font-bold text-rose-300">[{err.tier}] {err.title}</div>
                        <div className="text-rose-200/80 mt-0.5">{err.detail}</div>
                      </div>
                    ))}

                    {compatibility.warnings.map((w, i) => (
                      <div key={i} className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-xs">
                        <div className="font-bold text-amber-300">[{w.tier}] {w.title}</div>
                        <div className="text-amber-200/80 mt-0.5">{w.detail}</div>
                      </div>
                    ))}

                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {compatibility.checks.map((chk, i) => (
                        <li key={i} className="flex justify-between bg-[#161f33] px-3 py-2 rounded-lg">
                          <span>{chk}</span>
                          <strong className="text-emerald-400">OK</strong>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {/* Блок питания с расчётом от Модуля 4 */}
                {analytics?.power && (
                  <div className="bg-[#161f33] border border-[#263248] rounded-xl p-3.5 space-y-2.5">
                    <div className="flex justify-between text-xs font-bold">
                      <span>Нагрузка БП ({analytics.power.selectedPsuWatts || '—'}W)</span>
                      <span className="text-emerald-400">{analytics.power.loadPercentage}%</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-[#111827] p-2 rounded border border-[#263248]">
                        <span className="block text-[10px] text-slate-400">Простой</span>
                        <strong className="text-xs">{analytics.power.idleWatts} W</strong>
                      </div>
                      <div className="bg-[#111827] p-2 rounded border border-[#263248]">
                        <span className="block text-[10px] text-slate-400">Базовый пик</span>
                        <strong className="text-xs text-amber-400">{analytics.power.continuousPeakWatts} W</strong>
                      </div>
                      <div className="bg-[#111827] p-2 rounded border border-[#263248]">
                        <span className="block text-[10px] text-slate-400">Скачки 200%</span>
                        <strong className="text-xs text-rose-400">{analytics.power.transientSpikeWatts} W</strong>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-[#090d16] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                        style={{ width: `${Math.min(100, analytics.power.loadPercentage)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">{analytics.power.psuMessage}</p>
                  </div>
                )}

                <button
                  onClick={() => setSaveModalOpen(true)}
                  disabled={Object.keys(build).length === 0}
                  className="w-full py-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-slate-950 font-bold text-xs transition cursor-pointer"
                >
                  + Сохранить в «Мои сборки» (в БД)
                </button>
              </aside>
            </div>
          </div>
        )}

        {/* ================= 3. ГОТОВЫЕ СБОРКИ ================= */}
        {view === 'prebuilds' && (
          <div>
            <h2 className="text-2xl font-extrabold mb-1">Готовые проверенные сборки</h2>
            <p className="text-sm text-slate-400 mb-5">
              Нажмите «Открыть в сборке», чтобы загрузить реальные комплектующие из БД в конфигуратор
            </p>

            <div className="flex flex-wrap gap-2 mb-6">
              {[
                { id: 'all', label: 'Все сборки' },
                { id: 'cs2', label: 'Киберспорт (CS2)' },
                { id: 'aaa', label: 'AAA-игры (2K/4K)' },
                { id: 'stream', label: 'Стриминг' },
                { id: 'editing', label: 'Видеомонтаж' },
                { id: 'office', label: 'Офис и учёба' },
              ].map((chip) => (
                <button
                  key={chip.id}
                  onClick={() => setPrebuildFilter(chip.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    prebuildFilter === chip.id
                      ? 'bg-cyan-500/15 border-cyan-400 text-cyan-400'
                      : 'bg-[#111827] border-[#263248] text-slate-400 hover:text-white'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {PREBUILDS.filter((p) => prebuildFilter === 'all' || p.category === prebuildFilter).map((p) => (
                <div
                  key={p.id}
                  className={`bg-[#111827] border border-[#263248] border-l-4 ${p.theme} rounded-2xl p-5 flex flex-col justify-between gap-4`}
                >
                  <div>
                    <span className={`inline-block text-[11px] font-bold uppercase px-2.5 py-1 rounded mb-2.5 ${p.badgeClass}`}>
                      {p.tag}
                    </span>
                    <h3 className="text-lg font-bold mb-1">{p.title}</h3>
                    <p className="text-xs text-slate-400 mb-3">{p.desc}</p>
                    <ul className="bg-[#161f33] border border-[#263248] rounded-lg p-3 space-y-1 text-xs text-slate-300">
                      {p.partsQuery.slice(0, 4).map((part, idx) => (
                        <li key={idx}>• {part}</li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => handleLoadPrebuild(p)}
                    className="w-full py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs transition cursor-pointer"
                  >
                    Открыть в сборке
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= 4. МОИ СБОРКИ (ИЗ POSTGRESQL) ================= */}
        {view === 'mybuilds' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-extrabold">Мои сохранённые сборки</h2>
                <p className="text-sm text-slate-400">
                  Хранятся в базе данных PostgreSQL (таблица SavedBuild)
                </p>
              </div>
              <button
                onClick={handleStartEmptyBuild}
                className="px-4 py-2 rounded-lg bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                + Собрать новую
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {savedBuilds.map((sb) => (
                <div
                  key={sb.id}
                  className="bg-[#111827] border border-[#263248] border-l-4 border-l-cyan-400 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <span className="inline-block text-[11px] font-bold uppercase px-2.5 py-1 rounded bg-cyan-500/15 text-cyan-300 mb-2">
                      Сохранено в БД • {sb.componentIds?.length || 0} дет.
                    </span>
                    <h3 className="text-lg font-bold mb-1">{sb.name}</h3>
                    <div className="text-emerald-400 font-bold text-sm mb-3">
                      {Number(sb.totalPrice || 0).toLocaleString('ru-RU')} ₸
                    </div>
                    <ul className="bg-[#161f33] border border-[#263248] rounded-lg p-3 space-y-1 text-xs text-slate-300">
                      {sb.componentIds?.map((cid) => {
                        const found = components.find((c) => c.id === cid);
                        return <li key={cid}>• {found ? found.name : `ID #${cid}`}</li>;
                      })}
                    </ul>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenSavedBuild(sb)}
                      className="flex-1 py-2 rounded-lg bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      Открыть и изменить
                    </button>
                    <button
                      onClick={() => handleDeleteSavedBuild(sb.id)}
                      className="px-3 py-2 rounded-lg border border-[#263248] hover:border-rose-500 text-slate-400 hover:text-rose-400 text-xs cursor-pointer"
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= 5. BENCHMARK (СЕРВЕРНАЯ АНАЛИТИКА + ВНЕШНИЕ ИСТОЧНИКИ) ================= */}
        {view === 'benchmark' && (
          <div>
            <h2 className="text-2xl font-extrabold mb-1">Benchmark: Оценка производительности (Backend)</h2>
            <p className="text-sm text-slate-400 mb-6">
              Текущая связка: <strong>{build.CPU?.name || 'CPU не выбран'}</strong> +{' '}
              <strong>{build.GPU?.name || 'GPU не выбрана'}</strong>
            </p>

            {/* Открытые достоверные источники для проверки реального FPS */}
            <div className="bg-[#111827] border border-cyan-500/35 rounded-2xl p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-white">
                  Проверить реальный FPS в открытых базах бенчмарков
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Сверьте эвристический расчёт с независимыми калькуляторами на основе реальных игровых тестов (PC-Builds / Technical City).
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <a
                  href={pcBuildsCalcUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs transition"
                >
                  PC-Builds FPS Calculator ↗
                </a>
                <a
                  href={technicalCityBenchmarkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-lg bg-[#161f33] hover:bg-[#1e293b] border border-[#263248] hover:border-cyan-400 text-cyan-300 font-semibold text-xs transition"
                >
                  Technical City (тесты связки) ↗
                </a>
              </div>
            </div>

            {analytics ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-[#111827] border border-[#263248] rounded-2xl p-6 space-y-4">
                  <h3 className="text-base font-bold">Прогноз FPS в играх (расчёт Модуля 4)</h3>
                  {analytics.fpsBenchmarks?.map((g) => (
                    <div key={g.game} className="bg-[#161f33] border border-[#263248] rounded-xl p-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-sm">{g.game}</span>
                        <span className="text-cyan-400 font-extrabold text-sm">
                          1080p: {g.fps1080p} FPS • 1440p: {g.fps1440p} FPS • 4K: {g.fps4k} FPS
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#090d16] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                          style={{ width: `${Math.min(100, Math.round((g.fps1080p / 300) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-5 bg-[#111827] border border-[#263248] rounded-2xl p-6 space-y-4">
                  <h3 className="text-base font-bold">Баланс связки (Ботлнек CPU / GPU)</h3>
                  <div className="bg-[#161f33] border border-[#263248] rounded-xl p-5">
                    <div className="text-xs text-slate-400 mb-1">Расхождение производительности</div>
                    <div className="text-3xl font-extrabold text-emerald-400">
                      {analytics.bottleneck?.percentage}%
                    </div>
                    <p className="text-xs text-slate-300 mt-2">{analytics.bottleneck?.verdict}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-slate-400 text-sm">Выберите детали в конфигураторе для расчёта Benchmark.</div>
            )}
          </div>
        )}
      </main>

      {/* МОДАЛКА ВЫБОРА КОМПЛЕКТУЮЩЕГО ИЗ БД */}
      {selectorSlot && (
        <div
          onClick={(e) => e.target === e.currentTarget && setSelectorSlot(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#111827] border border-[#263248] rounded-2xl p-6 w-full max-w-xl">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-bold">Заменить: {selectorSlot.label}</h3>
              <button
                onClick={() => setSelectorSlot(null)}
                className="px-2.5 py-1 rounded-lg bg-[#161f33] border border-[#263248] text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300 mb-4 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyCompatible}
                onChange={(e) => setOnlyCompatible(e.target.checked)}
              />
              <span>Показывать только совместимые с текущей сборкой</span>
            </label>

            <div className="space-y-2 max-h-80 overflow-y-auto">
              {getOptionsForSlot(selectorSlot.key).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => {
                    setBuild((prev) => ({ ...prev, [selectorSlot.key]: opt }));
                    setSelectorSlot(null);
                  }}
                  className="w-full text-left bg-[#161f33] hover:bg-[#1e293b] border border-[#263248] hover:border-cyan-400 p-3 rounded-xl flex justify-between items-center transition cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold">{opt.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {opt.socket || opt.ramType || opt.formFactor || ''} {opt.tdp ? `• TDP ${opt.tdp}W` : ''}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-400">
                    {opt.bestPriceKZT.toLocaleString('ru-RU')} ₸
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* МОДАЛКА СОХРАНЕНИЯ В POSTGRESQL */}
      {saveModalOpen && (
        <div
          onClick={(e) => e.target === e.currentTarget && setSaveModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#111827] border border-[#263248] rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-2">Сохранить сборку в БД</h3>
            <p className="text-xs text-slate-400 mb-4">
              Конфигурация сохранится в PostgreSQL и появится во вкладке «Мои сборки».
            </p>
            <input
              type="text"
              value={newBuildName}
              onChange={(e) => setNewBuildName(e.target.value)}
              placeholder="Например: Игровой ПК на Ryzen 5"
              className="w-full bg-[#090d16] border border-[#263248] rounded-lg px-3.5 py-2 text-sm mb-4 focus:outline-none focus:border-cyan-400"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setSaveModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#161f33] text-xs font-semibold cursor-pointer"
              >
                Отмена
              </button>
              <button
                onClick={handleSaveToDb}
                className="px-4 py-2 rounded-lg bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}