/* ================================================================
   MATH QUIZ — script.js
   Quiz logic, timer, scoring, background animations
   ================================================================ */

/* ---------------------------------------------------------------
   QUIZ DATA — 10 math word problems, 4 options, 1 correct answer
   "correct" is the 0-based index of the right option
--------------------------------------------------------------- */
const questions = [
  {
    text: "Sarah has 48 apples. She gives 19 to her friend. How many apples does Sarah have left?",
    options: ["27", "29", "31", "33"],
    correct: 1
  },
  {
    text: "A class has 6 rows of desks with 7 desks in each row. How many desks are there in total?",
    options: ["36", "40", "42", "48"],
    correct: 2
  },
  {
    text: "A bottle holds 2.5 litres of water. How many litres do 4 such bottles hold?",
    options: ["8 L", "9 L", "10 L", "12 L"],
    correct: 2
  },
  {
    text: "Tom earns ₹1,200 per day. How much does he earn in 15 days?",
    options: ["₹16,000", "₹17,000", "₹18,000", "₹20,000"],
    correct: 2
  },
  {
    text: "A train travels 360 km in 6 hours. What is its average speed?",
    options: ["50 km/h", "55 km/h", "60 km/h", "65 km/h"],
    correct: 2
  },
  {
    text: "If 25% of a number is 75, what is the full number?",
    options: ["200", "250", "300", "350"],
    correct: 2
  },
  {
    text: "A bag of flour weighs 5 kg. A baker uses 1.75 kg. How much flour is left?",
    options: ["2.75 kg", "3.00 kg", "3.25 kg", "3.50 kg"],
    correct: 2
  },
  {
    text: "There are 144 chocolates shared equally among 12 children. How many does each child get?",
    options: ["10", "11", "12", "14"],
    correct: 2
  },
  {
    text: "A shirt costs ₹800 and is on sale at 15% off. What is the sale price?",
    options: ["₹640", "₹660", "₹680", "₹700"],
    correct: 2
  },
  {
    text: "A swimming pool is 50 m long and 25 m wide. What is its area?",
    options: ["1,000 m²", "1,125 m²", "1,250 m²", "1,500 m²"],
    correct: 2
  }
];

/* ---------------------------------------------------------------
   CONSTANTS
--------------------------------------------------------------- */
const OPTION_LETTERS  = ["A", "B", "C", "D"];
const TIMER_MAX       = 60;          // seconds per question
const CIRCUMFERENCE   = 2 * Math.PI * 22; // timer ring circumference (r=22)
const SCORE_CIRC      = 2 * Math.PI * 55; // score ring circumference (r=55)

/* ---------------------------------------------------------------
   STATE
--------------------------------------------------------------- */
let currentIndex  = 0;    // which question we're on
let score         = 0;    // number of correct answers
let wrongCount    = 0;    // number of wrong / timed-out answers
let timerVal      = TIMER_MAX;
let timerInterval = null;
let answered      = false; // prevent double-clicks

/* ---------------------------------------------------------------
   DOM REFERENCES
--------------------------------------------------------------- */
const quizBody     = document.getElementById('quizBody');
const resultScreen = document.getElementById('resultScreen');
const progressText = document.getElementById('progressText');
const progressPct  = document.getElementById('progressPct');
const progressFill = document.getElementById('progressFill');
const timerArc     = document.getElementById('timerArc');
const timerNum     = document.getElementById('timerNum');
const questionText = document.getElementById('questionText');
const optionsGrid  = document.getElementById('optionsGrid');
const restartBtn   = document.getElementById('restartBtn');
const toast        = document.getElementById('toast');

/* ================================================================
   QUIZ ENGINE
   ================================================================ */

/* ---------------------------------------------------------------
   loadQuestion — render a question and start its timer
--------------------------------------------------------------- */
function loadQuestion(idx) {
  answered = false;
  const q = questions[idx];

  /* — Progress bar — */
  const pct = Math.round((idx / questions.length) * 100);
  progressText.textContent = `Question ${idx + 1} / ${questions.length}`;
  progressPct.textContent  = `${pct}%`;
  progressFill.style.width = `${pct}%`;

  /* — Question text (re-trigger slide-in animation) — */
  questionText.style.animation = 'none';
  void questionText.offsetHeight; // force reflow
  questionText.style.animation  = '';
  questionText.textContent = q.text;

  /* — Build option buttons — */
  optionsGrid.innerHTML = '';
  q.options.forEach((optText, i) => {
    const btn = document.createElement('button');
    btn.className = 'opt-btn';
    btn.innerHTML = `
      <span class="opt-inner">
        <span class="opt-letter">${OPTION_LETTERS[i]}</span>${optText}
      </span>`;
    btn.addEventListener('click', () => handleAnswer(i));
    optionsGrid.appendChild(btn);
  });

  /* — Timer — */
  resetTimer();
  startTimer();
}

