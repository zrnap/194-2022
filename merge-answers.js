// merge-answers.js
// Použití: node merge-answers.js

const fs = require("fs");
const path = require("path");

// Cesty k souborům – uprav jen pokud máš jiné názvy
const questionsPath = path.join(__dirname, "questions.json");
const answersPath   = path.join(__dirname, "odpovedi.txt");
const outputPath    = path.join(__dirname, "questions_with_correct.json");

// 1) Načti JSON s otázkami
const questionsRaw = fs.readFileSync(questionsPath, "utf8");
const questions = JSON.parse(questionsRaw);

// 2) Načti odpovědi z TXT
const answersRaw = fs.readFileSync(answersPath, "utf8");

// Každý řádek v odpovedi.txt vypadá např.:
// 1    ab
// 2    ac
// 3    bc
// => číslo otázky + kombinace správných písmen
const answerLines = answersRaw.split(/\r?\n/);

// Mapování: id -> pole správných klíčů, např. 1 => ["a","b"]
const answersById = {};

const lineRegex = /^\s*(\d+)\s+([a-zA-Z]+)\s*$/;

for (const line of answerLines) {
  if (!line.trim()) continue; // přeskoč prázdné řádky
  const m = lineRegex.exec(line);
  if (!m) {
    console.warn("Přeskakuji řádek (neodpovídá formátu):", line);
    continue;
  }

  const id = Number(m[1]);
  const letters = m[2].toLowerCase(); // např. "ab", "bc", "abc"
  const keys = letters.split("");      // -> ["a","b"]

  answersById[id] = keys;
}

// 3) Projdi otázky a doplň "correct"

let withAnswersCount = 0;

for (const q of questions) {
  const id = q.id;

  if (id == null) {
    console.warn("Otázka bez 'id':", q);
    continue;
  }

  const correctKeys = answersById[id];
  if (!correctKeys) {
    console.warn(`Nenalezena odpověď pro otázku id=${id}`);
    continue;
  }

  // Přidáme/aktualizujeme vlastnost "correct" jako pole, např. ["a","b"]
  q.correct = correctKeys;
  withAnswersCount++;
}

// 4) Zapiš výsledný JSON

fs.writeFileSync(outputPath, JSON.stringify(questions, null, 2), "utf8");

console.log(`Hotovo. U ${withAnswersCount} otázek byly doplněny správné odpovědi.`);
console.log(`Výstupní soubor: ${outputPath}`);
