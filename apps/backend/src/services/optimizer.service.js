const { validateBuild } = require('./compatibility.service');
const { analyzePerformanceAndPower } = require('./analytics.service');

const PRIORITY_WEIGHTS = {
  gaming: { GPU: 0.45, CPU: 0.28, RAM: 0.08, MOTHERBOARD: 0.07, STORAGE: 0.05, PSU: 0.03, COOLER: 0.02, CASE: 0.02 },
  workstation: { CPU: 0.42, GPU: 0.28, RAM: 0.12, MOTHERBOARD: 0.07, STORAGE: 0.05, PSU: 0.02, COOLER: 0.02, CASE: 0.02 },
};

function optimizeBuildForBudget(allComponents, budgetKZT, purpose = 'gaming') {
  const weights = PRIORITY_WEIGHTS[purpose] || PRIORITY_WEIGHTS.gaming;
  const byCat = {};
  for (const c of allComponents) {
    if (!byCat[c.category]) byCat[c.category] = [];
    byCat[c.category].push(c);
  }

  // Сортируем каждую категорию по соотношению цена/производительность
  for (const cat of Object.keys(byCat)) {
    byCat[cat].sort((a, b) => a.bestPriceKZT - b.bestPriceKZT);
  }

  let bestBuild = null;
  let bestScore = -1;

  // Перебираем валидные комбинации CPU + GPU + Motherboard + RAM и добираем совместимые PSU, Cooler, Storage, Case
  for (const cpu of byCat.CPU || []) {
    const compatMbs = (byCat.MOTHERBOARD || []).filter((mb) => mb.socket === cpu.socket);
    for (const mb of compatMbs) {
      const compatRams = (byCat.RAM || []).filter((r) => r.ramType === mb.ramType);
      for (const ram of compatRams) {
        for (const gpu of byCat.GPU || []) {
          // Подбираем минимально достаточный безопасный БП под пиковую нагрузку
          const reqWatts = (cpu.tdp * 1.5 + gpu.tdp * 2.0 + 60) * 1.05;
          const psu =
            (byCat.PSU || []).find((p) => p.wattage >= reqWatts) ||
            (byCat.PSU || [])[(byCat.PSU || []).length - 1];

          // Подбираем подходящий кулер под TDP процессора
          const cooler =
            cpu.tdp >= 105
              ? (byCat.COOLER || []).find((c) => c.perfScore >= 8000) || byCat.COOLER[0]
              : (byCat.COOLER || [])[0];

          // Подбираем корпус, куда влезут плата, видеокарта и кулер
          const pcCase = (byCat.CASE || []).find(
            (cs) =>
              (!gpu.gpuLength || cs.maxGpuLen >= gpu.gpuLength) &&
              (!cooler.coolerHeight || cs.maxCoolerH >= cooler.coolerHeight) &&
              (mb.formFactor !== 'ATX' || cs.formFactor === 'ATX' || cs.formFactor === 'E-ATX')
          );

          const storage = (byCat.STORAGE || [])[0];

          const candidate = [cpu, mb, gpu, ram, storage, psu, cooler, pcCase].filter(Boolean);
          if (candidate.length < 8) continue;

          const totalCost = candidate.reduce((sum, item) => sum + item.bestPriceKZT, 0);
          if (totalCost > budgetKZT) continue;

          const check = validateBuild(candidate);
          if (!check.isCompatible) continue;

          const utilityScore = candidate.reduce(
            (sum, item) => sum + item.perfScore * (weights[item.category] || 0.05),
            0
          );

          if (utilityScore > bestScore) {
            bestScore = utilityScore;
            bestBuild = candidate;
          }
        }
      }
    }
  }

  if (!bestBuild) {
    return {
      found: false,
      message: `Не удалось собрать полный совместимый ПК в пределах ${budgetKZT.toLocaleString('ru-RU')} ₸. Попробуйте увеличить бюджет минимум до 370 000 ₸.`,
    };
  }

  const compatibility = validateBuild(bestBuild);
  const analytics = analyzePerformanceAndPower(bestBuild);

  return {
    found: true,
    budgetKZT,
    totalPriceKZT: compatibility.totalPriceKZT,
    remainingBudgetKZT: budgetKZT - compatibility.totalPriceKZT,
    components: bestBuild,
    compatibility,
    analytics,
  };
}

module.exports = { optimizeBuildForBudget };