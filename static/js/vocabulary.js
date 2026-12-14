(() => {
  const cards = Array.from(document.querySelectorAll("[data-vocabulary]"));
  const search = document.querySelector("#vocabulary-search");
  const buttons = Array.from(document.querySelectorAll("[data-vocabulary-filter]"));
  const empty = document.querySelector("#vocabulary-empty");
  if (!cards.length || !search) return;

  let filter = "all";
  function update() {
    const query = search.value.trim().toLocaleLowerCase();
    let shown = 0;
    cards.forEach((card) => {
      const match = (filter === "all" || card.dataset.category === filter)
        && (!query || card.dataset.search.toLocaleLowerCase().includes(query));
      card.hidden = !match;
      if (match) shown += 1;
    });
    if (empty) empty.hidden = shown > 0;
  }

  buttons.forEach((button) => button.addEventListener("click", () => {
    filter = button.dataset.vocabularyFilter;
    buttons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    update();
  }));
  search.addEventListener("input", update);
  update();
})();
