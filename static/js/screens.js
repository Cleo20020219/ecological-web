(() => {
  const screens = Array.from(document.querySelectorAll("[data-screen]"));
  const buttons = Array.from(document.querySelectorAll("[data-open-screen]"));
  const returnBar = document.querySelector("[data-screen-return]");
  const label = document.querySelector("#screen-label");
  const labels = {
    home: "主菜单",
    history: "历史脉络",
    cases: "双语案例",
    library: "案例词汇库",
    transparency: "过程透明",
    challenge: "生态闯关",
    method: "研究方法"
  };
  let current = "home";

  function screenFromHash() {
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash.startsWith("screen-")) {
      const requested = hash.slice(7);
      if (labels[requested]) return requested;
    }
    const target = hash && document.getElementById(hash);
    const owner = target && target.closest("[data-screen]");
    return owner ? owner.dataset.screen : "home";
  }

  function showScreen(name, scroll = true) {
    current = labels[name] ? name : "home";
    for (const section of screens) section.hidden = section.dataset.screen !== current;
    if (returnBar) returnBar.hidden = current === "home";
    if (label) label.textContent = labels[current];
    for (const button of buttons) {
      const selected = button.dataset.openScreen === current;
      if (button.matches(".site-nav button")) button.setAttribute("aria-pressed", String(selected));
    }
    document.body.dataset.currentScreen = current;
    if (scroll) window.scrollTo({ top: 0, behavior: "auto" });
  }

  buttons.forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      const name = button.dataset.openScreen || "home";
      const nextHash = `#screen-${name}`;
      if (window.location.hash !== nextHash) window.history.pushState(null, "", nextHash);
      showScreen(name);
    });
  });

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.dataset.openScreen) return;
    const id = decodeURIComponent(link.getAttribute("href").slice(1));
    const target = id && document.getElementById(id);
    const owner = target && target.closest("[data-screen]");
    if (!owner) return;
    event.preventDefault();
    const nextHash = `#${id}`;
    if (window.location.hash !== nextHash) window.history.pushState(null, "", nextHash);
    showScreen(owner.dataset.screen, false);
    if (target.matches("[data-case]")) {
      window.dispatchEvent(new CustomEvent("eco:case-jump", { detail: { caseId: target.dataset.caseId } }));
    }
    requestAnimationFrame(() => target.scrollIntoView({ behavior: "smooth", block: "start" }));
  });

  window.addEventListener("hashchange", () => showScreen(screenFromHash()));
  window.addEventListener("popstate", () => showScreen(screenFromHash()));
  showScreen(screenFromHash(), false);
  const initialId = decodeURIComponent(window.location.hash.slice(1));
  const initialTarget = initialId && document.getElementById(initialId);
  if (initialTarget && initialTarget.closest("[data-screen]")) {
    requestAnimationFrame(() => initialTarget.scrollIntoView({ block: "start" }));
  }
})();
