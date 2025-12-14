// parse-testy.js
// Usage: node parse-testy.js

const fs = require("fs");
const path = require("path");

// 1) Read the TXT file
const inputPath = path.join(__dirname, "testy.txt"); // adjust name if needed
const raw = fs.readFileSync(inputPath, "utf8");

// 2) Split into lines
const lines = raw.split(/\r?\n/);

// 3) Regexes
const questionRe = /^(\d+)\.\s*(.*)/;    // e.g. "194. Some question..."
const optionRe   = /^([a-zA-Z])\)\s*(.*)/; // e.g. "a) answer text"

// 4) Parser
const questions = [];
let i = 0;

while (i < lines.length) {
  const line = lines[i];
  const qMatch = questionRe.exec(line);

  // If line is not a question, skip it
  if (!qMatch) {
    i++;
    continue;
  }

  const id = Number(qMatch[1]);
  const questionParts = [qMatch[2].trim()];

  i++;

  // --- collect extra question lines (until we hit an option or next question) ---
  while (
    i < lines.length &&
    !questionRe.test(lines[i]) &&
    !optionRe.test(lines[i])
  ) {
    const extra = lines[i].trim();
    if (extra && extra !== "...") {
      questionParts.push(extra);
    }
    i++;
  }

  const options = [];

  // --- collect options ---
  while (i < lines.length) {
    const optLine = lines[i];
    const optMatch = optionRe.exec(optLine);

    if (!optMatch) {
      // If it's a new question, break; otherwise treat as continuation of last option
      if (questionRe.test(optLine)) {
        break;
      } else if (options.length > 0) {
        const extra = optLine.trim();
        if (extra && extra !== "...") {
          options[options.length - 1].text += " " + extra;
        }
      }
      i++;
      continue;
    }

    // New option
    const key = optMatch[1].toLowerCase(); // "a", "b", "c", ...
    const text = optMatch[2].trim();

    options.push({ key, text });
    i++;
  }

  questions.push({
    id,
    question: questionParts.join(" "),
    options,
  });
}

// 5) Write JSON output
const outputPath = path.join(__dirname, "questions.json");
fs.writeFileSync(outputPath, JSON.stringify(questions, null, 2), "utf8");

console.log(`Parsed ${questions.length} questions to ${outputPath}`);
