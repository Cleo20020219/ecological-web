(() => {
  const cards = Array.from(document.querySelectorAll("[data-case]"));
  const filters = Array.from(document.querySelectorAll("[data-filter]"));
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

  if (!cards.length || !searchInput || !countLabel || !emptyState) return;

  let activeFilter = "all";
  let activeThread = null;

  function setText(selector, value) {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  }

  function updateCases() {
    const query = searchInput.value.trim().toLocaleLowerCase();
    let visible = 0;

    for (const card of cards) {
      const categoryMatches = activeFilter === "all" || card.dataset.category === activeFilter;
      const textMatches = !query || card.dataset.search.toLocaleLowerCase().includes(query);
      const threadMatches = !activeThread || (
        activeThread.caseIds.has(card.dataset.caseId) && card.dataset.verificationStatus === "已核验"
      );
      const show = categoryMatches && textMatches && threadMatches;
      card.hidden = !show;
      if (show) visible += 1;
    }

    if (activeThread) {
      const verifiedRelatedCount = cards.filter((card) =>
        activeThread.caseIds.has(card.dataset.caseId) && card.dataset.verificationStatus === "已核验"
      ).length;
      countLabel.textContent = `当前筛选下显示 ${visible} 条关联案例`;
      setText("#case-empty-title", verifiedRelatedCount
        ? "当前筛选下没有匹配案例"
        : "这条线索还没有可展示的已核验案例");
      setText("#case-empty-message", verifiedRelatedCount
        ? "试试其他关键词或类别，或取消这条线索筛选。"
        : "关联清单会在案例来源、译文和出处核验后补入。也可以取消这条线索筛选，浏览全部规划案例。");
      setText("#thread-case-count", verifiedRelatedCount ? `${verifiedRelatedCount} 条已核验关联案例` : "暂无线索关联案例");
      setText("#thread-case-message", verifiedRelatedCount
        ? `以下只显示已核验且明确关联到这条线索的案例；当前其他筛选条件匹配 ${visible} 条。`
        : "当前还没有可确认的关联案例。完成来源和译文核验后，再在背景数据中填写关联案例编号。");
      if (caseAnchor) caseAnchor.hidden = visible === 0;
    } else {
      countLabel.textContent = `当前显示 ${visible} 条案例 · 全部待逐条核验`;
      setText("#case-empty-title", "没有匹配的案例");
      setText("#case-empty-message", "试试其他关键词，或切换案例类别。");
    }

    emptyState.hidden = visible > 0;
  }

  function selectThread(button) {
    activeThread = {
      button,
      caseIds: new Set(button.dataset.caseIds.split(",").filter(Boolean)),
    };

    for (const item of threadButtons) {
      const selected = item === button;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-pressed", String(selected));
      const hint = item.querySelector("small");
      if (hint) hint.textContent = selected ? "正在阅读 · 已选中" : "选择线索 ↗";
    }

    setText("#thread-period", button.dataset.period);
    setText("#thread-status", button.dataset.status);
    setText("#thread-title", button.dataset.title);
    setText("#thread-summary", button.dataset.summary);
    setText("#thread-question", button.dataset.question);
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

  for (const button of filters) {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      for (const item of filters) {
        const selected = item === button;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-pressed", String(selected));
      }
      updateCases();
    });
  }

  for (const button of threadButtons) {
    button.addEventListener("click", () => selectThread(button));
  }

  if (clearThreadButton) {
    clearThreadButton.addEventListener("click", () => {
      activeThread = null;
      for (const button of threadButtons) {
        button.classList.remove("is-active");
        button.setAttribute("aria-pressed", "false");
        const hint = button.querySelector("small");
        if (hint) hint.textContent = "选择线索 ↗";
      }
      setText("#thread-period", "交互阅读");
      setText("#thread-status", "选择线索");
      setText("#thread-title", "从一条历史线索进入");
      setText("#thread-summary", "点击上方任一线索，查看它对应的背景介绍、阅读问题和已核验的关联案例。");
      setText("#thread-question", "选择线索后，这里会显示对应的研究问题。");
      setText("#thread-quote-en", "");
      setText("#thread-quote-zh", "");
      if (threadQuote) threadQuote.hidden = true;
      setText("#thread-source", "选择线索后显示来源记录");
      setText("#thread-case-count", "尚未选择线索");
      setText("#thread-case-message", "选择线索后，案例区会筛出与之关联且已核验的表达。当前关联清单尚待项目组整理。");
      if (sourceLink) {
        sourceLink.href = "#";
        sourceLink.hidden = true;
      }
      if (sourceLinkSecondary) {
        sourceLinkSecondary.href = "#";
        sourceLinkSecondary.hidden = true;
      }
      if (caseAnchor) caseAnchor.hidden = true;
      clearThreadButton.hidden = true;
      updateCases();
    });
  }

  for (const button of readingButtons) {
    button.addEventListener("click", () => {
      const mode = button.dataset.readingMode;
      if (readingList) readingList.dataset.readingMode = mode;
      for (const item of readingButtons) {
        const selected = item === button;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-pressed", String(selected));
      }
    });
  }

  window.addEventListener("eco:case-jump", () => {
    if (activeThread && clearThreadButton) clearThreadButton.click();
    activeThread = null;
    activeFilter = "all";
    searchInput.value = "";
    for (const button of filters) {
      const selected = button.dataset.filter === "all";
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    if (clearThreadButton) clearThreadButton.hidden = true;
    updateCases();
  });

  searchInput.addEventListener("input", updateCases);
  updateCases();
})();
