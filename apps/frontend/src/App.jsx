import { useState, useEffect } from 'react';
import {
  fetchComponents,
  evaluateBuild,
  optimizeBudget,
  saveBuild,
  loadSavedBuild,
} from './api/client';
import ComponentModal from './components/ComponentModal';
import AnalyticsPanel from './components/AnalyticsPanel';

const CATEGORIES = [
  { key: 'CPU', label: 'Процессор (CPU)', description: 'Определяет сокет и поколение оперативной памяти' },
  { key: 'MOTHERBOARD', label: 'Материнская плата', description: 'Сокет, чипсет, слоты RAM и M.2' },
  { key: 'GPU', label: 'Видеокарта (GPU)', description: 'Производительность в играх, длина в мм и TDP' },
  { key: 'RAM', label: 'Оперативная память (RAM)', description: 'Поколение DDR4 / DDR5 и частота' },
  { key: 'STORAGE', label: 'Накопитель (SSD / NVMe)', description: 'Интерфейс M.2 PCIe и объем' },
  { key: 'PSU', label: 'Блок питания (PSU)', description: 'Мощность в Ваттах, 80 PLUS и коннекторы' },
  { key: 'COOLER', label: 'Охлаждение CPU', description: 'Башенный кулер или СЖО, высота в мм' },
  { key: 'CASE', label: 'Корпус (Case)', description: 'Форм-фактор платы, макс. длина GPU и высота кулера' },
];

