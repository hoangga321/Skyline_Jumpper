// panel.js - xử lý panel 2 bên: đổi ngôn ngữ, pause, volume + lock focus về canvas

(function () {
  // ===== Helper: focus về canvas =====
  function forceCanvasFocus() {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) return;

    if (!canvas.hasAttribute("tabindex")) {
      canvas.setAttribute("tabindex", "0");
    }
    canvas.focus();
  }

  // ===== Language buttons =====
  function initLanguageButtons() {
    const buttons = document.querySelectorAll(".langButton");
    if (!buttons.length) return;

    function updateActive() {
      const lang = window.i18n ? window.i18n.getLang() : "en";
      buttons.forEach((btn) => {
        if (btn.dataset.lang === lang) btn.classList.add("active");
        else btn.classList.remove("active");
      });
    }

    buttons.forEach((btn) => {
      // không cho tab vào nút ngôn ngữ
      btn.setAttribute("tabindex", "-1");

      btn.addEventListener("click", () => {
        const lang = btn.dataset.lang;
        if (window.i18n && typeof window.i18n.setLang === "function") {
          window.i18n.setLang(lang);
        }
        updateActive();

        // âm thanh click UI nếu có
        if (window.gameAPI && window.gameAPI.playMenuClick) {
          window.gameAPI.playMenuClick();
        }

        // bỏ focus khỏi nút, trả focus về canvas
        btn.blur();
        forceCanvasFocus();
      });
    });

    updateActive();
  }

  // ===== Pause button =====
  function initPauseButton() {
    const btn = document.getElementById("pauseButton");
    if (!btn || !window.gameAPI) return;

    // không cho tab vào nút pause
    btn.setAttribute("tabindex", "-1");

    function t(key, fallback) {
      if (window.i18n && typeof window.i18n.t === "function") {
        return window.i18n.t(key);
      }
      return fallback || key;
    }

    function refreshLabel() {
      if (!window.gameAPI || !window.gameAPI.isPaused) return;
      const paused = window.gameAPI.isPaused();
      const key = paused ? "panel.settings.resume" : "panel.settings.pause";
      btn.textContent = paused ? t(key) : t(key);
    }

    btn.addEventListener("click", () => {
      if (!window.gameAPI || !window.gameAPI.togglePause) return;

      window.gameAPI.togglePause();
      refreshLabel();

      if (window.gameAPI.playMenuClick) {
        window.gameAPI.playMenuClick();
      }

      // bỏ focus khỏi button, focus lại canvas
      btn.blur();
      forceCanvasFocus();
    });

    // label ban đầu
    refreshLabel();
  }

  // ===== Volume sliders =====
  function initAudioSliders() {
    if (!window.gameAPI) return;

    const musicSlider = document.getElementById("musicVolume");
    const sfxSlider = document.getElementById("sfxVolume");
    if (!musicSlider || !sfxSlider) return;

    // không cho tab vào slider
    musicSlider.setAttribute("tabindex", "-1");
    sfxSlider.setAttribute("tabindex", "-1");

    const musicVol = window.gameAPI.getMusicVolume
      ? window.gameAPI.getMusicVolume()
      : 0.6;
    const sfxVol = window.gameAPI.getSfxVolume
      ? window.gameAPI.getSfxVolume()
      : 0.8;

    musicSlider.value = Math.round(musicVol * 100);
    sfxSlider.value = Math.round(sfxVol * 100);

    musicSlider.addEventListener("input", () => {
      const v = Number(musicSlider.value) / 100;
      if (window.gameAPI.setMusicVolume) {
        window.gameAPI.setMusicVolume(Math.min(1, Math.max(0, v)));
      }
    });

    sfxSlider.addEventListener("input", () => {
      const v = Number(sfxSlider.value) / 100;
      if (window.gameAPI.setSfxVolume) {
        window.gameAPI.setSfxVolume(Math.min(1, Math.max(0, v)));
      }
      if (window.gameAPI.playMenuClick) {
        window.gameAPI.playMenuClick();
      }
    });

    // khi thả chuột (change) -> blur slider + focus canvas
    musicSlider.addEventListener("change", () => {
      musicSlider.blur();
      forceCanvasFocus();
    });

    sfxSlider.addEventListener("change", () => {
      sfxSlider.blur();
      forceCanvasFocus();
    });
  }

  // ===== Khóa focus chung (phòng trường hợp còn control khác) =====
  function initFocusLock() {
    const canvas = document.getElementById("gameCanvas");
    if (canvas) {
      if (!canvas.hasAttribute("tabindex")) {
        canvas.setAttribute("tabindex", "0");
      }
      canvas.addEventListener("click", () => {
        forceCanvasFocus();
      });
    }

    // nếu sau này có thêm button/range khác, click xong cũng trả focus về canvas
    const controls = document.querySelectorAll("button, input[type='range']");
    controls.forEach((el) => {
      el.addEventListener("click", () => {
        el.blur();
        forceCanvasFocus();
      });
    });

    // lần đầu load xong -> focus luôn canvas
    forceCanvasFocus();
  }

  // ===== DOM Ready =====
  document.addEventListener("DOMContentLoaded", () => {
    initLanguageButtons();
    initPauseButton();
    initAudioSliders();
    initFocusLock();
  });
})();
