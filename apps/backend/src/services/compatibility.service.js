const FORM_FACTOR_RANK = {
  'Mini-ITX': 1,
  'Micro-ATX': 2,
  'ATX': 3,
  'E-ATX': 4,
};

function validateBuild(components) {
  const byCat = {};
  for (const c of components) {
    byCat[c.category] = c;
  }

  const errors = [];
  const warnings = [];
  const checks = [];

  const { CPU, MOTHERBOARD, GPU, RAM, STORAGE, PSU, COOLER, CASE } = byCat;

  // === УРОВЕНЬ 1: Электронная совместимость ===
  if (CPU && MOTHERBOARD) {
    if (CPU.socket !== MOTHERBOARD.socket) {
      errors.push({
        tier: 'Electronic',
        title: 'Несовместимый сокет CPU и материнской платы',
        detail: `Процессор ${CPU.name} (${CPU.socket}) не подходит к плате ${MOTHERBOARD.name} (${MOTHERBOARD.socket}).`,
      });
    } else {
      checks.push(`Сокет ${CPU.socket} подтвержден (CPU + Motherboard)`);
    }
  }

  if (MOTHERBOARD && RAM) {
    if (MOTHERBOARD.ramType !== RAM.ramType) {
      errors.push({
        tier: 'Electronic',
        title: 'Несовместимое поколение оперативной памяти',
        detail: `Плата поддерживает ${MOTHERBOARD.ramType}, а выбрана память ${RAM.ramType} (${RAM.name}).`,
      });
    } else {
      checks.push(`Тип памяти ${RAM.ramType} совместим`);
    }

    if (MOTHERBOARD.ramSlots && RAM.ramSlots && RAM.ramSlots > MOTHERBOARD.ramSlots) {
      errors.push({
        tier: 'Electronic',
        title: 'Недостаточно слотов RAM на плате',
        detail: `Комплект ${RAM.name} требует ${RAM.ramSlots} слота(ов), но на плате только ${MOTHERBOARD.ramSlots}.`,
      });
    }
  }

  if (CPU && RAM && CPU.ramType && RAM.ramType && CPU.ramType !== RAM.ramType) {
    warnings.push({
      tier: 'Electronic',
      title: 'Нестандартное поколение памяти для контроллера CPU',
      detail: `Контроллер ${CPU.name} ориентирован на ${CPU.ramType}, выбрана ${RAM.ramType}.`,
    });
  }

  if (MOTHERBOARD && STORAGE && STORAGE.storageType === 'NVMe M.2') {
    if (!MOTHERBOARD.m2Slots || MOTHERBOARD.m2Slots < 1) {
      errors.push({
        tier: 'Electronic',
        title: 'Отсутствует слот M.2 на материнской плате',
        detail: `Накопитель ${STORAGE.name} требует разъем M.2.`,
      });
    } else {
      checks.push(`Доступно слотов M.2: ${MOTHERBOARD.m2Slots}`);
    }
  }

  // === УРОВЕНЬ 2: Физические габариты ===
  if (MOTHERBOARD && CASE) {
    const mbRank = FORM_FACTOR_RANK[MOTHERBOARD.formFactor] || 3;
    const caseRank = FORM_FACTOR_RANK[CASE.formFactor] || 3;
    if (mbRank > caseRank) {
      errors.push({
        tier: 'Physical',
        title: 'Материнская плата не поместится в корпус',
        detail: `Форм-фактор платы ${MOTHERBOARD.formFactor} больше максимального поддерживаемого корпусом ${CASE.formFactor}.`,
      });
    } else {
      checks.push(`Форм-фактор ${MOTHERBOARD.formFactor} помещается в корпус ${CASE.formFactor}`);
    }
  }

  if (GPU && CASE && GPU.gpuLength && CASE.maxGpuLen) {
    if (GPU.gpuLength > CASE.maxGpuLen) {
      errors.push({
        tier: 'Physical',
        title: 'Видеокарта слишком длинная для выбранного корпуса',
        detail: `Длина ${GPU.name} (${GPU.gpuLength} мм) превышает лимит корпуса ${CASE.name} (${CASE.maxGpuLen} мм).`,
      });
    } else {
      checks.push(`Зазор по длине GPU: ${CASE.maxGpuLen - GPU.gpuLength} мм запаса`);
    }
  }

  if (COOLER && CASE && COOLER.coolerHeight && CASE.maxCoolerH) {
    if (COOLER.coolerHeight > CASE.maxCoolerH) {
      errors.push({
        tier: 'Physical',
        title: 'Кулер CPU упирается в боковую крышку корпуса',
        detail: `Высота ${COOLER.name} (${COOLER.coolerHeight} мм) превышает макс. высоту корпуса (${CASE.maxCoolerH} мм).`,
      });
    } else {
      checks.push(`Зазор по высоте кулера: ${CASE.maxCoolerH - COOLER.coolerHeight} мм запаса`);
    }
  }

  if (CPU && COOLER && COOLER.socket) {
    const supportedSockets = COOLER.socket.split(',').map((s) => s.trim());
    if (!supportedSockets.includes(CPU.socket)) {
      errors.push({
        tier: 'Physical',
        title: 'Нет креплений кулера под сокет CPU',
        detail: `Кулер ${COOLER.name} поддерживает [${COOLER.socket}], но не ${CPU.socket}.`,
      });
    }
  }

  // === УРОВЕНЬ 3: Электрика и коннекторы БП ===
  if (GPU && PSU && GPU.powerPins && GPU.powerPins.includes('12VHPWR')) {
    if (!PSU.powerPins || !PSU.powerPins.includes('12VHPWR')) {
      warnings.push({
        tier: 'Electrical',
        title: 'Требуется переходник 12VHPWR для видеокарты',
        detail: `Видеокарта ${GPU.name} использует разъем 12VHPWR, а у БП ${PSU.name} только стандартные 8-pin кабели.`,
      });
    }
  }

  const totalPriceKZT = components.reduce((sum, c) => sum + (c.bestPriceKZT || 0), 0);

  return {
    isCompatible: errors.length === 0,
    errors,
    warnings,
    checks,
    selectedCount: components.length,
    totalPriceKZT,
  };
}

module.exports = { validateBuild };