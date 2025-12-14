// script.js

let allQuestions = [];
let currentQuestions = [];
let currentIndex = 0;
let score = 0;
let mode = "learn"; // "learn" | "exam" | "marathon"
let answered = false;

const modeSelect = document.getElementById("mode");
const questionCountInput = document.getElementById("questionCount");
const startBtn = document.getElementById("startBtn");

const quizSection = document.getElementById("quiz");
const questionTextEl = document.getElementById("questionText");
const answersEl = document.getElementById("answers");
const feedbackEl = document.getElementById("feedback");
const progressEl = document.getElementById("progress");

const nextBtn = document.getElementById("nextBtn");
const restartBtn = document.getElementById("restartBtn");
const checkBtn = document.getElementById("checkBtn");

const loadingEl = document.getElementById("loading");
const errorEl = document.getElementById("error");

// ---------- Utility ----------

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function arraysEqualAsSets(a, b) {
  if (a.length !== b.length) return false;
  const sa = new Set(a);
  const sb = new Set(b);
  if (sa.size !== sb.size) return false;
  for (const v of sa) {
    if (!sb.has(v)) return false;
  }
  return true;
}

// ---------- Načtení otázek ----------

fetch("questions_with_correct.json")
  .then(res => {
    if (!res.ok) throw new Error("Nemohu načíst questions_with_correct.json");
    return res.json();
  })
  .then(data => {
    allQuestions = data;
    loadingEl.classList.add("hidden");

    if (!Array.isArray(allQuestions) || allQuestions.length === 0) {
      throw new Error("Soubor questions_with_correct.json je prázdný nebo neplatný.");
    }
  })
  .catch(err => {
    loadingEl.classList.add("hidden");
    errorEl.classList.remove("hidden");
    errorEl.textContent = "Chyba při načítání otázek: " + err.message;
  });

// ---------- Start testu ----------

startBtn.addEventListener("click", () => {
  if (!allQuestions || allQuestions.length === 0) {
    alert("Otázky nejsou načtené.");
    return;
  }

  mode = modeSelect.value;

  if (mode === "exam") {
    // Zkouškový – náhodný výběr X otázek
    let count = parseInt(questionCountInput.value, 10);
    if (isNaN(count) || count <= 0) {
      count = 10;
    }
    if (count > allQuestions.length) {
      count = allQuestions.length;
    }
    currentQuestions = shuffleArray(allQuestions).slice(0, count);
  } else if (mode === "learn") {
    // Učební – všechny otázky v náhodném pořadí
    currentQuestions = shuffleArray(allQuestions);
  } else if (mode === "marathon") {
    // Maraton – všechny otázky v původním pořadí
    currentQuestions = [...allQuestions];
  }

  currentIndex = 0;
  score = 0;
  answered = false;

  restartBtn.classList.add("hidden");
  nextBtn.classList.add("hidden");
  quizSection.classList.remove("hidden");
  feedbackEl.textContent = "";

  renderCurrentQuestion();
});

// ---------- Vykreslení otázky ----------

function renderCurrentQuestion() {
  const q = currentQuestions[currentIndex];
  if (!q) return;

  const questionLabel = q.id ? `${q.id}. ` : "";
  questionTextEl.textContent = questionLabel + q.question;

  answersEl.innerHTML = "";
  feedbackEl.textContent = "";
  answered = false;

  const total = currentQuestions.length;
  progressEl.textContent = `Otázka ${currentIndex + 1} / ${total} | Skóre: ${score}`;

  (q.options || []).forEach(opt => {
    const btn = document.createElement("button");
    btn.className = "answer-btn";
    btn.textContent = `${opt.key}) ${opt.text}`;
    btn.dataset.key = opt.key;
    btn.addEventListener("click", () => onAnswerToggle(btn));
    answersEl.appendChild(btn);
  });

  nextBtn.classList.add("hidden");
  checkBtn.classList.remove("hidden");
}

// ---------- Výběr odpovědi (toggle) ----------

function onAnswerToggle(button) {
  if (answered) return;

  if (button.classList.contains("selected")) {
    button.classList.remove("selected");
  } else {
    button.classList.add("selected");
  }
}

// ---------- Potvrzení odpovědi ----------

checkBtn.addEventListener("click", () => {
  if (answered) return;

  const q = currentQuestions[currentIndex];
  if (!q) return;

  const correctRaw = q.correct;
  if (!correctRaw || correctRaw.length === 0) {
    feedbackEl.textContent = "Správná odpověď není v datech definovaná.";
    answered = true;
    nextBtn.classList.remove("hidden");
    checkBtn.classList.add("hidden");
    return;
  }

  const correctKeys = Array.isArray(correctRaw)
    ? correctRaw.map(k => k.toLowerCase())
    : [String(correctRaw).toLowerCase()];

  const buttons = Array.from(document.querySelectorAll(".answer-btn"));

  const selectedKeys = buttons
    .filter(btn => btn.classList.contains("selected"))
    .map(btn => btn.dataset.key.toLowerCase());

  if (selectedKeys.length === 0) {
    alert("Vyber alespoň jednu odpověď.");
    return;
  }

  answered = true;

  buttons.forEach(btn => {
    btn.classList.add("disabled");
    const key = btn.dataset.key.toLowerCase();

    if (correctKeys.includes(key)) {
      btn.classList.add("correct");
    }

    if (btn.classList.contains("selected") && !correctKeys.includes(key)) {
      btn.classList.add("wrong");
    }
  });

  const isCorrect = arraysEqualAsSets(selectedKeys, correctKeys);

  if (isCorrect) {
    feedbackEl.textContent = "Správně!";
    score++;
  } else {
    feedbackEl.textContent =
      "Špatně. Správná kombinace: " + correctKeys.join(", ");
  }

  const total = currentQuestions.length;
  progressEl.textContent = `Otázka ${currentIndex + 1} / ${total} | Skóre: ${score}`;

  if (mode === "learn") {
    nextBtn.textContent = "Další otázka";
  } else if (mode === "exam" || mode === "marathon") {
    nextBtn.textContent =
      currentIndex + 1 < currentQuestions.length
        ? "Další otázka"
        : "Zobrazit výsledek";
  }

  nextBtn.classList.remove("hidden");
  checkBtn.classList.add("hidden");
});

// ---------- Další otázka / konec ----------

nextBtn.addEventListener("click", () => {
  if (currentIndex + 1 < currentQuestions.length) {
    currentIndex++;
    renderCurrentQuestion();
  } else {
    showFinalResult();
  }
});

function showFinalResult() {
  answersEl.innerHTML = "";

  if (mode === "marathon") {
    questionTextEl.textContent = "Konec maratonu";
  } else {
    questionTextEl.textContent = "Konec testu";
  }

  const total = currentQuestions.length;
  const percent = total > 0 ? Math.round((score / total) * 100) : 0;

  feedbackEl.textContent = `Výsledek: ${score} z ${total} (${percent} %)`;
  progressEl.textContent = "";
  nextBtn.classList.add("hidden");
  checkBtn.classList.add("hidden");
  restartBtn.classList.remove("hidden");
}

// ---------- Restart ----------

restartBtn.addEventListener("click", () => {
  quizSection.classList.add("hidden");
});
