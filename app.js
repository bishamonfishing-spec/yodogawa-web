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
        osc.stop(ctx.currentTime + delay + 0.2);
      });
    } catch (e) {}
  }

  function updateParkCountdown() {
    const nameEl = document.getElementById("nearest-park-name");
    const cdEl = document.getElementById("park-countdown");
    const remainWrap = cdEl ? cdEl.parentElement : null;
    if (!nameEl || !cdEl) return;

    if (!gpsActive || !selectedPark) {
      nameEl.textContent = "未取得";
      cdEl.textContent = "-- : -- : --";
      if (remainWrap) remainWrap.classList.remove("danger");
      return;
    }

    const now = new Date();
    const dayOfWeek = now.getDay();
    const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);
    const md = (now.getMonth() + 1) * 100 + now.getDate();

    nameEl.textContent = selectedPark.name;

    if (selectedPark.yearEndClosed && (md >= 1229 || md <= 103)) {
      cdEl.textContent = "本日休園";
      if (remainWrap) remainWrap.classList.add("danger");
      return;
    }

    const openHour = isWeekend ? selectedPark.weOpen : selectedPark.wkOpen;
    if (openHour === null) {
      cdEl.textContent = "平日閉鎖";
      if (remainWrap) remainWrap.classList.add("danger");
      return;
    }

    const closeHour = getCloseHourForDate(now);
    const closeTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), closeHour, 0, 0);
    const diffMs = closeTime.getTime() - now.getTime();

    if (diffMs <= 0) {
      cdEl.textContent = "00 : 00 : 00 (閉園)";
      if (remainWrap) remainWrap.classList.add("danger");
      return;
    }

    const totalSec = Math.floor(diffMs / 1000);
    const hh = String(Math.floor(totalSec / 3600)).padStart(2, "0");
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const ss = String(totalSec % 60).padStart(2, "0");
    cdEl.textContent = `${hh} : ${mm} : ${ss}`;

    if (totalSec <= 1800) {
      if (remainWrap) remainWrap.classList.add("danger");
      const todayKey = `${now.toDateString()}_${selectedPark.name}`;
      if (alertedTodayKey !== todayKey) {
        alertedTodayKey = todayKey;
        playAlertBeep();
        setTimeout(() => {
          alert(`【駐車場閉園アラート】\n最寄りの「${selectedPark.name}」駐車場の閉園時間（${closeHour}:00）まで残り30分を切りました！\nお早めにお車へお戻りください。`);
        }, 100);
      }
    } else {
      if (remainWrap) remainWrap.classList.remove("danger");
    }
  }

  function toggleGPS(e) {
    e.stopPropagation();
    const btn = document.getElementById("btn-gps-toggle");
    const subEl = document.getElementById("park-sub-info");

    if (gpsActive) {
      gpsActive = false;
      selectedPark = null;
      if (gpsWatchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(gpsWatchId);
        gpsWatchId = null;
      }
      if (btn) {
        btn.textContent = "GPS OFF";
        btn.classList.remove("active");
      }
      if (subEl) subEl.textContent = "タップで一覧表へ ／ GPS ONで最寄り駐車場を自動監視";
      updateParkCountdown();
      return;
    }

    if (!navigator.geolocation) {
      alert("このブラウザはGPS位置情報に対応していません。");
      return;
    }

    gpsActive = true;
    if (btn) {
      btn.textContent = "GPS ON";
      btn.classList.add("active");
    }
    if (subEl) subEl.textContent = "現在地から最寄り駐車場を検索中...";

    gpsWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let nearest = null;
        let minDist = Infinity;
        PARKING_DISTRICTS.forEach(p => {
          const d = calcDistanceKm(latitude, longitude, p.lat, p.lon);
          if (d < minDist) {
            minDist = d;
            nearest = p;
          }
        });
        if (nearest) {
          selectedPark = nearest;
          const now = new Date();
          const closeH = getCloseHourForDate(now);
          if (subEl) {
            subEl.textContent = `最寄り駐車場: ${nearest.name}（約${minDist.toFixed(1)}km / ${closeH}:00閉園）`;
          }
          updateParkCountdown();
        }
      },
      () => {
        if (subEl) subEl.textContent = "GPS取得エラー（位置情報の許可を確認してください）";
      },
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 10000 }
    );
  }

  const parkCard = document.getElementById("park-box-card");
  if (parkCard) {
    parkCard.addEventListener("click", () => {
      window.open("./parks.html", "_blank", "noopener,noreferrer");
    });
  }
  const gpsBtn = document.getElementById("btn-gps-toggle");
  if (gpsBtn) {
    gpsBtn.addEventListener("click", toggleGPS);
  }

  setInterval(updateParkCountdown, 1000);

  // ===== 気象庁公式予報（11:00 / 17:00発表）から日別・6時間別降水確率マップを生成 =====
  function parseJmaWeeklyMap(jmaList) {
    const map = {};
    const slotPops = []; // [{ startMs, endMs, pop }]
    if (!Array.isArray(jmaList) || jmaList.length < 2) return { dailyMap: map, slotPops };

    // 短期予報（今日・明日・明後日）の天気コード・6時間ごとの降水確率・気温を取得
    const shortBlock = jmaList[0];
    if (shortBlock && shortBlock.timeSeries) {
      const ts0 = shortBlock.timeSeries[0];
      if (ts0 && ts0.timeDefines && ts0.areas && ts0.areas[0]) {
        ts0.timeDefines.forEach((td, i) => {
          const dKey = td.slice(0, 10);
          const code = ts0.areas[0].weatherCodes ? ts0.areas[0].weatherCodes[i] : "";
          const label = jmaWeatherCodeToLabel(code);
          if (label) {
            map[dKey] = map[dKey] || {};
            map[dKey].weatherLabel = label;
            map[dKey].jmaCode = code;
          }
        });
      }
      const ts1 = shortBlock.timeSeries[1];
      if (ts1 && ts1.timeDefines && ts1.areas && ts1.areas[0] && ts1.areas[0].pops) {
        ts1.timeDefines.forEach((td, i) => {
          const dKey = td.slice(0, 10);
          const p = parseInt(ts1.areas[0].pops[i], 10);
          if (!isNaN(p)) {
            map[dKey] = map[dKey] || {};
            map[dKey].popMax = Math.max(map[dKey].popMax || 0, p);
            const startMs = new Date(td).getTime();
            const nextTd = ts1.timeDefines[i + 1];
            const endMs = nextTd ? new Date(nextTd).getTime() : (startMs + 6 * 3600 * 1000);
            slotPops.push({ startMs, endMs, pop: p });
          }
        });
      }
      const ts2 = shortBlock.timeSeries[2];
      if (ts2 && ts2.timeDefines && ts2.areas && ts2.areas[0] && ts2.areas[0].temps) {
        ts2.timeDefines.forEach((td, i) => {
          const dKey = td.slice(0, 10);
          const t = parseFloat(ts2.areas[0].temps[i]);
          if (!isNaN(t)) {
            map[dKey] = map[dKey] || {};
            if (td.includes("T00:00") || td.includes("T09:00")) {
              if (map[dKey].tempMin === undefined) map[dKey].tempMin = t;
              else map[dKey].tempMin = Math.min(map[dKey].tempMin, t);
            }
            if (td.includes("T09:00") || td.includes("T12:00")) {
              if (map[dKey].tempMax === undefined) map[dKey].tempMax = t;
              else map[dKey].tempMax = Math.max(map[dKey].tempMax, t);
            }
          }
        });
      }
    }

    // 週間予報（明日〜7日先）の天気コード・降水確率・最高/最低気温を取得
    const weeklyBlock = jmaList[1];
    if (weeklyBlock && weeklyBlock.timeSeries) {
      const tsW = weeklyBlock.timeSeries[0];
      const tsT = weeklyBlock.timeSeries[1];
      const tDefs = tsW.timeDefines || [];
      const areaW = tsW.areas[0] || {};
      const areaT = tsT.areas[0] || {};

      tDefs.forEach((td, i) => {
        const dKey = td.slice(0, 10);
        map[dKey] = map[dKey] || {};
        const wCode = areaW.weatherCodes ? areaW.weatherCodes[i] : "";
        const label = jmaWeatherCodeToLabel(wCode);
        if (label) {
          map[dKey].weatherLabel = label;
          map[dKey].jmaCode = wCode;
        }
        const popVal = areaW.pops && areaW.pops[i] !== "" ? parseInt(areaW.pops[i], 10) : null;
        if (popVal !== null && !isNaN(popVal)) {
          map[dKey].popMax = popVal;
        }
        const minVal = areaT.tempsMin && areaT.tempsMin[i] !== "" ? parseFloat(areaT.tempsMin[i]) : null;
        const maxVal = areaT.tempsMax && areaT.tempsMax[i] !== "" ? parseFloat(areaT.tempsMax[i]) : null;
        if (minVal !== null && !isNaN(minVal)) map[dKey].tempMin = minVal;
        if (maxVal !== null && !isNaN(maxVal)) map[dKey].tempMax = maxVal;
      });
    }
    return { dailyMap: map, slotPops };
  }

  function resolveHourlyPop(isoTimeStr, rawPop, slotPops, jmaDailyMap) {
    if (rawPop !== null && rawPop !== undefined) return rawPop;
    const ms = new Date(`${isoTimeStr}+09:00`).getTime();
    for (let i = 0; i < slotPops.length; i++) {
      if (ms >= slotPops[i].startMs && ms < slotPops[i].endMs) {
        return slotPops[i].pop;
      }
    }
    const dKey = isoTimeStr.slice(0, 10);
    if (jmaDailyMap[dKey] && jmaDailyMap[dKey].popMax !== undefined) {
      return jmaDailyMap[dKey].popMax;
    }
    return null;
  }

  // ===== イレギュラー気象の事前自動検知（気象庁モデル＆気象庁公式データ基準） =====
  function detectIrregularWeatherEvents(hourly, daily, jmaOverviewText, jmaDailyMap) {
    const alerts = [];
    if (!daily || !daily.time) return alerts;

    let prevNoonPress = null;
    for (let dIdx = 0; dIdx < daily.time.length; dIdx++) {
      const dStr = daily.time[dIdx];
      const [yy, mm, dd] = dStr.split("-").map(Number);
      const dt = new Date(yy, mm - 1, dd);
      const dayLabel = `${mm}/${dd}(${days[dt.getDay()]})`;
      const jmaDay = jmaDailyMap[dStr] || {};

      const noonIdx = hourly.time.indexOf(`${dStr}T12:00`);
      const noonPress = (noonIdx >= 0 && hourly.pressure_msl && hourly.pressure_msl[noonIdx] !== null)
        ? Math.round(hourly.pressure_msl[noonIdx])
        : null;
      const pressDiff = (noonPress !== null && prevNoonPress !== null) ? (noonPress - prevNoonPress) : 0;

      const wCode = daily.weather_code[dIdx];
      const tMax = jmaDay.tempMax !== undefined ? jmaDay.tempMax : daily.temperature_2m_max[dIdx];
      const tMin = jmaDay.tempMin !== undefined ? jmaDay.tempMin : daily.temperature_2m_min[dIdx];
      const wMax = daily.wind_speed_10m_max[dIdx] || 0;
      const wDir = windDirName(daily.wind_direction_10m_dominant[dIdx]);
      const weatherStr = jmaDay.weatherLabel || weatherEmoji(wCode);

      let maxHourlyRain = 0;
      let hasThunder = false;
      for (let hIdx = 0; hIdx < hourly.time.length; hIdx++) {
        if (hourly.time[hIdx].startsWith(dStr)) {
          const r = (hourly.precipitation && hourly.precipitation[hIdx] !== null) ? hourly.precipitation[hIdx] : 0;
          const hc = (hourly.weather_code && hourly.weather_code[hIdx] !== null) ? hourly.weather_code[hIdx] : 0;
          if (r > maxHourlyRain) maxHourlyRain = r;
          if (hc >= 95) hasThunder = true;
        }
      }
      const dailyRainSum = (daily.precipitation_sum && daily.precipitation_sum[dIdx] !== null) ? daily.precipitation_sum[dIdx] : 0;

      if (pressDiff <= -10 || (noonPress !== null && noonPress <= 996)) {
        alerts.push({
          title: `警告！爆弾低気圧・急速な気圧低下が ${dayLabel} 頃に発生する可能性があります！`,
          detail: `日中気圧が前日比 ${pressDiff}hPa（${noonPress}hPa）まで急降下する予測です。荒天や強風に警戒してください。`
        });
      }

      const isWinterMonth = (mm === 12 || mm === 1 || mm === 2 || mm === 3);
      const isSnow = weatherStr.includes("雪") || (wCode >= 71 && wCode <= 77) || wCode === 85 || wCode === 86;
      if (isWinterMonth && (isSnow || (tMin <= -0.5 && pressDiff >= 5) || (tMin <= -2.0 && tMax <= 7.0))) {
        const diffNote = pressDiff >= 4 ? `前日比+${pressDiff}hPaの気圧上昇とともに` : "";
        alerts.push({
          title: `警告！冬将軍（強い寒波・冬型気圧配置）が ${dayLabel} 頃に到来する可能性があります！`,
          detail: `${diffNote}最低気温 ${tMin.toFixed(1)}℃・最高 ${tMax.toFixed(1)}℃（${weatherStr} / ${wDir} ${wMax.toFixed(1)}m/s）の強い冷え込み予測です。`
        });
      }

      if (maxHourlyRain >= 15.0 || dailyRainSum >= 45.0 || hasThunder) {
        const rainLabel = hasThunder ? "雷を伴う激しい雨（スコール・ゲリラ豪雨）" : "まとまった大雨・豪雨";
        alerts.push({
          title: `警告！${rainLabel}が ${dayLabel} 頃に発生する可能性があります！`,
          detail: `時間最大降水量 ${maxHourlyRain.toFixed(1)}mm / 日降水量 ${dailyRainSum.toFixed(1)}mm が予測されています。急な増水に注意してください。`
        });
      }

      const isSpringMonth = (mm === 2 || mm === 3);
      const isSouthWind = (wDir === "南" || wDir === "南東" || wDir === "南西");
      if (isSpringMonth && isSouthWind && wMax >= 8.5 && tMax >= 14.0) {
        alerts.push({
          title: `警告！春一番（暖かく強い南風）が ${dayLabel} 頃に吹く可能性があります！`,
          detail: `${wDir}の最大風速 ${wMax.toFixed(1)}m/s・最高気温 ${tMax.toFixed(1)}℃ の予測です。突風や急な気温上昇に注意してください。`
        });
      } else if (wMax >= 10.0) {
        alerts.push({
          title: `警告！暴風レベルの強風が ${dayLabel} 頃に吹く可能性があります！`,
          detail: `${wDir}の最大風速 ${wMax.toFixed(1)}m/s が予測されています。`
        });
      }

      if (noonPress !== null) {
        prevNoonPress = noonPress;
      }
    }

    if (jmaOverviewText) {
      const specialKeywords = [
        { key: "線状降水帯", label: "線状降水帯による猛烈な大雨" },
        { key: "台風", label: "台風の接近・通過" },
        { key: "熱帯低気圧", label: "熱帯低気圧の接近" },
        { key: "黄砂", label: "黄砂の飛来" },
        { key: "フェーン現象", label: "フェーン現象による異常高温" }
      ];
      specialKeywords.forEach(item => {
        if (jmaOverviewText.includes(item.key)) {
          alerts.unshift({
            title: `警告！${item.label}が直近（今日〜明日頃）に発生する可能性があります！`,
            detail: `気象庁の最新気象概況に「${item.key}」に関する記述が発表されています。`
          });
        }
      });
    }

    return alerts;
  }

  function renderIrregularBanner(alerts) {
    const bannerEl = document.getElementById("irregular-alert-banner");
    if (!bannerEl) return;

    if (!alerts || alerts.length === 0) {
      bannerEl.style.display = "none";
      bannerEl.innerHTML = "";
      return;
    }

    bannerEl.innerHTML = alerts.map(a => `
      <div class="w-irregular-item">
        <span class="w-irregular-badge">警戒予測</span>
        <div>
          <div>${a.title}</div>
          <span class="w-irregular-sub">${a.detail}</span>
        </div>
      </div>
    `).join("");
    bannerEl.style.display = "block";
  }

  // ===== 本格的な気象状況解析（気象庁数値モデル基準） =====
  function buildMeteorologicalReport(hourly, curIdx, daily, slotPops, jmaDailyMap) {
    const curPress = hourly.pressure_msl[curIdx];
    const prev3Press = curIdx >= 3 ? hourly.pressure_msl[curIdx - 3] : curPress;
    const next6Press = (curIdx + 6 < hourly.pressure_msl.length) ? hourly.pressure_msl[curIdx + 6] : curPress;
    const diffPast3h = curPress - prev3Press;
    const diffNext6h = next6Press - curPress;

    const windDeg = hourly.wind_direction_10m[curIdx];
    const windSpd = hourly.wind_speed_10m[curIdx];
    const dirName = windDirName(windDeg);
    const tempNow = hourly.temperature_2m[curIdx];
    const rawPopNow = hourly.precipitation_probability ? hourly.precipitation_probability[curIdx] : null;
    const popNow = resolveHourlyPop(hourly.time[curIdx], rawPopNow, slotPops, jmaDailyMap);
    const cloudNow = hourly.cloud_cover ? hourly.cloud_cover[curIdx] : null;
    const dewNow = hourly.dew_point_2m ? hourly.dew_point_2m[curIdx] : null;

    let synopticText = "";
    if (curPress >= 1022 && Math.abs(diffPast3h) < 1.2 && diffNext6h >= -1.5) {
      synopticText = `海面更正気圧は${Math.round(curPress)}hPaと優勢な高気圧圏内に位置し、気圧傾度が緩やかで安定した気圧配置です。`;
    } else if (diffPast3h <= -2.0 || diffNext6h <= -3.5) {
      const rateStr = diffNext6h <= -3.5 ? `今後6時間で${diffNext6h.toFixed(1)}hPaの低下が見込まれ` : `直近3時間で${diffPast3h.toFixed(1)}hPa下降しており`;
      synopticText = `気圧は${Math.round(curPress)}hPaで、${rateStr}、気圧の谷や低気圧・前線の接近による上昇気流が強まる局面です。`;
    } else if (diffPast3h >= 2.0 && (dirName === "西" || dirName === "北西" || dirName === "北")) {
      synopticText = `低気圧の東進に伴い直近3時間で+${diffPast3h.toFixed(1)}hPaと急上昇（現在${Math.round(curPress)}hPa）しており、西高東低の冬型気圧配置や大陸高気圧の張り出しへ移行しています。`;
    } else if (curPress <= 1008) {
      synopticText = `気圧は${Math.round(curPress)}hPaと低気圧圏内にあり、大気の状態が不安定で雲が広がりやすい気圧配置です。`;
    } else {
      const trendWord = diffNext6h < -1.0 ? "緩やかな下降傾向" : (diffNext6h > 1.0 ? "緩やかな上昇傾向" : "横ばい圏内");
      synopticText = `気圧は${Math.round(curPress)}hPaで推移しており、目先6時間は${trendWord}（${diffNext6h >= 0 ? "+" : ""}${diffNext6h.toFixed(1)}hPa）です。`;
    }

    let airMassText = "";
    if (windSpd >= 5.5) {
      airMassText = `大阪平野では${dirName}よりの強い季節風（${windSpd.toFixed(1)}m/s）が吹き抜けており、寒気移流や気圧傾度の増大が顕著です。`;
    } else if (windSpd >= 2.5) {
      airMassText = `地上風は${dirName}の風{windSpd.toFixed(1)}m/sで、淀川流域の地形に沿った安定した気流が流れています。`;
    } else {
      airMassText = `地上風は${dirName} ${windSpd.toFixed(1)}m/sと弱く、局地的な風系が主体で対流は穏やかです。`;
    }

    let thermoText = `現在の気温は${tempNow.toFixed(1)}℃`;
    if (dewNow !== null && dewNow !== undefined) {
      const spread = tempNow - dewNow;
      const dryLabel = spread >= 8.0 ? "空気が乾燥" : (spread <= 2.5 ? "湿潤な空気" : "適度な湿度");
      thermoText += `（露点温度${dewNow.toFixed(1)}℃・${dryLabel}）`;
    }
    const popSuffix = (popNow !== null && popNow !== undefined) ? `（降水確率${popNow}%）` : "";
    if (cloudNow !== null && cloudNow !== undefined) {
      thermoText += `、全雲量は${cloudNow}%で`;
      if (cloudNow <= 20) {
        thermoText += `放射冷却や日射による昼夜の日較差が大きくなりやすい状況です${popSuffix}。`;
      } else if (cloudNow >= 80) {
        thermoText += `厚い雲に覆われ日較差が抑えられています${popSuffix}。`;
      } else {
        thermoText += `雲が点在する空模様です${popSuffix}。`;
      }
    } else {
      thermoText += `${popSuffix}。`;
    }

    let weeklyTrendText = "";
    if (daily && daily.time && daily.time.length >= 2) {
      let maxP = -Infinity, minP = Infinity;
      let maxPDay = "", minPDay = "";
      for (let i = 0; i < daily.time.length; i++) {
        const dStr = daily.time[i];
        const noonIdx = hourly.time.indexOf(`${dStr}T12:00`);
        if (noonIdx >= 0 && hourly.pressure_msl[noonIdx] !== null) {
          const p = Math.round(hourly.pressure_msl[noonIdx]);
          const [, mm, dd] = dStr.split("-").map(Number);
          if (p > maxP) { maxP = p; maxPDay = `${mm}/${dd}`; }
          if (p < minP) { minP = p; minPDay = `${mm}/${dd}`; }
        }
      }
      if (maxP > -Infinity && minP < Infinity) {
        const amp = maxP - minP;
        weeklyTrendText = `向こう7日間の気圧振幅は${amp}hPa（ピーク: ${maxPDay}の${maxP}hPa ／ ボトム: ${minPDay}の${minP}hPa）と予想され、${minPDay}前後に低気圧・気圧の谷の通過に伴う天候変化が見込まれます。`;
      }
    }

    return `${synopticText} ${airMassText} ${thermoText} ${weeklyTrendText}`;
  }

  let isFetchingData = false;

  async function loadWidgetData() {
    if (isFetchingData) return;
    isFetchingData = true;

    try {
      const res = await fetch("./data.json?t=" + Date.now(), { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        const set = (id, val) => {
          const el = document.getElementById(id);
          if (el && val !== undefined && val !== null) el.textContent = val;
        };

        const now = new Date();
        const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        set("btn-refresh", `${hhmm} 更新`);

        set("setagawa-flow", d.setagawaFlow);
        set("biwako-level", d.biwakoLevel);
        set("amagase-flow", d.amagaseFlow);
        set("amagase-storage", d.amagaseStorage);
        set("amagase-inflow", d.amagaseInflow);

        const tideEl = document.getElementById("tide-text");
        if (tideEl && d.tide) {
          tideEl.dataset.baseTide = d.tide;
          tideEl.textContent = `潮: ${d.tide}`;
        }
        const moonEl = document.getElementById("moon-text");
        if (moonEl && d.moon) {
          moonEl.dataset.baseMoon = d.moon;
          moonEl.textContent = `月: ${d.moon}`;
        }
        calcAstroInfo();

        set("pressure-text", `気圧: ${d.pressure}`);
        set("hirakata-level", d.hirakataLevel);
        set("hirakata-temp", d.hirakataWaterTemp);
        set("hirakata-turb", d.hirakataTurbidity);
        set("hirakata-do", d.hirakataDO);
        set("hirakata-updated", d.hirakataUpdatedAt);
        set("weather-status", d.weatherStatus);

        try {
          const hRes = await fetch("./history.json?t=" + Date.now(), { cache: "no-store" });
          if (hRes.ok) {
            const hist = await hRes.json();
            const todayObj = hist[d.dateKey] || {};
            const keys = Object.keys(todayObj).filter(k => k.includes(":")).sort();
            if (keys.length >= 2) {
              const prev = parseFloat(todayObj[keys[keys.length - 2]].hirakataLevel);
              const cur = parseFloat(d.hirakataLevel);
              const arrowEl = document.getElementById("level-arrow");
              if (arrowEl && !isNaN(prev) && !isNaN(cur)) {
                if (cur > prev) { arrowEl.textContent = "↑"; arrowEl.style.color = "#ef4444"; }
                else if (cur < prev) { arrowEl.textContent = "↓"; arrowEl.style.color = "#38bdf8"; }
                else { arrowEl.textContent = "→"; arrowEl.style.color = "#22c55e"; }
              }
            }
          }
        } catch (e) {}
      }
    } catch (e) {
      console.error("data.json load error:", e);
    }

    // 1. 気象庁 概況＆公式週間予報JSON（11:00 / 17:00発表）を先に取得
    let jmaOverviewText = "";
    let jmaDailyMap = {};
    let slotPops = [];
    try {
      const [jmaOvRes, jmaForecastRes] = await Promise.all([
        fetch(`https://www.jma.go.jp/bosai/forecast/data/overview_forecast/270000.json?t=${Date.now()}`, { cache: "no-store" }),
        fetch(`https://www.jma.go.jp/bosai/forecast/data/forecast/270000.json?t=${Date.now()}`, { cache: "no-store" })
      ]);

      if (jmaOvRes.ok) {
        const jmaOv = await jmaOvRes.json();
        jmaOverviewText = (jmaOv.text || "").trim();
      }

      if (jmaForecastRes.ok) {
        const jmaList = await jmaForecastRes.json();
        const parsed = parseJmaWeeklyMap(jmaList);
        jmaDailyMap = parsed.dailyMap;
        slotPops = parsed.slotPops;

        const reasonEl = document.getElementById("weather-reason");
        if (reasonEl && Array.isArray(jmaList) && jmaList.length >= 2) {
          const weeklyBlock = jmaList[1];
          const pubTime = weeklyBlock.reportDatetime ? weeklyBlock.reportDatetime.slice(0, 16).replace("T", " ") : "";
          const tsWeather = weeklyBlock.timeSeries[0];
          const tsTemp = weeklyBlock.timeSeries[1];
          const timeDefines = tsWeather.timeDefines || [];
          const areaW = tsWeather.areas[0] || {};
          const areaT = tsTemp.areas[0] || {};

          let summaryLines = [`発表日時: ${pubTime}（気象庁 大阪管区気象台 週間天気予報）`];
          for (let i = 0; i < timeDefines.length; i++) {
            const dKey = timeDefines[i].slice(0, 10);
            const fallbackDay = jmaDailyMap[dKey] || {};
            const dt = new Date(timeDefines[i]);
            const md = `${dt.getMonth() + 1}/${dt.getDate()}(${days[dt.getDay()]})`;

            const rawPop = areaW.pops && areaW.pops[i] !== "" ? areaW.pops[i] : fallbackDay.popMax;
            const pop = (rawPop !== undefined && rawPop !== null) ? `降水確率 ${rawPop}%` : "降水確率 --";
            const rel = areaW.reliabilities && areaW.reliabilities[i] ? `［信頼度:${areaW.reliabilities[i]}］` : "";

            const rawMin = areaT.tempsMin && areaT.tempsMin[i] !== "" ? areaT.tempsMin[i] : fallbackDay.tempMin;
            const rawMax = areaT.tempsMax && areaT.tempsMax[i] !== "" ? areaT.tempsMax[i] : fallbackDay.tempMax;
            const minT = (rawMin !== undefined && rawMin !== null) ? `${rawMin}℃` : "--";
            const maxT = (rawMax !== undefined && rawMax !== null) ? `${rawMax}℃` : "--";

            summaryLines.push(`・${md}：${pop} ／ 最低 ${minT}・最高 ${maxT} ${rel}`.trim());
          }
          reasonEl.innerHTML = summaryLines.join("<br>");
        }
      }
    } catch (e) {
      console.error("JMA fetch error:", e);
    }

    // 2. Open-Meteo 気象庁数値予報モデル（models=jma_seamless）で時間別・気圧・風・気温を取得
    try {
      const omUrl = `https://api.open-meteo.com/v1/forecast?latitude=34.705&longitude=135.623&models=jma_seamless&hourly=temperature_2m,dew_point_2m,precipitation_probability,precipitation,weather_code,cloud_cover,wind_direction_10m,wind_speed_10m,pressure_msl&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant&wind_speed_unit=ms&timezone=Asia%2FTokyo&forecast_days=7&_=${Date.now()}`;
      const omRes = await fetch(omUrl, { cache: "no-store" });
      if (omRes.ok) {
        const om = await omRes.json();
        const h = om.hourly;
        const daily = om.daily;
        const tbody = document.getElementById("weather-tbody");
        const now = new Date();
        const curPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}:00`;

        const irregularAlerts = detectIrregularWeatherEvents(h, daily, jmaOverviewText, jmaDailyMap);
        renderIrregularBanner(irregularAlerts);

        if (tbody && h && h.time) {
          let rowsHtml = "";
          let curIdx = h.time.indexOf(curPrefix);
          if (curIdx < 0) curIdx = 0;

          const curPress = h.pressure_msl ? h.pressure_msl[curIdx] : 1013;
          if (curIdx >= 3 && h.pressure_msl && h.pressure_msl[curIdx] !== null && h.pressure_msl[curIdx - 3] !== null) {
            const pressDiff3h = h.pressure_msl[curIdx] - h.pressure_msl[curIdx - 3];
            const sign = pressDiff3h >= 0 ? `↑ +${pressDiff3h.toFixed(1)}` : `↓ ${pressDiff3h.toFixed(1)}`;
            const pEl = document.getElementById("pressure-text");
            if (pEl) {
              pEl.textContent = `気圧: ${Math.round(curPress)}hPa (${sign})`;
            }
          }

          const impactEl = document.getElementById("weather-impact");
          if (impactEl) {
            impactEl.textContent = buildMeteorologicalReport(h, curIdx, daily, slotPops, jmaDailyMap);
          }

          const startIdx = Math.max(0, curIdx - 3);
          const endIdx = Math.min(h.time.length, curIdx + 12);
          for (let i = startIdx; i < endIdx; i++) {
            const dt = new Date(h.time[i]);
            const label = `${dt.getMonth() + 1}/${dt.getDate()} ${days[dt.getDay()]} ${String(dt.getHours()).padStart(2, "0")}時`;
            const isCur = i === curIdx ? ' class="current-hour"' : "";
            const rawPop = h.precipitation_probability ? h.precipitation_probability[i] : null;
            const resolvedPop = resolveHourlyPop(h.time[i], rawPop, slotPops, jmaDailyMap);
            const popVal = (resolvedPop !== null && resolvedPop !== undefined) ? `${resolvedPop}%` : "--";
            const rainVal = (h.precipitation && h.precipitation[i] !== null) ? `${h.precipitation[i].toFixed(1)}mm` : "--";
            rowsHtml += `<tr${isCur}>
              <td>${label}</td>
              <td>${weatherShortIcon(h.weather_code[i])}</td>
              <td>${h.temperature_2m[i].toFixed(1)}℃</td>
              <td>${popVal}</td>
              <td>${rainVal}</td>
              <td>${windText(h.wind_direction_10m[i], h.wind_speed_10m[i])}</td>
            </tr>`;
          }
          tbody.innerHTML = rowsHtml;
        }

        // 先7日間の変化予測テーブル
        const fcEl = document.getElementById("weather-forecast");
        if (fcEl && daily && daily.time) {
          let prevNoonPress = null;
          let fcTable = `<div style="overflow-x:auto; margin-top:6px;">
            <table style="width:100%; border-collapse:collapse; font-size:12px; text-align:center; white-space:nowrap;">
              <thead>
                <tr style="border-bottom:1px solid #4b5563; color:#d1d5db;">
                  <th style="padding:5px 4px;">日付</th>
                  <th style="padding:5px 4px;">天気</th>
                  <th style="padding:5px 4px;">最高 / 最低</th>
                  <th style="padding:5px 4px;">降水確率</th>
                  <th style="padding:5px 4px;">最大風速</th>
                  <th style="padding:5px 4px;">日中気圧 (前日比)</th>
                </tr>
              </thead>
              <tbody>`;

          for (let dIdx = 0; dIdx < daily.time.length; dIdx++) {
            const dStr = daily.time[dIdx];
            const [yy, mm, dd] = dStr.split("-").map(Number);
            const dt = new Date(yy, mm - 1, dd);
            const dayLabel = `${mm}/${dd}(${days[dt.getDay()]})`;
            const jmaDay = jmaDailyMap[dStr] || {};

            const noonIdx = h.time.indexOf(`${dStr}T12:00`);
            const noonPress = (noonIdx >= 0 && h.pressure_msl && h.pressure_msl[noonIdx] !== null) ? Math.round(h.pressure_msl[noonIdx]) : null;
            let pressCell = "--";
            if (noonPress !== null) {
              if (prevNoonPress !== null) {
                const diff = noonPress - prevNoonPress;
                const diffColor = diff <= -4 ? "#ef4444" : (diff >= 4 ? "#38bdf8" : "#9ca3af");
                const diffStr = diff >= 0 ? `+${diff}` : `${diff}`;
                pressCell = `${noonPress}hPa <span style="color:${diffColor}; font-weight:700;">(${diffStr})</span>`;
              } else {
                pressCell = `${noonPress}hPa`;
              }
              prevNoonPress = noonPress;
            }

            let dayWeatherLabel = jmaDay.weatherLabel || null;
            let dayPop = jmaDay.popMax !== undefined ? jmaDay.popMax : null;
            if (!dayWeatherLabel || dayPop === null) {
              let maxDayCode = 0;
              let maxDayPop = 0;
              for (let hh = 6; hh <= 21; hh++) {
                const hKey = `${dStr}T${String(hh).padStart(2, "0")}:00`;
                const hi = h.time.indexOf(hKey);
                if (hi >= 0) {
                  const c = h.weather_code[hi] || 0;
                  const p = resolveHourlyPop(hKey, h.precipitation_probability ? h.precipitation_probability[hi] : null, slotPops, jmaDailyMap) || 0;
                  if (c > maxDayCode) maxDayCode = c;
                  if (p > maxDayPop) maxDayPop = p;
                }
              }
              if (!dayWeatherLabel) dayWeatherLabel = weatherEmoji(maxDayCode);
              if (dayPop === null) dayPop = maxDayPop;
            }

            const tMaxVal = jmaDay.tempMax !== undefined ? jmaDay.tempMax : daily.temperature_2m_max[dIdx];
            const tMinVal = jmaDay.tempMin !== undefined ? jmaDay.tempMin : daily.temperature_2m_min[dIdx];
            const wMax = (daily.wind_speed_10m_max[dIdx] || 0).toFixed(1);
            const wDir = windDirName(daily.wind_direction_10m_dominant[dIdx]);

            fcTable += `<tr style="border-bottom:1px solid #2e302b;">
              <td style="padding:6px 4px; font-weight:700;">${dayLabel}</td>
              <td style="padding:6px 4px;">${dayWeatherLabel}</td>
              <td style="padding:6px 4px;"><span style="color:#f87171;">${tMaxVal.toFixed(1)}℃</span> / <span style="color:#60a5fa;">${tMinVal.toFixed(1)}℃</span></td>
              <td style="padding:6px 4px;">${dayPop}%</td>
              <td style="padding:6px 4px;">${wDir} ${wMax}m/s</td>
              <td style="padding:6px 4px;">${pressCell}</td>
            </tr>`;
          }

          fcTable += `</tbody></table></div>`;
          fcEl.innerHTML = fcTable;
        }
      }
    } catch (e) {
      console.error("Open-Meteo JMA model error:", e);
    } finally {
      isFetchingData = false;
    }
  }

  const wToggle = document.getElementById("weather-box-toggle");
  const wPanel = document.getElementById("weather-detail-panel");
  if (wToggle && wPanel) {
    wToggle.addEventListener("click", () => {
      wPanel.style.display = wPanel.style.display === "none" ? "block" : "none";
    });
  }

  const refreshBtn = document.getElementById("btn-refresh");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", loadWidgetData);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      updateClock();
      loadWidgetData();
    }
  });

  updateClock();
  setInterval(updateClock, 10000);

  loadWidgetData();
  setInterval(loadWidgetData, 10 * 60 * 1000);
});
