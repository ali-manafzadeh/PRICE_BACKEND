const express = require("express");
const axios = require("axios");
const cheerio = require("cheerio");

const app = express();
const PORT = 3000;

const TGJU_URL = "https://www.tgju.org/";

// ───────────────────────────────────────────────
// In-memory storage for latest prices
let latestPrices = {
  success: false,
  count: 0,
  data: [],
  lastUpdated: null,
  error: null
};

// ───────────────────────────────────────────────
// Logging helpers
function logFetch(status, message = "") {
  const time = new Date().toISOString();
  console.log(`[${time}] FETCH ${status.toUpperCase()} → ${message}`);
}

function logApiCall(req) {
  const time = new Date().toISOString();
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || "unknown";
  console.log(`[${time}] API /prices called from ${ip}`);
}

// ───────────────────────────────────────────────
// The scraping function
async function fetchAndUpdatePrices() {
  try {
    logFetch("start", "Fetching from tgju.org...");

    const { data: html } = await axios.get(TGJU_URL, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      },
      timeout: 12000
    });

    const $ = cheerio.load(html);
    const result = [];

    $("table.market-table tbody tr").each((_, el) => {
      const row = $(el);
      const item = {
        slug: row.attr("data-market-nameslug") || null,
        name: row.find("th").text().trim(),
        price: row.find("td.nf").first().text().trim(),
        change: row.find("td.high, td.low").text().trim(),
        low: row.find("td").eq(3).text().trim(),
        high: row.find("td").eq(4).text().trim(),
        time: row.find("td").eq(5).text().trim(),
        rawPrice: row.attr("data-price") || null
      };
      if (item.name) result.push(item);
    });

    latestPrices = {
      success: true,
      count: result.length,
      data: result,
      lastUpdated: new Date().toISOString(),
      error: null
    };

    logFetch("success", `${result.length} items | lastUpdated: ${latestPrices.lastUpdated}`);

  } catch (error) {
    latestPrices = {
      success: false,
      count: 0,
      data: [],
      lastUpdated: new Date().toISOString(),
      error: error.message
    };
    logFetch("error", error.message);
  }
}

// ───────────────────────────────────────────────
// Start periodic fetching
setInterval(fetchAndUpdatePrices, 20_000);
// First fetch right away
fetchAndUpdatePrices();

// ───────────────────────────────────────────────
// API: return latest cached data + log the call
app.get("/api/prices", (req, res) => {
  logApiCall(req);
  res.json(latestPrices);
});

// Test endpoint (also logs calls)
app.get("/api/test", (req, res) => {
  const time = new Date().toISOString();
  console.log(`[${time}] API /test called`);
  res.json({
    message: "Hello World",
    serverTime: time,
    lastPriceUpdate: latestPrices.lastUpdated || "never"
  });
});

app.listen(PORT, () => {
  console.log(`Server started → http://localhost:${PORT}`);
  console.log(`Prices endpoint:   http://localhost:${PORT}/api/prices`);
  console.log(`Test endpoint:     http://localhost:${PORT}/api/test`);
  console.log("───────────────────────────────────────────────");
});