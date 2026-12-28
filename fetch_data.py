import json
import math
import os
import re
import urllib.request
from collections import Counter
from datetime import datetime, timedelta, timezone
from urllib.parse import urljoin

JST = timezone(timedelta(hours=9))
DAYS_JP = ["日", "月", "火", "水", "木", "金", "土"]
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "ja,en-US;q=0.9,en;q=0.8"
}

def fetch_text(url, referer=None):
    req = urllib.request.Request(url, headers=HEADERS)
    if referer:
        req.add_header("Referer", referer)
    with urllib.request.urlopen(req, timeout=15) as res:
        raw = res.read()
        for enc in ("utf-8", "shift_jis", "euc-jp"):
            try:
                return raw.decode(enc)
            except UnicodeDecodeError:
                continue
        return raw.decode("utf-8", errors="ignore")

def calc_tide_and_moon(dt):
    jd = dt.timestamp() / 86400.0 + 2440587.5
    t = (jd - 2451545.0) / 36525.0
    l0 = (280.46646 + 36000.76983 * t) % 360
    m_sun = math.radians((357.52911 + 35999.05029 * t) % 360)
    sun_lon = (l0 + (1.914602 - 0.004817 * t) * math.sin(m_sun) + 0.019993 * math.sin(2 * m_sun)) % 360

    l_prime = (218.3165 + 481267.8813 * t) % 360
    d = math.radians((297.8502 + 445267.1115 * t) % 360)
    m_moon = math.radians((134.9634 + 477198.8676 * t) % 360)
    f = math.radians((93.2721 + 483202.0175 * t) % 360)
    moon_lon = (l_prime + 6.2886 * math.sin(m_moon) + 1.2740 * math.sin(2 * d - m_moon) + 0.6583 * math.sin(2 * d) + 0.2136 * math.sin(2 * m_moon) - 0.1851 * math.sin(m_sun) - 0.1143 * math.sin(2 * f)) % 360

    angle = (moon_lon - sun_lon) % 360
    if angle >= 336 or angle < 24 or (156 <= angle < 204):
        tide = "大潮"
    elif (24 <= angle < 72) or (132 <= angle < 156) or (204 <= angle < 252) or (312 <= angle < 336):
        tide = "中潮"
    elif (72 <= angle < 108) or (252 <= angle < 288):
        tide = "小潮"
    elif (108 <= angle < 120) or (288 <= angle < 300):
        tide = "長潮"
    else:
        tide = "若潮"

    age = (angle / 360.0) * 29.53059
    if age < 3.7 or age >= 25.8:
        m_name = "新月"
    elif age < 11.1:
        m_name = "上弦"
    elif age < 18.5:
        m_name = "満月"
    else:
        m_name = "下弦"
    return tide, f"{m_name}({age:.1f})"

def weather_emoji(code, precip=None):
    if code is None:
        return "--"
    if 51 <= code <= 55 and (precip is None or precip < 0.3):
        return "☁"
    if code == 0:
        return "☀"
    if code <= 2:
        return "🌤"
    if code == 3:
        return "☁"
    if code <= 48:
        return "🌫"
    if code <= 67:
        return "🌧"
    if code <= 77:
        return "❄"
    if code <= 82:
        return "🌦"
    return "⛈"

def weather_label_full(code, precip=None):
    if code is None:
        return "--"
    if 51 <= code <= 55 and (precip is None or precip < 0.3):
        return "☁ 曇り"
    if code == 0:
        return "☀ 快晴"
    if code <= 2:
        return "🌤 晴れ"
    if code == 3:
        return "☁ 曇り"
    if code <= 48:
        return "🌫 霧"
    if code <= 67:
        return "🌧 雨"
    if code <= 77:
        return "❄ 雪"
    if code <= 82:
        return "🌦 にわか雨"
    return "⛈ 雷雨"

def jma_weather_code_to_label(jma_code):
    c = str(jma_code or "")
    if not c:
        return None
    if c.startswith("100") or c in ("130", "131"):
        return "☀ 晴れ"
    if c.startswith("101") or c.startswith("110") or c.startswith("111"):
        return "🌤 晴時々曇"
    if c.startswith("102") or c.startswith("103") or c.startswith("112") or c.startswith("113"):
        return "🌦 晴一時雨"
    if c.startswith("104") or c.startswith("115"):
        return "🌨 晴一時雪"
    if c.startswith("200") or c in ("209", "231"):
        return "☁ 曇り"
    if c.startswith("201") or c.startswith("210") or c.startswith("211"):
        return "⛅ 曇時々晴"
    if c.startswith("202") or c.startswith("203") or c.startswith("212") or c.startswith("213") or c.startswith("214"):
        return "🌧 曇一時雨"
    if c.startswith("204") or c.startswith("205") or c.startswith("215") or c.startswith("216"):
        return "🌨 曇一時雪"
    if c.startswith("300") or c.startswith("308"):
        return "🌧 雨"
    if c.startswith("301") or c.startswith("311"):
        return "🌦 雨時々晴"
    if c.startswith("302") or c.startswith("313"):
        return "🌧 雨時々曇"
    if c.startswith("303") or c.startswith("304") or c.startswith("314"):
        return "🌨 雨か雪"
    if c.startswith("4"):
        return "❄ 雪"
    return None