/* ---------------------------------------------------------------
   handleAnswer — called when user clicks an option
--------------------------------------------------------------- */
function handleAnswer(selectedIndex) {
  if (answered) return; // ignore if already answered
  answered = true;

  clearInterval(timerInterval); // stop the countdown

  const q    = questions[currentIndex];
  const btns = optionsGrid.querySelectorAll('.opt-btn');

  // Disable all buttons immediately
  btns.forEach(btn => (btn.disabled = true));

  if (selectedIndex === q.correct) {
    /* ✓ Correct */
    btns[selectedIndex].classList.add('correct');
    score++;
    showToast('✓ Correct!', 'correct-t');
  } else {
    /* ✗ Wrong — mark selected red, reveal correct in green */
    btns[selectedIndex].classList.add('wrong');
    btns[q.correct].classList.add('correct');
    wrongCount++;
    showToast('✗ Wrong! Correct answer shown.', 'wrong-t');
  }

  // Auto-advance after 2 seconds
  setTimeout(nextQuestion, 2000);
}

/* ---------------------------------------------------------------
   nextQuestion — advance to next question or show result
--------------------------------------------------------------- */
function nextQuestion() {
  currentIndex++;
  if (currentIndex < questions.length) {
    loadQuestion(currentIndex);
  } else {
    showResult();
  }
}

/* ================================================================
   TIMER
   ================================================================ */

/* resetTimer — restore timer visuals to full */
function resetTimer() {
  timerVal = TIMER_MAX;
  timerNum.textContent = TIMER_MAX;
  timerArc.style.strokeDashoffset = '0';
  timerArc.classList.remove('urgent');
  timerNum.classList.remove('urgent');
}

/* startTimer — tick every second, shrink ring, auto-advance at 0 */
function startTimer() {
  timerInterval = setInterval(() => {
    timerVal--;

    // Update number
    timerNum.textContent = timerVal;

    // Shrink the SVG ring arc (offset goes from 0 → CIRCUMFERENCE)
    const offset = CIRCUMFERENCE * (1 - timerVal / TIMER_MAX);
    timerArc.style.strokeDashoffset = offset;

    // Turn red in the last 10 seconds
    if (timerVal <= 10) {
      timerArc.classList.add('urgent');
      timerNum.classList.add('urgent');
    }

    // Time's up
    if (timerVal <= 0) {
      clearInterval(timerInterval);
      if (!answered) {
        answered = true;
        const btns = optionsGrid.querySelectorAll('.opt-btn');
        btns.forEach(btn => (btn.disabled = true));
        btns[questions[currentIndex].correct].classList.add('correct');
        wrongCount++;
        showToast("⏱ Time's up! Moving on…", 'time-t');
        setTimeout(nextQuestion, 1800);
      }
    }
  }, 1000);
}

/* ================================================================
   TOAST NOTIFICATION
   ================================================================ */
let toastTimeout = null;

function showToast(message, cssClass) {
  toast.textContent = message;
  toast.className   = `toast ${cssClass} show`;

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.className = 'toast'; // hide
  }, 1800);
}

/* ================================================================
   RESULT SCREEN
   ================================================================ */
function showResult() {
  clearInterval(timerInterval);

  /* Fill progress bar to 100% */
  progressFill.style.width = '100%';
  progressPct.textContent  = '100%';
  progressText.textContent = `Question ${questions.length} / ${questions.length}`;

  /* Switch screens */
  quizBody.style.display      = 'none';
  resultScreen.style.display  = 'block';

  /* Animate score ring */
  const fraction = score / questions.length;
  const offset   = SCORE_CIRC * (1 - fraction);
  // Small delay so the CSS transition fires after display:block
  requestAnimationFrame(() => {
    document.getElementById('scoreArc').style.strokeDashoffset = offset;
  });

  /* Fill in numbers */
  document.getElementById('scoreBig').textContent    = score;
  document.getElementById('statCorrect').textContent = score;
  document.getElementById('statWrong').textContent   = wrongCount;
  document.getElementById('statPct').textContent     = Math.round(fraction * 100) + '%';

  /* Pass / Fail message */
  const msgEl = document.getElementById('resultMsg');
  const icoEl = document.getElementById('resultIcon');

  if (score >= 5) {
    msgEl.textContent = 'Congratulations! You Passed 🎉';
    msgEl.className   = 'result-msg pass';
    icoEl.textContent = '🏆';
  } else {
    msgEl.textContent = 'You Failed. Try Again! 💪';
    msgEl.className   = 'result-msg fail';
    icoEl.textContent = '😔';
  }
}

