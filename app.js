// === ユーティリティ ===
const pad2 = (n) => String(n).padStart(2, "0");
const DOW = ["日", "月", "火", "水", "木", "金", "土"];
let cachedHistory = {};

function updateClockAndShip() {
  const clockEl = document.getElementById("clock");
  const shipEl = document.getElementById("ship-icon");
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const dow = DOW[now.getDay()];
  const hh = now.getHours();
  const ampm = hh < 12 ? "午前" : "午後";
  const mm = pad2(now.getMinutes());
  if (clockEl) {
    clockEl.textContent = `${yy}年${m}月${d}日(${dow}) ${ampm}${pad2(hh)}:${mm}`;
  }

  const mins = hh * 60 + now.getMinutes();
  let shipPos = 0;
  if (mins <= 9 * 60 + 30) {
    shipPos = 0;
  } else if (mins < 10 * 60 + 30) {
    shipPos = Math.min(3, Math.max(0, Math.floor(((mins - 570) * 3.0) / 60.0)));
  } else if (mins < 13 * 60) {
    shipPos = Math.min(6, Math.max(3, 3 + Math.floor(((mins - 630) * 3.0) / 150.0)));
  } else {
    shipPos = 6;
  }
  if (shipEl) {
    shipEl.style.left = `${(shipPos / 6) * 100}%`;
  }
}

async function fetchDirect(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.text();
}

function getWeatherEmoji(code) {
  if (code === 0) return "☀";
  if (code <= 2) return "🌤";
  if (code === 3) return "☁";
  if (code <= 48) return "🌫";
  if (code <= 67) return "🌧";
  if (code <= 77) return "❄";
  if (code <= 82) return "🌦";
  return "⛈";
}

function getWindDirArrow(deg) {
  const dirs = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"];
  const arrows = ["↓", "↙", "←", "↖", "↑", "↗", "→", "↘"];
  const idx = Math.floor((deg + 22.5) / 45.0) % 8;
  return `${dirs[idx]}${arrows[idx]}`;
}

const normDeg = (deg) => ((deg % 360) + 360) % 360;
const toRad = (deg) => (deg * Math.PI) / 180;

function calcElongationDeg(dateObj) {
  const jd = dateObj.getTime() / 86400000.0 + 2440587.5;
  const t = (jd - 2451545.0) / 36525.0;
  const l0 = normDeg(280.46646 + 36000.76983 * t);
  const mSun = toRad(normDeg(357.52911 + 35999.05029 * t));
  const sunLon = normDeg(
    l0 + (1.914602 - 0.004817 * t) * Math.sin(mSun) +
    0.019993 * Math.sin(2 * mSun) + 0.000289 * Math.sin(3 * mSun)
  );
  const lPrime = normDeg(218.3165 + 481267.8813 * t);
  const d = toRad(normDeg(297.8502 + 445267.1115 * t));
  const mMoon = toRad(normDeg(134.9634 + 477198.8676 * t));
  const f = toRad(normDeg(93.2721 + 483202.0175 * t));
  const moonLon = normDeg(
    lPrime + 6.2886 * Math.sin(mMoon) + 1.2740 * Math.sin(2 * d - mMoon) +
    0.6583 * Math.sin(2 * d) + 0.2136 * Math.sin(2 * mMoon) -
    0.1851 * Math.sin(mSun) - 0.1143 * Math.sin(2 * f)
  );
  return normDeg(moonLon - sunLon);
}

function tideNameByElongation(deg) {
  const angle = normDeg(deg);
  if (angle >= 336 || angle < 24 || (angle >= 156 && angle < 204)) return "大潮";
  if ((angle >= 24 && angle < 72) || (angle >= 132 && angle < 156) || (angle >= 204 && angle < 252) || (angle >= 312 && angle < 336)) return "中潮";
  if ((angle >= 72 && angle < 108) || (angle >= 252 && angle < 288)) return "小潮";
  if ((angle >= 108 && angle < 120) || (angle >= 288 && angle < 300)) return "長潮";
  return "若潮";
}

function calcTideText() {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const todayTide = tideNameByElongation(calcElongationDeg(today));
  for (let i = 1; i <= 20; i++) {
    const d = new Date(today.getTime() + i * 86400000);
    if (tideNameByElongation(calcElongationDeg(d)) === "大潮") {
      return `潮: ${todayTide} (大潮あと${i}日: ${d.getMonth() + 1}/${d.getDate()}(${DOW[d.getDay()]}))`;
    }
  }
  return `潮: ${todayTide}`;
}

function calcMoonPhaseJDE(k) {
  const t = k / 1236.85;
  const t2 = t * t, t3 = t2 * t, t4 = t3 * t;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * t2 - 0.000000150 * t3 + 0.00000000073 * t4;
  const m = toRad(2.5534 + 29.10535670 * k - 0.0000014 * t2 - 0.00000011 * t3);
  const mPrime = toRad(201.5643 + 385.81693528 * k + 0.0107582 * t2 + 0.00001238 * t3 - 0.000000058 * t4);
  const f = toRad(1
