// Ищет в страницах оставшиеся заглушки вида [ФИО полностью], [ИНН], [email], [дата публикации].
// Запуск: node check.mjs            — проверить все страницы
//         node check.mjs index.html — только указанные
// Код возврата 1, если заглушки остались: запускайте перед выкладкой на сервер.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const files = args.length ? args : fs.readdirSync(root).filter((f) => f.endsWith(".html")).sort();

let total = 0;
for (const file of files) {
  const text = fs
    .readFileSync(path.join(root, file), "utf8")
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]+>/g, " ");
  const found = text.match(/\[[^\]\n]+\]/g) ?? [];
  total += found.length;
  if (found.length === 0) {
    console.log(`OK   ${file}: заглушек нет`);
    continue;
  }
  const counts = new Map();
  for (const item of found) counts.set(item, (counts.get(item) ?? 0) + 1);
  console.log(`НЕТ  ${file}: заглушек ${found.length}`);
  for (const [item, n] of counts) console.log(`       ${item} × ${n}`);
}

if (total > 0) {
  console.log(`\nВсего заглушек: ${total}. Публиковать рано.`);
  process.exit(1);
}
console.log("\nЗаглушек не осталось.");
