import json
import math
import os
import re
import urllib.request
from datetime import datetime, timedelta, timezone

JST = timezone(timedelta(hours=9))
HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}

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

def weather_emoji(code):
    if code is None:
        return "--"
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

def wind_text(deg, spd):
    if deg is None or spd is None:
        return "--"
    dirs = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"]
    arrows = ["↓", "↙", "←", "↖", "↑", "↗", "→", "↘"]
    idx = int((deg + 22.5) // 45.0) % 8
    return f"{dirs[idx]}{arrows[idx]}{spd:.1f}m/s"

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

now = datetime.now(JST)
tide_str, moon_str = calc_tide_and_moon(now)

data = {
    "updatedAt": now.strftime("%m/%d %H:%M"),
    "dateKey": now.strftime("%Y-%m-%d"),
    "hourKey": now.strftime("%H:00"),
    "tide": tide_str,
    "moon": moon_str,
    "pressure": "----hPa",
    "weatherStatus": "平常",
    "weather": "--",
    "temp": "--",
    "pop": "--",
    "rain": "--",
    "wind": "--",
    "setagawaFlow": "--.--",
    "biwakoLevel": "--",
    "amagaseFlow": "--.--",
    "amagaseStorage": "--.--%【---- (20000 x 10³m³)】",
    "amagaseInflow": "--.--",
    "hirakataLevel": "--.--",
    "hirakataWaterTemp": "--°C",
    "hirakataTurbidity": "--度",
    "hirakataDO": "--mg/L",
    "hirakataUpdatedAt": "--/-- --:--"
}

base = now.replace(minute=(now.minute // 10) * 10, second=0, microsecond=0)
referer_wq = "https://www.river.go.jp/kawabou/pc/tm?ofcCd=22068&itmkndCd=006&obsCd=00003"

# ==============================================================================
# 1. 国交省 river.go.jp 枚方大橋左岸 水質テレメトリー (tmlist/qwtr/.../2206800600003.json)
# ==============================================================================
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

# ==============================================================================
# 2. 国交省 淀川河川事務所 枚方水位 (https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html)
# ==============================================================================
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

# ==============================================================================
# 3. 国交省 琵琶湖河川事務所 瀬田川洗堰 放流量 ＋ 琵琶湖水位 (hydrology.xml)
# ==============================================================================
try:
    xml = fetch_text("https://www.kkr.mlit.go.jp/biwako/hydrology.xml")
    m_flow = re.search(r"<[^>]*?(?:flow|discharge|weir|hou|ryu|outflow|seta)[^>]*?>\s*([0-9]+(?:\.[0-9]+)?)", xml, re.I)
    if not m_flow:
        plain = re.sub(r"<[^>]+>", " ", xml)
        m_flow = re.search(r"([0-9]+(?:\.[0-9]+)?)\s*(?:m3/s|m³/s|m)", plain, re.I)
    if m_flow:
        data["setagawaFlow"] = m_flow.group(1)

    m_lvl = re.search(r"<[^>]*?(?:biwako|lake|level|suii|wl)[^>]*?>\s*([+-]?[0-9]+(?:\.[0-9]+)?)", xml, re.I)
    if m_lvl:
        lv = float(m_lvl.group(1))
        if -3.0 <= lv <= 3.0 and "." in m_lvl.group(1):
            data["biwakoLevel"] = f"{round(lv * 100)}"
        else:
            data["biwakoLevel"] = f"{round(lv)}"
except Exception as e:
    print("setagawa/biwako error:", e)

# ==============================================================================
# 4. 国交省 river.go.jp 天ケ瀬ダム 放流量・貯水量・流入量 (2206700700001)
#    計算式: 現在の貯水量 ÷ 20000 × 100
# ==============================================================================
dam_stor = None
dam_inflow = None

for i in range(7):
    dt = base - timedelta(minutes=i * 10)
    url = f"https://www.river.go.jp/kawabou/file/files/tmlist/dam/{dt.strftime('%Y%m%d')}/{dt.strftime('%H%M')}/2206700700001.json"
    try:
        txt = fetch_text(url, referer="https://www.river.go.jp/kawabou/pcfull/tm")
        obj = json.loads(txt)
        obs = obj.get("obsValue", {})
        print("[DAM OBS]", json.dumps(obs, ensure_ascii=False))

        disch = parse_float(obs.get("allDisch"))
        if disch is not None:
            data["amagaseFlow"] = f"{disch:.2f}"

        # 流入量キー候補を総当たり探索（inflow / allInflw / inflw / totalInflow 等）
        for k, v in obs.items():
            kl = k.lower()
            if "ccd" in kl or "ovcd" in kl:
                continue
            if "inflw" in kl or "inflow" in kl:
                fv = parse_float(v)
                if fv is not None:
                    dam_inflow = fv
                    break

        # 貯水量キー候補を総当たり探索（storVol / curStor / stor / wtrVol / chosui 等）
        for k, v in obs.items():
            kl = k.lower()
            if "ccd" in kl or "ovcd" in kl or "rate" in kl or "pct" in kl:
                continue
            if any(w in kl for w in ["stor", "vol", "chosui", "cap"]):
                fv = parse_float(v)
                if fv is not None and fv > 100:  # 貯水量(10³m³)は数千〜20000の値
                    dam_stor = fv
                    break

        if disch is not None:
            break
    except Exception:
        continue

# もし 10分テレメトリー側に正時の貯水量/流入量が入っていない場合は水文水質DB (1368060475060) から補完
if dam_stor is None or dam_inflow is None:
    try:
        db_url = f"https://www1.river.go.jp/cgi-bin/DspDamData.exe?ID=1368060475060&KIND=1&PAGE=0"
        db_html = fetch_text(db_url)
        rows = re.findall(r"<tr[^>]*>(.*?)</tr>", db_html, re.I | re.S)
        for row in reversed(rows):
            cells = [re.sub(r"<[^>]+>", "", c).strip() for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", row, re.I | re.S)]
            nums = [parse_float(c.replace(",", "")) for c in cells]
            valid_nums = [x for x in nums if x is not None]
            # 貯水量(1000〜25000)と流量(10〜2000)が含まれる最新行を検出
            stors = [x for x in valid_nums if 1000 <= x <= 25000]
            flows = [x for x in valid_nums if 1 <= x < 1000]
            if stors and len(flows) >= 2:
                if dam_stor is None:
                    dam_stor = stors[0]
                if dam_inflow is None:
                    dam_inflow = flows[0]
                print("[DAM DB HIT]", cells)
                break
    except Exception as e:
        print("[DAM DB ERR]", e)

if dam_inflow is not None:
    data["amagaseInflow"] = f"{dam_inflow:.2f}"

if dam_stor is not None:
    stor_int = round(dam_stor)
    pct = (dam_stor / 20000.0) * 100.0
    data["amagaseStorage"] = f"{pct:.2f}%【{stor_int} (20000 x 10³m³)】"

# ==============================================================================
# 5. 天候・気温・降水%・降水量・風向き・気圧（Open-Meteo）
# ==============================================================================
try:
    om_url = "https://api.open-meteo.com/v1/forecast?latitude=34.6937&longitude=135.5023&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_direction_10m,wind_speed_10m,pressure_msl&wind_speed_unit=ms&timezone=Asia%2FTokyo&forecast_days=1"
    om = json.loads(fetch_text(om_url))
    h = om.get("hourly", {})
    times = h.get("time", [])
    cur_key = now.strftime("%Y-%m-%dT%H:00")
    if cur_key in times:
        idx = times.index(cur_key)
        p = h.get("pressure_msl", [])[idx]
        wc = h.get("weather_code", [])[idx]
        tp = h.get("temperature_2m", [])[idx]
        pp = h.get("precipitation_probability", [])[idx]
        rn = h.get("precipitation", [])[idx]
        wd = h.get("wind_direction_10m", [])[idx]
        ws = h.get("wind_speed_10m", [])[idx]

        if p is not None:
            data["pressure"] = f"{round(p)}hPa"
        data["weather"] = weather_emoji(wc)
        if tp is not None:
            data["temp"] = f"{tp:.1f}℃"
        if pp is not None:
            data["pop"] = f"{pp}%"
        if rn is not None:
            data["rain"] = f"{rn:.1f}mm"
        data["wind"] = wind_text(wd, ws)
except Exception as e:
    print("open-meteo error:", e)

# ==============================================================================
# 6. 気象状況（気象庁 JMA）
# ==============================================================================
try:
    red = ["線状降水帯", "台風", "爆弾低気圧", "急速に発達する低気圧", "暴風", "竜巻", "大気の状態が不安定", "大気が非常に不安定", "雷雲", "雷を伴", "記録的短時間大雨", "非常に激しい雨", "猛烈な雨"]
    orange = ["寒波", "強い寒気", "冬型の気圧配置", "南岸低気圧", "メイストーム", "春一番", "木枯らし", "梅雨前線", "秋雨前線", "夕立", "ゲリラ豪雨", "大雨", "大雪", "突風"]
    yellow = ["放射冷却", "寒の戻り", "低気圧が接近", "低気圧の接近", "気圧の谷", "寒冷前線", "温暖前線", "停滞前線", "前線", "熱帯低気圧", "台風一過", "猛暑日", "酷暑", "強風", "黄砂", "フェーン現象", "移動性高気圧", "積雪"]

    jma_obj = json.loads(fetch_text("https://www.jma.go.jp/bosai/forecast/data/overview_forecast/270000.json"))
    overview = jma_obj.get("text", "").strip()
    r = [k for k in red if k in overview]
    o = [k for k in orange if k in overview]
    y = [k for k in yellow if k in overview]
    if r:
        data["weatherStatus"] = f"⚠ {'・'.join(r[:2])}"
    elif o:
        data["weatherStatus"] = f"▲ {'・'.join(o[:2])}"
    elif y:
        data["weatherStatus"] = f"● {'・'.join(y[:2])}"
    elif "高気圧に覆われ" in overview:
        data["weatherStatus"] = "高気圧（安定）"
    else:
        data["weatherStatus"] = "平常"
except Exception as e:
    print("jma error:", e)

# ==============================================================================
# 7. 最新 data.json ＆ history.json 保存
# ==============================================================================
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
    "tide": data["tide"],
    "moon": data["moon"],
    "pressure": data["pressure"],
    "weatherStatus": data["weatherStatus"],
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

with open(history_path, "w", encoding="utf-8") as f:
    json.dump(history, f, ensure_ascii=False, indent=2)

print("Saved:", data)
