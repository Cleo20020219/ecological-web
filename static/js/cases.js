(() => {
  const cards = Array.from(document.querySelectorAll("[data-case]"));
  const filters = Array.from(document.querySelectorAll("[data-filter]"));
  const searchInput = document.querySelector("#case-search");
  const countLabel = document.querySelector("#case-count");
  const emptyState = document.querySelector("#case-empty");
  if (!cards.length || !searchInput || !countLabel || !emptyState) return;

  let activeFilter = "all";

  function updateCases() {
    const query = searchInput.value.trim().toLocaleLowerCase();
    let visible = 0;

    for (const card of cards) {
      const categoryMatches = activeFilter === "all" || card.dataset.category === activeFilter;
      const textMatches = !query || card.dataset.search.toLocaleLowerCase().includes(query);
      const show = categoryMatches && textMatches;
      card.hidden = !show;
      if (show) visible += 1;
    }

    countLabel.textContent = `当前显示 ${visible} 条规划案例 · 案例内容待项目组录入`;
    emptyState.hidden = visible > 0;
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

  searchInput.addEventListener("input", updateCases);
})();
