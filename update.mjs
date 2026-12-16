// Hämtar Systembolagets sortiment och skriver products.json och updated.json.
// Vid fel skrivs ingenting, så de senaste fungerande priserna ligger kvar.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const URL_ = process.env.SOURCE_URL || "https://susbolaget.emrik.org/v1/products";

// Kategorier och urval definieras på ett ställe: i index.html.
const html = readFileSync("index.html", "utf8");
const code = html.split("// --- norm start")[1].split("// --- norm end")[0];
const norm = new Function(code + ";return norm")();

const fetchAll = async () => {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(URL_, {
        headers: { "user-agent": "apk-listan (GitHub Actions)" },
        signal: AbortSignal.timeout(300_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.log(`Försök ${i} misslyckades: ${err.message}`);
      if (i === 3) throw err;
      await new Promise((r) => setTimeout(r, 20_000 * i));
    }
  }
};

const list = norm(await fetchAll()).sort((a, b) => (a[0] < b[0] ? -1 : 1));
const before = existsSync("products.json") ? JSON.parse(readFileSync("products.json", "utf8")).length : 0;

// Skydd mot en trasig eller halv fil från källan.
if (list.length < 1000 || list.length < before / 2)
  throw new Error(`Bara ${list.length} drycker (förra gången ${before}). Behåller de gamla priserna.`);

const date = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
writeFileSync("products.json", "[\n" + list.map((x) => JSON.stringify(x)).join(",\n") + "\n]\n");
writeFileSync("updated.json", JSON.stringify({ date }) + "\n");
console.log(`Klart: ${list.length} drycker, ${date}`);
