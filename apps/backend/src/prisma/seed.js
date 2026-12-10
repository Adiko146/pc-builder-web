const { pool } = require('../db');

const COMPONENTS = [
  // ================= CPU =================
  {
    category: 'CPU',
    name: 'Intel Core i3-12100F',
    brand: 'Intel',
    tdp: 58,
    perfScore: 4200,
    socket: 'LGA1700',
    ramType: 'DDR4',
    pcieVersion: 'PCIe 5.0',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 42000, shopUrl: 'https://kaspi.kz/shop/search/?text=Core%20i3-12100F' },
      { retailerName: 'DNS', priceKZT: 43500, shopUrl: 'https://www.dns-shop.kz/search/?q=i3-12100F' },
    ],
  },
  {
    category: 'CPU',
    name: 'Intel Core i5-12400F',
    brand: 'Intel',
    tdp: 65,
    perfScore: 6100,
    socket: 'LGA1700',
    ramType: 'DDR4',
    pcieVersion: 'PCIe 5.0',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 64000, shopUrl: 'https://kaspi.kz/shop/search/?text=Core%20i5-12400F' },
      { retailerName: 'Technodom', priceKZT: 66900, shopUrl: 'https://www.technodom.kz/search?q=i5-12400F' },
    ],
  },
  {
    category: 'CPU',
    name: 'Intel Core i5-13600K',
    brand: 'Intel',
    tdp: 125,
    perfScore: 7900,
    socket: 'LGA1700',
    ramType: 'DDR5',
    pcieVersion: 'PCIe 5.0',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 145000, shopUrl: 'https://kaspi.kz/shop/search/?text=Core%20i5-13600K' },
      { retailerName: 'DNS', priceKZT: 148000, shopUrl: 'https://www.dns-shop.kz/search/?q=i5-13600K' },
    ],
  },
  {
    category: 'CPU',
    name: 'AMD Ryzen 5 7600X',
    brand: 'AMD',
    tdp: 105,
    perfScore: 7600,
    socket: 'AM5',
    ramType: 'DDR5',
    pcieVersion: 'PCIe 5.0',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 112000, shopUrl: 'https://kaspi.kz/shop/search/?text=Ryzen%205%207600X' },
      { retailerName: 'Technodom', priceKZT: 115000, shopUrl: 'https://www.technodom.kz/search?q=Ryzen+5+7600X' },
    ],
  },
  {
    category: 'CPU',
    name: 'AMD Ryzen 7 7800X3D',
    brand: 'AMD',
    tdp: 120,
    perfScore: 9400,
    socket: 'AM5',
    ramType: 'DDR5',
    pcieVersion: 'PCIe 5.0',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 215000, shopUrl: 'https://kaspi.kz/shop/search/?text=Ryzen%207%207800X3D' },
      { retailerName: 'DNS', priceKZT: 221000, shopUrl: 'https://www.dns-shop.kz/search/?q=7800X3D' },
    ],
  },

  // ================= MOTHERBOARD =================
  {
    category: 'MOTHERBOARD',
    name: 'MSI PRO H610M-E DDR4',
    brand: 'MSI',
    tdp: 25,
    perfScore: 4500,
    socket: 'LGA1700',
    chipset: 'H610',
    ramType: 'DDR4',
    ramSlots: 2,
    ramCapacity: 64,
    ramSpeed: 3200,
    pcieVersion: 'PCIe 4.0',
    pcieLanes: 16,
    m2Slots: 1,
    formFactor: 'Micro-ATX',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 38000, shopUrl: 'https://kaspi.kz/shop/search/?text=MSI%20PRO%20H610M-E' },
      { retailerName: 'DNS', priceKZT: 39500, shopUrl: 'https://www.dns-shop.kz/search/?q=H610M-E' },
    ],
  },
  {
    category: 'MOTHERBOARD',
    name: 'ASUS TUF GAMING B760-PLUS WIFI',
    brand: 'ASUS',
    tdp: 35,
    perfScore: 7800,
    socket: 'LGA1700',
    chipset: 'B760',
    ramType: 'DDR5',
    ramSlots: 4,
    ramCapacity: 128,
    ramSpeed: 6400,
    pcieVersion: 'PCIe 5.0',
    pcieLanes: 16,
    m2Slots: 3,
    formFactor: 'ATX',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 92000, shopUrl: 'https://kaspi.kz/shop/search/?text=B760-PLUS%20WIFI' },
      { retailerName: 'Technodom', priceKZT: 95000, shopUrl: 'https://www.technodom.kz/search?q=B760-PLUS' },
    ],
  },
  {
    category: 'MOTHERBOARD',
    name: 'MSI B650 GAMING PLUS WIFI',
    brand: 'MSI',
    tdp: 35,
    perfScore: 8100,
    socket: 'AM5',
    chipset: 'B650',
    ramType: 'DDR5',
    ramSlots: 4,
    ramCapacity: 192,
    ramSpeed: 6400,
    pcieVersion: 'PCIe 4.0',
    pcieLanes: 16,
    m2Slots: 2,
    formFactor: 'ATX',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 89000, shopUrl: 'https://kaspi.kz/shop/search/?text=MSI%20B650%20GAMING%20PLUS' },
      { retailerName: 'DNS', priceKZT: 91000, shopUrl: 'https://www.dns-shop.kz/search/?q=B650+GAMING+PLUS' },
    ],
  },
  {
    category: 'MOTHERBOARD',
    name: 'ASUS ROG STRIX X670E-E GAMING WIFI',
    brand: 'ASUS',
    tdp: 45,
    perfScore: 9500,
    socket: 'AM5',
    chipset: 'X670E',
    ramType: 'DDR5',
    ramSlots: 4,
    ramCapacity: 192,
    ramSpeed: 7200,
    pcieVersion: 'PCIe 5.0',
    pcieLanes: 16,
    m2Slots: 4,
    formFactor: 'ATX',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 225000, shopUrl: 'https://kaspi.kz/shop/search/?text=X670E-E%20GAMING' },
    ],
  },

  // ================= GPU =================
  {
    category: 'GPU',
    name: 'NVIDIA GeForce RTX 4060 8GB',
    brand: 'NVIDIA',
    tdp: 115,
    perfScore: 5800,
    pcieVersion: 'PCIe 4.0',
    pcieLanes: 8,
    gpuLength: 240,
    powerPins: '1x 8-pin',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 168000, shopUrl: 'https://kaspi.kz/shop/search/?text=RTX%204060%208GB' },
      { retailerName: 'Technodom', priceKZT: 172000, shopUrl: 'https://www.technodom.kz/search?q=RTX+4060' },
    ],
  },
  {
    category: 'GPU',
    name: 'NVIDIA GeForce RTX 4070 SUPER 12GB',
    brand: 'NVIDIA',
    tdp: 220,
    perfScore: 7900,
    pcieVersion: 'PCIe 4.0',
    pcieLanes: 16,
    gpuLength: 300,
    powerPins: '1x 12VHPWR',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 335000, shopUrl: 'https://kaspi.kz/shop/search/?text=RTX%204070%20SUPER' },
      { retailerName: 'DNS', priceKZT: 342000, shopUrl: 'https://www.dns-shop.kz/search/?q=RTX+4070+SUPER' },
    ],
  },
  {
    category: 'GPU',
    name: 'NVIDIA GeForce RTX 4080 SUPER 16GB',
    brand: 'NVIDIA',
    tdp: 320,
    perfScore: 9100,
    pcieVersion: 'PCIe 4.0',
    pcieLanes: 16,
    gpuLength: 336,
    powerPins: '1x 12VHPWR',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 565000, shopUrl: 'https://kaspi.kz/shop/search/?text=RTX%204080%20SUPER' },
    ],
  },
  {
    category: 'GPU',
    name: 'NVIDIA GeForce RTX 4090 24GB',
    brand: 'NVIDIA',
    tdp: 450,
    perfScore: 10000,
    pcieVersion: 'PCIe 4.0',
    pcieLanes: 16,
    gpuLength: 358,
    powerPins: '1x 12VHPWR',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 985000, shopUrl: 'https://kaspi.kz/shop/search/?text=RTX%204090%2024GB' },
    ],
  },

  // ================= RAM =================
  {
    category: 'RAM',
    name: 'Kingston FURY Beast 16GB (2x8GB) DDR4 3200MHz',
    brand: 'Kingston',
    tdp: 8,
    perfScore: 5500,
    ramType: 'DDR4',
    ramSlots: 2,
    ramCapacity: 16,
    ramSpeed: 3200,
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 22000, shopUrl: 'https://kaspi.kz/shop/search/?text=FURY%20Beast%2016GB%20DDR4' },
      { retailerName: 'Technodom', priceKZT: 23500, shopUrl: 'https://www.technodom.kz/search?q=FURY+Beast+16GB+DDR4' },
    ],
  },
  {
    category: 'RAM',
    name: 'Kingston FURY Beast 32GB (2x16GB) DDR5 6000MHz',
    brand: 'Kingston',
    tdp: 12,
    perfScore: 8400,
    ramType: 'DDR5',
    ramSlots: 2,
    ramCapacity: 32,
    ramSpeed: 6000,
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 58000, shopUrl: 'https://kaspi.kz/shop/search/?text=FURY%20Beast%2032GB%20DDR5' },
      { retailerName: 'DNS', priceKZT: 59900, shopUrl: 'https://www.dns-shop.kz/search/?q=FURY+Beast+32GB+DDR5' },
    ],
  },

  // ================= STORAGE =================
  {
    category: 'STORAGE',
    name: 'Kingston NV2 1TB NVMe M.2 PCIe 4.0',
    brand: 'Kingston',
    tdp: 5,
    perfScore: 7200,
    storageType: 'NVMe M.2',
    pcieVersion: 'PCIe 4.0',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 31000, shopUrl: 'https://kaspi.kz/shop/search/?text=Kingston%20NV2%201TB' },
      { retailerName: 'Technodom', priceKZT: 32900, shopUrl: 'https://www.technodom.kz/search?q=Kingston+NV2+1TB' },
    ],
  },
  {
    category: 'STORAGE',
    name: 'Samsung 990 PRO 2TB NVMe M.2 PCIe 4.0',
    brand: 'Samsung',
    tdp: 7,
    perfScore: 9600,
    storageType: 'NVMe M.2',
    pcieVersion: 'PCIe 4.0',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 88000, shopUrl: 'https://kaspi.kz/shop/search/?text=Samsung%20990%20PRO%202TB' },
    ],
  },

  // ================= PSU =================
  {
    category: 'PSU',
    name: 'DeepCool PF550 550W 80 PLUS Standard',
    brand: 'DeepCool',
    tdp: 0,
    perfScore: 4500,
    formFactor: 'ATX',
    wattage: 550,
    efficiency: '80 PLUS Bronze',
    powerPins: '2x 8-pin',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 24000, shopUrl: 'https://kaspi.kz/shop/search/?text=DeepCool%20PF550' },
    ],
  },
  {
    category: 'PSU',
    name: 'DeepCool PK650D 650W 80 PLUS Bronze',
    brand: 'DeepCool',
    tdp: 0,
    perfScore: 6500,
    formFactor: 'ATX',
    wattage: 650,
    efficiency: '80 PLUS Bronze',
    powerPins: '2x 8-pin',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 32000, shopUrl: 'https://kaspi.kz/shop/search/?text=DeepCool%20PK650D' },
    ],
  },
  {
    category: 'PSU',
    name: 'MSI MAG A750GL PCIE5 750W 80 PLUS Gold',
    brand: 'MSI',
    tdp: 0,
    perfScore: 8400,
    formFactor: 'ATX',
    wattage: 750,
    efficiency: '80 PLUS Gold',
    powerPins: '1x 12VHPWR, 2x 8-pin',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 54000, shopUrl: 'https://kaspi.kz/shop/search/?text=MSI%20MAG%20A750GL' },
      { retailerName: 'DNS', priceKZT: 56000, shopUrl: 'https://www.dns-shop.kz/search/?q=A750GL' },
    ],
  },
  {
    category: 'PSU',
    name: 'Corsair RM1000e 1000W ATX 3.0 80 PLUS Gold',
    brand: 'Corsair',
    tdp: 0,
    perfScore: 9500,
    formFactor: 'ATX',
    wattage: 1000,
    efficiency: '80 PLUS Gold',
    powerPins: '1x 12VHPWR, 4x 8-pin',
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 95000, shopUrl: 'https://kaspi.kz/shop/search/?text=Corsair%20RM1000e' },
    ],
  },

  // ================= COOLER =================
  {
    category: 'COOLER',
    name: 'ID-COOLING SE-214-XT (180W TDP)',
    brand: 'ID-COOLING',
    tdp: 5,
    perfScore: 5500,
    socket: 'LGA1700, AM4, AM5',
    coolerHeight: 150,
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 11500, shopUrl: 'https://kaspi.kz/shop/search/?text=SE-214-XT' },
    ],
  },
  {
    category: 'COOLER',
    name: 'DeepCool AK620 Dual Tower (260W TDP)',
    brand: 'DeepCool',
    tdp: 10,
    perfScore: 8500,
    socket: 'LGA1700, AM4, AM5',
    coolerHeight: 160,
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 34000, shopUrl: 'https://kaspi.kz/shop/search/?text=DeepCool%20AK620' },
      { retailerName: 'DNS', priceKZT: 35500, shopUrl: 'https://www.dns-shop.kz/search/?q=AK620' },
    ],
  },
  {
    category: 'COOLER',
    name: 'ARCTIC Liquid Freezer III 360 AIO',
    brand: 'ARCTIC',
    tdp: 15,
    perfScore: 9700,
    socket: 'LGA1700, AM5',
    coolerHeight: 65,
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 64000, shopUrl: 'https://kaspi.kz/shop/search/?text=Liquid%20Freezer%20III%20360' },
    ],
  },

  // ================= CASE =================
  {
    category: 'CASE',
    name: 'DeepCool MATREXX 40 Micro-ATX',
    brand: 'DeepCool',
    tdp: 0,
    perfScore: 5500,
    formFactor: 'Micro-ATX',
    maxGpuLen: 320,
    maxCoolerH: 165,
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 21000, shopUrl: 'https://kaspi.kz/shop/search/?text=MATREXX%2040' },
    ],
  },
  {
    category: 'CASE',
    name: 'DeepCool CC560 Mid-Tower ATX',
    brand: 'DeepCool',
    tdp: 0,
    perfScore: 7500,
    formFactor: 'ATX',
    maxGpuLen: 370,
    maxCoolerH: 163,
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 29500, shopUrl: 'https://kaspi.kz/shop/search/?text=DeepCool%20CC560' },
      { retailerName: 'Technodom', priceKZT: 31000, shopUrl: 'https://www.technodom.kz/search?q=CC560' },
    ],
  },
  {
    category: 'CASE',
    name: 'Lian Li Lancool 216 E-ATX / ATX',
    brand: 'Lian Li',
    tdp: 0,
    perfScore: 9300,
    formFactor: 'E-ATX',
    maxGpuLen: 392,
    maxCoolerH: 180,
    offers: [
      { retailerName: 'Kaspi.kz', priceKZT: 58000, shopUrl: 'https://kaspi.kz/shop/search/?text=Lancool%20216' },
    ],
  },
];

