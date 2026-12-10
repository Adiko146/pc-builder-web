require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Удобный хелпер для получения всех компонентов вместе с предложениями магазинов
async function getAllComponentsWithOffers() {
  const compRes = await pool.query('SELECT * FROM "Component" ORDER BY id ASC');
  const offersRes = await pool.query('SELECT * FROM "RetailerOffer" ORDER BY "priceKZT" ASC');

  const offersByComp = {};
  for (const offer of offersRes.rows) {
    if (!offersByComp[offer.componentId]) {
      offersByComp[offer.componentId] = [];
    }
    offersByComp[offer.componentId].push(offer);
  }

  return compRes.rows.map((comp) => {
    const offers = offersByComp[comp.id] || [];
    const availableOffers = offers.filter((o) => o.inStock);
    const bestOffer = availableOffers[0] || offers[0] || null;
    return {
      ...comp,
      offers,
      bestPriceKZT: bestOffer ? bestOffer.priceKZT : 0,
      bestRetailer: bestOffer ? bestOffer.retailerName : null,
      bestShopUrl: bestOffer ? bestOffer.shopUrl : null,
    };
  });
}

module.exports = { pool, getAllComponentsWithOffers };