import { useState } from 'react';

export default function AnalyticsPanel({ analytics }) {
  const [resolution, setResolution] = useState('fps1080p');

  if (!analytics) return null;

  const { power, bottleneck, fpsBenchmarks } = analytics;

  const statusColors = {
    SAFE: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
    WARNING: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
    CRITICAL: 'bg-rose-500/15 border-rose-500/40 text-rose-300',
    NO_PSU: 'bg-slate-800 border-slate-700 text-slate-300',
  };

  const bottleneckColors = {
    BALANCED: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    GPU_BOTTLENECK: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
    CPU_BOTTLENECK:
      bottleneck.percentage > 15
        ? 'text-rose-400 bg-rose-500/10 border-rose-500/40'
        : 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    NONE: 'text-slate-400 bg-slate-800 border-slate-700',
  };

  return (
    <div className="space-y-5">
      {/* Блок 1: Энергопотребление и пиковые скачки ATX 3.0 */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-white">
            Энергопотребление и расчет БП (Модуль 4)
          </h3>
          <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-cyan-400 border border-slate-700">
            Рекомендуемый БП: {power.recommendedPsuWatts}W
          </span>
        </div>

        {/* 4 метрики мощности */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
          <div className="bg-slate-800/70 p-3 rounded-xl border border-slate-700/60">
            <div className="text-[11px] text-slate-400">Простой (Idle)</div>
            <div className="text-base font-bold text-slate-200">{power.idleWatts} W</div>
          </div>
          <div className="bg-slate-800/70 p-3 rounded-xl border border-slate-700/60">
            <div className="text-[11px] text-slate-400">Пик TDP (100%)</div>
            <div className="text-base font-bold text-amber-300">{power.continuousPeakWatts} W</div>
          </div>
          <div className="bg-slate-800/70 p-3 rounded-xl border border-slate-700/60">
            <div className="text-[11px] text-slate-400">Скачки до 200%</div>
            <div className="text-base font-bold text-rose-400">{power.transientSpikeWatts} W</div>
          </div>
          <div className="bg-slate-800/70 p-3 rounded-xl border border-slate-700/60">
            <div className="text-[11px] text-slate-400">Ваш БП</div>
            <div className="text-base font-bold text-emerald-400">
              {power.selectedPsuWatts ? `${power.selectedPsuWatts} W` : 'Не выбран'}
            </div>
          </div>
        </div>

        {/* Прогресс-бар нагрузки БП */}
        {power.selectedPsuWatts && (
          <div className="mb-3">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Загрузка БП при пиковом TDP</span>
              <span>{power.loadPercentage}% (оптимум 50–75%)</span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  power.psuStatus === 'CRITICAL'
                    ? 'bg-rose-500'
                    : power.psuStatus === 'WARNING'
                    ? 'bg-amber-400'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, power.loadPercentage)}%` }}
              />
            </div>
          </div>
        )}

        <div className={`text-xs p-3 rounded-xl border ${statusColors[power.psuStatus]}`}>
          {power.psuMessage}
        </div>
      </div>

      {/* Блок 2: Детектор ботлнека CPU/GPU */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-base font-bold text-white">Баланс связки CPU + GPU</h3>
          <span className="text-xs font-semibold text-slate-300">
            Дисбаланс: {bottleneck.percentage}%
          </span>
        </div>
        <div className={`text-xs p-3 rounded-xl border ${bottleneckColors[bottleneck.type]}`}>
          {bottleneck.verdict}
        </div>
      </div>

      {/* Блок 3: Прогноз FPS в играх */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h3 className="text-base font-bold text-white">Прогноз FPS в играх</h3>
          <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
            {[
              { id: 'fps1080p', label: '1080p FHD' },
              { id: 'fps1440p', label: '1440p QHD' },
              { id: 'fps4k', label: '4K UHD' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setResolution(tab.id)}
                className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
                  resolution === tab.id
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {fpsBenchmarks.map((item) => {
            const fpsVal = item[resolution];
            const barWidth = Math.min(100, Math.round((fpsVal / 300) * 100));
            return (
              <div key={item.game}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-200 font-medium">{item.game}</span>
                  <span className="text-cyan-400 font-bold">{fpsVal} FPS</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}