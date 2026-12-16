(() => {
  const filters = [...document.querySelectorAll("[data-reference-filter]")];
  const entries = [...document.querySelectorAll("[data-reference-kind]")];
  filters.forEach(button => button.addEventListener("click", () => {
    const kind = button.dataset.referenceFilter;
    filters.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    entries.forEach(entry => { entry.hidden = kind !== "all" && entry.dataset.referenceKind !== kind; });
  }));
  const guide = document.querySelector("[data-research-guide]");
  if (!guide) return;
  const options = [...guide.querySelectorAll("[data-guide-option]")];
  const transcript = guide.querySelector("#guide-transcript");
  const play = guide.querySelector("[data-guide-play]");
  const stop = guide.querySelector("[data-guide-stop]");
  const status = guide.querySelector("[data-guide-status]");
  const supported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  let selected = options[0];
  let active = null;
  function reset() {
    active = null;
    if (supported) window.speechSynthesis.cancel();
    play.textContent = "播放语音";
    stop.disabled = true;
    status.textContent = supported ? "语音由浏览器朗读" : "此浏览器不支持语音朗读，可阅读上方文字";
  }
  options.forEach(option => option.addEventListener("click", () => {
    reset();
    selected = option;
    options.forEach(item => item.setAttribute("aria-pressed", String(item === option)));
    transcript.textContent = option.dataset.guideText;
  }));
  if (!supported) reset();
  play.addEventListener("click", () => {
    if (!supported) { reset(); return; }
    if (active && window.speechSynthesis.speaking) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        play.textContent = "暂停";
        status.textContent = "正在朗读";
      } else {
        window.speechSynthesis.pause();
        play.textContent = "继续播放";
        status.textContent = "已暂停";
      }
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(selected.dataset.guideText);
    utterance.lang = "zh-CN";
    active = utterance;
    utterance.onstart = () => { if (active === utterance) { play.textContent = "暂停"; stop.disabled = false; status.textContent = "正在朗读"; } };
    utterance.onend = () => { if (active === utterance) reset(); };
    utterance.onerror = () => {
      if (active !== utterance) return;
      reset();
      status.textContent = "朗读未能启动，请检查浏览器语音设置或阅读文字";
    };
    window.speechSynthesis.speak(utterance);
  });
  stop.addEventListener("click", reset);
  document.addEventListener("visibilitychange", () => { if (document.hidden && active) reset(); });
  new MutationObserver(() => {
    if (document.body.dataset.currentScreen !== "transparency" && active) reset();
  }).observe(document.body, { attributes: true, attributeFilter: ["data-current-screen"] });
})();
