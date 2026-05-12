(function () {
  const GENERAL_COUNT = 15;
  const VALUES_COUNT = 5;
  const TOTAL = GENERAL_COUNT + VALUES_COUNT;

  const views = {
    start: document.getElementById("start-view"),
    quiz: document.getElementById("quiz-view"),
    results: document.getElementById("results-view"),
  };

  const els = {
    startBtn: document.getElementById("start"),
    progress: document.getElementById("progress"),
    categoryBadge: document.getElementById("category-badge"),
    questionText: document.getElementById("question-text"),
    answersForm: document.getElementById("answers"),
    prevBtn: document.getElementById("prev"),
    nextBtn: document.getElementById("next"),
    submitBtn: document.getElementById("submit"),
    summary: document.getElementById("summary"),
    review: document.getElementById("review"),
    retakeBtn: document.getElementById("retake"),
  };

  let quiz = [];
  let currentIndex = 0;

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function pickN(arr, n) {
    return shuffle(arr).slice(0, n);
  }

  function buildQuiz() {
    const cats = window.TEST_DATA.categories;
    const tag = (category) => (q) => ({
      category,
      question: q.question,
      shuffledAnswers: shuffle(q.answers),
      correctAnswer: q.correct_answer,
      userAnswer: null,
    });
    const general = pickN(cats["General Questions"], GENERAL_COUNT).map(tag("General Questions"));
    const values = pickN(cats["Australian Values"], VALUES_COUNT).map(tag("Australian Values"));
    quiz = [...general, ...values];
    currentIndex = 0;
  }

  function show(viewName) {
    Object.entries(views).forEach(([name, el]) => {
      el.classList.toggle("hidden", name !== viewName);
    });
  }

  function renderQuestion() {
    const q = quiz[currentIndex];
    els.progress.textContent = `Question ${currentIndex + 1} of ${TOTAL}`;
    els.categoryBadge.textContent = q.category;
    els.questionText.textContent = q.question;

    els.answersForm.innerHTML = "";
    q.shuffledAnswers.forEach((answer, i) => {
      const id = `answer-${i}`;
      const label = document.createElement("label");
      label.className = "answer-option";
      if (q.userAnswer === answer) label.classList.add("selected");

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "answer";
      radio.id = id;
      radio.value = answer;
      radio.checked = q.userAnswer === answer;
      radio.addEventListener("change", () => onAnswerSelected(answer));

      const text = document.createElement("span");
      text.textContent = answer;

      label.appendChild(radio);
      label.appendChild(text);
      els.answersForm.appendChild(label);
    });

    const isLast = currentIndex === TOTAL - 1;
    els.prevBtn.disabled = currentIndex === 0;
    els.nextBtn.classList.toggle("hidden", isLast);
    els.submitBtn.classList.toggle("hidden", !isLast);
    els.nextBtn.disabled = q.userAnswer === null;
    els.submitBtn.disabled = q.userAnswer === null;
  }

  function onAnswerSelected(answer) {
    quiz[currentIndex].userAnswer = answer;
    Array.from(els.answersForm.querySelectorAll(".answer-option")).forEach(
      (el) => {
        const input = el.querySelector('input[type="radio"]');
        el.classList.toggle("selected", input.value === answer);
      }
    );
    els.nextBtn.disabled = false;
    els.submitBtn.disabled = false;
  }

  function onNext() {
    if (currentIndex < TOTAL - 1) {
      currentIndex++;
      renderQuestion();
    }
  }

  function onPrev() {
    if (currentIndex > 0) {
      currentIndex--;
      renderQuestion();
    }
  }

  function onSubmit() {
    const unanswered = quiz.findIndex((q) => q.userAnswer === null);
    if (unanswered !== -1) {
      currentIndex = unanswered;
      renderQuestion();
      return;
    }
    renderResults();
    show("results");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderResults() {
    let totalCorrect = 0;
    let generalCorrect = 0;
    let valuesCorrect = 0;
    let valuesTotal = 0;

    quiz.forEach((q) => {
      const correct = q.userAnswer === q.correctAnswer;
      if (correct) totalCorrect++;
      if (q.category === "Australian Values") {
        valuesTotal++;
        if (correct) valuesCorrect++;
      } else if (correct) {
        generalCorrect++;
      }
    });

    const percentage = Math.round((totalCorrect / TOTAL) * 100);
    // Real test rule: >=75% overall AND all 5 values correct.
    const passed = percentage >= 75 && valuesCorrect === valuesTotal;

    els.summary.className = passed ? "pass" : "fail";
    els.summary.innerHTML = `
      <p class="verdict">${passed ? "Pass" : "Fail"} — ${totalCorrect}/${TOTAL} (${percentage}%)</p>
      <p class="breakdown">
        General Questions: ${generalCorrect}/${GENERAL_COUNT}
        &nbsp;·&nbsp;
        Australian Values: ${valuesCorrect}/${VALUES_COUNT}
        ${valuesCorrect < valuesTotal && percentage >= 75
          ? '<br /><strong>Note:</strong> All 5 Values questions must be correct to pass.'
          : ""}
      </p>
    `;

    els.review.innerHTML = "";
    quiz.forEach((q, i) => {
      const correct = q.userAnswer === q.correctAnswer;
      const item = document.createElement("li");
      item.className = "review-item";

      const heading = document.createElement("p");
      heading.className = "review-q";
      heading.innerHTML = `<span class="review-cat">${q.category}</span>${escapeHtml(q.question)}`;
      item.appendChild(heading);

      const userLine = document.createElement("div");
      userLine.className = `review-a ${correct ? "right" : "wrong"}`;
      userLine.innerHTML = `<span class="label">${correct ? "Correct" : "Your answer"}:</span>${escapeHtml(q.userAnswer)}`;
      item.appendChild(userLine);

      if (!correct) {
        const correctLine = document.createElement("div");
        correctLine.className = "review-a right";
        correctLine.innerHTML = `<span class="label">Correct answer:</span>${escapeHtml(q.correctAnswer)}`;
        item.appendChild(correctLine);
      }

      els.review.appendChild(item);
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  els.startBtn.addEventListener("click", () => {
    buildQuiz();
    renderQuestion();
    show("quiz");
  });
  els.nextBtn.addEventListener("click", onNext);
  els.prevBtn.addEventListener("click", onPrev);
  els.submitBtn.addEventListener("click", onSubmit);
  els.retakeBtn.addEventListener("click", () => {
    buildQuiz();
    renderQuestion();
    show("quiz");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
})();
