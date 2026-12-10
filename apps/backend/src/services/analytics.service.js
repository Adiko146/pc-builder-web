const PSU_TIERS = [450, 550, 650, 750, 850, 1000, 1200, 1500];

const GAMES_PROFILES = [
  { name: 'Counter-Strike 2', cpuWeight: 0.55, gpuWeight: 0.45, base1080p: 310 },
  { name: 'Apex Legends', cpuWeight: 0.40, gpuWeight: 0.60, base1080p: 240 },
  { name: 'Cyberpunk 2077 (Ultra)', cpuWeight: 0.25, gpuWeight: 0.75, base1080p: 135 },
  { name: 'Red Dead Redemption 2', cpuWeight: 0.30, gpuWeight: 0.70, base1080p: 150 },
];

function analyzePerformanceAndPower(components) {
  const byCat = {};
  for (const c of components) {
    byCat[c.category] = c;
  }

  const { CPU, GPU, PSU } = byCat;

  // 1. Модель энергопотребления (Модуль 4)
  const baseSystemWatts = 45; // Материнская плата, вентиляторы, периферия
  const componentsTdp = components.reduce((sum, c) => sum + (c.tdp || 0), 0);
  const idleWatts = Math.round(35 + componentsTdp * 0.16);
  const continuousPeakWatts = componentsTdp + baseSystemWatts;

  // Учет микросекундных скачков до 200% от TDP видеокарты и 150% CPU
  const gpuSpike = GPU ? GPU.tdp * 2.0 : 0;
  const cpuSpike = CPU ? CPU.tdp * 1.5 : 0;
  const otherTdp = components
    .filter((c) => c.category !== 'CPU' && c.category !== 'GPU')
    .reduce((sum, c) => sum + (c.tdp || 0), 0);
  const transientSpikeWatts = Math.round(gpuSpike + cpuSpike + otherTdp + baseSystemWatts);

  // Рекомендуемый БП с запасом 25% от пика и 5% от транзиентного скачка
  const rawRecommended = Math.max(continuousPeakWatts * 1.25, transientSpikeWatts * 1.05);
  const recommendedPsuWatts = PSU_TIERS.find((w) => w >= rawRecommended) || 1500;

  let psuStatus = 'NO_PSU';
  let psuMessage = 'Блок питания не выбран';
  let loadPercentage = 0;

  if (PSU && PSU.wattage) {
    loadPercentage = Math.round((continuousPeakWatts / PSU.wattage) * 100);
    if (PSU.wattage < continuousPeakWatts) {
      psuStatus = 'CRITICAL';
      psuMessage = `Критическая нехватка мощности! БП ${PSU.wattage}W ниже пикового потребления ${continuousPeakWatts}W.`;
    } else if (PSU.wattage < recommendedPsuWatts) {
      psuStatus = 'WARNING';
      psuMessage = `Малый запас под 200% скачки (${transientSpikeWatts}W). Рекомендуется БП от ${recommendedPsuWatts}W (80 PLUS Gold).`;
    } else {
      psuStatus = 'SAFE';
      psuMessage = `Оптимальная нагрузка ${loadPercentage}% (целевая зона 50–75% КПД ${PSU.efficiency || '80 PLUS'}).`;
    }
  }

  // 2. Детектор ботлнека и эвристический FPS-калькулятор
  const cpuScore = CPU ? CPU.perfScore / 10000 : 0.5;
  const gpuScore = GPU ? GPU.perfScore / 10000 : 0.5;

  let bottleneckPercent = 0;
  let bottleneckType = 'NONE';
  let bottleneckVerdict = 'Выберите CPU и GPU для расчета баланса';

  if (CPU && GPU) {
    const diff = gpuScore - cpuScore;
    if (diff > 0.12) {
      bottleneckPercent = Math.min(65, Math.round(diff * 85));
      bottleneckType = 'CPU_BOTTLENECK';
      bottleneckVerdict =
        bottleneckPercent > 15
          ? `Критическое узкое место CPU (${bottleneckPercent}%): процессор ${CPU.name} ограничивает потенциал ${GPU.name}.`
          : `Небольшой упор в CPU (${bottleneckPercent}%), в пределах нормы.`;
    } else if (diff < -0.18) {
      bottleneckPercent = Math.min(60, Math.round(Math.abs(diff) * 75));
      bottleneckType = 'GPU_BOTTLENECK';
      bottleneckVerdict = `Упор в видеокарту (${bottleneckPercent}%): для игр можно выбрать более мощную GPU.`;
    } else {
      bottleneckPercent = Math.max(2, Math.round(Math.abs(diff) * 40));
      bottleneckType = 'BALANCED';
      bottleneckVerdict = `Сбалансированная связка (расхождение ${bottleneckPercent}% — норма < 15%).`;
    }
  }

  const fpsBenchmarks = GAMES_PROFILES.map((game) => {
    const effectiveGpu = GPU ? gpuScore : 0.2;
    const effectiveCpu = CPU ? cpuScore : 0.2;

    // В 1080p сильнее влияет CPU, в 4K почти всё упирается в GPU
    const score1080p = Math.min(effectiveGpu, effectiveCpu * 1.15) * game.gpuWeight + effectiveCpu * game.cpuWeight;
    const score1440p = effectiveGpu * 0.78 + effectiveCpu * 0.22;
    const score4k = effectiveGpu * 0.90 + effectiveCpu * 0.10;

    return {
      game: game.name,
      fps1080p: Math.max(25, Math.round(game.base1080p * score1080p)),
      fps1440p: Math.max(20, Math.round(game.base1080p * 0.72 * score1440p)),
      fps4k: Math.max(15, Math.round(game.base1080p * 0.44 * score4k)),
    };
  });

  return {
    power: {
      idleWatts,
      continuousPeakWatts,
      transientSpikeWatts,
      recommendedPsuWatts,
      selectedPsuWatts: PSU ? PSU.wattage : null,
      loadPercentage,
      psuStatus,
      psuMessage,
    },
    bottleneck: {
      percentage: bottleneckPercent,
      type: bottleneckType,
      verdict: bottleneckVerdict,
    },
    fpsBenchmarks,
  };
}

module.exports = { analyzePerformanceAndPower };