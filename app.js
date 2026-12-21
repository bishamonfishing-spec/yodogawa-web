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
    const start = 9 * 60 + 30;  // 9:30
    const end = 13 * 60;        // 13:00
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
    if (code === 0) return "☀";
    if (code <= 2) return "🌤";
    if (code === 3) return "☁";
    if (code <= 48) return "🌫";
    if (code <= 67) return "🌧";
    if (code <= 77) return "❄";
    if (code <= 82) return "🌦";
    return "⛈";
  }

  function windText(deg, spd) {
    const dirs = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"];
    const arrows = ["↓", "↙", "←", "↖", "↑", "↗", "→", "↘"];
    const idx = Math.floor((deg + 22.5) / 45) % 8;
    return `${dirs[idx]}${arrows[idx]}${spd.toFixed(1)}m/s`;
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

        // 履歴から1時間前の水位と比較して矢印表示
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

    // 時間別天気テーブル＆気圧変化量の取得（Open-Meteo）
    try {
      const omUrl = "https://api.open-meteo.com/v1/forecast?latitude=34.6937&longitude=135.5023&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_direction_10m,wind_speed_10m,pressure_msl&wind_speed_unit=ms&timezone=Asia%2FTokyo&forecast_days=2";
      const omRes = await fetch(omUrl);
      if (omRes.ok) {
        const om = await omRes.json();
        const h = om.hourly;
        const tbody = document.getElementById("weather-tbody");
        const now = new Date();
        const curPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}:00`;

        if (tbody && h && h.time) {
          let rowsHtml = "";
          let curIdx = h.time.indexOf(curPrefix);
          if (curIdx < 0) curIdx = 0;

          // 3時間前との気圧差
          if (curIdx >= 3 && h.pressure_msl) {
            const diff = h.pressure_msl[curIdx] - h.pressure_msl[curIdx - 3];
            const sign = diff >= 0 ? `↑ +${diff.toFixed(1)}` : `↓ ${diff.toFixed(1)}`;
            const pEl = document.getElementById("pressure-text");
            if (pEl) {
              pEl.textContent = `気圧: ${Math.round(h.pressure_msl[curIdx])}hPa (${sign})`;
            }
          }

          const startIdx = Math.max(0, curIdx - 3);
          const endIdx = Math.min(h.time.length, curIdx + 12);
          for (let i = startIdx; i < endIdx; i++) {
            const dt = new Date(h.time[i]);
            const label = `${dt.getMonth() + 1}/${dt.getDate()} ${days[dt.getDay()]} ${String(dt.getHours()).padStart(2, "0")}時`;
            const isCur = i === curIdx ? ' class="current-hour"' : "";
            rowsHtml += `<tr${isCur}>
              <td>${label}</td>
              <td>${weatherEmoji(h.weather_code[i])}</td>
              <td>${h.temperature_2m[i].toFixed(1)}℃</td>
              <td>${h.precipitation_probability[i]}%</td>
              <td>${h.precipitation[i].toFixed(1)}mm</td>
              <td>${windText(h.wind_direction_10m[i], h.wind_speed_10m[i])}</td>
            </tr>`;
          }
          tbody.innerHTML = rowsHtml;
        }
      }
    } catch (e) {
      console.error("Open-Meteo error:", e);
    }

    // 気象庁 概況取得
    try {
      const jmaRes = await fetch("https://www.jma.go.jp/bosai/forecast/data/overview_forecast/270000.json");
      if (jmaRes.ok) {
        const jma = await jmaRes.json();
        const reasonEl = document.getElementById("weather-reason");
        const impactEl = document.getElementById("weather-impact");
        const fcEl = document.getElementById("weather-forecast");
        if (reasonEl) reasonEl.textContent = jma.text || "";
        if (impactEl) impactEl.textContent = "気圧変化と風向きの切り替わりタイミング（特に北東〜北風への変化や低気圧接近時の気圧低下）がバスの捕食スイッチの目安になります。";
        if (fcEl) fcEl.textContent = (jma.text || "").split("\n")[0] || "気象庁データ取得済み";
      }
    } catch (e) {}
  }

  // 気象解説パネル開閉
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
