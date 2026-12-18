import json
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

now = datetime.now(JST)
data = {
    "updatedAt": now.strftime("%m/%d %H:%M"),
    "dateKey": now.strftime("%Y-%m-%d"),
    "hourKey": now.strftime("%H:00"),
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

# 4. 最新 data.json を保存
with open("data.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

# 5. 履歴 history.json に追記保存（1時間ごとの最新値で上書き）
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
    "setagawaFlow": data["setagawaFlow"],
    "amagaseFlow": data["amagaseFlow"],
    "hirakataLevel": data["hirakataLevel"],
    "hirakataWaterTemp": data["hirakataWaterTemp"],
    "hirakataTurbidity": data["hirakataTurbidity"],
    "hirakataDO": data["hirakataDO"],
    "hirakataUpdatedAt": data["hirakataUpdatedAt"]
}

with open(history_path, "w", encoding="utf-8") as f:
    json.dump(history, f, ensure_ascii=False, indent=2)

print("Saved:", data)
