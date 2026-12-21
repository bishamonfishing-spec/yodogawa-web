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
    if (code === 0) return "☀";
    if (code <= 2) return "🌤";
    if (code === 3) return "☁";
    if (code <= 48) return "🌫";
    if (code <= 67) return "🌧";
    if (code <= 77) return "❄";
    if (code <= 82) return "🌦";
    return "⛈";
  }

  function windDirName(deg) {
    const dirs = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"];
    return dirs[Math.floor((deg + 22.5) / 45) % 8];
  }

  function windText(deg, spd) {
    const arrows = ["↓", "↙", "←", "↖", "↑", "↗", "→", "↘"];
    const idx = Math.floor((deg + 22.5) / 45) % 8;
    return `${windDirName(deg)}${arrows[idx]}${spd.toFixed(1)}m/s`;
  }

  // ===== 淀川河川公園 園内駐車場あり地区（緯度経度＆開園時間ルール） =====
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

  // ===== 気圧・風・気温の実測値から自然な解説文を自動生成 =====
  function buildDynamicWeatherAnalysis(curPress, pressDiff3h, windDeg, windSpd, tempNow, popNow) {
    let pressTrend = "";
    if (pressDiff3h <= -2.0) {
      pressTrend = `直近3時間で気圧が急降下（${pressDiff3h.toFixed(1)}hPa）しており、低気圧や前線の接近に伴う活性上昇のタイミングです。`;
    } else if (pressDiff3h <= -0.8) {
      pressTrend = `気圧は緩やかに低下傾向（${pressDiff3h.toFixed(1)}hPa）にあり、回遊レンジが上がりやすい状況です。`;
    } else if (pressDiff3h >= 2.0) {
      pressTrend = `直近3時間で気圧が急上昇（+${pressDiff3h.toFixed(1)}hPa）しており、急変直後はボトムやカバーへのタイトな着き方が強まりやすい傾向です。`;
    } else if (curPress >= 1018) {
      pressTrend = `気圧は${Math.round(curPress)}hPaと高気圧圏内で安定しており、変化の少ない時間帯はブレイクやシェードなど地形変化のピンスポット狙いが有効です。`;
    } else {
      pressTrend = `気圧は${Math.round(curPress)}hPa前後で推移しています。`;
    }

    const dir = windDirName(windDeg);
    let windComment = "";
    if (windSpd >= 5.0) {
      windComment = `現在は${dir}風が強め（${windSpd.toFixed(1)}m/s）に吹いているため、風裏となるワンド内やテトラ帯のインサイド、もしくは風表のベイトが溜まるウィンディサイドの絞り込みが鍵になります。`;
    } else if (windSpd >= 2.5) {
      windComment = `${dir}の適度な風（${windSpd.toFixed(1)}m/s）が水面に変化を与えており、巻物や表層〜中層の横の動きに反応が出やすいコンディションです。`;
    } else {
      windComment = `風は弱く（${dir} ${windSpd.toFixed(1)}m/s）水面が穏やかなため、ライトリグや食わせ重視の繊細なアプローチが噛み合いやすい状況です。`;
    }

    const rainComment = popNow >= 50
      ? `降水確率は${popNow}%と高く、降雨による表層酸素量の増加とローライト化が期待できます。`
      : `現在の気温は${tempNow.toFixed(1)}℃、降水確率は${popNow}%です。`;

    return `${pressTrend} ${windComment} ${rainComment}`;
  }

  async function loadWidgetData() {
    try {
      const res = await fetch("./data.json?t=" + Date.now());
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
          const hRes = await fetch("./history.json?t=" + Date.now());
          if (hRes.ok) {
            const hist = await hRes.json();
            const todayObj = hist[d.dateKey] || {};
            const keys = Object.keys(todayObj).sort();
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

    // Open-Meteo 7日間数値予報＆時間別予報（大阪府枚方〜大阪エリア座標）
    try {
      const omUrl = "https://api.open-meteo.com/v1/forecast?latitude=34.813&longitude=135.649&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_direction_10m,wind_speed_10m,pressure_msl&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant&wind_speed_unit=ms&timezone=Asia%2FTokyo&forecast_days=7";
      const omRes = await fetch(omUrl);
      if (omRes.ok) {
        const om = await omRes.json();
        const h = om.hourly;
        const daily = om.daily;
        const tbody = document.getElementById("weather-tbody");
        const now = new Date();
        const curPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}:00`;

        if (tbody && h && h.time) {
          let rowsHtml = "";
          let curIdx = h.time.indexOf(curPrefix);
          if (curIdx < 0) curIdx = 0;

          let pressDiff3h = 0;
          const curPress = h.pressure_msl ? h.pressure_msl[curIdx] : 1013;
          if (curIdx >= 3 && h.pressure_msl) {
            pressDiff3h = h.pressure_msl[curIdx] - h.pressure_msl[curIdx - 3];
            const sign = pressDiff3h >= 0 ? `↑ +${pressDiff3h.toFixed(1)}` : `↓ ${pressDiff3h.toFixed(1)}`;
            const pEl = document.getElementById("pressure-text");
            if (pEl) {
              pEl.textContent = `気圧: ${Math.round(curPress)}hPa (${sign})`;
            }
          }

          // 動的な釣行気象解説を更新
          const impactEl = document.getElementById("weather-impact");
          if (impactEl) {
            impactEl.textContent = buildDynamicWeatherAnalysis(
              curPress,
              pressDiff3h,
              h.wind_direction_10m[curIdx],
              h.wind_speed_10m[curIdx],
              h.temperature_2m[curIdx],
              h.precipitation_probability[curIdx]
            );
          }

          const startIdx = Math.max(0, curIdx - 3);
          const endIdx = Math.min(h.time.length, curIdx + 12);
          for (let i = startIdx; i < endIdx; i++) {
            const dt = new Date(h.time[i]);
            const label = `${dt.getMonth() + 1}/${dt.getDate()} ${days[dt.getDay()]} ${String(dt.getHours()).padStart(2, "0")}時`;
            const isCur = i === curIdx ? ' class="current-hour"' : "";
            rowsHtml += `<tr${isCur}>
              <td>${label}</td>
              <td>${weatherShortIcon(h.weather_code[i])}</td>
              <td>${h.temperature_2m[i].toFixed(1)}℃</td>
              <td>${h.precipitation_probability[i]}%</td>
              <td>${h.precipitation[i].toFixed(1)}mm</td>
              <td>${windText(h.wind_direction_10m[i], h.wind_speed_10m[i])}</td>
            </tr>`;
          }
          tbody.innerHTML = rowsHtml;
        }

        // 先7日間の数値変化予測テーブルを描画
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

            // 各日の12:00の気圧を取得して前日比を算出
            const noonIdx = h.time.indexOf(`${dStr}T12:00`);
            const noonPress = (noonIdx >= 0 && h.pressure_msl) ? Math.round(h.pressure_msl[noonIdx]) : null;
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

            const wCode = daily.weather_code[dIdx];
            const tMax = daily.temperature_2m_max[dIdx].toFixed(1);
            const tMin = daily.temperature_2m_min[dIdx].toFixed(1);
            const popMax = daily.precipitation_probability_max[dIdx];
            const wMax = daily.wind_speed_10m_max[dIdx].toFixed(1);
            const wDir = windDirName(daily.wind_direction_10m_dominant[dIdx]);

            fcTable += `<tr style="border-bottom:1px solid #2e302b;">
              <td style="padding:6px 4px; font-weight:700;">${dayLabel}</td>
              <td style="padding:6px 4px;">${weatherEmoji(wCode)}</td>
              <td style="padding:6px 4px;"><span style="color:#f87171;">${tMax}℃</span> / <span style="color:#60a5fa;">${tMin}℃</span></td>
              <td style="padding:6px 4px;">${popMax}%</td>
              <td style="padding:6px 4px;">${wDir} ${wMax}m/s</td>
              <td style="padding:6px 4px;">${pressCell}</td>
            </tr>`;
          }

          fcTable += `</tbody></table></div>`;
          fcEl.innerHTML = fcTable;
        }
      }
    } catch (e) {
      console.error("Open-Meteo error:", e);
    }

    // 気象庁 公式週間天気予報JSON（forecast/270000.json）から大阪府の日別予報を整理して取得
    try {
      const jmaForecastRes = await fetch("https://www.jma.go.jp/bosai/forecast/data/forecast/270000.json");
      if (jmaForecastRes.ok) {
        const jmaList = await jmaForecastRes.json();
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
            const dt = new Date(timeDefines[i]);
            const md = `${dt.getMonth() + 1}/${dt.getDate()}(${days[dt.getDay()]})`;
            const pop = areaW.pops && areaW.pops[i] !== "" ? `降水確率 ${areaW.pops[i]}%` : "降水確率 --";
            const rel = areaW.reliabilities && areaW.reliabilities[i] ? `［信頼度:${areaW.reliabilities[i]}］` : "";
            const minT = areaT.tempsMin && areaT.tempsMin[i] !== "" ? `${areaT.tempsMin[i]}℃` : "--";
            const maxT = areaT.tempsMax && areaT.tempsMax[i] !== "" ? `${areaT.tempsMax[i]}℃` : "--";
            summaryLines.push(`・${md}：${pop} ／ 最低 ${minT}・最高 ${maxT} ${rel}`);
          }
          reasonEl.innerHTML = summaryLines.join("<br>");
        }
      }
    } catch (e) {
      console.error("JMA weekly forecast error:", e);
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

  updateClock();
  setInterval(updateClock, 10000);
  loadWidgetData();
});