def parse_jma_weekly_map(jma_fc):
    jmap = {}
    slot_pops = []
    if not isinstance(jma_fc, list) or len(jma_fc) < 2:
        return jmap, slot_pops

    short_block = jma_fc[0]
    if short_block and "timeSeries" in short_block:
        ts0 = short_block["timeSeries"][0]
        if ts0 and "timeDefines" in ts0 and "areas" in ts0 and ts0["areas"]:
            for i, td in enumerate(ts0["timeDefines"]):
                d_key = td[:10]
                code = ts0["areas"][0].get("weatherCodes", [])[i] if i < len(ts0["areas"][0].get("weatherCodes", [])) else ""
                lbl = jma_weather_code_to_label(code)
                if lbl:
                    jmap.setdefault(d_key, {})["weatherLabel"] = lbl
        if len(short_block["timeSeries"]) >= 2:
            ts1 = short_block["timeSeries"][1]
            if ts1 and "timeDefines" in ts1 and "areas" in ts1 and ts1["areas"]:
                t_defs = ts1["timeDefines"]
                pops = ts1["areas"][0].get("pops", [])
                for i, td in enumerate(t_defs):
                    d_key = td[:10]
                    if i < len(pops) and str(pops[i]).isdigit():
                        p_int = int(pops[i])
                        cur_p = jmap.setdefault(d_key, {}).get("popMax", 0)
                        jmap[d_key]["popMax"] = max(cur_p, p_int)
                        start_dt = datetime.fromisoformat(td)
                        end_dt = datetime.fromisoformat(t_defs[i + 1]) if (i + 1 < len(t_defs)) else (start_dt + timedelta(hours=6))
                        slot_pops.append((start_dt.timestamp(), end_dt.timestamp(), p_int))
        if len(short_block["timeSeries"]) >= 3:
            ts2 = short_block["timeSeries"][2]
            if ts2 and "timeDefines" in ts2 and "areas" in ts2 and ts2["areas"]:
                temps = ts2["areas"][0].get("temps", [])
                for i, td in enumerate(ts2["timeDefines"]):
                    d_key = td[:10]
                    if i < len(temps) and temps[i] != "":
                        try:
                            t_val = float(temps[i])
                            jmap.setdefault(d_key, {})
                            if "T00:00" in td:
                                jmap[d_key]["tempMin"] = t_val
                            elif "T09:00" in td:
                                jmap[d_key]["tempMax"] = t_val
                        except ValueError:
                            pass

    weekly_block = jma_fc[1]
    if weekly_block and "timeSeries" in weekly_block and len(weekly_block["timeSeries"]) >= 2:
        ts_w = weekly_block["timeSeries"][0]
        ts_t = weekly_block["timeSeries"][1]
        t_defs = ts_w.get("timeDefines", [])
        area_w = ts_w["areas"][0]
        area_t = ts_t["areas"][0]
        for i, td in enumerate(t_defs):
            d_key = td[:10]
            jmap.setdefault(d_key, {})
            w_code = area_w.get("weatherCodes", [])[i] if i < len(area_w.get("weatherCodes", [])) else ""
            lbl = jma_weather_code_to_label(w_code)
            if lbl:
                jmap[d_key]["weatherLabel"] = lbl
            pop_s = area_w.get("pops", [])[i] if i < len(area_w.get("pops", [])) else ""
            if str(pop_s).isdigit():
                jmap[d_key]["popMax"] = int(pop_s)
            min_s = area_t.get("tempsMin", [])[i] if i < len(area_t.get("tempsMin", [])) else ""
            max_s = area_t.get("tempsMax", [])[i] if i < len(area_t.get("tempsMax", [])) else ""
            if min_s != "":
                try:
                    jmap[d_key]["tempMin"] = float(min_s)
                except ValueError:
                    pass
            if max_s != "":
                try:
                    jmap[d_key]["tempMax"] = float(max_s)
                except ValueError:
                    pass

    for d_key, info in jmap.items():
        if "tempMax" in info and "tempMin" in info and info["tempMax"] == info["tempMin"]:
            del info["tempMin"]

    return jmap, slot_pops

def resolve_hourly_pop(iso_str, raw_pop, slot_pops, jma_daily_map):
    if raw_pop is not None:
        return raw_pop
    dt_obj = datetime.fromisoformat(f"{iso_str}+09:00")
    ts = dt_obj.timestamp()
    for st, ed, p in slot_pops:
        if st <= ts < ed:
            return p
    d_key = iso_str[:10]
    if d_key in jma_daily_map and "popMax" in jma_daily_map[d_key]:
        return jma_daily_map[d_key]["popMax"]
    return None