async function seed() {
  console.log('Начинаем заполнение базы данных PCBuilder.KZ...');
  await pool.query('TRUNCATE TABLE "RetailerOffer", "Component" RESTART IDENTITY CASCADE');

  for (const item of COMPONENTS) {
    const res = await pool.query(
      `INSERT INTO "Component" (
        "category", "name", "brand", "tdp", "perfScore", "socket", "chipset",
        "ramType", "ramSlots", "ramCapacity", "ramSpeed", "pcieVersion", "pcieLanes",
        "m2Slots", "storageType", "formFactor", "gpuLength", "maxGpuLen",
        "coolerHeight", "maxCoolerH", "wattage", "efficiency", "powerPins", "updatedAt"
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,NOW())
      RETURNING id`,
      [
        item.category,
        item.name,
        item.brand,
        item.tdp || 0,
        item.perfScore || 0,
        item.socket || null,
        item.chipset || null,
        item.ramType || null,
        item.ramSlots || null,
        item.ramCapacity || null,
        item.ramSpeed || null,
        item.pcieVersion || null,
        item.pcieLanes || null,
        item.m2Slots || null,
        item.storageType || null,
        item.formFactor || null,
        item.gpuLength || null,
        item.maxGpuLen || null,
        item.coolerHeight || null,
        item.maxCoolerH || null,
        item.wattage || null,
        item.efficiency || null,
        item.powerPins || null,
      ]
    );

    const componentId = res.rows[0].id;
    for (const offer of item.offers) {
      await pool.query(
        `INSERT INTO "RetailerOffer" ("componentId", "retailerName", "priceKZT", "inStock", "shopUrl", "updatedAt")
         VALUES ($1, $2, $3, true, $4, NOW())`,
        [componentId, offer.retailerName, offer.priceKZT, offer.shopUrl]
      );
    }
  }

  console.log(`Успешно добавлено ${COMPONENTS.length} комплектующих с ценами Kaspi.kz / DNS / Technodom!`);
  await pool.end();
}

seed().catch((err) => {
  console.error('Ошибка сидирования:', err);
  process.exit(1);
});