/* ================================================================
   RESTART
   ================================================================ */
function restartQuiz() {
  currentIndex = 0;
  score        = 0;
  wrongCount   = 0;

  /* Reset score ring */
  document.getElementById('scoreArc').style.strokeDashoffset = SCORE_CIRC;

  /* Reset progress bar */
  progressFill.style.width = '0%';
  progressPct.textContent  = '0%';

  /* Show quiz, hide result */
  resultScreen.style.display = 'none';
  quizBody.style.display     = 'block';

  loadQuestion(0);
}

restartBtn.addEventListener('click', restartQuiz);

/* ================================================================
   BACKGROUND — Animated star field (Canvas)
   ================================================================ */
(function initStarField() {
  const canvas = document.getElementById('bgCanvas');
  const ctx    = canvas.getContext('2d');
  let W, H, stars = [];

  /* Resize canvas to fill the window */
  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  /* Create one random star */
  function makeStar() {
    return {
      x:  Math.random() * W,
      y:  Math.random() * H,
      r:  Math.random() * 1.4 + 0.2,    // radius
      a:  Math.random(),                  // current opacity
      da: (Math.random() * 0.003 + 0.001) * (Math.random() < 0.5 ? 1 : -1), // twinkle speed
      vx: (Math.random() - 0.5) * 0.05,  // slow drift
      vy: (Math.random() - 0.5) * 0.05
    };
  }

  /* Initialise stars */
  function init() {
    resize();
    stars = Array.from({ length: 220 }, makeStar);
  }

  /* Draw loop */
  function draw() {
    ctx.clearRect(0, 0, W, H);

    /* Deep space gradient background */
    const grad = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) / 1.5);
    grad.addColorStop(0,   '#0d1635');
    grad.addColorStop(0.6, '#07102a');
    grad.addColorStop(1,   '#050a18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    /* Update and draw each star */
    stars.forEach(s => {
      // Twinkle
      s.a += s.da;
      if (s.a > 1 || s.a < 0) s.da *= -1;

      // Slow drift — wrap at edges
      s.x += s.vx;
      s.y += s.vy;
      if (s.x < 0) s.x = W;
      if (s.x > W) s.x = 0;
      if (s.y < 0) s.y = H;
      if (s.y > H) s.y = 0;

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200, 220, 255, ${s.a * 0.65})`;
      ctx.fill();
    });

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  init();
  draw();
})();

/* ================================================================
   BACKGROUND — Floating math symbols
   ================================================================ */
(function initFloatingSymbols() {
  const container = document.getElementById('floatSymbols');
  const symbols   = ['+', '−', '×', '÷', '=', '%', '∑', '√', 'π', '∞', '²', '³', '±', '⁴'];
  const colors    = ['#3b82f6', '#06b6d4', '#f59e0b', '#a78bfa', '#34d399'];

  function spawnSymbol() {
    const el = document.createElement('span');
    el.className = 'sym';
    el.textContent = symbols[Math.floor(Math.random() * symbols.length)];

    const duration = 12 + Math.random() * 18;  // seconds
    const delay    = Math.random() * duration;  // stagger

    el.style.left              = `${Math.random() * 98}%`;
    el.style.color             = colors[Math.floor(Math.random() * colors.length)];
    el.style.fontSize          = `${16 + Math.random() * 22}px`;
    el.style.animationDuration = `${duration}s`;
    el.style.animationDelay    = `-${delay}s`;  // start mid-way

    container.appendChild(el);

    /* Remove and re-spawn after one full cycle to keep variety */
    const lifespan = (duration - delay) * 1000 + 500;
    setTimeout(() => {
      el.remove();
      spawnSymbol(); // replace with a fresh symbol
    }, lifespan);
  }

  /* Spawn initial batch of 28 symbols */
  for (let i = 0; i < 28; i++) spawnSymbol();
})();
window.addEventListener('DOMContentLoaded', () => {
  loadQuestion(0);
});