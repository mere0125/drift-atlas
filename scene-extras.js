(() => {
  "use strict";

  const instrument = document.querySelector("#instrument-dialog");
  const viewOptions = document.querySelector(".view-options");
  document.addEventListener("click", (event) => {
    if (viewOptions.open && !viewOptions.contains(event.target)) viewOptions.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && viewOptions.open) {
      viewOptions.open = false;
      viewOptions.querySelector("summary").focus();
    }
  });
  const instrumentButton = document.querySelector("#open-instrument");
  instrumentButton.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("drift:pause-playback"));
    instrument.showModal();
  });
  function closeInstrument() {
    instrument.close();
    instrumentButton.focus();
  }
  instrument.querySelector(".instrument-close").addEventListener("click", closeInstrument);
  document.querySelector("#instrument-explore").addEventListener("click", closeInstrument);
  instrument.addEventListener("click", (event) => {
    if (event.target !== instrument) return;
    const bounds = instrument.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) closeInstrument();
  });
  document.querySelector("#open-about").addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("drift:pause-playback"));
  });

  const audio = document.querySelector("#sea-recording");
  const button = document.querySelector("#ocean-sound");
  let enabled = false;
  let fadeFrame = 0;
  let attempt = 0;
  audio.volume = 0;

  function fadeTo(volume) {
    cancelAnimationFrame(fadeFrame);
    const initial = audio.volume;
    const started = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - started) / 1200);
      audio.volume = initial + (volume - initial) * progress;
      if (progress < 1) fadeFrame = requestAnimationFrame(frame);
      else if (volume === 0) audio.pause();
    }
    fadeFrame = requestAnimationFrame(frame);
  }

  function showSoundState() {
    button.textContent = enabled ? "Sound on" : "Sound off";
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-label", enabled ? "Turn off ocean sound" : "Turn on ocean sound");
  }

  async function startSound() {
    const currentAttempt = ++attempt;
    try {
      await audio.play();
      if (currentAttempt !== attempt || !enabled || document.hidden) {
        if (!enabled || document.hidden) audio.pause();
        return;
      }
      fadeTo(0.42);
    } catch (error) {
      if (currentAttempt !== attempt) return;
      enabled = false;
      showSoundState();
      window.dispatchEvent(new CustomEvent("drift:notice", {
        detail: { text: "The ocean recording could not be played. Try Sound again." },
      }));
    }
  }

  button.addEventListener("click", () => {
    enabled = !enabled;
    showSoundState();
    if (enabled) startSound();
    else {
      attempt += 1;
      fadeTo(0);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      attempt += 1;
      cancelAnimationFrame(fadeFrame);
      audio.pause();
    } else if (enabled) startSound();
  });
})();
