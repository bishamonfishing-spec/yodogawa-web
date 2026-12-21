// === ユーティリティ ===
const pad2 = (n) => String(n).padStart(2, "0");
const DOW = ["日", "月", "火", "水", "木", "金", "土"];
const DOW_FULL = ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"];
let cachedHistory = {};

function updateClockAndShip() {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const dow = DOW[now.getDay()];
  const hh = now.getHours();
  const ampm = hh < 12 ? "午前" : "午後";
  const mm = pad2(now.getMinutes());
  document.getElementById("clock").textContent = `${yy}年${m}月${d}日(${dow}) ${ampm}${pad2(hh)}:${mm}`;

  // 浚渫船の位置（0〜6: 9:30=0, 10:30=3, 13:00=6）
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
  document.getElementById("ship-icon").style.left = `${(shipPos / 6) * 100}%`;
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

// === 潮汐・月齢 ===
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
  const f = toRad(160.7108 + 390.67050284 * k - 0.0016118 * t2 - 0.00000227 * t3 + 0.000000011 * t4);
  const e = 1.0 - 0.002516 * t - 0.000074 * t2;
  const isNew = (k - Math.floor(k)) < 0.25;
  const corr = isNew
    ? -0.40720 * Math.sin(mPrime) + 0.17241 * e * Math.sin(m) + 0.01608 * Math.sin(2 * mPrime) +
      0.01039 * Math.sin(2 * f) + 0.00739 * e * Math.sin(mPrime - m) - 0.00514 * e * Math.sin(mPrime + m) +
      0.00208 * e * e * Math.sin(2 * m) - 0.00111 * Math.sin(mPrime - 2 * f) - 0.00057 * Math.sin(mPrime + 2 * f) +
      0.00056 * e * Math.sin(2 * mPrime + m) - 0.00042 * Math.sin(3 * mPrime) + 0.00042 * e * Math.sin(m + 2 * f) +
      0.00038 * e * Math.sin(m - 2 * f) - 0.00024 * e * Math.sin(2 * mPrime - m)
    : -0.40614 * Math.sin(mPrime) + 0.17302 * e * Math.sin(m) + 0.01614 * Math.sin(2 * mPrime) +
      0.01043 * Math.sin(2 * f) + 0.00734 * e * Math.sin(mPrime - m) - 0.00515 * e * Math.sin(mPrime + m) +
      0.00209 * e * e * Math.sin(2 * m) - 0.00111 * Math.sin(mPrime - 2 * f) - 0.00057 * Math.sin(mPrime + 2 * f) +
      0.00056 * e * Math.sin(2 * mPrime + m) - 0.00042 * Math.sin(3 * mPrime) + 0.00042 * e * Math.sin(m + 2 * f) +
      0.00038 * e * Math.sin(m - 2 * f) - 0.00024 * e * Math.sin(2 * mPrime - m);
  return jde + corr - 69.0 / 86400.0;
}

