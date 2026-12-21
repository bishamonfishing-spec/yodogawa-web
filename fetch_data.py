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
        try:
            return raw.decode("utf-8")
        except UnicodeDecodeError:
            return raw.decode("shift_jis", errors="ignore")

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
    "amagaseFlow": "--.--",
    "hirakataLevel": "--.--",
    "hirakataWaterTemp": "--°C",
    "hirakataTurbidity": "--度",
    "hirakataDO": "--mg/L",
    "hirakataUpdatedAt": "--/-- --:--"
}

# 1. bass-blog.com から枚方（水位・水温・濁度・DO）＋瀬田川（あれば）を取得
try:
    html = fetch_text("https://bass-blog.com/yodogawa/")
    plain = re.sub(r"<[^>]+>", " ", html)
    plain = re.sub(r"\s+", " ", plain)

    m = re.search(r"水位[^0-9\-]{0,15}(-?[0-9]+(?:\.[0-9]+)?)\s*m", plain, re.I) or re.search(r"水位[^0-9\-]{0,15}(-?[0-9]+(?:\.[0-9]+)?)", plain)
    if m:
        data["hirakataLevel"] = m.group(1)

    m = re.search(r"水温[^0-9]{0,15}([0-9]+(?:\.[0-9]+)?)\s*[℃°]", plain)
    if m:
        data["hirakataWaterTemp"] = f"{m.group(1)}°C"

    m = re.search(r"濁度[^0-9]{0,15}([0-9]+(?:\.[0-9]+)?)", plain)
    if m:
        data["hirakataTurbidity"] = f"{m.group(1)}度"

    m = re.search(r"(?:溶存酸素|DO)[^0-9]{0,15}([0-9]+(?:\.[0-9]+)?)", plain, re.I)
    if m:
        data["hirakataDO"] = f"{m.group(1)}mg/L"

    m = re.search(r"更新日時\s*[：:]\s*(\d{1,2}/\d{1,2}\s+\d{1,2}:\d{2})", plain)
    if m:
        data["hirakataUpdatedAt"] = m.group(1)

    m = re.search(r"瀬田川[^0-9]{0,20}([0-9]+(?:\.[0-9]+)?)", plain)
    if m:
        data["setagawaFlow"] = m.group(1)
except Exception as e:
    print("bass-blog error:", e)

# 2. 瀬田川洗堰（bass-blogに無ければXMLから取得）
if data["setagawaFlow"] == "--.--":
    try:
        xml = fetch_text("https://www.kkr.mlit.go.jp/biwako/hydrology.xml")
        m = re.search(r"<[^>]*?(?:flow|discharge|weir|hou|ryu|outflow|seta)[^>]*?>\s*([0-9]+(?:\.[0-9]+)?)", xml, re.I)
        if not m:
            plain = re.sub(r"<[^>]+>", " ", xml)
            m = re.search(r"([0-9]+(?:\.[0-9]+)?)\s*(?:m3/s|m³/s|m)", plain, re.I)
        if m:
            data["setagawaFlow"] = m.group(1)
    except Exception as e:
        print("setagawa error:", e)

# 3. 天ケ瀬ダム
base = now.replace(minute=(now.minute // 10) * 10, second=0, microsecond=0)
for i in range(7):
    dt = base - timedelta(minutes=i * 10)
    url = f"https://www.river.go.jp/kawabou/file/files/tmlist/dam/{dt.strftime('%Y%m%d')}/{dt.strftime('%H%M')}/2206700700001.json"
    try:
        txt = fetch_text(url, referer="https://www.river.go.jp/kawabou/pcfull/tm")
        obj = json.loads(txt)
        val = obj.get("obsValue", {}).get("allDisch")
        if val is not None:
            data["amagaseFlow"] = f"{float(val):.2f}"
            break
    except Exception:
        continue

# 4. 天候・気温・降水%・降水量・風向き・気圧（Open-Meteo）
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

# 5. 気象状況（JMA）
try:
    red = ["線状降水帯", "台風", "爆弾低気圧", "急速に発達する低気圧", "暴風", "竜巻", "大気の状態が不安定", "大気が非常に不安定", "雷雲", "雷を伴", "記録的短時間大雨", "非常に激しい雨", "猛烈な雨"]
    orange = ["寒波", "強い寒気", "冬型の気圧配置", "南岸低気圧", "メイストーム", "春一番", "木枯らし", "梅雨前線", "秋雨前線", "夕立", "ゲリラ豪雨", "大雨", "大雪", "突風"]
    yellow = ["放射冷却", "寒の戻り", "低気圧が接近", "低気圧の接近", "気圧の谷", "寒冷前線", "温暖前線", "停滞前線", "前線", "熱帯低気圧", "台風一過", "猛暑日", "酷暑", "強風", "黄砂", "フェーン現象", "移動性高気圧", "積雪"]

    jma_obj = json.loads(fetch_text("https://www.jma.go.jp/bosai/forecast/data/overview_forecast/270000.json"))
    overview = jma_obj.get("text", "").strip()
    r = [k for k in red if k in overview]
    o = [k for k in orange if k in overview]
    y = [k for k in yellow if k in overview]
    if