export default function App() {
  const [allComponents, setAllComponents] = useState([]);
  const [catalogMeta, setCatalogMeta] = useState({ source: '', latencyMs: 0 });
  const [selectedBuild, setSelectedBuild] = useState({});
  const [evaluation, setEvaluation] = useState(null);
  const [activeModalCat, setActiveModalCat] = useState(null);

  const [budgetInput, setBudgetInput] = useState(650000);
  const [purpose, setPurpose] = useState('gaming');
  const [optimizerMsg, setOptimizerMsg] = useState('');
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetchComponents();
        if (cancelled) return;
        setAllComponents(res.components);
        setCatalogMeta({ source: res.source, latencyMs: res.latencyMs });

        const params = new URLSearchParams(window.location.search);
        const buildId = params.get('build');
        if (buildId) {
          const saved = await loadSavedBuild(buildId);
          if (cancelled) return;
          const restored = {};
          for (const id of saved.componentIds) {
            const comp = res.components.find((c) => c.id === id);
            if (comp) restored[comp.category] = comp;
          }
          setSelectedBuild(restored);
        }
      } catch (err) {
        console.error('Ошибка подключения к бэкенду:', err);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const ids = Object.values(selectedBuild).map((c) => c.id);

    evaluateBuild(ids)
      .then((data) => {
        if (!cancelled) setEvaluation(data);
      })
      .catch((err) => {
        console.error('Ошибка проверки сборки:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedBuild]);

  const handleSelectComponent = (category, item) => {
    setSelectedBuild((prev) => ({ ...prev, [category]: item }));
    setShareUrl('');
  };

  const handleRemoveComponent = (category) => {
    setSelectedBuild((prev) => {
      const copy = { ...prev };
      delete copy[category];
      return copy;
    });
    setShareUrl('');
  };

  const handleAutoOptimize = async () => {
    setIsOptimizing(true);
    setOptimizerMsg('');
    try {
      const res = await optimizeBudget(Number(budgetInput), purpose);
      if (!res.found) {
        setOptimizerMsg(res.message);
      } else {
        const nextBuild = {};
        for (const comp of res.components) {
          nextBuild[comp.category] = comp;
        }
        setSelectedBuild(nextBuild);
        setOptimizerMsg(
          `Сборка подобрана за ${res.latencyMs} мс! Итого: ${res.totalPriceKZT.toLocaleString(
            'ru-RU'
          )} ₸ (остаток: ${res.remainingBudgetKZT.toLocaleString('ru-RU')} ₸)`
        );
      }
    } catch (err) {
      console.error(err);
      setOptimizerMsg('Ошибка при автоподборе сборки');
    } finally {
      setIsOptimizing(false);
    }
  };

  const applyDemoPreset = (type) => {
    const findByName = (part) => allComponents.find((c) => c.name.includes(part));
    if (type === 'balanced') {
      setSelectedBuild({
        CPU: findByName('Ryzen 5 7600X'),
        MOTHERBOARD: findByName('B650 GAMING PLUS'),
        GPU: findByName('RTX 4070 SUPER'),
        RAM: findByName('32GB (2x16GB) DDR5'),
        STORAGE: findByName('Kingston NV2 1TB'),
        PSU: findByName('MAG A750GL'),
        COOLER: findByName('AK620'),
        CASE: findByName('CC560'),
      });
      setOptimizerMsg('Загружен пресет: Сбалансированный Mid-Range (Ryzen 5 7600X + RTX 4070 SUPER)');
    } else if (type === 'conflict') {
      setSelectedBuild({
        CPU: findByName('Core i3-12100F'),
        MOTHERBOARD: findByName('H610M-E'),
        GPU: findByName('RTX 4090'),
        RAM: findByName('16GB (2x8GB) DDR4'),
        STORAGE: findByName('Kingston NV2 1TB'),
        PSU: findByName('PF550'),
        COOLER: findByName('SE-214-XT'),
        CASE: findByName('MATREXX 40'),
      });
      setOptimizerMsg('Загружен стресс-тест: Core i3 + RTX 4090 + 550W (демонстрация детектора ошибок)');
    }
  };

  const handleSaveAndShare = async () => {
    const ids = Object.values(selectedBuild).map((c) => c.id);
    if (ids.length === 0) return;
    try {
      const saved = await saveBuild('Сборка PCBuilder.KZ', ids);
      const link = `${window.location.origin}/?build=${saved.id}`;
      setShareUrl(link);
      navigator.clipboard?.writeText(link);
    } catch (err) {
      console.error('Ошибка сохранения:', err);
    }
  };

  const compatibility = evaluation?.compatibility;
  const totalPrice = compatibility?.totalPriceKZT || 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center font-black text-slate-950 text-lg">
              PC
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                PCBuilder<span className="text-cyan-400">.KZ</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                Конфигуратор ПК • 3-уровневая совместимость • Цены Kaspi / DNS / Technodom
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {catalogMeta.source && (
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                API: {catalogMeta.source} ({catalogMeta.latencyMs} мс)
              </span>
            )}
            <button
              onClick={() => applyDemoPreset('balanced')}
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition cursor-pointer"
            >
              Пресет: Оптимальный ПК
            </button>
            <button
              onClick={() => applyDemoPreset('conflict')}
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700 transition cursor-pointer"
            >
              Тест конфликтов (i3 + 4090)
            </button>
          </div>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-4 pt-6">
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/30 border border-slate-800 rounded-2xl p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-white">
                Автоподбор сборки под бюджет в тенге (KZT)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Алгоритм многомерного рюкзака (MMKP) подберет совместимые детали по лучшим ценам Казахстана
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <input
                  type="number"
                  step="10000"
                  min="250000"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  className="w-44 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm font-semibold text-white focus:outline-none focus:border-cyan-500"
                />
                <span className="absolute right-3 top-2 text-sm text-slate-400">₸</span>
              </div>

              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="gaming">Игровой ПК (приоритет GPU)</option>
                <option value="workstation">Рабочая станция (приоритет CPU)</option>
              </select>

              <button
                onClick={handleAutoOptimize}
                disabled={isOptimizing}
                className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-sm font-semibold transition cursor-pointer"
              >
                {isOptimizing ? 'Подбор...' : 'Собрать автоматически'}
              </button>
            </div>
          </div>

          {optimizerMsg && (
            <div className="mt-3 text-xs text-cyan-300 bg-cyan-950/40 border border-cyan-800/60 px-3.5 py-2 rounded-xl">
              {optimizerMsg}
            </div>
          )}
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-lg font-bold text-white">
              Комплектующие ({Object.keys(selectedBuild).length} / 8)
            </h2>
            {Object.keys(selectedBuild).length > 0 && (
              <button
                onClick={() => {
                  setSelectedBuild({});
                  setOptimizerMsg('');
                  setShareUrl('');
                }}
                className="text-xs text-slate-400 hover:text-rose-400 transition cursor-pointer"
              >
                Очистить сборку
              </button>
            )}
          </div>

          {CATEGORIES.map((cat) => {
            const selected = selectedBuild[cat.key];
            return (
              <div
                key={cat.key}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                      {cat.label}
                    </div>
                    {selected ? (
                      <>
                        <div className="text-base font-bold text-white">{selected.name}</div>
                        <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                          {selected.socket && <span>Сокет: {selected.socket}</span>}
                          {selected.ramType && <span>• {selected.ramType}</span>}
                          {selected.formFactor && <span>• {selected.formFactor}</span>}
                          {selected.gpuLength && <span>• Длина {selected.gpuLength} мм</span>}
                          {selected.maxGpuLen && <span>• Макс. GPU {selected.maxGpuLen} мм</span>}
                          {selected.wattage && <span>• {selected.wattage}W</span>}
                          {selected.tdp > 0 && <span>• TDP {selected.tdp}W</span>}
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {selected.offers?.map((offer) => (
                            <a
                              key={offer.id}
                              href={offer.shopUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded-lg border border-slate-700 transition"
                            >
                              <span>{offer.retailerName}:</span>
                              <span className="font-semibold text-emerald-400">
                                {offer.priceKZT.toLocaleString('ru-RU')} ₸
                              </span>
                              <span>↗</span>
                            </a>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="text-sm text-slate-500">{cat.description}</div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {selected && (
                      <button
                        onClick={() => handleRemoveComponent(cat.key)}
                        className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 text-xs transition cursor-pointer"
                        title="Удалить"
                      >
                        ✕
                      </button>
                    )}
                    <button
                      onClick={() => setActiveModalCat(cat)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                        selected
                          ? 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                          : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                      }`}
                    >
                      {selected ? 'Заменить' : '+ Выбрать'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-baseline justify-between mb-4">
              <span className="text-sm text-slate-400">Итоговая стоимость (лучшие цены):</span>
              <span className="text-2xl font-extrabold text-emerald-400">
                {totalPrice.toLocaleString('ru-RU')} ₸
              </span>
            </div>

            {compatibility && (
              <div className="space-y-3">
                <div
                  className={`p-3.5 rounded-xl border font-semibold text-sm flex items-center justify-between ${
                    compatibility.isCompatible
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                  }`}
                >
                  <span>
                    {compatibility.isCompatible
                      ? '✓ Совместимость подтверждена (3 уровня)'
                      : `✕ Обнаружено конфликтов: ${compatibility.errors.length}`}
                  </span>
                </div>

                {compatibility.errors.map((err, idx) => (
                  <div
                    key={idx}
                    className="bg-rose-950/40 border border-rose-500/40 rounded-xl p-3 text-xs space-y-1"
                  >
                    <div className="font-bold text-rose-300">
                      [{err.tier}] {err.title}
                    </div>
                    <div className="text-rose-200/80">{err.detail}</div>
                  </div>
                ))}

                {compatibility.warnings.map((warn, idx) => (
                  <div
                    key={idx}
                    className="bg-amber-950/40 border border-amber-500/40 rounded-xl p-3 text-xs space-y-1"
                  >
                    <div className="font-bold text-amber-300">
                      [{warn.tier}] {warn.title}
                    </div>
                    <div className="text-amber-200/80">{warn.detail}</div>
                  </div>
                ))}

                {compatibility.checks.length > 0 && (
                  <ul className="text-xs text-slate-400 space-y-1 pt-1">
                    {compatibility.checks.map((chk, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <span className="text-emerald-400">✓</span>
                        <span>{chk}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 mt-5 pt-4 border-t border-slate-800">
              <button
                onClick={handleSaveAndShare}
                disabled={Object.keys(selectedBuild).length === 0}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-xs font-semibold transition cursor-pointer"
              >
                Сохранить ссылку
              </button>
              <button
                onClick={() => window.print()}
                disabled={Object.keys(selectedBuild).length === 0}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-cyan-300 text-xs font-semibold transition cursor-pointer"
              >
                Печать / PDF сметы
              </button>
            </div>

            {shareUrl && (
              <div className="mt-3 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-emerald-400 break-all">
                Ссылка скопирована в буфер: {shareUrl}
              </div>
            )}
          </div>

          <AnalyticsPanel analytics={evaluation?.analytics} />
        </div>
      </main>

      <ComponentModal
        isOpen={Boolean(activeModalCat)}
        onClose={() => setActiveModalCat(null)}
        categoryMeta={activeModalCat}
        components={allComponents}
        selectedBuild={selectedBuild}
        onSelect={handleSelectComponent}
      />
    </div>
  );
}