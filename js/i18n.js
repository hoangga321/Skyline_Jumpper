// i18n.js - Đa ngôn ngữ cho Skyline Jumper (token, không còn shop skin)

(function () {
  const dict = {
    en: {
      "panel.left.title": "Game Info",
      "panel.right.title": "Controls & Tokens",

      "panel.language.title": "Language",
      "panel.howTo.title": "How to Play",
      "panel.howTo.text":
        "Move with A/D or ←/→, jump with W/↑/Space (double jump). " +
        "Avoid enemies and do not fall off the screen. " +
        "Pick up tokens for effects: 👻 Ghost = short invincibility, " +
        "❤️ Heal = +1 life (max 5), ⚡ Boost = faster run for a few seconds, " +
        "🎈 Balloon = saves you once when you fall off the clouds.",

      "panel.settings.title": "Settings",
      "panel.settings.pause": "Pause",
      "panel.settings.resume": "Resume",
      "panel.settings.musicVolume": "Music volume",
      "panel.settings.sfxVolume": "SFX volume",

      "panel.tokens.title": "Token Effects",
      "panel.tokens.text":
        "Tokens give temporary buffs: 👻 Ghost makes you invincible, " +
        "❤️ Heal restores a life, ⚡ Boost increases your run speed, " +
        "🎈 Balloon pulls you back to a safe platform instead of dying once.",

      // Challenge text
      "challenge.survive30": "Survive > 30 seconds",
      "challenge.tokens10": "Pick up 10 tokens",
      "challenge.jumps20": "Jump 20 times",

      // HUD / canvas
      "canvas.start.title": "Skyline Jumper",
      "canvas.start.pressSpace": "Press SPACE to Start",
      "canvas.start.controls":
        "Move: A/D or ←/→,  Jump: W / ↑ / SPACE (Double Jump)",

      "canvas.hud.time": "Time",
      "canvas.hud.coins": "Tokens",
      "canvas.hud.score": "Score",
      "canvas.hud.jumps": "Jumps",
      "canvas.hud.lives": "Lives",
      "canvas.hud.balloon": "Balloon",
      "canvas.hud.invincible": "Invincible!",

      "canvas.record.bestTime": "Best Time",
      "canvas.record.bestScore": "Best Score",
      "canvas.record.newRecord": "NEW RECORD!",

      "canvas.gameOver.title": "GAME OVER",
      "canvas.gameOver.pressSpace": "Press SPACE to Restart",
    },

    vi: {
      "panel.left.title": "Thông tin game",
      "panel.right.title": "Điều khiển & Token",

      "panel.language.title": "Ngôn ngữ",
      "panel.howTo.title": "Cách chơi",
      "panel.howTo.text":
        "Di chuyển bằng A/D hoặc ←/→, nhảy bằng W/↑/Space (double jump). " +
        "Né quái vật và đừng rơi khỏi màn hình. " +
        "Nhặt token để nhận hiệu ứng: 👻 Ghost = bất tử tạm thời, " +
        "❤️ Heal = +1 mạng (tối đa 5), ⚡ Boost = chạy nhanh hơn trong vài giây, " +
        "🎈 Balloon = cứu bạn 1 lần khi rơi khỏi mây.",

      "panel.settings.title": "Cài đặt",
      "panel.settings.pause": "Tạm dừng",
      "panel.settings.resume": "Tiếp tục",
      "panel.settings.musicVolume": "Âm lượng nhạc nền",
      "panel.settings.sfxVolume": "Âm lượng hiệu ứng",

      "panel.tokens.title": "Hiệu ứng Token",
      "panel.tokens.text":
        "Token cho buff tạm thời: 👻 Ghost giúp bất tử một lúc, " +
        "❤️ Heal hồi 1 mạng, ⚡ Boost tăng tốc độ chạy, " +
        "🎈 Balloon kéo bạn trở lại một platform an toàn thay vì chết (1 lần mỗi quả).",

      "challenge.survive30": "Sống > 30 giây",
      "challenge.tokens10": "Nhặt 10 token",
      "challenge.jumps20": "Nhảy 20 lần",

      "canvas.start.title": "Skyline Jumper",
      "canvas.start.pressSpace": "Nhấn SPACE để bắt đầu",
      "canvas.start.controls":
        "Di chuyển: A/D hoặc ←/→,  Nhảy: W / ↑ / SPACE (Double Jump)",

      "canvas.hud.time": "Thời gian",
      "canvas.hud.coins": "Token",
      "canvas.hud.score": "Điểm",
      "canvas.hud.jumps": "Số lần nhảy",
      "canvas.hud.lives": "Mạng",
      "canvas.hud.balloon": "Khí cầu",
      "canvas.hud.invincible": "Bất tử!",

      "canvas.record.bestTime": "Kỷ lục thời gian",
      "canvas.record.bestScore": "Kỷ lục điểm",
      "canvas.record.newRecord": "KỶ LỤC MỚI!",

      "canvas.gameOver.title": "HẾT GAME",
      "canvas.gameOver.pressSpace": "Nhấn SPACE để chơi lại",
    },

    ko: {
      "panel.left.title": "게임 정보",
      "panel.right.title": "조작 & 토큰",

      "panel.language.title": "언어",
      "panel.howTo.title": "플레이 방법",
      "panel.howTo.text":
        "A/D 또는 ←/→ 로 이동하고, W/↑/Space 로 점프합니다(더블 점프 가능). " +
        "적을 피하고 화면 밖으로 떨어지지 마세요. " +
        "토큰을 먹으면 효과가 생깁니다: 👻 Ghost = 잠시 무적, " +
        "❤️ Heal = 목숨 +1(최대 5), ⚡ Boost = 몇 초 동안 이동 속도 증가, " +
        "🎈 Balloon = 구름 아래로 떨어질 때 한 번 구해 줍니다.",

      "panel.settings.title": "설정",
      "panel.settings.pause": "일시 정지",
      "panel.settings.resume": "계속",
      "panel.settings.musicVolume": "배경 음악 음량",
      "panel.settings.sfxVolume": "효과음 음량",

      "panel.tokens.title": "토큰 효과",
      "panel.tokens.text":
        "토큰은 일시적인 버프를 줍니다: 👻 Ghost = 무적, " +
        "❤️ Heal = 목숨 회복, ⚡ Boost = 이동 속도 증가, " +
        "🎈 Balloon = 떨어질 때 한 번 안전한 발판으로 끌어올려 줍니다.",

      "challenge.survive30": "30초 이상 생존",
      "challenge.tokens10": "토큰 10개 획득",
      "challenge.jumps20": "20회 점프",

      "canvas.start.title": "Skyline Jumper",
      "canvas.start.pressSpace": "SPACE 키를 눌러 시작",
      "canvas.start.controls":
        "이동: A/D 또는 ←/→,  점프: W / ↑ / SPACE (더블 점프)",

      "canvas.hud.time": "시간",
      "canvas.hud.coins": "토큰",
      "canvas.hud.score": "점수",
      "canvas.hud.jumps": "점프 수",
      "canvas.hud.lives": "목숨",
      "canvas.hud.balloon": "풍선",
      "canvas.hud.invincible": "무적!",

      "canvas.record.bestTime": "최고 생존 시간",
      "canvas.record.bestScore": "최고 점수",
      "canvas.record.newRecord": "신기록!",

      "canvas.gameOver.title": "게임 오버",
      "canvas.gameOver.pressSpace": "SPACE 키로 재시작",
    },
  };

  let currentLang = "en";

  function t(key) {
    const langTable = dict[currentLang] || dict.en;
    if (langTable[key]) return langTable[key];
    if (dict.en[key]) return dict.en[key];
    return key;
  }

  function setLang(lang) {
    if (!dict[lang]) lang = "en";
    currentLang = lang;
    document.documentElement.setAttribute("lang", lang);
    updateDomTexts();
  }

  function getLang() {
    return currentLang;
  }

  function updateDomTexts() {
    const all = document.querySelectorAll("[data-i18n]");
    all.forEach((el) => {
      const key = el.getAttribute("data-i18n");
      el.textContent = t(key);
    });
  }

  window.i18n = { t, setLang, getLang, updateDomTexts };

  document.addEventListener("DOMContentLoaded", () => {
    setLang(currentLang);
  });
})();
