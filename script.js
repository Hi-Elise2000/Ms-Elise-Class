(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const STORAGE_KEY = "ms-elises-classroom-v1";

  const collections = {
    pets: [
      ["🐶", "Dog"], ["🐱", "Cat"], ["🐰", "Bunny"],
      ["🐹", "Hamster"], ["🐼", "Panda"], ["🦊", "Fox"],
      ["🐸", "Frog"], ["🐢", "Turtle"], ["🐥", "Chick"],
      ["🦋", "Butterfly"], ["🐠", "Fish"], ["🦜", "Parrot"]
    ],
    mythical: [
      ["🦄", "Unicorn"], ["🦖", "Dinosaur"], ["🧜", "Mermaid"],
      ["🧌", "Yeti"], ["🐉", "Dragon"], ["🦊", "Kitsune"]
    ],
    brainrots: [
      ["🦈", "Tralalero"], ["🐊", "Bombardiro"], ["☕", "Cappuccino"],
      ["🐘", "Tung Tung"], ["🐒", "Chimpanzini"], ["🐟", "Brr Brr"]
    ]
  };

  let timerSeconds = 25 * 60;
  let remainingSeconds = timerSeconds;
  let timerInterval = null;
  let activeCategory = "pets";
  let friendCount = 0;
  let soundEnabled = true;

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (error) {
      console.warn("Could not read saved classroom settings:", error);
      return {};
    }
  }

  const saved = loadSavedState();

  function saveState(patch) {
    Object.assign(saved, patch);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      $("saveStatus").textContent = "Saved";
    } catch (error) {
      $("saveStatus").textContent = "Not saved";
      console.warn("Could not save classroom settings:", error);
    }
  }

  function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function updateTimerDisplay() {
    $("timerDisplay").textContent = formatTime(remainingSeconds);
    document.title = `${formatTime(remainingSeconds)} · Ms Elise’s Class`;
  }

  function stopTimer() {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
    $("startPauseButton").textContent = "Start";
  }

  function startTimer() {
    if (timerInterval !== null) {
      stopTimer();
      return;
    }
    if (remainingSeconds <= 0) remainingSeconds = timerSeconds;
    $("startPauseButton").textContent = "Pause";
    timerInterval = window.setInterval(() => {
      remainingSeconds -= 1;
      updateTimerDisplay();
      if (remainingSeconds <= 0) {
        stopTimer();
        remainingSeconds = 0;
        updateTimerDisplay();
        if (soundEnabled) playTimerChime();
        $("saveStatus").textContent = "Time is up!";
      }
    }, 1000);
  }

  function setTimer(minutes) {
    const safeMinutes = Math.min(180, Math.max(1, Math.floor(Number(minutes) || 25)));
    stopTimer();
    timerSeconds = safeMinutes * 60;
    remainingSeconds = timerSeconds;
    $("customMinutes").value = safeMinutes;
    document.querySelectorAll(".preset-button").forEach((button) => {
      button.classList.toggle("active", Number(button.dataset.minutes) === safeMinutes);
    });
    updateTimerDisplay();
  }

  function playTimerChime() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      [660, 880].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.frequency.value = frequency;
        oscillator.type = "sine";
        gain.gain.setValueAtTime(0.0001, context.currentTime + index * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + index * 0.18 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + index * 0.18 + 0.22);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(context.currentTime + index * 0.18);
        oscillator.stop(context.currentTime + index * 0.18 + 0.24);
      });
      window.setTimeout(() => context.close(), 800);
    } catch (error) {
      console.warn("Timer sound is unavailable in this browser:", error);
    }
  }

  function renderCollection(category) {
    activeCategory = category;
    $("creatureGrid").replaceChildren();
    document.querySelectorAll(".tab-button").forEach((button) => {
      const selected = button.dataset.category === category;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-selected", String(selected));
    });

    (collections[category] || []).forEach(([emoji, name]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "creature-card";
      button.setAttribute("aria-label", `Add ${name} to the classroom`);
      const picture = document.createElement("span");
      picture.textContent = emoji;
      const label = document.createElement("span");
      label.textContent = name;
      button.append(picture, label);
      button.addEventListener("click", () => addFriend(emoji, name));
      $("creatureGrid").append(button);
    });
  }

  function addFriend(emoji, name) {
    const welcome = $("livingArea").querySelector(".welcome-creature");
    if (welcome) welcome.remove();
    const friend = document.createElement("div");
    friend.className = "friend";
    friend.dataset.friendId = String(++friendCount);
    const picture = document.createElement("span");
    picture.className = "friend-emoji";
    picture.textContent = emoji;
    const label = document.createElement("span");
    label.className = "friend-name";
    label.textContent = name;
    friend.append(picture, label);
    $("livingArea").append(friend);
  }

  function clearFriends() {
    $("livingArea").replaceChildren();
    const welcome = document.createElement("div");
    welcome.className = "welcome-creature";
    welcome.setAttribute("aria-hidden", "true");
    const face = document.createElement("span");
    face.className = "creature-face";
    face.textContent = "🐰";
    const caption = document.createElement("span");
    caption.className = "creature-caption";
    caption.textContent = "Hello, class!";
    welcome.append(face, caption);
    $("livingArea").append(welcome);
  }

  function applyClass(className) {
    $("classMessage").textContent = `Welcome to ${className} class!`;
    $("stageClassName").textContent = `Welcome to ${className}`;
    saveState({ selectedClass: className });
  }

  function setupEditor() {
    const editor = $("instructionsEditor");
    if (typeof saved.instructions === "string") editor.innerHTML = saved.instructions;

    let saveTimeout;
    editor.addEventListener("input", () => {
      $("saveStatus").textContent = "Saving…";
      window.clearTimeout(saveTimeout);
      saveTimeout = window.setTimeout(() => saveState({ instructions: editor.innerHTML }), 350);
    });

    $("fontSizeSelect").addEventListener("change", (event) => {
      editor.focus();
      document.execCommand("fontSize", false, "7");
      editor.querySelectorAll('font[size="7"]').forEach((node) => {
        node.removeAttribute("size");
        node.style.fontSize = `${event.target.value}px`;
      });
      editor.dispatchEvent(new Event("input", { bubbles: true }));
    });

    $("boldButton").addEventListener("click", () => {
      editor.focus();
      document.execCommand("bold", false);
      editor.dispatchEvent(new Event("input", { bubbles: true }));
    });

    $("textColorPicker").addEventListener("input", (event) => {
      editor.focus();
      document.execCommand("foreColor", false, event.target.value);
      editor.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  function setupSettings() {
    const dialog = $("settingsDialog");
    $("settingsButton").addEventListener("click", () => {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    });

    $("soundToggle").checked = saved.soundEnabled !== false;
    soundEnabled = $("soundToggle").checked;
    $("soundToggle").addEventListener("change", (event) => {
      soundEnabled = event.target.checked;
      saveState({ soundEnabled });
    });

    $("plantToggle").checked = saved.plantsVisible !== false;
    document.body.classList.toggle("hide-plants", !$("plantToggle").checked);
    $("plantToggle").addEventListener("change", (event) => {
      document.body.classList.toggle("hide-plants", !event.target.checked);
      saveState({ plantsVisible: event.target.checked });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".preset-button").forEach((button) => {
      button.addEventListener("click", () => setTimer(button.dataset.minutes));
    });
    $("startPauseButton").addEventListener("click", startTimer);
    $("resetTimerButton").addEventListener("click", () => setTimer(timerSeconds / 60));
    $("setCustomTimerButton").addEventListener("click", () => setTimer($("customMinutes").value));

    $("classSelect").value = saved.selectedClass || "English";
    $("classSelect").addEventListener("change", (event) => applyClass(event.target.value));
    applyClass($("classSelect").value);

    document.querySelectorAll(".tab-button").forEach((button) => {
      button.addEventListener("click", () => renderCollection(button.dataset.category));
    });
    $("clearFriendsButton").addEventListener("click", clearFriends);

    setupEditor();
    setupSettings();
    renderCollection("pets");
    updateTimerDisplay();
    $("saveStatus").textContent = "Ready";
  });
})();