def wind_dir_name(deg):
    if deg is None:
        return "--"
    dirs = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"]
    return dirs[int((deg + 22.5) // 45.0) % 8]

def wind_text(deg, spd):
    if deg is None or spd is None:
        return "--"
    arrows = ["↓", "↙", "←", "↖", "↑", "↗", "→", "↘"]
    idx = int((deg + 22.5) // 45.0) % 8
    return f"{wind_dir_name(deg)}{arrows[idx]}{spd:.1f}m/s"

def parse_float(val):
    if val is None:
        return None
    s = str(val).strip()
    if s in ("", "-", "--", "---", "null", "None", "欠測", "閉局"):
        return None
    try:
        return float(s)
    except ValueError:
        return None

def format_signed_cm(cm_val):
    iv = round(cm_val)
    if iv > 0:
        return f"+{iv}"
    return f"{iv}"

def get_slot_info(dt):
    h = dt.hour
    if h < 11:
        return "00-10", "AM00:00〜10:59（前日17:00発表基準）"
    elif h < 17:
        return "11-16", "AM11:00〜PM16:59（当日11:00発表基準）"
    else:
        return "17-23", "PM17:00〜23:59（当日17:00発表基準）"

def amedas_val(obs_dict, key):
    arr = obs_dict.get(key)
    if isinstance(arr, list) and len(arr) >= 2 and arr[0] is not None and arr[1] == 0:
        return arr[0]
    return None

def fetch_jma_amedas_snapshot():
    """
    気象庁公式アメダスJSONから実測値を取得:
    - 枚方アメダス (62037): 気温・風向・風速・降水量
    - 大阪管区気象台 (62078): 海面更正気圧（現在値＋3時間前実測値）・予備の気温/風/降水量
    """
    res = {
        "temp": None,
        "windDeg": None,
        "windSpd": None,
        "rain1h": None,
        "pressure": None,
        "pressureDiff3h": None,
        "obsTime": None
    }
    try:
        latest_str = fetch_text("https://www.jma.go.jp/bosai/amedas/data/latest_time.txt").strip()
        latest_dt = datetime.fromisoformat(latest_str)
        res["obsTime"] = latest_dt.strftime("%Y-%m-%d %H:%M")

        cur_url = f"https://www.jma.go.jp/bosai/amedas/data/map/{latest_dt.strftime('%Y%m%d%H%M%S')}.json"
        cur_map = json.loads(fetch_text(cur_url))

        hirakata = cur_map.get("62037", {})
        osaka = cur_map.get("62078", {})

        # 枚方アメダス優先（欠測時は大阪管区気象台で補完）
        t_val = amedas_val(hirakata, "temp")
        if t_val is None:
            t_val = amedas_val(osaka, "temp")
        res["temp"] = t_val

        w_spd = amedas_val(hirakata, "wind")
        w_dir16 = amedas_val(hirakata, "windDirection")
        if w_spd is None:
            w_spd = amedas_val(osaka, "wind")
            w_dir16 = amedas_val(osaka, "windDirection")
        res["windSpd"] = w_spd
        if w_dir16 is not None and 1 <= int(w_dir16) <= 16:
            res["windDeg"] = int(w_dir16) * 22.5

        r_1h = amedas_val(hirakata, "precipitation1h")
        if r_1h is None:
            r_1h = amedas_val(osaka, "precipitation1h")
        res["rain1h"] = r_1h

        # 海面更正気圧は大阪管区気象台（62078）の実測値
        p_now = amedas_val(osaka, "normalPressure")
        if p_now is None:
            p_now = amedas_val(osaka, "pressure")
        res["pressure"] = p_now

        if p_now is not None:
            prev3_dt = latest_dt - timedelta(hours=3)
            prev3_url = f"https://www.jma.go.jp/bosai/amedas/data/map/{prev3_dt.strftime('%Y%m%d%H%M%S')}.json"
            try:
                prev3_map = json.loads(fetch_text(prev3_url))
                osaka_prev3 = prev3_map.get("62078", {})
                p_prev3 = amedas_val(osaka_prev3, "normalPressure")
                if p_prev3 is None:
                    p_prev3 = amedas_val(osaka_prev3, "pressure")
                if p_prev3 is not None:
                    res["pressureDiff3h"] = p_now - p_prev3
            except Exception:
                pass
    except Exception as e:
        print("[JMA AMEDAS ERR]", e)
    return res

def detect_irregular_reasons_by_date(hourly, daily, jma_overview, today_key, jma_daily_map):
    reasons_map = {}
    alerts_list = []
    d_times = daily.get("time", [])
    h_times = hourly.get("time", [])
    press_list = hourly.get("pressure_msl", [])
    prec_list = hourly.get("precipitation", [])
    h_code_list = hourly.get("weather_code", [])

    prev_noon_p = None
    for d_idx, d_str in enumerate(d_times):
        _, mm, dd = map(int, d_str.split("-"))
        w_idx = (datetime(int(d_str[:4]), mm, dd, tzinfo=JST).weekday() + 1) % 7
        day_lbl = f"{mm}/{dd}({DAYS_JP[w_idx]})"
        jma_day = jma_daily_map.get(d_str, {})
        noon_key = f"{d_str}T12:00"
        noon_p = round(press_list[h_times.index(noon_key)]) if (noon_key in h_times and press_list[h_times.index(noon_key)] is not None) else None
        p_diff = (noon_p - prev_noon_p) if (noon_p is not None and prev_noon_p is not None) else 0

        w_code = daily["weather_code"][d_idx]
        t_max = jma_day.get("tempMax", daily["temperature_2m_max"][d_idx])
        t_min = jma_day.get("tempMin", daily["temperature_2m_min"][d_idx])
        w_max = daily["wind_speed_10m_max"][d_idx] or 0
        w_dir = wind_dir_name(daily["wind_direction_10m_dominant"][d_idx])
        daily_rain = (daily.get("precipitation_sum", [0] * len(d_times))[d_idx]) or 0
        weather_str = jma_day.get("weatherLabel") or weather_label_full(w_code, daily_rain)

        max_h_rain = 0.0
        has_thunder = False
        for h_idx, ht in enumerate(h_times):
            if ht.startswith(d_str):
                r_val = prec_list[h_idx] if h_idx < len(prec_list) and prec_list[h_idx] is not None else 0
                c_val = h_code_list[h_idx] if h_idx < len(h_code_list) and h_code_list[h_idx] is not None else 0
                if r_val > max_h_rain:
                    max_h_rain = r_val
                if c_val >= 95:
                    has_thunder = True

        day_reasons = []
        if p_diff <= -10 or (noon_p is not None and noon_p <= 996):
            day_reasons.append("爆弾低気圧・急低下")
            alerts_list.append({
                "title": f"警告！爆弾低気圧・急速な気圧低下が {day_lbl} 頃に発生する可能性があります！",
                "detail": f"日中気圧が前日比 {p_diff}hPa（{noon_p}hPa）まで急降下する予測です。荒天や強風に警戒してください。"
            })

        is_winter = mm in (12, 1, 2, 3)
        is_snow = ("雪" in weather_str) or (71 <= w_code <= 77) or w_code in (85, 86)
        if is_winter and (is_snow or (t_min <= -0.5 and p_diff >= 5) or (t_min <= -2.0 and t_max <= 7.0)):
            day_reasons.append("冬将軍到来")
            diff_note = f"前日比+{p_diff}hPaの気圧上昇とともに" if p_diff >= 4 else ""
            alerts_list.append({
                "title": f"警告！冬将軍（強い寒波・冬型気圧配置）が {day_lbl} 頃に到来する可能性があります！",
                "detail": f"{diff_note}最低気温 {t_min:.1f}℃・最高 {t_max:.1f}℃（{weather_str} / {w_dir} {w_max:.1f}m/s）の強い冷え込み予測です。"
            })

        if max_h_rain >= 15.0 or daily_rain >= 45.0 or has_thunder:
            day_reasons.append("ゲリラ豪雨・雷雨" if has_thunder else "豪雨警戒")
            rain_lbl = "雷を伴う激しい雨（スコール・ゲリラ豪雨）" if has_thunder else "まとまった大雨・豪雨"
            alerts_list.append({
                "title": f"警告！{rain_lbl}が {day_lbl} 頃に発生する可能性があります！",
                "detail": f"時間最大降水量 {max_h_rain:.1f}mm / 日降水量 {daily_rain:.1f}mm が予測されています。急な増水に注意してください。"
            })

        if mm in (2, 3) and w_dir in ("南", "南東", "南西") and w_max >= 8.5 and t_max >= 14.0:
            day_reasons.append("春一番・強風")
            alerts_list.append({
                "title": f"警告！春一番（暖かく強い南風）が {day_lbl} 頃に吹く可能性があります！",
                "detail": f"{w_dir}の最大風速 {w_max:.1f}m/s・最高気温 {t_max:.1f}℃ の予測です。突風や急な気温上昇に注意してください。"
            })
        elif w_max >= 10.0:
            day_reasons.append("暴風警戒")
            alerts_list.append({
                "title": f"警告！暴風レベルの強風が {day_lbl} 頃に吹く可能性があります！",
                "detail": f"{w_dir}の最大風速 {w_max:.1f}m/s が予測されています。"
            })

        if day_reasons:
            reasons_map[d_str] = day_reasons

        if noon_p is not None:
            prev_noon_p = noon_p

    if jma_overview:
        for kw, lbl, full_lbl in [
            ("線状降水帯", "線状降水帯", "線状降水帯による猛烈な大雨"),
            ("台風", "台風接近", "台風の接近・通過"),
            ("熱帯低気圧", "熱帯低気圧", "熱帯低気圧の接近"),
            ("黄砂", "黄砂飛来", "黄砂の飛来"),
            ("フェーン現象", "フェーン現象", "フェーン現象による異常高温")
        ]:
            if kw in jma_overview:
                reasons_map.setdefault(today_key, [])
                if lbl not in reasons_map[today_key]:
                    reasons_map[today_key].insert(0, lbl)
                alerts_list.insert(0, {
                    "title": f"警告！{full_lbl}が直近（今日〜明日頃）に発生する可能性があります！",
                    "detail": f"気象庁の最新気象概況に「{kw}」に関する記述が発表されています。"
                })

    return reasons_map, alerts_list

def build_meteorological_report(hourly, cur_idx, daily, slot_pops, jma_daily_map, amedas_obs):
    press_list = hourly.get("pressure_msl", [])
    cur_press = amedas_obs.get("pressure") if amedas_obs.get("pressure") is not None else press_list[cur_idx]
    prev3_press = press_list[cur_idx - 3] if cur_idx >= 3 else cur_press
    next6_press = press_list[cur_idx + 6] if (cur_idx + 6 < len(press_list)) else cur_press
    diff_past3h = amedas_obs.get("pressureDiff3h") if amedas_obs.get("pressureDiff3h") is not None else (cur_press - prev3_press)
    diff_next6h = next6_press - cur_press

    wind_deg = amedas_obs.get("windDeg") if amedas_obs.get("windDeg") is not None else hourly.get("wind_direction_10m", [])[cur_idx]
    wind_spd = amedas_obs.get("windSpd") if amedas_obs.get("windSpd") is not None else hourly.get("wind_speed_10m", [])[cur_idx]
    dir_name = wind_dir_name(wind_deg)
    temp_now = amedas_obs.get("temp") if amedas_obs.get("temp") is not None else hourly.get("temperature_2m", [])[cur_idx]
    pop_list = hourly.get("precipitation_probability", [])
    raw_pop_now = pop_list[cur_idx] if cur_idx < len(pop_list) else None
    pop_now = resolve_hourly_pop(hourly["time"][cur_idx], raw_pop_now, slot_pops, jma_daily_map)
    cloud_list = hourly.get("cloud_cover", [])
    dew_list = hourly.get("dew_point_2m", [])
    cloud_now = cloud_list[cur_idx] if cur_idx < len(cloud_list) else None
    dew_now = dew_list[cur_idx] if cur_idx < len(dew_list) else None

    if cur_press >= 1022 and abs(diff_past3h) < 1.2 and diff_next6h >= -1.5:
        synoptic = f"海面更正気圧は{round(cur_press)}hPa（大阪管区気象台実測）と優勢な高気圧圏内に位置し、気圧傾度が緩やかで安定した気圧配置です。"
    elif diff_past3h <= -2.0 or diff_next6h <= -3.5:
        rate_str = f"今後6時間で{diff_next6h:.1f}hPaの低下が見込まれ" if diff_next6h <= -3.5 else f"直近3時間で{diff_past3h:.1f}hPa下降しており"
        synoptic = f"気圧は{round(cur_press)}hPa（大阪管区気象台実測）で、{rate_str}、気圧の谷や低気圧・前線の接近による上昇気流が強まる局面です。"
    elif diff_past3h >= 2.0 and dir_name in ("西", "北西", "北"):
        synoptic = f"低気圧の東進に伴い直近3時間で+{diff_past3h:.1f}hPaと急上昇（現在{round(cur_press)}hPa）しており、西高東低の冬型気圧配置や大陸高気圧の張り出しへ移行しています。"
    elif cur_press <= 1008:
        synoptic = f"気圧は{round(cur_press)}hPa（大阪管区気象台実測）と低気圧圏内にあり、大気の状態が不安定で雲が広がりやすい気圧配置です。"
    else:
        trend_word = "緩やかな下降傾向" if diff_next6h < -1.0 else ("緩やかな上昇傾向" if diff_next6h > 1.0 else "横ばい圏内")
        sign_str = "+" if diff_next6h >= 0 else ""
        synoptic = f"気圧は{round(cur_press)}hPa（大阪管区気象台実測）で推移しており、目先6時間は{trend_word}（{sign_str}{diff_next6h:.1f}hPa）です。"

    if wind_spd >= 5.5:
        air_mass = f"枚方アメダスでは{dir_name}よりの強い季節風（{wind_spd:.1f}m/s）を観測しており、寒気移流や気圧傾度の増大が顕著です。"
    elif wind_spd >= 2.5:
        air_mass = f"地上風は{dir_name}の風{wind_spd:.1f}m/s（枚方アメダス実測）で、淀川流域の地形に沿った安定した気流が流れています。"
    else:
        air_mass = f"地上風は{dir_name} {wind_spd:.1f}m/s（枚方アメダス実測）と弱く、局地的な風系が主体で対流は穏やかです。"

    thermo = f"現在の気温は{temp_now:.1f}℃（枚方アメダス実測）"
    if dew_now is not None:
        spread = temp_now - dew_now
        dry_label = "空気が乾燥" if spread >= 8.0 else ("湿潤な空気" if spread <= 2.5 else "適度な湿度")
        thermo += f"（露点温度{dew_now:.1f}℃・{dry_label}）"
    pop_str = f"（降水確率{pop_now}%）" if pop_now is not None else ""
    if cloud_now is not None:
        thermo += f"、全雲量は{cloud_now}%で"
        if cloud_now <= 20:
            thermo += f"放射冷却や日射による昼夜の日較差が大きくなりやすい状況です{pop_str}。"
        elif cloud_now >= 80:
            thermo += f"厚い雲に覆われ日較差が抑えられています{pop_str}。"
        else:
            thermo += f"雲が点在する空模様です{pop_str}。"
    else:
        thermo += f"{pop_str}。"

    weekly_trend = ""
    d_times = daily.get("time", [])
    h_times = hourly.get("time", [])
    if len(d_times) >= 2:
        max_p, min_p = -9999, 9999
        max_day, min_day = "", ""
        for d_str in d_times:
            noon_key = f"{d_str}T12:00"
            if noon_key in h_times and press_list[h_times.index(noon_key)] is not None:
                p = round(press_list[h_times.index(noon_key)])
                _, mm, dd = map(int, d_str.split("-"))
                if p > max_p:
                    max_p, max_day = p, f"{mm}/{dd}"
                if p < min_p:
                    min_p, min_day = p, f"{mm}/{dd}"
        if max_p > -9999 and min_p < 9999:
            amp = max_p - min_p
            weekly_trend = f"向こう7日間の気圧振幅は{amp}hPa（ピーク: {max_day}の{max_p}hPa ／ ボトム: {min_day}の{min_p}hPa）と予想され、{min_day}前後に低気圧・気圧の谷の通過に伴う天候変化が見込まれます。"

    return f"{synoptic} {air_mass} {thermo} {weekly_trend}".strip()

now = datetime.now(JST)
tide_str, moon_str = calc_tide_and_moon(now)
slot_key, slot_label = get_slot_info(now)

prev_setagawa_flow = None
prev_biwako_level = None
if os.path.exists("data.json"):
    try:
        with open("data.json", "r", encoding="utf-8") as f:
            old_d = json.load(f)
            if old_d.get("setagawaFlow") not in (None, "", "--", "--.--"):
                prev_setagawa_flow = str(old_d["setagawaFlow"])
            if old_d.get("biwakoLevel") not in (None, "", "--", "--.--"):
                prev_biwako_level = str(old_d["biwakoLevel"])
    except Exception:
        pass

data = {
    "updatedAt": now.strftime("%m/%d %H:%M"),
    "dateKey": now.strftime("%Y-%m-%d"),
    "hourKey": now.strftime("%H:00"),
    "weatherSlot": slot_key,
    "tide": tide_str,
    "moon": moon_str,
    "pressure": "----hPa",
    "pressureTrend": "",
    "weatherStatus": "平常",
    "irregularReason": "",
    "irregularAlerts": [],
    "weather": "--",
    "temp": "--",
    "pop": "--",
    "rain": "--",
    "wind": "--",
    "setagawaFlow": prev_setagawa_flow or "--.--",
    "biwakoLevel": prev_biwako_level or "--",
    "amagaseFlow": "--.--",
    "amagaseStorage": "--.--%【---- (20000 x 10³m³)】",
    "amagaseInflow": "--.--",
    "hirakataLevel": "--.--",
    "hirakataWaterTemp": "--°C",
    "hirakataTurbidity": "--度",
    "hirakataDO": "--mg/L",
    "hirakataUpdatedAt": "--/-- --:--",
    "weatherAnalysis": "",
    "dailyForecast": [],
    "jmaWeekly": [],
    "hourlyForecast": []
}

base = now.replace(minute=(now.minute // 10) * 10, second=0, microsecond=0)
referer_wq = "https://www.river.go.jp/kawabou/pc/tm?ofcCd=22068&itmkndCd=006&obsCd=00003"

# 1. 国交省 river.go.jp 枚方大橋左岸 水質テレメトリー
check_times = [now.replace(minute=0, second=0, microsecond=0) - timedelta(hours=h) for h in range(5)]
for m in range(18):
    dt = base - timedelta(minutes=m * 10)
    if dt not in check_times:
        check_times.append(dt)

for dt in check_times:
    ymd = dt.strftime("%Y%m%d")
    hm = dt.strftime("%H%M")
    url = f"https://www.river.go.jp/kawabou/file/files/tmlist/qwtr/{ymd}/{hm}/2206800600003.json"
    try:
        txt = fetch_text(url, referer=referer_wq)
        obj = json.loads(txt)
        obs = obj.get("obsValue", {})

        wt = parse_float(obs.get("wtrtmp"))
        tb = parse_float(obs.get("turbdty"))
        do_val = parse_float(obs.get("dox"))

        if wt is not None:
            data["hirakataWaterTemp"] = f"{wt:.1f}°C"
        if tb is not None:
            data["hirakataTurbidity"] = f"{tb:.1f}度"
        if do_val is not None:
            data["hirakataDO"] = f"{do_val:.1f}mg/L"

        obs_time = obs.get("obsTime") or dt.strftime("%Y/%m/%d %H:%M")
        if isinstance(obs_time, str) and len(obs_time) >= 16:
            data["hirakataUpdatedAt"] = f"{obs_time[5:10]} {obs_time[11:16]}"
        else:
            data["hirakataUpdatedAt"] = dt.strftime("%m/%d %H:%M")
        break
    except Exception:
        continue

# 2. 国交省 淀川河川事務所 枚方水位
suii_url = "https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html"
try:
    suii_html = fetch_text(suii_url)
    no_script = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", suii_html, flags=re.I | re.S)
    body_text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", no_script)).strip()

    sub = body_text[body_text.find("時間毎"):] if "時間毎" in body_text else body_text
    pairs = re.findall(r"(\d{1,2}:\d{2})\s+([+-]?\d+\.\d{2})", sub)
    valid_pairs = [(t_str, float(w_str)) for t_str, w_str in pairs if -10.0 <= float(w_str) <= 20.0]

    if valid_pairs:
        _, latest_wl = valid_pairs[-1]
        data["hirakataLevel"] = f"{latest_wl:.2f}"
except Exception as e:
    print("[SUII ERR]", e)

# 3. 琵琶湖水位（水資源機構）＆ 瀬田川洗堰 全放流量（国交省 琵琶湖河川事務所）
try:
    w_html = fetch_text("https://www.water.go.jp/kansai/biwako/", referer="https://www.water.go.jp/")
    w_plain = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", w_html)).strip()
    m_wl = re.search(r"(?:琵琶湖水位|湖水位|水位)\s*[：:]?\s*([+-]?\d+(?:\.\d+)?)\s*cm", w_plain)
    if m_wl:
        data["biwakoLevel"] = format_signed_cm(float(m_wl.group(1)))
except Exception as e:
    print("[WATER.GO.JP LVL ERR]", e)

biwako_top_url = "https://www.kkr.mlit.go.jp/biwako/index.html"
try:
    b_html = fetch_text(biwako_top_url, referer="https://www.kkr.mlit.go.jp/biwako/")
    xml_paths = re.findall(r'data-xml=["\']([^"\']+)["\']', b_html, flags=re.I)

    for x_path in xml_paths:
        x_url = urljoin(biwako_top_url, x_path)
        try:
            x_txt = fetch_text(x_url, referer=biwako_top_url)
            m_hyd = re.search(r'class=["\'][^"\']*hyd_txt02[^"\']*["\'][^>]*>\s*([+-]?\d+(?:\.\d+)?)', x_txt, flags=re.I)
            if m_hyd:
                data["setagawaFlow"] = m_hyd.group(1)
                break
            x_plain = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", x_txt)).strip()
            m_lbl = re.search(r"(?:現在の)?洗堰放流量\s*([+-]?\d+(?:\.\d+)?)", x_plain)
            if m_lbl:
                data["setagawaFlow"] = m_lbl.group(1)
                break
        except Exception:
            continue
except Exception as e:
    print("[BIWAKO KKR ERR]", e)

# 4. 国交省 river.go.jp 天ケ瀬ダム 放流量・貯水量・流入量
for i in range(7):
    dt = base - timedelta(minutes=i * 10)
    url = f"https://www.river.go.jp/kawabou/file/files/tmlist/dam/{dt.strftime('%Y%m%d')}/{dt.strftime('%H%M')}/2206700700001.json"
    try:
        txt = fetch_text(url, referer="https://www.river.go.jp/kawabou/pcfull/tm")
        obj = json.loads(txt)
        obs = obj.get("obsValue", {})

        disch = parse_float(obs.get("allDisch"))
        inflow = parse_float(obs.get("allSink"))
        stor = parse_float(obs.get("storCap"))

        if disch is not None:
            data["amagaseFlow"] = f"{disch:.2f}"
        if inflow is not None:
            data["amagaseInflow"] = f"{inflow:.2f}"
        if stor is not None:
            stor_int = round(stor)
            pct = (stor / 20000.0) * 100.0
            data["amagaseStorage"] = f"{pct:.2f}%【{stor_int} (20000 x 10³m³)】"

        if any(x is not None for x in (disch, inflow, stor)):
            break
    except Exception:
        continue

# 5. 気象庁 公式アメダス実測値（枚方 62037 ＆ 大阪管区気象台 62078）
amedas_obs = fetch_jma_amedas_snapshot()

# 6. 気象庁 概況 ＆ 公式週間天気予報
overview = ""
jma_daily_map = {}
slot_pops = []
jma_lines = []
try:
    red = ["線状降水帯", "台風", "爆弾低気圧", "急速に発達する低気圧", "暴風", "竜巻", "記録的短時間大雨", "非常に激しい雨", "猛烈な雨"]
    orange = ["強い寒気", "冬型の気圧配置", "南岸低気圧", "メイストーム", "春一番", "木枯らし", "梅雨前線", "秋雨前線", "ゲリラ豪雨", "大雨", "大雪"]
    yellow = ["放射冷却", "寒の戻り", "低気圧が接近", "低気圧の接近", "気圧の谷", "寒冷前線", "温暖前線", "停滞前線", "熱帯低気圧", "台風一過", "猛暑日", "酷暑", "強風", "黄砂", "フェーン現象", "移動性高気圧", "積雪"]

    jma_obj = json.loads(fetch_text("https://www.jma.go.jp/bosai/forecast/data/overview_forecast/270000.json"))
    overview = jma_obj.get("text", "").strip()
    osaka_part = overview.split("大阪府では")[1].split("\n\n")[0] if "大阪府では" in overview else overview

    r = [k for k in red if k in osaka_part]
    o = [k for k in orange if k in osaka_part]
    y = [k for k in yellow if k in osaka_part]
    if r:
        data["weatherStatus"] = f"⚠ {'・'.join(r[:2])}"
    elif o:
        data["weatherStatus"] = f"▲ {'・'.join(o[:2])}"
    elif y:
        data["weatherStatus"] = f"● {'・'.join(y[:2])}"
    elif "高気圧に覆われ" in osaka_part:
        data["weatherStatus"] = "高気圧（安定）"
    else:
        data["weatherStatus"] = "平常"
except Exception as e:
    print("jma overview error:", e)

try:
    jma_fc = json.loads(fetch_text("https://www.jma.go.jp/bosai/forecast/data/forecast/270000.json"))
    jma_daily_map, slot_pops = parse_jma_weekly_map(jma_fc)
    if isinstance(jma_fc, list) and len(jma_fc) >= 2:
        weekly_block = jma_fc[1]
        pub_time = weekly_block.get("reportDatetime", "")[:16].replace("T", " ")
        ts_w = weekly_block["timeSeries"][0]
        ts_t = weekly_block["timeSeries"][1]
        t_defs = ts_w.get("timeDefines", [])
        area_w = ts_w["areas"][0]
        area_t = ts_t["areas"][0]

        jma_lines = [f"発表日時: {pub_time}（気象庁 大阪管区気象台 週間天気予報）"]
        for i, td in enumerate(t_defs):
            d_key = td[:10]
            fb = jma_daily_map.get(d_key, {})
            dt_d = datetime.fromisoformat(td)
            w_idx = (dt_d.weekday() + 1) % 7
            md = f"{dt_d.month}/{dt_d.day}({DAYS_JP[w_idx]})"

            raw_p = area_w.get("pops", [])[i] if i < len(area_w.get("pops", [])) and area_w["pops"][i] != "" else fb.get("popMax", "--")
            rel_v = area_w.get("reliabilities", [])[i] if i < len(area_w.get("reliabilities", [])) and area_w["reliabilities"][i] != "" else ""
            raw_min = area_t.get("tempsMin", [])[i] if i < len(area_t.get("tempsMin", [])) and area_t["tempsMin"][i] != "" else fb.get("tempMin", "--")
            raw_max = area_t.get("tempsMax", [])[i] if i < len(area_t.get("tempsMax", [])) and area_t["tempsMax"][i] != "" else fb.get("tempMax", "--")
            rel_str = f"［信頼度:{rel_v}］" if rel_v else ""
            jma_lines.append(f"・{md}：降水確率 {raw_p}% ／ 最低 {raw_min}℃・最高 {raw_max}℃ {rel_str}".strip())
    data["jmaWeekly"] = jma_lines
except Exception as e:
    print("jma weekly error:", e)

# 7. Open-Meteo 気象庁数値予報モデル（models=jma_seamless）＋ 気象庁アメダス実測値の統合
weather_report_snapshot = {
    "slotKey": slot_key,
    "slotLabel": slot_label,
    "capturedAt": now.strftime("%Y-%m-%d %H:%M"),
    "analysisText": "",
    "dailyForecast": [],
    "jmaWeekly": jma_lines
}
irregular_reasons_by_date = {}

try:
    om_url = "https://api.open-meteo.com/v1/forecast?latitude=34.705&longitude=135.623&models=jma_seamless&hourly=temperature_2m,dew_point_2m,precipitation_probability,precipitation,weather_code,cloud_cover,wind_direction_10m,wind_speed_10m,pressure_msl&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant&wind_speed_unit=ms&timezone=Asia%2FTokyo&forecast_days=7"
    om = json.loads(fetch_text(om_url))
    h = om.get("hourly", {})
    daily = om.get("daily", {})
    times = h.get("time", [])
    cur_key = now.strftime("%Y-%m-%dT%H:00")
    if cur_key in times:
        idx = times.index(cur_key)

        # 海面気圧：大阪管区気象台（62078）の実測値を最優先
        p = amedas_obs.get("pressure") if amedas_obs.get("pressure") is not None else h.get("pressure_msl", [])[idx]
        p_diff3 = amedas_obs.get("pressureDiff3h")
        if p_diff3 is None and p is not None and idx >= 3 and h["pressure_msl"][idx - 3] is not None:
            p_diff3 = p - h["pressure_msl"][idx - 3]

        if p is not None:
            data["pressure"] = f"{round(p)}hPa"
            if p_diff3 is not None:
                data["pressureTrend"] = f"↑ +{p_diff3:.1f}" if p_diff3 >= 0 else f"↓ {p_diff3:.1f}"

        # 気温・降水量・風向風速：枚方アメダス（62037）の実測値を最優先
        tp = amedas_obs.get("temp") if amedas_obs.get("temp") is not None else h.get("temperature_2m", [])[idx]
        rn = amedas_obs.get("rain1h") if amedas_obs.get("rain1h") is not None else (h.get("precipitation", [])[idx] if idx < len(h.get("precipitation", [])) else None)
        wd = amedas_obs.get("windDeg") if amedas_obs.get("windDeg") is not None else h.get("wind_direction_10m", [])[idx]
        ws = amedas_obs.get("windSpd") if amedas_obs.get("windSpd") is not None else h.get("wind_speed_10m", [])[idx]

        wc = h.get("weather_code", [])[idx]
        if rn is not None and rn > 0.0 and (wc is None or wc < 51):
            wc = 61  # アメダスで実測降水ありの場合は雨アイコンに補正

        raw_pp = h.get("precipitation_probability", [])[idx] if idx < len(h.get("precipitation_probability", [])) else None
        pp = resolve_hourly_pop(cur_key, raw_pp, slot_pops, jma_daily_map)

        data["weather"] = weather_emoji(wc, rn)
        if tp is not None:
            data["temp"] = f"{tp:.1f}℃"
        if pp is not None:
            data["pop"] = f"{pp}%"
        if rn is not None:
            data["rain"] = f"{rn:.1f}mm"
        data["wind"] = wind_text(wd, ws)

        report_txt = build_meteorological_report(h, idx, daily, slot_pops, jma_daily_map, amedas_obs)
        data["weatherAnalysis"] = report_txt
        weather_report_snapshot["analysisText"] = report_txt

        start_i = max(0, idx - 3)
        end_i = min(len(times), idx + 12)
        for i in range(start_i, end_i):
            dt_i = datetime.fromisoformat(f"{times[i]}+09:00")
            w_idx_i = (dt_i.weekday() + 1) % 7
            lbl_i = f"{dt_i.month}/{dt_i.day} {DAYS_JP[w_idx_i]} {dt_i.hour:02d}時"
            rp_i = h["precipitation_probability"][i] if i < len(h.get("precipitation_probability", [])) else None
            pop_i = resolve_hourly_pop(times[i], rp_i, slot_pops, jma_daily_map)
            rn_i = h["precipitation"][i] if i < len(h.get("precipitation", [])) else None
            data["hourlyForecast"].append({
                "timeKey": times[i],
                "label": lbl_i,
                "icon": weather_emoji(h["weather_code"][i], rn_i),
                "temp": f"{h['temperature_2m'][i]:.1f}℃",
                "pop": f"{pop_i}%" if pop_i is not None else "--",
                "rain": f"{rn_i:.1f}mm" if rn_i is not None else "--",
                "wind": wind_text(h["wind_direction_10m"][i], h["wind_speed_10m"][i])
            })

    irregular_reasons_by_date, alerts_list = detect_irregular_reasons_by_date(h, daily, overview, data["dateKey"], jma_daily_map)
    data["irregularAlerts"] = alerts_list
    today_reasons = irregular_reasons_by_date.get(data["dateKey"], [])
    if today_reasons:
        reason_str = "・".join(today_reasons)
        data["irregularReason"] = reason_str
        if reason_str not in data["weatherStatus"]:
            data["weatherStatus"] = f"⚠ {reason_str}（{data['weatherStatus']}）"

    d_times = daily.get("time", [])
    prev_noon_p = None
    for d_idx, d_str in enumerate(d_times):
        yy, mm, dd = map(int, d_str.split("-"))
        dt_obj = datetime(yy, mm, dd, tzinfo=JST)
        w_idx = (dt_obj.weekday() + 1) % 7
        day_lbl = f"{mm}/{dd}({DAYS_JP[w_idx]})"
        jma_day = jma_daily_map.get(d_str, {})

        noon_key = f"{d_str}T12:00"
        noon_p = round(h["pressure_msl"][times.index(noon_key)]) if (noon_key in times and h["pressure_msl"][times.index(noon_key)] is not None) else None
        p_diff = (noon_p - prev_noon_p) if (noon_p is not None and prev_noon_p is not None) else None
        if noon_p is not None:
            prev_noon_p = noon_p

        day_w_label = jma_day.get("weatherLabel")
        day_pop = jma_day.get("popMax")
        if day_w_label is None or day_pop is None:
            day_labels = []
            max_dp = 0
            for hh in range(6, 22):
                hk = f"{d_str}T{hh:02d}:00"
                if hk in times:
                    hi = times.index(hk)
                    c_val = h["weather_code"][hi]
                    rn_v = h["precipitation"][hi] if hi < len(h.get("precipitation", [])) else 0
                    day_labels.append(weather_label_full(c_val, rn_v))
                    raw_p_val = h["precipitation_probability"][hi] if hi < len(h.get("precipitation_probability", [])) else None
                    p_val = resolve_hourly_pop(hk, raw_p_val, slot_pops, jma_daily_map) or 0
                    if p_val > max_dp:
                        max_dp = p_val
            if day_w_label is None:
                rain_hours = [lbl for lbl in day_labels if "雨" in lbl or "雪" in lbl or "雷" in lbl]
                if len(rain_hours) >= 2:
                    day_w_label = Counter(rain_hours).most_common(1)[0][0]
                elif day_labels:
                    day_w_label = Counter(day_labels).most_common(1)[0][0]
                else:
                    day_w_label = "--"
            if day_pop is None:
                day_pop = max_dp

        t_max_v = jma_day.get("tempMax", daily["temperature_2m_max"][d_idx])
        t_min_v = jma_day.get("tempMin", daily["temperature_2m_min"][d_idx])
        if t_max_v == t_min_v:
            t_min_v = daily["temperature_2m_min"][d_idx]

        row_obj = {
            "dateLabel": day_lbl,
            "weatherLabel": day_w_label,
            "tempMax": f"{t_max_v:.1f}",
            "tempMin": f"{t_min_v:.1f}",
            "popMax": f"{day_pop}%",
            "windText": f"{wind_dir_name(daily['wind_direction_10m_dominant'][d_idx])} {(daily['wind_speed_10m_max'][d_idx] or 0):.1f}m/s",
            "noonPress": noon_p,
            "pressDiff": p_diff
        }
        data["dailyForecast"].append(row_obj)
        weather_report_snapshot["dailyForecast"].append(row_obj)
except Exception as e:
    print("open-meteo jma error:", e)

# 8. 最新 data.json ＆ history.json 保存
with open("data.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

history_path = "history.json"
history = {}
if os.path.exists(history_path):
    try:
        with open(history_path, "r", encoding="utf-8") as f:
            history = json.load(f)
    except Exception:
        history = {}

date_key = data["dateKey"]
hour_key = data["hourKey"]
if date_key not in history:
    history[date_key] = {}

history[date_key][hour_key] = {
    "updatedAt": data["updatedAt"],
    "weatherSlot": slot_key,
    "tide": data["tide"],
    "moon": data["moon"],
    "pressure": data["pressure"],
    "weatherStatus": data["weatherStatus"],
    "irregularReason": data["irregularReason"],
    "weather": data["weather"],
    "temp": data["temp"],
    "pop": data["pop"],
    "rain": data["rain"],
    "wind": data["wind"],
    "setagawaFlow": data["setagawaFlow"],
    "biwakoLevel": data["biwakoLevel"],
    "amagaseFlow": data["amagaseFlow"],
    "amagaseStorage": data["amagaseStorage"],
    "amagaseInflow": data["amagaseInflow"],
    "hirakataLevel": data["hirakataLevel"],
    "hirakataWaterTemp": data["hirakataWaterTemp"],
    "hirakataTurbidity": data["hirakataTurbidity"],
    "hirakataDO": data["hirakataDO"],
    "hirakataUpdatedAt": data["hirakataUpdatedAt"]
}

if data["irregularReason"]:
    history[date_key]["irregularAlertReason"] = data["irregularReason"]

if "weatherReports" not in history[date_key]:
    history[date_key]["weatherReports"] = {}
history[date_key]["weatherReports"][slot_key] = weather_report_snapshot

for fut_date, r_list in irregular_reasons_by_date.items():
    if fut_date != date_key:
        if fut_date not in history:
            history[fut_date] = {}
        history[fut_date]["irregularAlertReason"] = "・".join(r_list)

with open(history_path, "w", encoding="utf-8") as f:
    json.dump(history, f, ensure_ascii=False, indent=2)

print("Saved:", data["updatedAt"], "biwako:", data["biwakoLevel"], "seta:", data["setagawaFlow"], "press:", data["pressure"], "temp:", data["temp"])
