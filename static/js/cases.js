(() => {
  const cards = Array.from(document.querySelectorAll("[data-case]"));
  const filters = Array.from(document.querySelectorAll("[data-filter]"));
  const stanceFilters = Array.from(document.querySelectorAll("[data-stance-filter]"));
  const searchInput = document.querySelector("#case-search");
  const countLabel = document.querySelector("#case-count");
  const emptyState = document.querySelector("#case-empty");
  const readingList = document.querySelector("#case-list");
  const readingButtons = Array.from(document.querySelectorAll("[data-reading-mode]"));
  const threadButtons = Array.from(document.querySelectorAll("[data-thread-option]"));
  const clearThreadButton = document.querySelector("#clear-thread-filter");
  const sourceLink = document.querySelector("#thread-source-link");
  const sourceLinkSecondary = document.querySelector("#thread-source-link-secondary");
  const threadQuote = document.querySelector("#thread-quote");
  const caseAnchor = document.querySelector("#thread-case-anchor");
  let activeFilter = "all";
  let activeStance = "all";
  let activeThread = null;

  const setText = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  };

  function updateCases() {
    if (!cards.length) return;
    const query = searchInput ? searchInput.value.trim().toLocaleLowerCase() : "";
    let visible = 0;

    cards.forEach((card) => {
      const categoryMatches = activeFilter === "all" || card.dataset.category === activeFilter;
      const stanceMatches = activeStance === "all" || card.dataset.tone === activeStance;
      const textMatches = !query || (card.dataset.search || "").toLocaleLowerCase().includes(query);
      const threadMatches = !activeThread || activeThread.caseIds.size === 0 || activeThread.caseIds.has(card.dataset.caseId);
      const show = categoryMatches && stanceMatches && textMatches && threadMatches;
      card.hidden = !show;
      if (show) visible += 1;
    });

    if (countLabel) countLabel.textContent = `当前显示 ${visible} 条候选案例 · 来源和译本待核验`;
    if (emptyState) emptyState.hidden = visible > 0;
    if (activeThread) {
      const hasExplicitLinks = activeThread.caseIds.size > 0;
      setText("#thread-case-count", visible ? `${visible} 条${hasExplicitLinks ? "关联" : "可继续阅读的"}候选案例` : "未找到匹配案例");
      setText("#thread-case-message", visible
        ? (hasExplicitLinks
          ? "以下是与这条背景线索可供对照阅读的候选案例；它们的正式译本和书页仍待核对。"
          : "这条背景线索暂未与具体案例建立已核验关联，下面保留全部候选案例供阅读对照。")
        : "可以切换类别或取消筛选，查看全部候选案例。");
      if (caseAnchor) caseAnchor.hidden = visible === 0;
    }
  }

  function selectThread(button) {
    activeThread = { caseIds: new Set((button.dataset.caseIds || "").split(",").filter(Boolean)) };
    threadButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-pressed", String(selected));
      const hint = item.querySelector("small");
      if (hint) hint.textContent = selected ? "正在阅读 · 已选中" : "选择线索 ↗";
    });
    setText("#thread-period", button.dataset.period || "历史线索");
    setText("#thread-status", button.dataset.status || "背景参考");
    setText("#thread-title", button.dataset.title || "");
    setText("#thread-summary", button.dataset.summary || "");
    setText("#thread-question", button.dataset.question || "");
    setText("#thread-source", button.dataset.source || "来源待补");
    setText("#thread-quote-en", button.dataset.quoteEn || "");
    setText("#thread-quote-zh", button.dataset.quoteZh || "");
    if (threadQuote) threadQuote.hidden = !button.dataset.quoteEn && !button.dataset.quoteZh;
    if (sourceLink) {
      sourceLink.href = button.dataset.sourceUrl || "#";
      sourceLink.hidden = !button.dataset.sourceUrl;
      sourceLink.textContent = button.dataset.sourceLinkLabel || "打开来源 ↗";
    }
    if (sourceLinkSecondary) {
      sourceLinkSecondary.href = button.dataset.sourceUrlSecondary || "#";
      sourceLinkSecondary.hidden = !button.dataset.sourceUrlSecondary;
      sourceLinkSecondary.textContent = button.dataset.sourceLinkSecondaryLabel || "补充来源 ↗";
    }
    if (caseAnchor) caseAnchor.hidden = true;
    if (clearThreadButton) clearThreadButton.hidden = false;
    updateCases();
  }

  function resetThread() {
    activeThread = null;
    threadButtons.forEach((button) => {
      button.classList.remove("is-active");
      button.setAttribute("aria-pressed", "false");
      const hint = button.querySelector("small");
      if (hint) hint.textContent = "选择线索 ↗";
    });
    setText("#thread-period", "交互阅读");
    setText("#thread-status", "选择线索");
    setText("#thread-title", "从一条历史线索进入");
    setText("#thread-summary", "点击上方任一线索，查看对应背景引文、阅读问题和来源。");
    setText("#thread-question", "选择线索后，这里会显示对应的研究问题。");
    setText("#thread-quote-en", "");
    setText("#thread-quote-zh", "");
    if (threadQuote) threadQuote.hidden = true;
    setText("#thread-source", "选择线索后显示来源记录");
    setText("#thread-case-count", "尚未选择线索");
    setText("#thread-case-message", "选择线索后阅读双语背景引文和对应问题。案例关联关系待核验，背景线索目前作为阅读参照。");
    [sourceLink, sourceLinkSecondary, caseAnchor].forEach((link) => {
      if (link) { link.href = "#"; link.hidden = true; }
    });
    if (clearThreadButton) clearThreadButton.hidden = true;
    updateCases();
  }

  filters.forEach((button) => button.addEventListener("click", () => {
    activeFilter = button.dataset.filter || "all";
    filters.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    updateCases();
  }));

  stanceFilters.forEach((button) => button.addEventListener("click", () => {
    activeStance = button.dataset.stanceFilter || "all";
    stanceFilters.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    updateCases();
  }));

  window.addEventListener("eco:thread-select", (event) => {
    activeThread = { caseIds: new Set(event.detail.caseIds || []) };
    if (caseAnchor) caseAnchor.hidden = true;
    updateCases();
  });
  window.addEventListener("eco:thread-clear", resetThread);

  readingButtons.forEach((button) => button.addEventListener("click", () => {
    const mode = button.dataset.readingMode || "compare";
    if (readingList) readingList.dataset.readingMode = mode;
    readingButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    const label = { compare: "中英对照", chinese: "只看中文", english: "只看英文" }[mode];
    setText("#reading-mode-status", `当前：${label}`);
  }));

  if (searchInput) searchInput.addEventListener("input", updateCases);
  window.addEventListener("eco:case-jump", () => {
    if (activeThread) resetThread();
    activeFilter = "all";
    activeStance = "all";
    if (searchInput) searchInput.value = "";
    [...filters, ...stanceFilters].forEach((button) => {
      const selected = (button.dataset.filter || button.dataset.stanceFilter) === "all";
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    updateCases();
  });

  updateCases();
})();
