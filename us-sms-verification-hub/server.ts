import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import * as cheerio from "cheerio";
import cors from "cors";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API to fetch available public numbers
  app.get("/api/numbers", async (req, res) => {
    try {
      const response = await axios.get("https://www.receivesms.co/us-phone-numbers/us/", {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
          "Cache-Control": "no-cache",
          "Pragma": "no-cache"
        }
      });
      const $ = cheerio.load(response.data);
      const numbers: any[] = [];

      $(".number-boxes-item").each((i, el) => {
        const number = $(el).find(".number-boxes-itemm-number").text().trim();
        const added = $(el).find(".number-boxes-item-added").text().trim() || "Recently";
        if (number) {
          numbers.push({ 
            country: "USA", 
            number: number.startsWith("+") ? number : "+" + number,
            link: $(el).find("a").attr("href"),
            added: added
          });
        }
      });

      if (numbers.length === 0) {
        $("a").each((i, el) => {
          const text = $(el).text().trim();
          if (text.startsWith("+1") && text.length > 10) {
            numbers.push({ country: "USA", number: text, link: $(el).attr("href") });
          }
        });
      }

      res.json(numbers);
    } catch (error: any) {
      console.error("Error fetching numbers:", error.message);
      res.status(500).json({ error: "Failed to fetch public numbers. The provider might be blocking requests." });
    }
  });

  // API to fetch messages for a specific number
  app.get("/api/messages/:number", async (req, res) => {
    const { number } = req.params;
    try {
      const cleanNumber = number.replace("+", "");
      const url = `https://www.receivesms.co/us-phone-number/${cleanNumber}/`;
      const response = await axios.get(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8"
        }
      });
      const $ = cheerio.load(response.data);
      const messages: any[] = [];

      $(".msg-row").each((i, el) => {
        const from = $(el).find(".msg-from").text().trim() || "Unknown";
        const body = $(el).find(".msg-text").text().trim();
        const time = $(el).find(".msg-time").text().trim();
        if (body) messages.push({ from, body, time });
      });

      if (messages.length === 0) {
        $("table tr").each((i, el) => {
          const cells = $(el).find("td");
          if (cells.length >= 2) {
            const from = $(cells[0]).text().trim();
            const body = $(cells[1]).text().trim();
            const time = cells.length >= 3 ? $(cells[2]).text().trim() : "";
            if (body && body !== "Message") messages.push({ from, body, time });
          }
        });
      }

      res.json(messages);
    } catch (error: any) {
      console.error("Error fetching messages:", error.message);
      res.status(500).json({ error: "Failed to fetch messages for this number." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
