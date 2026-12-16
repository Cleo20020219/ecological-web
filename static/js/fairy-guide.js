(() => {
  const guide = document.querySelector("[data-fairy-guide]");
  if (!guide) return;
  const scriptUrl = document.currentScript.src;
  const sceneModuleUrl = new URL("./fairy-scene.js?v=20261216-4", scriptUrl).href;
  const recordingUrl = new URL("../audio/fairy/en-guide-v2.mp3", scriptUrl).href;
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
    en: item.dataset.en, zh: item.dataset.zh, start: Number(item.dataset.start)
  }));
  if (!scenes.length) return;
  const synth = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window
    ? window.speechSynthesis : null;
  let language = "en", index = 0, state = "closed", generation = 0;
  let utterance = null, audio = null, startTimer = 0, exitTimer = 0;
  let lastTrigger = null, finished = false, model = null, modelRequest = 0;

  function setSpeaking(speaking) {
    guide.classList.toggle("is-speaking", speaking);
    if (model) model.setSpeaking(speaking);
  }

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
      // Keep the illustrated guide when WebGL is unavailable.
    }
  }

  function clearSpeech() {
    generation += 1;
    window.clearTimeout(startTimer);
    utterance = null;
    if (audio) {
      audio.onplaying = audio.ontimeupdate = audio.onended = audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio = null;
    }
    setSpeaking(false);
    if (synth) {
      synth.cancel();
      if (synth.paused) synth.resume();
    }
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
    pause.hidden = true;
    status.textContent = message || "语音暂不可用，可以点击下一句继续阅读。";
  }

  function voiceFor(lang) {
    if (!synth) return null;
    const voices = synth.getVoices();
    const matching = voices.filter(voice => lang === "en"
      ? /^en[-_]GB$/i.test(voice.lang) : /^zh[-_](CN|Hans)/i.test(voice.lang));
    const fallback = voices.filter(voice => lang === "en"
      ? /^en[-_]/i.test(voice.lang) : /^zh[-_]/i.test(voice.lang));
    const score = voice =>
      (/natural|neural|enhanced|premium|google|samantha|libby|sonia|xiaoxiao/i.test(voice.name) ? 4 : 0)
      + (/female|woman|samantha|libby|sonia|xiaoxiao/i.test(voice.name) ? 2 : 0)
      + (voice.default ? 1 : 0);
    return (matching.length ? matching : fallback).sort((a, b) => score(b) - score(a))[0] || null;
  }

  function finish() {
    clearSpeech();
    state = "leaving";
    finished = true;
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

  function advanceNative() {
    if (index >= scenes.length - 1) { finish(); return; }
    index += 1;
    speakNative();
  }

  function speakNative() {
    clearSpeech();
    renderCaption();
    if (!synth) { manual(); return; }
    state = "playing";
    pause.hidden = false;
    pause.textContent = "暂停";
    status.textContent = "正在准备设备语音";
    const token = generation;
    utterance = new SpeechSynthesisUtterance(scenes[index][language]);
    utterance.lang = language === "en" ? "en-GB" : "zh-CN";
    utterance.rate = language === "en" ? 0.98 : 0.96;
    const voice = voiceFor(language);
    if (voice) utterance.voice = voice;
    utterance.onstart = () => {
      if (generation !== token) return;
      window.clearTimeout(startTimer);
      setSpeaking(true);
      status.textContent = language === "en" ? "设备英语语音 · 中文字幕" : "设备中文语音 · 中英字幕";
    };
    utterance.onend = () => {
      if (generation !== token) return;
      window.clearTimeout(startTimer);
      setSpeaking(false);
      advanceNative();
    };
    utterance.onerror = () => {
      if (generation === token) manual("设备语音未能播放，可以点击下一句继续阅读。");
    };
    startTimer = window.setTimeout(() => {
      if (generation === token) manual("设备语音尚未启动，可以点击下一句继续阅读。");
    }, 8000);
    try { synth.speak(utterance); } catch (_) { manual(); }
  }

  function syncRecordingCaption() {
    if (!audio) return;
    let current = 0;
    for (let i = 1; i < scenes.length; i++) {
      if (audio.currentTime + 0.025 >= scenes[i].start) current = i;
      else break;
    }
    if (current !== index) {
      index = current;
      renderCaption();
    }
  }

  function playRecording() {
    clearSpeech();
    renderCaption();
    const token = generation;
    const track = new Audio(recordingUrl);
    audio = track;
    track.preload = "auto";
    state = "playing";
    pause.hidden = false;
    pause.textContent = "暂停";
    status.textContent = "正在加载英语讲解";
    track.onloadedmetadata = () => {
      if (generation === token && index > 0) track.currentTime = scenes[index].start;
    };
    track.onplaying = () => {
      if (generation !== token) return;
      if (state === "paused") { track.pause(); return; }
      state = "playing";
      setSpeaking(true);
      pause.textContent = "暂停";
      status.textContent = "英式英语讲解 · 中文字幕";
    };
    track.ontimeupdate = () => { if (generation === token) syncRecordingCaption(); };
    track.onended = () => { if (generation === token) finish(); };
    track.onerror = () => {
      if (generation === token) {
        if (synth) speakNative();
        else manual("音频未能加载，可以点击下一句继续阅读。");
      }
    };
    const result = track.play();
    if (result) result.catch(() => {
      if (generation !== token || state === "paused") return;
      state = "ready";
      setSpeaking(false);
      pause.textContent = "播放讲解";
      status.textContent = "请点击播放开始讲解";
    });
  }

  function speakCurrent() {
    if (language === "en") playRecording();
    else speakNative();
  }

  function open(trigger) {
    window.clearTimeout(exitTimer);
    lastTrigger = trigger;
    index = 0;
    panel.hidden = false;
    guide.classList.remove("is-leaving", "has-finished");
    guide.classList.add("is-open");
    launcher.setAttribute("aria-expanded", "true");
    loadModel();
    speakCurrent();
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
    speakCurrent();
  }));
  pause.addEventListener("click", () => {
    if (state === "ready" && audio) {
      const token = generation;
      state = "playing";
      audio.play().catch(() => {
        if (generation === token) {
          state = "ready";
          pause.textContent = "播放讲解";
          status.textContent = "请点击播放开始讲解";
        }
      });
    } else if (state === "playing") {
      if (audio) audio.pause();
      else if (synth) synth.pause();
      state = "paused";
      setSpeaking(false);
      pause.textContent = "继续";
      status.textContent = "已暂停";
    } else if (state === "paused") {
      state = "playing";
      pause.textContent = "暂停";
      status.textContent = "继续讲解";
      if (audio) {
        const token = generation;
        audio.play().catch(() => {
          if (generation === token) {
            state = "ready";
            pause.textContent = "播放讲解";
            status.textContent = "请点击播放继续讲解";
          }
        });
      } else if (synth) {
        synth.resume();
        setSpeaking(true);
      }
    }
  });
  next.addEventListener("click", () => {
    if (index >= scenes.length - 1) { finish(); return; }
    index += 1;
    if (audio) {
      audio.currentTime = scenes[index].start;
      renderCaption();
    } else if (state === "manual") {
      renderCaption();
    } else {
      speakNative();
    }
  });
  restart.addEventListener("click", () => { index = 0; speakCurrent(); });
  guide.addEventListener("keydown", event => {
    if (event.key === "Escape" && state !== "closed") close(true);
  });
  new MutationObserver(() => {
    if (document.body.dataset.currentScreen !== "home" && state !== "closed") close(false);
  }).observe(document.body, { attributes: true, attributeFilter: ["data-current-screen"] });
  window.addEventListener("pagehide", () => close(false));
  if (synth) synth.getVoices();
})();
