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

        const pText = d.pressureTrend ? `気圧: ${d.pressure} (${d.pressureTrend})` : `気圧: ${d.pressure}`;
        set("pressure-text", pText);
        set("hirakata-level", d.hirakataLevel);
        set("hirakata-temp", d.hirakataWaterTemp);
        set("hirakata-turb", d.hirakataTurbidity);
        set("hirakata-do", d.hirakataDO);
        set("hirakata-updated", d.hirakataUpdatedAt);
        set("weather-status", d.weatherStatus);

        renderIrregularBanner(d.irregularAlerts || []);

        const impactEl = document.getElementById("weather-impact");
        if (impactEl && d.weatherAnalysis) {
          impactEl.textContent = d.weatherAnalysis;
        }

        const reasonEl = document.getElementById("weather-reason");
        if (reasonEl && Array.isArray(d.jmaWeekly) && d.jmaWeekly.length > 0) {
          reasonEl.innerHTML = d.jmaWeekly.join("<br>");
        }

        // 先7日間の変化予測テーブル
        const fcEl = document.getElementById("weather-forecast");
        if (fcEl && Array.isArray(d.dailyForecast) && d.dailyForecast.length > 0) {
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

          d.dailyForecast.forEach(row => {
            let pressCell = "--";
            if (row.noonPress !== null && row.noonPress !== undefined) {
              if (row.pressDiff !== null && row.pressDiff !== undefined) {
                const diffColor = row.pressDiff <= -4 ? "#ef4444" : (row.pressDiff >= 4 ? "#38bdf8" : "#9ca3af");
                const diffStr = row.pressDiff >= 0 ? `+${row.pressDiff}` : `${row.pressDiff}`;
                pressCell = `${row.noonPress}hPa <span style="color:${diffColor}; font-weight:700;">(${diffStr})</span>`;
              } else {
                pressCell = `${row.noonPress}hPa`;
              }
            }

            fcTable += `<tr style="border-bottom:1px solid #2e302b;">
              <td style="padding:6px 4px; font-weight:700;">${row.dateLabel}</td>
              <td style="padding:6px 4px;">${row.weatherLabel}</td>
              <td style="padding:6px 4px;"><span style="color:#f87171;">${row.tempMax}℃</span> / <span style="color:#60a5fa;">${row.tempMin}℃</span></td>
              <td style="padding:6px 4px;">${row.popMax}</td>
              <td style="padding:6px 4px;">${row.windText}</td>
              <td style="padding:6px 4px;">${pressCell}</td>
            </tr>`;
          });

          fcTable += `</tbody></table></div>`;
          fcEl.innerHTML = fcTable;
        }

        // 時間別テーブル
        const tbody = document.getElementById("weather-tbody");
        if (tbody && Array.isArray(d.hourlyForecast) && d.hourlyForecast.length > 0) {
          const curPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}:00`;
          tbody.innerHTML = d.hourlyForecast.map(item => {
            const isCur = item.timeKey === curPrefix ? ' class="current-hour"' : "";
            return `<tr${isCur}>
              <td>${item.label}</td>
              <td>${item.icon}</td>
              <td>${item.temp}</td>
              <td>${item.pop}</td>
              <td>${item.rain}</td>
              <td>${item.wind}</td>
            </tr>`;
          }).join("");
        }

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
