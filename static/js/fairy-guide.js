(() => {
  const guide = document.querySelector("[data-fairy-guide]");
  if (!guide) return;
  const scriptUrl = document.currentScript.src;
  const recordings = {
    en: new URL("../audio/fairy/en-guide-v4.mp3", scriptUrl).href,
    zh: new URL("../audio/fairy/zh-guide-v3.mp3", scriptUrl).href
  };
  const panel = guide.querySelector("#fairy-panel");
  const stage = guide.querySelector(".fairy-stage");
  const launcher = guide.querySelector(".fairy-launcher");
  const starts = [...document.querySelectorAll("[data-fairy-start]")];
  const languages = [...guide.querySelectorAll("[data-fairy-lang]")];
  const pause = guide.querySelector("[data-fairy-pause]");
  const next = guide.querySelector("[data-fairy-next]");
  const restart = guide.querySelector("[data-fairy-restart]");
  const status = guide.querySelector("[data-fairy-status]");
  const scenes = [...guide.querySelectorAll("[data-fairy-scenes] li")].map(item => ({
    en: item.dataset.en, zh: item.dataset.zh, start: Number(item.dataset.start), zhStart: Number(item.dataset.zhStart)
  }));
  if (!scenes.length) return;
  const synth = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window
    ? window.speechSynthesis : null;
  let language = "en", index = 0, state = "closed", generation = 0;
  let utterance = null, audio = null, startTimer = 0, exitTimer = 0;
  let lastTrigger = null, finished = false, flight = null, flightCleanup = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motion = window.Motion;
  let animations = [];

  function setSpeaking(speaking) {
    guide.classList.toggle("is-speaking", speaking);
  }

  function imageRect(image) {
    if (!image) return null;
    const box = image.getBoundingClientRect();
    if (!box.width || !box.height) return null;
    const ratio = (image.naturalWidth || 1024) / (image.naturalHeight || 1536);
    const width = Math.min(box.width, box.height * ratio);
    const height = width / ratio;
    return { left: box.left + (box.width - width) / 2,
      top: box.top + (box.height - height) / 2, width, height };
  }

  function clearFlight() {
    window.clearTimeout(flightCleanup);
    animations.forEach(animation => animation.stop());
    animations = [];
    if (flight) {
      flight.getAnimations().forEach(animation => animation.cancel());
      flight.remove();
      flight = null;
    }
    document.querySelectorAll(".fairy-flight-spark").forEach(spark => spark.remove());
    guide.classList.remove("is-entering");
  }

  function makeFlight(rect) {
    const image = stage.querySelector("img");
    if (!rect || !image || !motion?.animate || reducedMotion.matches) return null;
    const copy = document.createElement("img");
    copy.src = image.currentSrc || image.src;
    copy.alt = "";
    copy.className = "fairy-flight-art";
    copy.setAttribute("aria-hidden", "true");
    Object.assign(copy.style, { left: rect.left + "px", top: rect.top + "px",
      width: rect.width + "px", height: rect.height + "px" });
    document.body.appendChild(copy);
    flight = copy;
    return copy;
  }

  function enterFlight(from, to) {
    clearFlight();
    if (!from || !to) return;
    const copy = makeFlight(to);
    if (!copy) return;
    guide.classList.add("is-entering");
    const dx = from.left - to.left, dy = from.top - to.top;
    const scale = from.width / to.width;
    animations.push(motion.animate(copy, { transform: [
      `translate(${dx}px, ${dy}px) scale(${scale})`,
      `translate(${dx * .34}px, ${dy * .34 - 10}px) scale(${.34 * scale + .66})`,
      "translate(0, 0) scale(1)"
    ], opacity: [1, 1, 1] }, {
      duration: .76, times: [0, .65, 1], ease: [.22, .7, .22, 1]
    }));
    flightCleanup = window.setTimeout(clearFlight, 780);
  }

  function exitFlight(rect) {
    clearFlight();
    const copy = makeFlight(rect);
    if (!copy) return;
    animations.push(motion.animate(copy, { transform: [
      "translate(0, 0) scale(1)",
      "translate(-12px, -22px) perspective(700px) rotateY(38deg) rotate(-4deg) scale(.94)",
      "translate(-62px, -155px) perspective(700px) rotateY(68deg) rotate(-10deg) scale(.60)",
      "translate(-92px, -300px) perspective(700px) rotateY(80deg) rotate(-15deg) scale(.19)"
    ], opacity: [1, 1, .85, 0] }, {
      duration: 1.15, times: [0, .28, .65, 1], ease: [.35, .05, .55, 1]
    }));
    const sparks = [];
    for (let i = 0; i < 12; i++) {
      const spark = document.createElement("span");
      spark.className = "fairy-flight-spark";
      spark.setAttribute("aria-hidden", "true");
      spark.textContent = i % 3 ? "✦" : "✧";
      const x = rect.left + rect.width * (.36 + (i % 4) * .08) - i * 4;
      const y = rect.top + rect.height * (.65 - i * .045);
      Object.assign(spark.style, { left: x + "px", top: y + "px", fontSize: (9 + i % 4 * 3) + "px" });
      document.body.appendChild(spark);
      sparks.push(spark);
    }
    if (motion.stagger) {
      animations.push(motion.animate(sparks, {
        opacity: [0, 1, 0],
        transform: ["translate(0, 5px) scale(.3)", "translate(4px, -8px) scale(1)", "translate(14px, -38px) scale(.15)"]
      }, { duration: .56, delay: motion.stagger(.035, { startDelay: .1 }),
        times: [0, .28, 1], ease: "easeOut" }));
    }
    flightCleanup = window.setTimeout(clearFlight, 1200);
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
    const rect = imageRect(stage.querySelector("img"));
    clearSpeech();
    state = "leaving";
    finished = true;
    guide.classList.add("is-leaving");
    panel.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    try { exitFlight(rect); }
    catch (_) { clearFlight(); }
    window.clearTimeout(exitTimer);
    exitTimer = window.setTimeout(() => {
      clearFlight();
      guide.classList.remove("is-leaving", "is-open");
      guide.classList.add("has-finished");
      state = "closed";
      if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
    }, reducedMotion.matches ? 0 : 1220);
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

  function sceneStart(i) {
    return language === "en" ? scenes[i].start : scenes[i].zhStart;
  }

  function syncRecordingCaption() {
    if (!audio) return;
    let current = 0;
    for (let i = 1; i < scenes.length; i++) {
      if (audio.currentTime + 0.025 >= sceneStart(i)) current = i;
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
    const track = new Audio(recordings[language]);
    audio = track;
    track.preload = "auto";
    state = "playing";
    pause.hidden = false;
    pause.textContent = "暂停";
    status.textContent = "正在加载讲解音频";
    track.onloadedmetadata = () => {
      if (generation === token && index > 0) track.currentTime = sceneStart(index);
    };
    track.onplaying = () => {
      if (generation !== token) return;
      if (state === "paused") { track.pause(); return; }
      state = "playing";
      setSpeaking(true);
      pause.textContent = "暂停";
      status.textContent = language === "en" ? "英式英语讲解 · 中文字幕" : "中文讲解 · 中英字幕";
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
    playRecording();
  }

  function open(trigger) {
    window.clearTimeout(exitTimer);
    guide.classList.remove("has-finished");
    finished = false;
    const from = imageRect(launcher.querySelector("img"));
    lastTrigger = trigger;
    index = 0;
    panel.hidden = false;
    guide.classList.remove("is-leaving", "has-finished");
    guide.classList.add("is-open");
    launcher.setAttribute("aria-expanded", "true");
    try { enterFlight(from, imageRect(stage.querySelector("img"))); }
    catch (_) { clearFlight(); }
    speakCurrent();
    guide.querySelector("[data-fairy-close]").focus({ preventScroll: true });
  }

  function close(restoreFocus) {
    window.clearTimeout(exitTimer);
    clearSpeech();
    clearFlight();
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
      audio.currentTime = sceneStart(index);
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
