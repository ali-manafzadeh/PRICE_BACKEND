const express = require("express");
const axios = require("axios");
const cheerio = require("cheerio");

const app = express();
const PORT = 3000;

const TGJU_URL = "https://www.tgju.org/";

app.get("/api/prices", async (req, res) => {
  try {
    const { data: html } = await axios.get(TGJU_URL, {
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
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

      if (item.name) {
        result.push(item);
      }
    });

    res.json({
      success: true,
      count: result.length,
      data: result
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});