function calcMoonText() {
  const nowMs = Date.now();
  const nowJd = nowMs / 86400000.0 + 2440587.5;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startOfYear = new Date(today.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((today - startOfYear) / 86400000) + 1;
  const kApprox = Math.floor((today.getFullYear() + (dayOfYear - 0.5) / 365.25 - 2000.0) * 12.3685);

  let prevNewJde = 0, nextNewDate = today, nextFullDate = today;
  let foundNew = false, foundFull = false;
  for (let offset = -2; offset <= 3; offset++) {
    const kNew = kApprox + offset;
    const jdeNew = calcMoonPhaseJDE(kNew);
    if (jdeNew <= nowJd) prevNewJde = jdeNew;
    else if (!foundNew) {
      nextNewDate = new Date((jdeNew - 2440587.5) * 86400000.0);
      nextNewDate.setHours(0, 0, 0, 0);
      foundNew = true;
    }
    const jdeFull = calcMoonPhaseJDE(kNew + 0.5);
    if (jdeFull > nowJd && !foundFull) {
      nextFullDate = new Date((jdeFull - 2440587.5) * 86400000.0);
      nextFullDate.setHours(0, 0, 0, 0);
      foundFull = true;
    }
  }
  const age = Math.max(0, nowJd - prevNewJde);
  const daysToFull = Math.round((nextFullDate - today) / 86400000);
  const daysToNew = Math.round((nextNewDate - today) / 86400000);
  const name = (age < 3.7 || age >= 25.8) ? "新月" : age < 11.1 ? "上弦" : age < 18.5 ? "満月" : "下弦";
  return `月: ${name} (満月あと${daysToFull}日:${nextFullDate.getMonth() + 1}/${nextFullDate.getDate()} / 新月あと${daysToNew}日:${nextNewDate.getMonth() + 1}/${nextNewDate.getDate()})`;
}

// === データ取得 ===
function buildImpactText(statusText) {
  if (/台風|線状降水帯|暴風/.test(statusText)) {
    return "・短時間で強風・大雨・急激な気圧低下が起きやすく、増水・激濁り・安全上のリスクが高い状況です。\n・ダム放流量や水位の急変に注意し、無理な釣行は避けてください。";
  }
  if (/冬型|寒波|強い寒気/.test(statusText)) {
    return "・北西寄りの冷たい風が吹きやすく、放射冷却や寒気の影響で気温・水温が下がりやすい気圧配置です。\n・風が当たる岸は荒れやすいため、風裏や水温が安定しやすい深いレンジ・流れの緩む場所の確認が目安になります。";
  }
  if (/南岸低気圧|梅雨前線|秋雨前線|前線/.test(statusText)) {
    return "・雲が増えて雨が降りやすく、気圧が低下傾向になりやすい状況です。\n・前線の通過前後で風向きや気温が急変することがあり、降雨後は濁りや流れの変化が出やすくなります。";
  }
  if (/高気圧/.test(statusText)) {
    return "・天気と気圧が安定しやすく、風も穏やかになりやすい状況です。\n・晴天が続いて朝晩が冷え込む時期は、放射冷却による表層水温の低下に注意が必要です。";
  }
  if (/大気の状態が不安定|雷|夕立|ゲリラ豪雨/.test(statusText)) {
    return "・急な雨雲の発達による突風・雷・短時間の強い雨に注意が必要です。\n・空が暗くなったり冷たい風が吹いたりしたら、すぐに安全を確保してください。";
  }
  return "・現時点では大きな警戒キーワードは出ていません。\n・ただし局地的な風向きの変化や、直近3〜6時間の気圧差（hPa）には引き続き注目してください。";
}

async function fetchJmaStatus() {
  const red = ["線状降水帯", "台風", "爆弾低気圧", "急速に発達する低気圧", "暴風", "竜巻", "大気の状態が不安定", "大気が非常に不安定", "雷雲", "雷を伴", "記録的短時間大雨", "非常に激しい雨", "猛烈な雨"];
  const orange = ["寒波", "強い寒気", "冬型の気圧配置", "南岸低気圧", "メイストーム", "春一番", "木枯らし", "梅雨前線", "秋雨前線", "夕立", "ゲリラ豪雨", "大雨", "大雪", "突風"];
  const yellow = ["放射冷却", "寒の戻り", "低気圧が接近", "低気圧の接近", "気圧の谷", "寒冷前線", "温暖前線", "停滞前線", "前線", "熱帯低気圧", "台風一過", "猛暑日", "酷暑", "強風", "黄砂", "フェーン現象", "移動性高気圧", "積雪"];

  let typhoonFound = null;
  try {
    const arr = JSON.parse(await fetchDirect("https://www.jma.go.jp/bosai/typhoon/data/targetTc.json"));
    if (arr.length > 0) typhoonFound = arr[0].name ? `台風(${arr[0].name})` : `台風${arr[0].typhoonNumber || ""}号発生`;
  } catch (_) {}

  let overview = "";
  try {
    const obj = JSON.parse(await fetchDirect("https://www.jma.go.jp/bosai/forecast/data/overview_forecast/270000.json"));
    overview = (obj.text || "").trim();
  } catch (_) {}

  let statusText = "平常", color = "#ffffff";
  if (typhoonFound) { statusText = `🌀 ${typhoonFound}`; color = "#FF5555"; }
  else if (overview) {
    const r = red.filter((k) => overview.includes(k));
    const o = orange.filter((k) => overview.includes(k));
    const y = yellow.filter((k) => overview.includes(k));
    if (r.length) { statusText = `⚠ ${r.slice(0, 2).join("・")}`; color = "#FF5555"; }
    else if (o.length) { statusText = `▲ ${o.slice(0, 2).join("・")}`; color = "#FFAA44"; }
    else if (y.length) { statusText = `● ${y.slice(0, 2).join("・")}`; color = "#FFEE66"; }
    else if (overview.includes("高気圧に覆われ")) statusText = "高気圧（安定）";
  }

  const badge = document.getElementById("weather-status");
  badge.textContent = statusText;
  badge.style.color = color;
  document.getElementById("weather-impact").textContent = buildImpactText(statusText);
  document.getElementById("weather-reason").textContent = overview || "気象庁の天気概況を取得できませんでした。";
}

async function fetchOpenMeteo() {
  const url = "https://api.open-meteo.com/v1/forecast?latitude=34.6937&longitude=135.5023&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_direction_10m,wind_speed_10m,pressure_msl&wind_speed_unit=ms&timezone=Asia%2FTokyo&past_days=2&forecast_days=7";
  try {
    const data = JSON.parse(await fetchDirect(url));
    const h = data.hourly;
    const now = new Date();
    const curKey = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}T${pad2(now.getHours())}:00`;
    let nowIdx = h.time.indexOf(curKey);
    if (nowIdx < 0) nowIdx = 0;

    if (h.pressure_msl[nowIdx] != null) {
      const pNow = h.pressure_msl[nowIdx];
      const diff3 = (nowIdx >= 3 && h.pressure_msl[nowIdx - 3] != null) ? (pNow - h.pressure_msl[nowIdx - 3]) : null;
      let diffStr = "--";
      if (diff3 != null) {
        const arrow = diff3 <= -2 ? "↘" : diff3 >= 2 ? "↗" : diff3 < -0.5 ? "↓" : diff3 > 0.5 ? "↑" : "→";
        diffStr = `${arrow}${diff3 > 0 ? "+" : ""}${diff3.toFixed(1)}`;
      }
      document.getElementById("pressure-text").textContent = `気圧: ${pNow.toFixed(0)}hPa (${diffStr})`;

      const lines = [];
      let minFutureP = pNow, minFutureDate = "", minFutureDays = 0;
      let nextRainDesc = "", maxDropTempDesc = "", prevMaxTemp = null;
      const baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      for (let dOff = 0; dOff <= 6; dOff++) {
        const td = new Date(baseDate.getTime() + dOff * 86400000);
        const prefix = `${td.getFullYear()}-${pad2(td.getMonth() + 1)}-${pad2(td.getDate())}`;
        let rainSum = 0, maxPop = 0, minP = 9999, maxTemp = -999, found = false;

        for (let i = 0; i < h.time.length; i++) {
          if (h.time[i].startsWith(prefix)) {
            found = true;
            rainSum += h.precipitation[i] || 0;
            if ((h.precipitation_probability[i] || 0) > maxPop) maxPop = h.precipitation_probability[i];
            if (h.pressure_msl[i] != null && h.pressure_msl[i] < minP) minP = h.pressure_msl[i];
            if (h.temperature_2m[i] != null && h.temperature_2m[i] > maxTemp) maxTemp = h.temperature_2m[i];
          }
        }
        if (!found) continue;
        const dLabel = dOff === 0 ? "今日" : dOff === 1 ? "明日" : `${dOff}日後`;
        const dateStr = `${td.getMonth() + 1}/${td.getDate()}(${DOW[td.getDay()]})`;

        if (dOff >= 1 && minP < minFutureP) {
          minFutureP = minP; minFutureDate = `${dLabel}(${dateStr})`; minFutureDays = dOff;
        }
        if (!nextRainDesc && dOff >= 1 && (maxPop >= 50 || rainSum >= 2.0)) {
          nextRainDesc = `・雨の可能性：${dLabel} ${dateStr}（降水確率最大${maxPop}% / 合計${rainSum.toFixed(1)}mm）`;
        }
        if (!maxDropTempDesc && prevMaxTemp != null && maxTemp - prevMaxTemp <= -4.0) {
          maxDropTempDesc = `・冷え込み注意：${dLabel} ${dateStr}（前日比 ${(maxTemp - prevMaxTemp).toFixed(1)}℃）`;
        }
        if (maxTemp > -900) prevMaxTemp = maxTemp;
      }

      if (minFutureDays >= 1 && pNow - minFutureP >= 4.0) {
        lines.push(`・気圧低下の目安：${minFutureDate} に最低 ${minFutureP.toFixed(0)}hPa 付近（現在比 ${(minFutureP - pNow).toFixed(0)}hPa）`);
      } else {
        lines.push("・気圧の目安：向こう1週間は大きな気圧低下（-4hPa以上）は見当たりません。");
      }
      if (nextRainDesc) lines.push(nextRainDesc);
      if (maxDropTempDesc) lines.push(maxDropTempDesc);
      document.getElementById("weather-forecast").textContent = lines.join("\n");
    }

    const startIdx = Math.max(0, nowIdx - 48);
    const endIdx = Math.min(h.time.length - 1, nowIdx + 48);
    const tbody = document.getElementById("weather-tbody");
    tbody.innerHTML = "";
    let nowRowEl = null;

    for (let i = startIdx; i <= endIdx; i++) {
      const raw = h.time[i];
      const dt = new Date(`${raw.slice(0, 10)}T00:00:00`);
      const label = `${dt.getMonth() + 1}/${dt.getDate()} ${DOW[dt.getDay()]} ${raw.slice(11, 13)}時`;
      const tr = document.createElement("tr");
      if (i === nowIdx) { tr.className = "is-now"; nowRowEl = tr; }
      tr.innerHTML = `
        <td>${label}</td>
        <td>${getWeatherEmoji(h.weather_code[i])}</td>
        <td>${(h.temperature_2m[i] ?? 0).toFixed(1)}℃</td>
        <td>${h.precipitation_probability[i] ?? 0}%</td>
        <td>${(h.precipitation[i] ?? 0).toFixed(1)}mm</td>
        <td>${getWindDirArrow(h.wind_direction_10m[i] ?? 0)}${(h.wind_speed_10m[i] ?? 0).toFixed(1)}m/s</td>
      `;
      tbody.appendChild(tr);
    }
    if (nowRowEl) setTimeout(() => nowRowEl.scrollIntoView({ block: "center" }), 100);
  } catch (_) {
    document.getElementById("weather-forecast").textContent = "天気データの取得に失敗しました。";
  }
}

async function fetchHydroData() {
  try {
    const data = JSON.parse(await fetchDirect(`./data.json?t=${Date.now()}`));
    document.getElementById("setagawa-flow").textContent = data.setagawaFlow || "--.--";
    document.getElementById("amagase-flow").textContent = data.amagaseFlow || "--.--";
    document.getElementById("hirakata-level").textContent = data.hirakataLevel || "--.--";
    document.getElementById("hirakata-temp").textContent = (data.hirakataWaterTemp || "--°C").replace(/\s+/g, "");
    document.getElementById("hirakata-turb").textContent = data.hirakataTurbidity || "--度";
    document.getElementById("hirakata-do").textContent = data.hirakataDO || "--mg/L";
    document.getElementById("hirakata-updated").textContent = data.hirakataUpdatedAt || data.updatedAt || "--/-- --:--";
    updateLevelArrow();
  } catch (_) {}
}

// 履歴から直前の枚方水位と比べて ↑ ↓ → を表示する
function updateLevelArrow() {
  const curVal = parseFloat(document.getElementById("hirakata-level").textContent);
  const arrowEl = document.getElementById("level-arrow");
  if (isNaN(curVal)) {
    arrowEl.textContent = "";
    return;
  }

  const dates = Object.keys(cachedHistory).sort().reverse();
  const recentLevels = [];
  for (const d of dates) {
    const hours = Object.keys(cachedHistory[d] || {}).sort().reverse();
    for (const h of hours) {
      const v = parseFloat(cachedHistory[d][h].hirakataLevel);
      if (!isNaN(v)) recentLevels.push(v);
      if (recentLevels.length >= 2) break;
    }
    if (recentLevels.length >= 2) break;
  }

  const prevVal = recentLevels.find((v) => v !== curVal);
  if (prevVal === undefined) {
    arrowEl.textContent = "→";
  } else if (curVal > prevVal) {
    arrowEl.textContent = "↑";
    arrowEl.style.color = "#ff7777";
  } else if (curVal < prevVal) {
    arrowEl.textContent = "↓";
    arrowEl.style.color = "#5ce1e6";
  } else {
    arrowEl.textContent = "→";
    arrowEl.style.color = "#66ffcc";
  }
}

// === GitHub自動保存の過去データ履歴 ===
function formatDateLabel(dateKey) {
  const d = new Date(`${dateKey}T00:00:00`);
  const yy = String(d.getFullYear()).slice(-2);
  const mm = pad2(d.getMonth() + 1);
  const dd = pad2(d.getDate());
  return `${yy}.${mm}.${dd}(${DOW_FULL[d.getDay()]})`;
}

async function fetchHistory() {
  const container = document.getElementById("history-container");
  try {
    cachedHistory = JSON.parse(await fetchDirect(`./history.json?t=${Date.now()}`));
    updateLevelArrow();
    const dates = Object.keys(cachedHistory).sort().reverse();
    if (!dates.length) {
      container.innerHTML = '<div class="w-hira-sub">まだ履歴データがありません（15分おきに自動蓄積されます）</div>';
      return;
    }

    container.innerHTML = "";
    dates.forEach((dateKey, idx) => {
      const hoursMap = cachedHistory[dateKey] || {};
      const hours = Object.keys(hoursMap).sort();
      const details = document.createElement("details");
      details.className = "history-day";
      if (idx === 0) details.open = true;

      const rowsHtml = hours.map((hKey) => {
        const hh = parseInt(hKey.split(":")[0], 10);
        const label = `${hh < 12 ? "AM" : "PM"}${pad2(hh)}:00`;
        const row = hoursMap[hKey];
        return `
          <tr>
            <td>${label}</td>
            <td>${row.setagawaFlow || "--"}</td>
            <td>${row.amagaseFlow || "--"}</td>
            <td>${row.hirakataLevel || "--"}</td>
            <td>${(row.hirakataWaterTemp || "--").replace(/\s+/g, "")}</td>
            <td>${row.hirakataTurbidity || "--"}</td>
            <td>${row.hirakataDO || "--"}</td>
          </tr>
        `;
      }).join("");

      details.innerHTML = `
        <summary>
          <span>${formatDateLabel(dateKey)}</span>
          <span class="w-hira-sub">${hours.length}件</span>
        </summary>
        <div class="w-table-wrap" style="max-height:220px;">
          <table class="w-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>瀬田川</th>
                <th>天ケ瀬</th>
                <th>水位</th>
                <th>水温</th>
                <th>濁度</th>
                <th>DO</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      `;
      container.appendChild(details);
    });
  } catch (_) {
    container.innerHTML = '<div class="w-hira-sub">履歴を読み込めませんでした</div>';
  }
}

// === CSV出力 ===
function exportHistoryCsv() {
  const dates = Object.keys(cachedHistory).sort().reverse();
  if (!dates.length) {
    alert("出力できる履歴データがまだありません。");
    return;
  }

  const lines = ["日付,時刻,瀬田川洗堰全放流量,天ケ瀬ダム全放流量,枚方水位,枚方水温,枚方濁度,枚方DO,枚方更新日時"];
  for (const dateKey of dates) {
    const hoursMap = cachedHistory[dateKey] || {};
    const hours = Object.keys(hoursMap).sort();
    for (const hKey of hours) {
      const r = hoursMap[hKey];
      lines.push([
        dateKey,
        hKey,
        r.setagawaFlow || "",
        r.amagaseFlow || "",
        r.hirakataLevel || "",
        (r.hirakataWaterTemp || "").replace(/\s+/g, ""),
        r.hirakataTurbidity || "",
        r.hirakataDO || "",
        r.hirakataUpdatedAt || ""
      ].join(","));
    }
  }

  const bom = "\uFEFF";
  const blob = new Blob([bom + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const now = new Date();
  a.href = url;
  a.download = `yodogawa_history_${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function refreshAll() {
  const btn = document.getElementById("btn-refresh");
  btn.textContent = "取得中...";
  document.getElementById("tide-text").textContent = calcTideText();
  document.getElementById("moon-text").textContent = calcMoonText();

  await Promise.allSettled([fetchJmaStatus(), fetchOpenMeteo(), fetchHydroData(), fetchHistory()]);

  const now = new Date();
  btn.textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())} 更新`;
}

document.getElementById("btn-refresh").addEventListener("click", refreshAll);
document.getElementById("btn-export-csv").addEventListener("click", exportHistoryCsv);
document.getElementById("btn-jump-history").addEventListener("click", () => {
  document.getElementById("history-section").scrollIntoView({ behavior: "smooth" });
});
document.getElementById("weather-box-toggle").addEventListener("click", () => {
  const panel = document.getElementById("weather-detail-panel");
  panel.style.display = panel.style.display === "none" ? "block" : "none";
});

updateClockAndShip();
setInterval(updateClockAndShip, 10000);
refreshAll();
