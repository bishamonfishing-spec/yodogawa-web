document.addEventListener("DOMContentLoaded", () => {
  const days = ["日", "月", "火", "水", "木", "金", "土"];

  function updateClock() {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = now.getMonth() + 1;
    const dd = now.getDate();
    const day = days[now.getDay()];
    const h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, "0");
    const ampm = h < 12 ? "午前" : "午後";
    const h12 = h % 12 === 0 ? (h === 0 ? 0 : 12) : h % 12;
    const el = document.getElementById("clock");
    if (el) {
      el.textContent = `${yy}年${mm}月${dd}日(${day}) ${ampm}${h12}:${m}`;
    }
    updateShipPosition(now);
  }

  function updateShipPosition(now) {
    const ship = document.getElementById("ship-icon");
    if (!ship) return;
    const mins = now.getHours() * 60 + now.getMinutes();
    const start = 9 * 60 + 30;
    const end = 13 * 60;
    let pct = 0;
    if (mins <= start) pct = 5;
    else if (mins >= end) pct = 95;
    else pct = 5 + ((mins - start) / (end - start)) * 90;
    ship.style.left = `${pct}%`;
  }

  function calcAstroInfo() {
    const now = new Date();
    const getPhaseAngle = (d) => {
      const jd = d.getTime() / 86400000 + 2440587.5;
      const t = (jd - 2451545.0) / 36525.0;
      const l0 = (280.46646 + 36000.76983 * t) % 360;
      const mSun = ((357.52911 + 35999.05029 * t) % 360) * Math.PI / 180;
      const sunLon = (l0 + (1.914602 - 0.004817 * t) * Math.sin(mSun) + 0.019993 * Math.sin(2 * mSun)) % 360;
      const lp = (218.3165 + 481267.8813 * t) % 360;
      const dRad = ((297.8502 + 445267.1115 * t) % 360) * Math.PI / 180;
      const mMoon = ((134.9634 + 477198.8676 * t) % 360) * Math.PI / 180;
      const fRad = ((93.2721 + 483202.0175 * t) % 360) * Math.PI / 180;
      const moonLon = (lp + 6.2886 * Math.sin(mMoon) + 1.2740 * Math.sin(2 * dRad - mMoon) + 0.6583 * Math.sin(2 * dRad) + 0.2136 * Math.sin(2 * mMoon) - 0.1851 * Math.sin(mSun) - 0.1143 * Math.sin(2 * fRad)) % 360;
      return ((moonLon - sunLon) % 360 + 360) % 360;
    };

    const isOshio = (ang) => ang >= 336 || ang < 24 || (ang >= 156 && ang < 204);
    const curAng = getPhaseAngle(now);

    let nextOshioStr = "";
    let nextFullStr = "";
    let nextNewStr = "";

    for (let i = 1; i <= 30; i++) {
      const future = new Date(now.getTime() + i * 86400000);
      const ang = getPhaseAngle(future);
      const md = `${future.getMonth() + 1}/${future.getDate()}(${days[future.getDay()]})`;
      if (!nextOshioStr && !isOshio(curAng) && isOshio(ang)) {
        nextOshioStr = ` (大潮あと${i}日: ${md})`;
      }
      if (!nextFullStr && Math.abs(ang - 180) < 12) {
        nextFullStr = `満月あと${i}日:${future.getMonth() + 1}/${future.getDate()}`;
      }
      if (!nextNewStr && (ang < 12 || ang > 348)) {
        nextNewStr = `新月あと${i}日:${future.getMonth() + 1}/${future.getDate()}`;
      }
    }

    const tideEl = document.getElementById("tide-text");
    const moonEl = document.getElementById("moon-text");
    if (tideEl && tideEl.dataset.baseTide) {
      tideEl.textContent = `潮: ${tideEl.dataset.baseTide}${nextOshioStr}`;
    }
    if (moonEl && moonEl.dataset.baseMoon) {
      const mLabel = moonEl.dataset.baseMoon.split("(")[0];
      const extras = [nextFullStr, nextNewStr].filter(Boolean).join(" / ");
      moonEl.textContent = extras ? `月: ${mLabel} (${extras})` : `月: ${moonEl.dataset.baseMoon}`;
    }
  }

  function weatherEmoji(code) {
    if (code === null || code === undefined) return "--";
    if (code === 0) return "☀ 快晴";
    if (code <= 2) return "🌤 晴れ";
    if (code === 3) return "☁ 曇り";
    if (code <= 48) return "🌫 霧";
    if (code <= 67) return "🌧 雨";
    if (code <= 77) return "❄ 雪";
    if (code <= 82) return "🌦 にわか雨";
    return "⛈ 雷雨";
  }

  function weatherShortIcon(code) {
    if (code === null || code === undefined) return "--";
    if (code === 0) return "☀";
    if (code <= 2) return "🌤";
    if (code === 3) return "☁";
    if (code <= 48) return "🌫";
    if (code <= 67) return "🌧";
    if (code <= 77) return "❄";
    if (code <= 82) return "🌦";
    return "⛈";
  }

  function jmaWeatherCodeToLabel(jmaCode) {
    const c = String(jmaCode || "");
    if (!c) return null;
    if (c.startsWith("100") || c === "130" || c === "131") return "☀ 晴れ";
    if (c.startsWith("101") || c.startsWith("110") || c.startsWith("111")) return "🌤 晴時々曇";
    if (c.startsWith("102") || c.startsWith("103") || c.startsWith("112") || c.startsWith("113")) return "🌦 晴一時雨";
    if (c.startsWith("104") || c.startsWith("115")) return "🌨 晴一時雪";
    if (c.startsWith("200") || c === "209" || c === "231") return "☁ 曇り";
    if (c.startsWith("201") || c.startsWith("210") || c.startsWith("211")) return "⛅ 曇時々晴";
    if (c.startsWith("202") || c.startsWith("203") || c.startsWith("212") || c.startsWith("213") || c.startsWith("214")) return "🌧 曇一時雨";
    if (c.startsWith("204") || c.startsWith("205") || c.startsWith("215") || c.startsWith("216")) return "🌨 曇一時雪";
    if (c.startsWith("300") || c.startsWith("308")) return "🌧 雨";
    if (c.startsWith("301") || c.startsWith("311")) return "🌦 雨時々晴";
    if (c.startsWith("302") || c.startsWith("313")) return "🌧 雨時々曇";
    if (c.startsWith("303") || c.startsWith("304") || c.startsWith("314")) return "🌨 雨か雪";
    if (c.startswith("4")) return "❄ 雪";
    return null;
  }

  function windDirName(deg) {
    if (deg === null || deg === undefined) return "--";
    const dirs = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"];
    return dirs[Math.floor((deg + 22.5) / 45) % 8];
  }

  function windText(deg, spd) {
    if (deg === null || deg === undefined || spd === null || spd === undefined) return "--";
    const arrows = ["↓", "↙", "←", "↖", "↑", "↗", "→", "↘"];
    const idx = Math.floor((deg + 22.5) / 45) % 8;
    return `${windDirName(deg)}${arrows[idx]}${spd.toFixed(1)}m/s`;
  }

  // ===== 淀川河川公園 園内駐車場あり地区 =====
  const PARKING_DISTRICTS = [
    { name: "大山崎", lat: 34.8926, lon: 135.6897, wkOpen: 9, weOpen: 9 },
    { name: "島本", lat: 34.8772, lon: 135.6761, wkOpen: 9, weOpen: 9 },
    { name: "大塚", lat: 34.8550, lon: 135.6578, wkOpen: 7, weOpen: 7 },
    { name: "背割堤", lat: 34.8942, lon: 135.6939, wkOpen: 9, weOpen: 9, yearEndClosed: true },
    { name: "枚方 上流駐車場", lat: 34.8211, lon: 135.6472, wkOpen: null, weOpen: 9 },
    { name: "枚方 下流", lat: 34.8122, lon: 135.6394, wkOpen: 7, weOpen: 7 },
    { name: "三矢", lat: 34.8086, lon: 135.6358, wkOpen: 9, weOpen: 9 },
    { name: "三島江", lat: 34.8228, lon: 135.6344, wkOpen: 9, weOpen: 9 },
    { name: "鳥飼上", lat: 34.7964, lon: 135.6058, wkOpen: 9, weOpen: 9 },
    { name: "太間", lat: 34.7872, lon: 135.6114, wkOpen: 7, weOpen: 7 },
    { name: "鳥飼下", lat: 34.7775, lon: 135.5881, wkOpen: 9, weOpen: 9 },
    { name: "鳥飼西", lat: 34.7647, lon: 135.5739, wkOpen: 9, weOpen: 9 },
    { name: "一津屋野草", lat: 34.7561, lon: 135.5653, wkOpen: 9, weOpen: 9 },
    { name: "仁和寺野草", lat: 34.7717, lon: 135.5889, wkOpen: 9, weOpen: 7 },
    { name: "佐太西", lat: 34.7603, lon: 135.5786, wkOpen: 9, weOpen: 7 },
    { name: "大日", lat: 34.7511, lon: 135.5681, wkOpen: 9, weOpen: 7 },
    { name: "八雲", lat: 34.7458, lon: 135.5614, wkOpen: 9, weOpen: 9 },
    { name: "豊里", lat: 34.7392, lon: 135.5419, wkOpen: 9, weOpen: 9 },
    { name: "西中島", lat: 34.7219, lon: 135.4981, wkOpen: 9, weOpen: 9 },
    { name: "太子橋", lat: 34.7336, lon: 135.5453, wkOpen: 9, weOpen: 9 },
    { name: "赤川", lat: 34.7239, lon: 135.5297, wkOpen: 9, weOpen: 9 }
  ];

  let gpsActive = false;
  let gpsWatchId = null;
  let selectedPark = null;
  let alertedTodayKey = "";

  function calcDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function getCloseHourForDate(now) {
    const md = (now.getMonth() + 1) * 100 + now.getDate();
    if (md >= 517 && md <= 816) return 19;
    return 17;
  }

  function playAlertBeep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.25, 0.5].forEach(delay => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.25, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.
