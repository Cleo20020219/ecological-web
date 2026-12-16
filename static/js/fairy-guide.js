(() => {
  const guide = document.querySelector("[data-fairy-guide]");
  if (!guide) return;
  const sceneModuleUrl = new URL("./fairy-scene.js", document.currentScript.src).href;
  const audioBase = new URL("../audio/fairy/", document.currentScript.src).href;
  const panel = guide.querySelector("#fairy-panel");
  const stage = guide.querySelector(".fairy-stage");
  const canvasHost = guide.querySelector("[data-fairy-canvas]");
  const flightHost = guide.querySelector("[data-fairy-flight]");
  const launcher = guide.querySelector(".fairy-launcher");
  const starts = [...document.querySelectorAll("[data-fairy-start]")];
  const languages = [...guide.querySelectorAll("[data-fairy-lang]")];
  const pause = guide.querySelector("[data-fairy-pause]");
  const next = guide.querySelector("[data-fairy-next]");
  const restart = guide.querySelector("[data-fairy-restart]");
  const status = guide.querySelector("[data-fairy-status]");
  const scenes = [...guide.querySelectorAll("[data-fairy-scenes] li")].map(item => ({
    en: item.dataset.en, zh: item.dataset.zh
  }));
  if (!scenes.length) return;
  const synth = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window
    ? window.speechSynthesis : null;
  let language = "en";
  let index = 0;
  let state = "closed";
  let generation = 0;
  let utterance = null;
  let startTimer = 0;
  let exitTimer = 0;
  let lastTrigger = null;
  let finished = false;
  let model = null;
  let modelRequest = 0;
  let audio = null;
  let useRecorded = false;

  function disposeModel() {
    modelRequest += 1;
    if (model) model.dispose();
    model = null;
    stage.appendChild(canvasHost);
    guide.classList.remove("has-flying-model");
    stage.classList.remove("has-model");
  }

  async function loadModel() {
    disposeModel();
    const request = modelRequest;
    try {
      const module = await import(sceneModuleUrl);
      if (request !== modelRequest || panel.hidden) return;
      model = module.createFairyScene(canvasHost);
      stage.classList.add("has-model");
      model.setSpeaking(guide.classList.contains("is-speaking"));
    } catch (_) {
      // The illustrated guide remains available when WebGL cannot be created.
    }
  }

  function clearSpeech() {
    generation += 1;
    window.clearTimeout(startTimer);
    utterance = null;
    if (audio) {
      audio.onplaying = audio.onended = audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio = null;
    }
    if (model) model.setSpeaking(false);
    if (synth) {
      synth.cancel();
      if (synth.paused) synth.resume();
    }
  }

  function voiceFor(lang) {
    if (!synth) return null;
    const voices = synth.getVoices();
    const matching = voices.filter(voice => lang === "en"
      ? /^en[-_]GB$/i.test(voice.lang) : /^zh[-_](CN|Hans)/i.test(voice.lang));
    const fallback = voices.filter(voice => lang === "en"
      ? /^en[-_]/i.test(voice.lang) : /^zh[-_]/i.test(voice.lang));
    const pool = matching.length ? matching : fallback;
    const score = voice =>
      (/natural|neural|enhanced|premium|google|samantha|libby|sonia|xiaoxiao/i.test(voice.name) ? 4 : 0)
      + (/female|woman|samantha|libby|sonia|xiaoxiao/i.test(voice.name) ? 2 : 0)
      + (voice.default ? 1 : 0);
    return pool.sort((a, b) => score(b) - score(a))[0] || null;
  }

  function renderCaption() {
    guide.querySelector("[data-fairy-progress]").textContent = "导览 " + (index + 1) + " / " + scenes.length;
    guide.querySelector("[data-fairy-en]").textContent = scenes[index].en;
    guide.querySelector("[data-fairy-zh]").textContent = scenes[index].zh;
    languages.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.fairyLang === language)));
    next.textContent = index === scenes.length - 1 ? "结束" : "下一句";
  }

  function manual(message) {
    clearSpeech();
    state = "manual";
    guide.classList.remove("is-speaking");
    pause.hidden = true;
    status.textContent = message || "语音暂不可用，可以点击下一句继续阅读。";
  }

  function audioReady() {
    state = "audio-ready";
    guide.classList.remove("is-speaking");
    if (model) model.setSpeaking(false);
    pause.hidden = false;
    pause.textContent = "播放备用语音";
    status.textContent = "点击播放备用英语朗读";
  }

  function playRecorded() {
    useRecorded = true;
    const token = generation;
    audio = new Audio(audioBase + "en-" + String(index + 1).padStart(2, "0") + ".mp3");
    state = "playing";
    pause.hidden = false;
    pause.textContent = "暂停";
    status.textContent = "正在加载备用英语朗读";
    audio.onplaying = () => {
      if (generation !== token) return;
      state = "playing";
      guide.classList.add("is-speaking");
      if (model) model.setSpeaking(true);
      pause.textContent = "暂停";
      status.textContent = "备用英语朗读 · 中文字幕";
    };
    audio.onended = () => {
      if (generation !== token) return;
      guide.classList.remove("is-speaking");
      if (model) model.setSpeaking(false);
      advance();
    };
    audio.onerror = () => {
      if (generation === token) manual("备用音频未能加载，可以点击下一句继续阅读。");
    };
    const playback = audio.play();
    if (playback) playback.catch(() => {
      if (generation === token) audioReady();
    });
  }

  function fallbackToRecording() {
    clearSpeech();
    playRecorded();
  }

  function speakScene() {
    clearSpeech();
    renderCaption();
    const voice = voiceFor(language);
    if (language === "en" && (useRecorded || !voice)) {
      playRecorded();
      return;
    }
    if (!synth) { manual(); return; }
    state = "playing";
    pause.hidden = false;
    pause.textContent = "暂停";
    status.textContent = "正在准备语音";
    const token = generation;
    utterance = new SpeechSynthesisUtterance(scenes[index][language]);
    utterance.lang = language === "en" ? "en-GB" : "zh-CN";
    utterance.rate = language === "en" ? 0.94 : 0.96;
    utterance.pitch = 1.02;
    if (voice) utterance.voice = voice;
    utterance.onstart = () => {
      if (generation !== token) return;
      window.clearTimeout(startTimer);
      guide.classList.add("is-speaking");
      if (model) model.setSpeaking(true);
      status.textContent = language === "en" ? "英文讲解 · 中文字幕" : "中文讲解 · 中英字幕";
    };
    utterance.onend = () => {
      if (generation !== token) return;
      window.clearTimeout(startTimer);
      guide.classList.remove("is-speaking");
      if (model) model.setSpeaking(false);
      advance();
    };
    utterance.onerror = () => {
      if (generation !== token) return;
      if (language === "en") fallbackToRecording();
      else manual("语音未能播放，可以点击下一句继续阅读。");
    };
    startTimer = window.setTimeout(() => {
      if (generation !== token) return;
      if (language === "en") fallbackToRecording();
      else manual("语音尚未启动，可以点击下一句继续阅读。");
    }, 8000);
    try { synth.speak(utterance); } catch (_) {
      if (language === "en") fallbackToRecording();
      else manual();
    }
  }

  function finish() {
    clearSpeech();
    state = "leaving";
    finished = true;
    guide.classList.remove("is-speaking");
    guide.classList.add("is-leaving");
    panel.hidden = true;
    if (model) {
      flightHost.appendChild(canvasHost);
      guide.classList.add("has-flying-model");
      model.depart();
    }
    launcher.setAttribute("aria-expanded", "false");
    window.clearTimeout(exitTimer);
    exitTimer = window.setTimeout(() => {
      disposeModel();
      guide.classList.remove("is-leaving", "is-open");
      guide.classList.add("has-finished");
      state = "closed";
      if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1000);
  }

  function advance() {
    if (index >= scenes.length - 1) { finish(); return; }
    index += 1;
    if (state === "manual") renderCaption();
    else speakScene();
  }

  function open(trigger) {
    window.clearTimeout(exitTimer);
    lastTrigger = trigger;
    index = 0;
    useRecorded = false;
    panel.hidden = false;
    guide.classList.remove("is-leaving", "has-finished");
    guide.classList.add("is-open");
    launcher.setAttribute("aria-expanded", "true");
    loadModel();
    speakScene();
    guide.querySelector("[data-fairy-close]").focus({ preventScroll: true });
  }

  function close(restoreFocus) {
    window.clearTimeout(exitTimer);
    clearSpeech();
    disposeModel();
    state = "closed";
    panel.hidden = true;
    guide.classList.remove("is-open", "is-speaking", "is-leaving");
    if (finished) guide.classList.add("has-finished");
    launcher.setAttribute("aria-expanded", "false");
    if (restoreFocus && lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
  }

  starts.forEach(button => button.addEventListener("click", () => open(button)));
  guide.querySelector("[data-fairy-close]").addEventListener("click", () => close(true));
  languages.forEach(button => button.addEventListener("click", () => {
    if (button.dataset.fairyLang === language) return;
    language = button.dataset.fairyLang;
    speakScene();
  }));
  pause.addEventListener("click", () => {
    if (state === "audio-ready" && audio) {
      const token = generation;
      audio.play().catch(() => { if (generation === token) audioReady(); });
      return;
    }
    if (state === "playing") {
      if (audio) audio.pause();
      else if (synth) synth.pause();
      state = "paused";
      guide.classList.remove("is-speaking");
      if (model) model.setSpeaking(false);
      pause.textContent = "继续";
      status.textContent = "已暂停";
    } else if (state === "paused") {
      if (audio) {
        const token = generation;
        audio.play().catch(() => { if (generation === token) audioReady(); });
      } else if (synth) synth.resume();
      state = "playing";
      guide.classList.add("is-speaking");
      if (model) model.setSpeaking(true);
      pause.textContent = "暂停";
      status.textContent = "继续讲解";
    }
  });
  next.addEventListener("click", () => {
    const wasManual = state === "manual";
    clearSpeech();
    if (wasManual) state = "manual";
    advance();
  });
  restart.addEventListener("click", () => { index = 0; speakScene(); });
  guide.addEventListener("keydown", event => {
    if (event.key === "Escape" && state !== "closed") close(true);
  });
  new MutationObserver(() => {
    if (document.body.dataset.currentScreen !== "home" && state !== "closed") close(false);
  }).observe(document.body, { attributes: true, attributeFilter: ["data-current-screen"] });
  window.addEventListener("pagehide", () => close(false));
  if (synth) synth.getVoices();
})();
