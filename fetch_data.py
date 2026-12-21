<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>淀川 過去データ履歴</title>
  <style>
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 16px;
      background-color: #121212;
      color: #f3f4f6;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Kaku Gothic ProN", "Meiryo", sans-serif;
    }
    .page-panel {
      max-width: 1520px;
      margin: 0 auto;
      background-color: #1c1d1a;
      border: 1px solid #2e302b;
      border-radius: 14px;
      padding: 20px 24px;
    }
    .top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      padding-bottom: 14px;
      border-bottom: 1px solid #2e302b;
      gap: 16px;
      flex-wrap: wrap;
    }
    .top-bar h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 800;
      color: #ffffff;
    }
    .filter-controls {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .dropdown-select {
      background-color: #ffffff;
      color: #111827;
      border: 1px solid #9ca3af;
      border-radius: 4px;
      padding: 7px 14px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      min-width: 115px;
    }
    .dropdown-select.month-select {
      min-width: 185px;
    }
    .top-actions {
      display: flex;
      gap: 10px;
    }
    .btn {
      padding: 8px 18px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      text-decoration: none;
    }
    .btn-csv {
      border: 1px solid #2dd4bf;
      background: rgba(20, 184, 166, 0.16);
      color: #2dd4bf;
    }
    .btn-csv:hover {
      background: rgba(20, 184, 166, 0.3);
    }
    .btn-close {
      border: 1px solid #4b5563;
      background: #262723;
      color: #e5e7eb;
    }
    .btn-close:hover {
      background: #374151;
    }
    .status-line {
      font-size: 14px;
      color: #9ca3af;
      margin-bottom: 14px;
    }
    .day-card {
      border: 1px solid #374151;
      border-radius: 10px;
      margin-bottom: 12px;
      overflow: hidden;
      background: #181916;
    }
    .day-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 18px;
      background: #232520;
      cursor: pointer;
      user-select: none;
      gap: 12px;
    }
    .day-header:hover {
      background: #2a2d27;
    }
    .day-title {
      font-size: 16px;
      font-weight: 800;
      color: #facc15;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .day-count {
      font-size: 13px;
      color: #9ca3af;
      flex-shrink: 0;
    }

    /* 警告がついた日付の目に優しいウォームアンバー着色 */
    .day-card.has-alert {
      border: 1px solid #b45309;
      background: #211914;
    }
    .day-card.has-alert .day-header {
      background: #32231a;
    }
    .day-card.has-alert .day-header:hover {
      background: #3c2a1f;
    }
    .day-card.has-alert .day-title {
      color: #fde68a;
    }
    .day-alert-badge {
      display: inline-block;
      background-color: #7c2d12;
      border: 1px solid #f59e0b;
      color: #fef3c7;
      font-size: 12.5px;
      font-weight: 800;
      padding: 2px 10px;
      border-radius: 6px;
      letter-spacing: 0.02em;
    }

    .table-scroll {
      overflow-x: auto;
      max-height: 540px;
      overflow-y: auto;
      display: none;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      text-align: center;
      white-space: nowrap;
    }
    th {
      position: sticky;
      top: 0;
      background: #1f211c;
      color: #e5e7eb;
      font-weight: 700;
      padding: 10px 10px;
      border-bottom: 1px solid #374151;
      z-index: 1;
    }
    td {
      padding: 9px 10px;
      border-bottom: 1px solid #262823;
      color: #e5e7eb;
    }
    tr:hover td {
      background: #242621;
    }
    .w-status-link {
      background: rgba(56, 189, 248, 0.14);
      border: 1px solid #38bdf8;
      color: #38bdf8;
      border-radius: 6px;
      padding: 3px 10px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .w-status-link:hover {
      background: rgba(56, 189, 248, 0.28);
    }
    .w-status-link.alert-status {
      background: rgba(217, 119, 6, 0.22);
      border-color: #f59e0b;
      color: #fde68a;
    }
    .w-status-link.alert-status:hover {
      background: rgba(217, 119, 6, 0.36);
    }
    .empty-msg {
      padding: 24px;
      text-align: center;
      color: #9ca3af;
      background: #181916;
      border: 1px solid #374151;
      border-radius: 10px;
    }

    /* 気象詳細モーダル */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.78);
      display: none;
      justify-content: center;
      align-items: center;
      padding: 16px;
      z-index: 9999;
    }
    .modal-box {
      width: 100%;
      max-width: 820px;
      max-height: 90vh;
      overflow-y: auto;
      background-color: #252622;
      border: 1px solid #4b5563;
      border-radius: 12px;
      padding: 18px 20px;
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.8);
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #374151;
      padding-bottom: 10px;
      margin-bottom: 12px;
      gap: 10px;
    }
    .modal-date-title {
      font-size: 17px;
      font-weight: 800;
      color: #ffffff;
    }
    .slot-tabs {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    .slot-tab-btn {
      padding: 6px 12px;
      border-radius: 6px;
      border: 1px solid #4b5563;
      background: #1c1d1a;
      color: #9ca3af;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .slot-tab-btn.active {
      border-color: #2dd4bf;
      background: rgba(20, 184, 166, 0.2);
      color: #2dd4bf;
    }
    .slot-tab-btn.disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .m-sec-title {
      font-weight: 700;
      color: #facc15;
      font-size: 13.5px;
      margin-bottom: 6px;
    }
    .m-sec-text {
      color: #e5e7eb;
      font-size: 13px;
      line-height: 1.65;
      margin-bottom: 14px;
    }
    .m-jma-list {
      font-size: 12.5px;
      color: #9ca3af;
      line-height: 1.65;
      border-top: 1px solid #374151;
      padding-top: 10px;
      margin-top: 10px;
    }
  </style>
</head>
<body>
  <div class="page-panel">
    <div class="top-bar">
      <h1>淀川 過去データ履歴</h1>

      <div class="filter-controls">
        <select id="select-year" class="dropdown-select" aria-label="年を選択"></select>
        <select id="select-month" class="dropdown-select month-select" aria-label="月を選択"></select>
      </div>

      <div class="top-actions">
        <button id="btn-export-csv" class="btn btn-csv" type="button">CSV出力</button>
        <a href="./index.html" class="btn btn-close">閉じる</a>
      </div>
    </div>

    <div id="display-info" class="status-line">読み込み中...</div>
    <div id="history-container"></div>
  </div>

  <!-- 気象状況詳細モーダル -->
  <div id="weather-modal" class="modal-overlay">
    <div class="modal-box">
      <div class="modal-header">
        <div id="modal-title" class="modal-date-title">気象詳細データ</div>
        <button id="btn-modal-close" class="btn btn-close" type="button" style="padding:5px 14px; font-size:13px;">閉じる</button>
      </div>
      <div id="modal-slot-tabs" class="slot-tabs"></div>
      <div id="modal-body"></div>
    </div>
  </div>

  <script>
    const daysJP = ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"];
    const SLOT_DEFS = [
      { key: "00-10", label: "① AM00:00〜10:59" },
      { key: "11-16", label: "② AM11:00〜PM16:59" },
      { key: "17-23", label: "③ PM17:00〜23:59" }
    ];
    let allHistory = {};
    let livePredictedReasons = {};
    let currentYm = "";
    let modalDateStr = "";

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function windDirName(deg) {
      const dirs = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"];
      return dirs[Math.floor((deg + 22.5) / 45) % 8];
    }

    function getSlotKeyFromHour(hourKey) {
      const h = parseInt(hourKey.split(":")[0], 10);
      if (isNaN(h) || h < 11) return "00-10";
      if (h < 17) return "11-16";
      return "17-23";
    }

    function formatAmPmHour(hourKey) {
      const h = parseInt(hourKey.split(":")[0], 10);
      if (isNaN(h)) return hourKey;
      const prefix = h < 12 ? "AM" : "PM";
      const hh = String(h).padStart(2, "0");
      return `${prefix}${hh}:00`;
    }

    function formatDateTitle(dateStr) {
      const parts = dateStr.split("-").map(Number);
      if (parts.length !== 3) return dateStr;
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      const yy = String(parts[0]).slice(-2);
      const mm = String(parts[1]).padStart(2, "0");
      const dd = String(parts[2]).padStart(2, "0");
      return `${yy}.${mm}.${dd}(${daysJP[d.getDay()]})`;
    }

    // 最新の7日間数値予報から各日の警告理由（冬将軍到来 等）をリアルタイム判定
    async function fetchLivePredictedReasons() {
      const map = {};
      try {
        const omUrl = `https://api.open-meteo.com/v1/forecast?latitude=34.813&longitude=135.649&hourly=precipitation,weather_code,pressure_msl&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,wind_direction_10m_dominant&wind_speed_unit=ms&timezone=Asia%2FTokyo&forecast_days=7&_=${Date.now()}`;
        const res = await fetch(omUrl, { cache: "no-store" });
        if (!res.ok) return map;
        const om = await res.json();
        const h = om.hourly || {};
        const daily = om.daily || {};
        const dTimes = daily.time || [];
        const hTimes = h.time || [];

        let prevNoonPress = null;
        for (let dIdx = 0; dIdx < dTimes.length; dIdx++) {
          const dStr = dTimes[dIdx];
          const [, mm] = dStr.split("-").map(Number);
          const noonIdx = hTimes.indexOf(`${dStr}T12:00`);
          const noonPress = (noonIdx >= 0 && h.pressure_msl) ? Math.round(h.pressure_msl[noonIdx]) : null;
          const pressDiff = (noonPress !== null && prevNoonPress !== null) ? (noonPress - prevNoonPress) : 0;

          const wCode = daily.weather_code[dIdx];
          const tMax = daily.temperature_2m_max[dIdx];
          const tMin = daily.temperature_2m_min[dIdx];
          const wMax = daily.wind_speed_10m_max[dIdx];
          const wDir = windDirName(daily.wind_direction_10m_dominant[dIdx]);
          const dailyRain = daily.precipitation_sum ? daily.precipitation_sum[dIdx] : 0;

          let maxHourlyRain = 0;
          let hasThunder = false;
          for (let hIdx = 0; hIdx < hTimes.length; hIdx++) {
            if (hTimes[hIdx].startsWith(dStr)) {
              const r = h.precipitation ? h.precipitation[hIdx] : 0;
              const hc = h.weather_code ? h.weather_code[hIdx] : 0;
              if (r > maxHourlyRain) maxHourlyRain = r;
              if (hc >= 95) hasThunder = true;
            }
          }

          const reasons = [];
          if (pressDiff <= -10 || (noonPress !== null && noonPress <= 996)) {
            reasons.push("爆弾低気圧・急低下");
          }
          const isWinter = (mm === 12 || mm === 1 || mm === 2 || mm === 3);
          const isSnow = (wCode >= 71 && wCode <= 77) || wCode === 85 || wCode === 86;
          if (isWinter && (isSnow || (tMin <= -0.5 && pressDiff >= 5) || (tMin <= -2.0 && tMax <= 7.0))) {
            reasons.push("冬将軍到来");
          }
          if (maxHourlyRain >= 15.0 || dailyRain >= 45.0 || hasThunder) {
            reasons.push(hasThunder ? "ゲリラ豪雨・雷雨" : "豪雨警戒");
          }
          if ((mm === 2 || mm === 3) && (wDir === "南" || wDir === "南東" || wDir === "南西") && wMax >= 8.5 && tMax >= 14.0) {
            reasons.push("春一番・強風");
          } else if (wMax >= 10.0) {
            reasons.push("暴風警戒");
          }

          if (reasons.length > 0) {
            map[dStr] = reasons.join("・");
          }
          if (noonPress !== null) prevNoonPress = noonPress;
        }
      } catch (e) {}
      return map;
    }

    // 該当日の警告理由を取得（ライブ予測 → history.json保存済み理由 → 時間別レコード内理由の順で確認）
    function getDateAlertReason(dateStr) {
      if (livePredictedReasons[dateStr]) {
        return livePredictedReasons[dateStr];
      }
      const dayObj = allHistory[dateStr] || {};
      if (dayObj.irregularAlertReason) {
        return dayObj.irregularAlertReason;
      }
      const hourKeys = Object.keys(dayObj).filter(k => k.includes(":")).sort().reverse();
      for (const hk of hourKeys) {
        const rec = dayObj[hk] || {};
        if (rec.irregularReason) return rec.irregularReason;
        if (rec.weatherStatus && (rec.weatherStatus.startsWith("⚠") || rec.weatherStatus.startsWith("▲"))) {
          return rec.weatherStatus.replace(/^[⚠▲]\s*/, "");
        }
      }
      return "";
    }

    function openWeatherModal(dateStr, slotKey) {
      modalDateStr = dateStr;
      const modal = document.getElementById("weather-modal");
      const titleEl = document.getElementById("modal-title");
      const reason = getDateAlertReason(dateStr);
      titleEl.textContent = reason
        ? `${formatDateTitle(dateStr)}【${reason}】気象解析・7日間予測`
        : `${formatDateTitle(dateStr)} 気象解析・7日間予測`;
      renderModalSlot(slotKey);
      modal.style.display = "flex";
    }

    function closeWeatherModal() {
      document.getElementById("weather-modal").style.display = "none";
    }

    function renderModalSlot(slotKey) {
      const dayObj = allHistory[modalDateStr] || {};
      const reports = dayObj.weatherReports || {};
      const tabsEl = document.getElementById("modal-slot-tabs");
      const bodyEl = document.getElementById("modal-body");

      let activeSlot = slotKey;
      if (!reports[activeSlot]) {
        const available = SLOT_DEFS.find(s => reports[s.key]);
        if (available) activeSlot = available.key;
      }

      tabsEl.innerHTML = SLOT_DEFS.map(s => {
        const exists = !!reports[s.key];
        const cls = `slot-tab-btn ${s.key === activeSlot ? "active" : ""} ${!exists ? "disabled" : ""}`;
        return `<button type="button" class="${cls}" data-slot="${s.key}" ${!exists ? "disabled" : ""}>${s.label}</button>`;
      }).join("");

      tabsEl.querySelectorAll(".slot-tab-btn:not(.disabled)").forEach(btn => {
        btn.addEventListener("click", () => {
          renderModalSlot(btn.dataset.slot);
        });
      });

      const rep = reports[activeSlot];
      if (!rep) {
        bodyEl.innerHTML = `<div class="empty-msg">この時間帯の気象詳細データはまだ保存されていません。<br>（毎時自動更新が実行されると各時間帯の解析・7日間予測が順次記録されます）</div>`;
        return;
      }

      let fcRows = "";
      (rep.dailyForecast || []).forEach(row => {
        let pressStr = "--";
        if (row.noonPress !== null && row.noonPress !== undefined) {
          if (row.pressDiff !== null && row.pressDiff !== undefined) {
            const c = row.pressDiff <= -4 ? "#ef4444" : (row.pressDiff >= 4 ? "#38bdf8" : "#9ca3af");
            const s = row.pressDiff >= 0 ? `+${row.pressDiff}` : `${row.pressDiff}`;
            pressStr = `${row.noonPress}hPa <span style="color:${c}; font-weight:700;">(${s})</span>`;
          } else {
            pressStr = `${row.noonPress}hPa`;
          }
        }
        fcRows += `<tr style="border-bottom:1px solid #2e302b;">
          <td style="padding:6px 4px; font-weight:700;">${escapeHtml(row.dateLabel || "--")}</td>
          <td style="padding:6px 4px;">${escapeHtml(row.weatherLabel || "--")}</td>
          <td style="padding:6px 4px;"><span style="color:#f87171;">${escapeHtml(row.tempMax || "--")}℃</span> / <span style="color:#60a5fa;">${escapeHtml(row.tempMin || "--")}℃</span></td>
          <td style="padding:6px 4px;">${escapeHtml(row.popMax || "--")}</td>
          <td style="padding:6px 4px;">${escapeHtml(row.windText || "--")}</td>
          <td style="padding:6px 4px;">${pressStr}</td>
        </tr>`;
      });

      const jmaHtml = (rep.jmaWeekly || []).map(line => escapeHtml(line)).join("<br>");

      bodyEl.innerHTML = `
        <div style="font-size:12px; color:#34d399; margin-bottom:10px;">記録区分: ${escapeHtml(rep.slotLabel || activeSlot)} ／ 取得時刻: ${escapeHtml(rep.capturedAt || "--")}</div>
        <div class="m-sec-title">【気象状況の解説】</div>
        <div class="m-sec-text">${escapeHtml(rep.analysisText || "データなし")}</div>
        <div class="m-sec-title">【先7日間の変化予測】</div>
        <div style="overflow-x:auto; margin-bottom:10px;">
          <table style="width:100%; border-collapse:collapse; font-size:12px; text-align:center; white-space:nowrap;">
            <thead>
              <tr style="border-bottom:1px solid #4b5563; color:#d1d5db;">
                <th style="padding:5px 4px; background:#252622;">日付</th>
                <th style="padding:5px 4px; background:#252622;">天気</th>
                <th style="padding:5px 4px; background:#252622;">最高 / 最低</th>
                <th style="padding:5px 4px; background:#252622;">降水確率</th>
                <th style="padding:5px 4px; background:#252622;">最大風速</th>
                <th style="padding:5px 4px; background:#252622;">日中気圧 (前日比)</th>
              </tr>
            </thead>
            <tbody>${fcRows}</tbody>
          </table>
        </div>
        <div class="m-jma-list">${jmaHtml}</div>
      `;
    }

    function populateYearOptions() {
      const yearSelect = document.getElementById("select-year");
      const nowYear = new Date().getFullYear();
      const yearSet = new Set();

      for (let y = 2026; y <= Math.max(2030, nowYear + 2); y++) {
        yearSet.add(String(y));
      }
      Object.keys(allHistory).forEach(dt => {
        if (dt.length >= 4) yearSet.add(dt.slice(0, 4));
      });

      const years = Array.from(yearSet).sort();
      yearSelect.innerHTML = years.map(y => `<option value="${y}">${y}年</option>`).join("");

      const defaultYear = yearSet.has(String(nowYear)) ? String(nowYear) : years[0];
      yearSelect.value = defaultYear;
    }

    function populateMonthOptions(selectedYear, preferMonth) {
      const monthSelect = document.getElementById("select-month");
      const options = [];
      for (let m = 1; m <= 12; m++) {
        const mm = String(m).padStart(2, "0");
        const ym = `${selectedYear}-${mm}`;
        options.push(`<option value="${ym}">${selectedYear}年${mm}月</option>`);
      }
      monthSelect.innerHTML = options.join("");

      if (preferMonth) {
        monthSelect.value = `${selectedYear}-${preferMonth}`;
      } else {
        const existingMonths = Object.keys(allHistory)
          .filter(dt => dt.startsWith(selectedYear + "-"))
          .map(dt => dt.slice(0, 7))
          .sort()
          .reverse();
        if (existingMonths.length > 0) {
          monthSelect.value = existingMonths[0];
        } else {
          const curM = String(new Date().getMonth() + 1).padStart(2, "0");
          monthSelect.value = `${selectedYear}-${curM}`;
        }
      }
    }

    function renderMonthData(ym) {
      currentYm = ym;
      const [y, m] = ym.split("-");
      // 時間データが存在する日付のみリストアップ（未来の予測メタデータのみの日付は除外）
      const matchedDates = Object.keys(allHistory)
        .filter(dt => {
          if (!dt.startsWith(ym + "-")) return false;
          const dayObj = allHistory[dt] || {};
          return Object.keys(dayObj).some(k => k.includes(":"));
        })
        .sort()
        .reverse();

      const infoEl = document.getElementById("display-info");
      if (infoEl) {
        infoEl.textContent = `表示中 : ${y}年${Number(m)}月データ (${matchedDates.length}日分)`;
      }

      const container = document.getElementById("history-container");
      if (!container) return;

      if (matchedDates.length === 0) {
        container.innerHTML = `<div class="empty-msg">${y}年${Number(m)}月の記録データはまだありません。</div>`;
        return;
      }

      let html = "";
      matchedDates.forEach((dt) => {
        const dayObj = allHistory[dt] || {};
        const hourKeys = Object.keys(dayObj).filter(k => k.includes(":")).sort();
        const alertReason = getDateAlertReason(dt);
        const hasAlert = alertReason !== "";

        let rowsHtml = "";
        hourKeys.forEach(hk => {
          const r = dayObj[hk] || {};
          const slotKey    = r.weatherSlot || getSlotKeyFromHour(hk);
          const setagawa   = escapeHtml(r.setagawaFlow ?? "--.--");
          const biwako     = (r.biwakoLevel !== undefined && r.biwakoLevel !== null && r.biwakoLevel !== "--") ? `${escapeHtml(r.biwakoLevel)} cm` : "-- cm";
          const damStorage = escapeHtml(r.amagaseStorage ?? "--.--%【---- (20000 x 10³m³)】");
          const damFlow    = escapeHtml(r.amagaseFlow ?? "--.--");
          const damInflow  = escapeHtml(r.amagaseInflow ?? "--.--");
          const hLevel     = escapeHtml(r.hirakataLevel ?? "--.--");
          const hTemp      = escapeHtml(r.hirakataWaterTemp ?? "--°C");
          const hTurb      = escapeHtml(r.hirakataTurbidity ?? "--度");
          const hDO        = escapeHtml(r.hirakataDO ?? "--mg/L");
          const tide       = escapeHtml(r.tide ?? "--");
          const moon       = escapeHtml(r.moon ?? "--");
          const press      = escapeHtml(r.pressure ?? "----hPa");

          // 気象情報欄に理由（冬将軍到来 等）を反映
          let wStatusRaw = r.weatherStatus ?? "--";
          const rowReason = r.irregularReason || alertReason;
          if (rowReason && wStatusRaw !== "--" && !wStatusRaw.includes(rowReason)) {
            wStatusRaw = `⚠ ${rowReason}（${wStatusRaw}）`;
          } else if (rowReason && wStatusRaw === "--") {
            wStatusRaw = `⚠ ${rowReason}`;
          }

          const wStatus    = escapeHtml(wStatusRaw);
          const weather    = escapeHtml(r.weather ?? "--");
          const temp       = escapeHtml(r.temp ?? "--");
          const pop        = escapeHtml(r.pop ?? "--");
          const rain       = escapeHtml(r.rain ?? "--");
          const wind       = escapeHtml(r.wind ?? "--");

          const btnCls = rowReason ? "w-status-link alert-status" : "w-status-link";
          const statusCell = wStatusRaw !== "--"
            ? `<button type="button" class="${btnCls}" data-date="${escapeHtml(dt)}" data-slot="${escapeHtml(slotKey)}">${wStatus}</button>`
            : "--";

          rowsHtml += `<tr>
            <td>${formatAmPmHour(hk)}</td>
            <td>${setagawa}</td>
            <td>${biwako}</td>
            <td>${damStorage}</td>
            <td>${damFlow}</td>
            <td>${damInflow}</td>
            <td>${hLevel}</td>
            <td>${hTemp}</td>
            <td>${hTurb}</td>
            <td>${hDO}</td>
            <td>${tide}</td>
            <td>${moon}</td>
            <td>${press}</td>
            <td>${statusCell}</td>
            <td>${weather}</td>
            <td>${temp}</td>
            <td>${pop}</td>
            <td>${rain}</td>
            <td>${wind}</td>
          </tr>`;
        });

        const cardCls = hasAlert ? "day-card has-alert" : "day-card";
        const reasonBadgeHtml = hasAlert
          ? `<span class="day-alert-badge">⚠ ${escapeHtml(alertReason)}</span>`
          : "";

        html += `
          <div class="${cardCls}">
            <div class="day-header">
              <div class="day-title">
                <span class="acc-arrow">▶</span>
                <span>${formatDateTitle(dt)}</span>
                ${reasonBadgeHtml}
              </div>
              <div class="day-count">${hourKeys.length}件</div>
            </div>
            <div class="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>日付 / 時間</th>
                    <th>瀬田川洗堰<br>全放流量</th>
                    <th>琵琶湖<br>水位</th>
                    <th>天ケ瀬ダム<br>貯水率</th>
                    <th>天ケ瀬ダム<br>放流量</th>
                    <th>天ケ瀬ダム<br>流入量</th>
                    <th>枚方<br>水位</th>
                    <th>枚方<br>水温</th>
                    <th>枚方<br>濁度</th>
                    <th>枚方<br>DO</th>
                    <th>潮周り</th>
                    <th>月齢</th>
                    <th>気圧</th>
                    <th>気象情報</th>
                    <th>天候</th>
                    <th>気温</th>
                    <th>降水%</th>
                    <th>降水量</th>
                    <th>風</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          </div>`;
      });

      container.innerHTML = html;

      container.querySelectorAll(".day-header").forEach(header => {
        header.addEventListener("click", () => {
          const body = header.nextElementSibling;
          const arrow = header.querySelector(".acc-arrow");
          if (body.style.display === "block") {
            body.style.display = "none";
            if (arrow) arrow.textContent = "▶";
          } else {
            body.style.display = "block";
            if (arrow) arrow.textContent = "▼";
          }
        });
      });

      container.querySelectorAll(".w-status-link").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          openWeatherModal(btn.dataset.date, btn.dataset.slot);
        });
      });
    }

    function exportCSV() {
      const matchedDates = Object.keys(allHistory)
        .filter(dt => dt.startsWith(currentYm + "-") && Object.keys(allHistory[dt] || {}).some(k => k.includes(":")))
        .sort();
      const headers = [
        "日付", "時間",
        "瀬田川洗堰全放流量", "琵琶湖水位",
        "天ケ瀬ダム貯水率", "天ケ瀬ダム放流量", "天ケ瀬ダム流入量",
        "枚方水位", "枚方水温", "枚方濁度", "枚方DO",
        "潮周り", "月齢", "気圧", "気象情報", "天候", "気温", "降水%", "降水量", "風"
      ];
      const lines = [headers.join(",")];

      matchedDates.forEach(dt => {
        const dayObj = allHistory[dt] || {};
        const alertReason = getDateAlertReason(dt);
        Object.keys(dayObj).filter(k => k.includes(":")).sort().forEach(hk => {
          const r = dayObj[hk] || {};
          const biwakoVal = (r.biwakoLevel !== undefined && r.biwakoLevel !== null && r.biwakoLevel !== "--") ? `${r.biwakoLevel} cm` : "";
          let wStatusCsv = r.weatherStatus ?? "";
          const rowReason = r.irregularReason || alertReason;
          if (rowReason && wStatusCsv && !wStatusCsv.includes(rowReason)) {
            wStatusCsv = `⚠ ${rowReason}（${wStatusCsv}）`;
          } else if (rowReason && !wStatusCsv) {
            wStatusCsv = `⚠ ${rowReason}`;
          }

          const row = [
            dt,
            hk,
            r.setagawaFlow ?? "",
            biwakoVal,
            r.amagaseStorage ?? "",
            r.amagaseFlow ?? "",
            r.amagaseInflow ?? "",
            r.hirakataLevel ?? "",
            r.hirakataWaterTemp ?? "",
            r.hirakataTurbidity ?? "",
            r.hirakataDO ?? "",
            r.tide ?? "",
            r.moon ?? "",
            r.pressure ?? "",
            wStatusCsv,
            r.weather ?? "",
            r.temp ?? "",
            r.pop ?? "",
            r.rain ?? "",
            r.wind ?? ""
          ].map(v => `"${String(v).replace(/"/g, '""')}"`);
          lines.push(row.join(","));
        });
      });

      const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `yodogawa_history_${currentYm || "all"}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }

    async function initHistory() {
      try {
        const [histRes, predMap] = await Promise.all([
          fetch("./history.json?t=" + Date.now(), { cache: "no-store" }),
          fetchLivePredictedReasons()
        ]);
        if (histRes.ok) {
          allHistory = await histRes.json();
        }
        livePredictedReasons = predMap || {};
      } catch (e) {
        console.error("history load error:", e);
      }

      const yearSelect = document.getElementById("select-year");
      const monthSelect = document.getElementById("select-month");

      populateYearOptions();
      populateMonthOptions(yearSelect.value, null);
      renderMonthData(monthSelect.value);

      yearSelect.addEventListener("change", () => {
        const prevMonthPart = monthSelect.value.split("-")[1];
        populateMonthOptions(yearSelect.value, prevMonthPart);
        renderMonthData(monthSelect.value);
      });

      monthSelect.addEventListener("change", () => {
        renderMonthData(monthSelect.value);
      });
    }

    document.getElementById("btn-export-csv").addEventListener("click", exportCSV);
    document.getElementById("btn-modal-close").addEventListener("click", closeWeatherModal);
    document.getElementById("weather-modal").addEventListener("click", (e) => {
      if (e.target.id === "weather-modal") closeWeatherModal();
    });

    initHistory();
  </script>
</body>
</html>
