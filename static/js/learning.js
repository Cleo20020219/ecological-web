(() => {
  const modePanel = document.querySelector("#challenge-modes");
  const quizPanel = document.querySelector("#quiz-panel");
  const starts = Array.from(document.querySelectorAll("[data-start-quiz]"));
  if (!modePanel || !quizPanel || !starts.length) return;

  let quizData = {};
  let mode = "";
  let index = 0;
  let score = 0;
  let selected = null;
  let answered = false;

  starts.forEach((button) => { button.disabled = true; });
  fetch(document.body.dataset.quizUrl || "data/quiz.json")
    .then((response) => {
      if (!response.ok) throw new Error("无法读取题目数据");
      return response.json();
    })
    .then((data) => {
      quizData = data;
      starts.forEach((button) => { button.disabled = false; });
    })
    .catch(() => {
      quizPanel.hidden = false;
      quizPanel.innerHTML = '<p class="quiz-error">题目暂时无法加载，请刷新页面后重试。</p>';
    });

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }

  function render() {
    const set = quizData[mode];
    if (!set) return;
    const total = set.questions.length;
    const item = set.questions[index];
    quizPanel.hidden = false;
    modePanel.hidden = true;

    if (!item) {
      quizPanel.innerHTML = `
        <div class="quiz-result"><span class="section-index">${mode === "viewpoint" ? "ROUND COMPLETE" : "这一组完成"}</span>
          <strong>${score} / ${total}</strong><h3>${mode === "viewpoint" ? (score === total ? "Excellent work" : "Challenge complete") : (score === total ? "全部答对" : "完成闯关")}</h3>
          <p>Answers are based on the current case analysis. You can return to the full case or choose another mode.</p>
          <div class="quiz-actions"><button type="button" class="button button-primary" data-quiz-restart>Play again ↻</button><button type="button" class="quiz-secondary" data-quiz-modes>Choose another mode</button><a href="#${escapeHtml(set.questions[0].caseId)}" class="quiz-secondary">View the full case ↗</a></div>
        </div>`;
      quizPanel.querySelector("[data-quiz-restart]").addEventListener("click", () => start(mode));
      quizPanel.querySelector("[data-quiz-modes]").addEventListener("click", backToModes);
      return;
    }

    const options = item.options.map((option, optionIndex) => `
      <label class="quiz-option ${selected === optionIndex ? "is-selected" : ""} ${answered && optionIndex === item.answer ? "is-correct" : ""} ${answered && selected === optionIndex && selected !== item.answer ? "is-wrong" : ""}">
        <input type="radio" name="quiz-answer" value="${optionIndex}" ${selected === optionIndex ? "checked" : ""} ${answered ? "disabled" : ""}>
        <span class="quiz-option-letter">${String.fromCharCode(65 + optionIndex)}</span><span>${escapeHtml(option)}</span>
      </label>`).join("");
    const chineseSupport = mode === "viewpoint" ? `
      <details class="quiz-translation"><summary>查看中文辅助（可选）</summary>
        <div><b>案例原文</b><p>${escapeHtml(item.sourceZh)}</p></div>
        <div><b>题目</b><p>${escapeHtml(item.questionZh)}</p></div>
        <ol>${item.optionsZh.map((option) => `<li>${escapeHtml(option)}</li>`).join("")}</ol>
        ${answered ? `<div><b>答案解释</b><p>${escapeHtml(item.explanationZh)}</p></div>` : ""}
      </details>` : "";
    const feedback = answered ? `
      <div class="quiz-feedback ${selected === item.answer ? "is-correct" : "is-wrong"}" role="status">
        <strong>${selected === item.answer ? (mode === "viewpoint" ? "Correct" : "答对了") : (mode === "viewpoint" ? "Review this idea" : "再看看这个判断")}</strong><p>${escapeHtml(item.explanation)}</p>
        ${mode === "viewpoint" ? "" : `<div class="quiz-reference"><b>案例表达</b><span>${escapeHtml(item.expression)}</span></div>`}
        <a href="#${escapeHtml(item.caseId)}" class="quiz-case-link">${mode === "viewpoint" ? "Read the full case ↗" : "查看完整案例分析 ↗"}</a>
      </div>` : "";
    quizPanel.innerHTML = `
      <div class="quiz-progress"><button type="button" class="quiz-back" data-quiz-modes>← ${mode === "viewpoint" ? "Choose mode" : "选择模式"}</button><span>${escapeHtml(set.title)} · ${index + 1} / ${total}</span></div>
      <div class="quiz-progress-track"><i style="width:${Math.round((index + 1) / total * 100)}%"></i></div>
      <div class="quiz-question"><span class="section-index">${mode === "viewpoint" ? `QUESTION ${index + 1}` : `第 ${index + 1} 题`}</span><p class="quiz-expression">${escapeHtml(item.expression)}</p><h3>${escapeHtml(item.question)}</h3>
        ${chineseSupport}
        <fieldset ${answered ? "disabled" : ""}><legend class="visually-hidden">选择一个答案</legend>${options}</fieldset>
        ${feedback}
        <div class="quiz-actions">${answered ? `<button type="button" class="button button-primary" data-quiz-next>${mode === "viewpoint" ? "Next question →" : "下一题 →"}</button>` : `<button type="button" class="button button-primary" data-quiz-submit disabled>${mode === "viewpoint" ? "Submit answer" : "提交答案"} <span>→</span></button>`}</div>
      </div>`;

    quizPanel.querySelectorAll('input[name="quiz-answer"]').forEach((input) => input.addEventListener("change", () => {
      selected = Number(input.value);
      const submit = quizPanel.querySelector("[data-quiz-submit]");
      if (submit) submit.disabled = false;
      quizPanel.querySelectorAll(".quiz-option").forEach((option, optionIndex) => option.classList.toggle("is-selected", optionIndex === selected));
    }));
    const submit = quizPanel.querySelector("[data-quiz-submit]");
    if (submit) submit.addEventListener("click", () => {
      if (selected === null) return;
      answered = true;
      if (selected === item.answer) score += 1;
      render();
    });
    const next = quizPanel.querySelector("[data-quiz-next]");
    if (next) next.addEventListener("click", () => {
      index += 1;
      selected = null;
      answered = false;
      render();
    });
    quizPanel.querySelectorAll("[data-quiz-modes]").forEach((button) => button.addEventListener("click", backToModes));
  }

  function start(nextMode) {
    if (!quizData[nextMode]) return;
    mode = nextMode;
    index = 0;
    score = 0;
    selected = null;
    answered = false;
    render();
  }

  function backToModes() {
    modePanel.hidden = false;
    quizPanel.hidden = true;
    quizPanel.innerHTML = "";
  }

  starts.forEach((button) => button.addEventListener("click", () => start(button.dataset.startQuiz)));
})();
