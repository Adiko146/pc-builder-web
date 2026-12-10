import { useState, useMemo } from 'react';

export default function ComponentModal({
  isOpen,
  onClose,
  categoryMeta,
  components,
  selectedBuild,
  onSelect,
}) {
  const [search, setSearch] = useState('');
  const [onlyCompatible, setOnlyCompatible] = useState(true);

  const filteredList = useMemo(() => {
    if (!categoryMeta) return [];
    let list = components.filter((c) => c.category === categoryMeta.key);

    if (onlyCompatible) {
      const cpu = selectedBuild.CPU;
      const mb = selectedBuild.MOTHERBOARD;
      const gpu = selectedBuild.GPU;
      const cooler = selectedBuild.COOLER;
      const pcCase = selectedBuild.CASE;

      list = list.filter((item) => {
        if (categoryMeta.key === 'MOTHERBOARD') {
          if (cpu && item.socket !== cpu.socket) return false;
          if (selectedBuild.RAM && item.ramType !== selectedBuild.RAM.ramType) return false;
        }
        if (categoryMeta.key === 'CPU') {
          if (mb && item.socket !== mb.socket) return false;
        }
        if (categoryMeta.key === 'RAM') {
          if (mb && item.ramType !== mb.ramType) return false;
        }
        if (categoryMeta.key === 'GPU' && pcCase && pcCase.maxGpuLen && item.gpuLength) {
          if (item.gpuLength > pcCase.maxGpuLen) return false;
        }
        if (categoryMeta.key === 'CASE') {
          if (gpu && gpu.gpuLength && item.maxGpuLen && gpu.gpuLength > item.maxGpuLen) return false;
          if (cooler && cooler.coolerHeight && item.maxCoolerH && cooler.coolerHeight > item.maxCoolerH) return false;
          if (mb && mb.formFactor === 'ATX' && item.formFactor === 'Micro-ATX') return false;
        }
        if (categoryMeta.key === 'COOLER' && cpu && item.socket) {
          const sockets = item.socket.split(',').map((s) => s.trim());
          if (!sockets.includes(cpu.socket)) return false;
        }
        return true;
      });
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) => c.name.toLowerCase().includes(q) || c.brand.toLowerCase().includes(q)
      );
    }

    return list;
  }, [categoryMeta, components, selectedBuild, onlyCompatible, search]);

  if (!isOpen || !categoryMeta) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl">
        {/* Шапка модалки */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">
              Выбор: {categoryMeta.label}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {categoryMeta.description}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-sm transition"
          >
            Закрыть ✕
          </button>
        </div>

        {/* Панель поиска и фильтра совместимости */}
        <div className="p-4 bg-slate-900/60 border-b border-slate-800 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по модели или бренду (например, Ryzen, RTX 4070, DDR5)..."
            className="w-full sm:w-96 bg-slate-800 border border-slate-700 text-white text-sm rounded-xl px-4 py-2 focus:outline-none focus:border-cyan-500"
          />
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyCompatible}
              onChange={(e) => setOnlyCompatible(e.target.checked)}
              className="w-4 h-4 accent-cyan-500 rounded"
            />
            <span>Только совместимые со сборкой</span>
          </label>
        </div>

        {/* Список комплектующих */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {filteredList.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <p className="text-base font-medium">Нет подходящих моделей по выбранным фильтрам</p>
              <p className="text-xs mt-1">
                Снимите галочку «Только совместимые», чтобы увидеть все позиции и проверить конфликты.
              </p>
            </div>
          ) : (
            filteredList.map((item) => {
              const isCurrent = selectedBuild[categoryMeta.key]?.id === item.id;
              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    isCurrent
                      ? 'bg-cyan-950/30 border-cyan-500'
                      : 'bg-slate-800/60 border-slate-700/80 hover:border-slate-500'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded bg-slate-700 text-cyan-300">
                        {item.brand}
                      </span>
                      <h3 className="font-semibold text-white text-base">{item.name}</h3>
                    </div>

                    {/* Теги характеристик */}
                    <div className="flex flex-wrap gap-2 text-xs text-slate-300">
                      {item.socket && (
                        <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                          Сокет: {item.socket}
                        </span>
                      )}
                      {item.ramType && (
                        <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                          Память: {item.ramType} {item.ramSpeed ? `${item.ramSpeed}MHz` : ''}
                        </span>
                      )}
                      {item.formFactor && (
                        <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                          Форм-фактор: {item.formFactor}
                        </span>
                      )}
                      {item.gpuLength && (
                        <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                          Длина: {item.gpuLength} мм
                        </span>
                      )}
                      {item.maxGpuLen && (
                        <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                          Макс. GPU: {item.maxGpuLen} мм
                        </span>
                      )}
                      {item.coolerHeight && (
                        <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                          Высота: {item.coolerHeight} мм
                        </span>
                      )}
                      {item.wattage && (
                        <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                          Мощность: {item.wattage}W ({item.efficiency})
                        </span>
                      )}
                      {item.tdp > 0 && (
                        <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700 text-amber-300">
                          TDP: {item.tdp}W
                        </span>
                      )}
                    </div>

                    {/* Цены в магазинах РК */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {item.offers?.map((offer) => (
                        <a
                          key={offer.id}
                          href={offer.shopUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-slate-300 hover:text-cyan-400 underline decoration-slate-600"
                        >
                          {offer.retailerName}: {offer.priceKZT.toLocaleString('ru-RU')} ₸
                        </a>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:flex-col md:items-end gap-2 shrink-0">
                    <div className="text-right">
                      <div className="text-lg font-bold text-emerald-400">
                        {item.bestPriceKZT.toLocaleString('ru-RU')} ₸
                      </div>
                      <div className="text-[11px] text-slate-400">
                        лучшая цена ({item.bestRetailer})
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        onSelect(categoryMeta.key, item);
                        onClose();
                      }}
                      className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium transition cursor-pointer"
                    >
                      {isCurrent ? 'Выбрано ✓' : '+ Добавить'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}