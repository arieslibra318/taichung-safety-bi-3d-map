import csv
import io
import json
import math
import re
import ssl
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
RAW_DIR.mkdir(parents=True, exist_ok=True)

DISTRICTS = [
    "中區", "東區", "南區", "西區", "北區", "北屯區", "西屯區", "南屯區",
    "太平區", "大里區", "霧峰區", "烏日區", "豐原區", "后里區", "石岡區",
    "東勢區", "和平區", "新社區", "潭子區", "大雅區", "神岡區", "大肚區",
    "沙鹿區", "龍井區", "梧棲區", "清水區", "大甲區", "外埔區", "大安區",
]

# Sort longest first so 北屯區 matches before 北區, 南屯區 before 南區, 西屯區 before 西區
DISTRICT_MATCH_ORDER = sorted(DISTRICTS, key=len, reverse=True)

DATASETS = {
    "aed": {
        "name": "臺中市AED救助設置地點位置資訊",
        "rid": "758ca407-49ec-4bdd-b71e-5678cf4ff45b",
        "ext": "csv",
    },
    "hospitals": {
        "name": "臺中市急救責任醫院",
        "rid": "d254ce32-ef55-464b-92f4-9d0f9f8c14a1",
        "ext": "csv",
    },
    "air": {
        "name": "臺中市空氣品質微型感測資料",
        "rid": "5a16b622-95ca-4e80-9d9f-e62a42962f4e",
        "ext": "json",
    },
    "shelters": {
        "name": "臺中市113年防空疏散避難設施位置",
        "rid": "662dbb8c-a6f8-480b-8f8d-2822363988de",
        "ext": "csv",
    },
    "hydrants": {
        "name": "臺中市消防栓水源位置資料",
        "rid": "5956bfc1-f99e-4558-b84b-c0f1b943164c",
        "ext": "csv",
    },
    "accidents": {
        "name": "臺中市政府警察局115年09月份交通事故資料",
        "rid": "b4dcb7e3-a539-4fcc-bcd8-bea0b7f6aaf5",
        "ext": "csv",
    },
    "disaster_parks": {
        "name": "臺中市防災公園地圖",
        "rid": "67d7a6e1-c672-4e5c-8d34-6a702ae7143f",
        "ext": "csv",
    },
    "evac_maps": {
        "name": "臺中市各區各里簡易疏散避難地圖",
        "rid": "8f6a4140-ba48-47c2-b8b5-d773f8161c53",
        "ext": "csv",
    },
}


def download_file(key: str, rid: str, ext: str, force: bool = False) -> Path:
    url = f"https://newdatacenter.taichung.gov.tw/api/v1/no-auth/resource.download?rid={rid}"
    out_path = RAW_DIR / f"{key}.{ext}"
    if not force and out_path.exists() and out_path.stat().st_size > 256:
        print(f"[CACHE] {key}: {out_path.name} ({out_path.stat().st_size:,} bytes)", flush=True)
        return out_path
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (TaichungSafetyBI/1.0)"},
    )
    ctx = ssl.create_default_context()
    print(f"[GET] {key}: {url}", flush=True)
    with urllib.request.urlopen(req, timeout=60, context=ctx) as resp:
        data = resp.read()
    out_path.write_bytes(data)
    print(f"  -> saved {out_path.name} ({len(data):,} bytes)", flush=True)
    return out_path


def decode_text(raw: bytes) -> str:
    for enc in ("utf-8-sig", "utf-8", "cp950", "big5"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def read_csv_rows(path: Path) -> list[dict]:
    text = decode_text(path.read_bytes())
    reader = csv.DictReader(io.StringIO(text))
    rows = []
    for row in reader:
        cleaned = {(k or "").lstrip("\ufeff").strip(): (v or "").strip() for k, v in row.items()}
        if any(cleaned.values()):
            rows.append(cleaned)
    return rows


def read_json_rows(path: Path) -> list[dict]:
    raw = json.loads(decode_text(path.read_bytes()))
    if isinstance(raw, dict):
        return next((v for v in raw.values() if isinstance(v, list)), [])
    return raw if isinstance(raw, list) else []


def extract_district(*values: str) -> str | None:
    joined = " ".join(v for v in values if v)
    # Normalize 台 -> 臺
    joined = joined.replace("台", "臺")
    for d in DISTRICT_MATCH_ORDER:
        if d in joined:
            return d
    # Handle short district names without 區 (e.g. "北屯", "西屯", "大甲")
    for d in DISTRICT_MATCH_ORDER:
        short = d[:-1]
        if len(short) >= 2 and short in joined:
            return d
    return None


def to_float(val: str) -> float | None:
    if val is None:
        return None
    s = str(val).strip().replace(",", "")
    if not s:
        return None
    m = re.search(r"-?\d+(?:\.\d+)?", s)
    if not m:
        return None
    try:
        return float(m.group(0))
    except ValueError:
        return None


def main():
    paths = {}
    for key, meta in DATASETS.items():
        paths[key] = download_file(key, meta["rid"], meta["ext"])

    stats = {
        d: {
            "district": d,
            "aed_count": 0,
            "aed_samples": [],
            "hospitals": [],
            "hospital_count": 0,
            "heavy_hospital_count": 0,
            "air_stations": 0,
            "pm25_values": [],
            "temp_values": [],
            "hum_values": [],
            "shelter_count": 0,
            "shelter_capacity": 0,
            "shelter_samples": [],
            "hydrant_count": 0,
            "accident_count": 0,
            "accident_deaths": 0,
            "accident_injuries": 0,
            "accident_night_count": 0,
            "accident_causes": Counter(),
            "disaster_park_count": 0,
            "disaster_park_capacity": 0,
            "disaster_park_names": [],
            "evac_map_villages": 0,
        }
        for d in DISTRICTS
    }

    # 1. AED
    aed_rows = read_csv_rows(paths["aed"])
    print(f"AED rows: {len(aed_rows)} | cols: {list(aed_rows[0].keys()) if aed_rows else []}")
    for r in aed_rows:
        d = extract_district(r.get("場所區域", ""), r.get("場所地址", ""), " ".join(r.values()))
        if d:
            stats[d]["aed_count"] += 1
            place = r.get("場所名稱", "")
            if place and len(stats[d]["aed_samples"]) < 4 and place not in stats[d]["aed_samples"]:
                stats[d]["aed_samples"].append(place)

    # 2. Hospitals
    hosp_rows = read_csv_rows(paths["hospitals"])
    print(f"Hospitals rows: {len(hosp_rows)} | cols: {list(hosp_rows[0].keys()) if hosp_rows else []}")
    for r in hosp_rows:
        d = extract_district(r.get("地址", ""), r.get("醫院名稱", ""), " ".join(r.values()))
        if d:
            name = r.get("醫院名稱", "")
            level = r.get("能力分級", "")
            stats[d]["hospital_count"] += 1
            if "重度" in level:
                stats[d]["heavy_hospital_count"] += 1
            stats[d]["hospitals"].append({"name": name, "level": level})

    # 3. Air quality micro-sensors
    air_raw = json.loads(decode_text(paths["air"].read_bytes()))
    if isinstance(air_raw, dict):
        # find list field
        air_rows = next((v for v in air_raw.values() if isinstance(v, list)), [])
    else:
        air_rows = air_raw
    print(f"Air rows: {len(air_rows)} | sample keys: {list(air_rows[0].keys()) if air_rows else []}")
    for r in air_rows:
        if not isinstance(r, dict):
            continue
        d = extract_district(str(r.get("Town", "")), str(r.get("Landmark", "")))
        if d:
            stats[d]["air_stations"] += 1
            pm = to_float(r.get("PM2.5"))
            if pm is not None and 0 <= pm <= 500:
                stats[d]["pm25_values"].append(pm)
            tp = to_float(r.get("Temp"))
            if tp is not None and -10 <= tp <= 60:
                stats[d]["temp_values"].append(tp)
            hm = to_float(r.get("Hum"))
            if hm is not None and 0 <= hm <= 100:
                stats[d]["hum_values"].append(hm)

    # 4. Air-Raid & Evacuation Shelters (CSV, 10,354 facilities)
    sh_rows = read_csv_rows(paths["shelters"])
    print(f"Shelters rows: {len(sh_rows)} | cols: {list(sh_rows[0].keys()) if sh_rows else []}")
    for r in sh_rows:
        d = extract_district(
            r.get("地址", ""),
            r.get("里別", ""),
            r.get("行政區", ""),
            " ".join(r.values()),
        )
        if d:
            stats[d]["shelter_count"] += 1
            cap = to_float(r.get("可容納人數")) or to_float(r.get("收容人數")) or 0
            if cap and cap > 0:
                stats[d]["shelter_capacity"] += int(round(cap))
            sname = (r.get("地址", "") or r.get("類別", "")).strip()
            if sname and len(stats[d]["shelter_samples"]) < 3 and sname not in stats[d]["shelter_samples"]:
                stats[d]["shelter_samples"].append(sname)

    # 5. Hydrants
    hy_rows = read_csv_rows(paths["hydrants"])
    print(f"Hydrants rows: {len(hy_rows)} | cols: {list(hy_rows[0].keys()) if hy_rows else []}")
    for r in hy_rows:
        d = extract_district(r.get("區鄉鎮市名稱", ""), r.get("消防栓位置", ""), r.get("單位名稱", ""))
        if d:
            stats[d]["hydrant_count"] += 1

    # 6. Accidents
    acc_rows = read_csv_rows(paths["accidents"])
    print(f"Accidents rows: {len(acc_rows)} | cols: {list(acc_rows[0].keys()) if acc_rows else []}")
    for r in acc_rows:
        d = extract_district(r.get("區", ""), r.get("事故位置", ""))
        if d:
            stats[d]["accident_count"] += 1
            deaths = to_float(r.get("死亡數量")) or 0
            injuries = to_float(r.get("受傷數量")) or 0
            stats[d]["accident_deaths"] += int(deaths)
            stats[d]["accident_injuries"] += int(injuries)
            hr = to_float(r.get("時"))
            if hr is not None and (hr >= 18 or hr < 6):
                stats[d]["accident_night_count"] += 1
            cause = r.get("肇事因素主要", "").strip()
            if cause and cause not in ("無", "其他", "尚未發現肇事因素"):
                stats[d]["accident_causes"][cause] += 1

    # 7. Disaster parks
    dp_rows = read_csv_rows(paths["disaster_parks"])
    print(f"Disaster parks rows: {len(dp_rows)} | cols: {list(dp_rows[0].keys()) if dp_rows else []}")
    for r in dp_rows:
        d = extract_district(r.get("轄區", ""), r.get("公園位置", ""), r.get("公園名稱", ""))
        if d:
            stats[d]["disaster_park_count"] += 1
            cap = to_float(r.get("容納人數")) or 0
            stats[d]["disaster_park_capacity"] += int(round(cap))
            pname = r.get("公園名稱", "")
            if pname:
                stats[d]["disaster_park_names"].append(pname)

    # 8. Evac maps
    em_rows = read_csv_rows(paths["evac_maps"])
    print(f"Evac maps rows: {len(em_rows)} | cols: {list(em_rows[0].keys()) if em_rows else []}")
    for r in em_rows:
        d = extract_district(r.get("區別", ""))
        if d:
            stats[d]["evac_map_villages"] += 1

    # Finalize averages & composite BI safety score
    summary_list = []
    for d in DISTRICTS:
        s = stats[d]
        pm_vals = s["pm25_values"]
        tp_vals = s["temp_values"]
        hm_vals = s["hum_values"]
        avg_pm25 = round(sum(pm_vals) / len(pm_vals), 1) if pm_vals else None
        avg_temp = round(sum(tp_vals) / len(tp_vals), 1) if tp_vals else None
        avg_hum = round(sum(hm_vals) / len(hm_vals), 1) if hm_vals else None
        top_cause = s["accident_causes"].most_common(1)[0][0] if s["accident_causes"] else "資料統計中"
        night_ratio = (
            round(s["accident_night_count"] / s["accident_count"] * 100, 1)
            if s["accident_count"] > 0
            else 0.0
        )
        summary_list.append({
            "district": d,
            "aed_count": s["aed_count"],
            "aed_samples": s["aed_samples"],
            "hospital_count": s["hospital_count"],
            "heavy_hospital_count": s["heavy_hospital_count"],
            "hospitals": s["hospitals"],
            "air_stations": s["air_stations"],
            "avg_pm25": avg_pm25,
            "avg_temp": avg_temp,
            "avg_hum": avg_hum,
            "shelter_count": s["shelter_count"],
            "shelter_capacity": s["shelter_capacity"],
            "shelter_samples": s["shelter_samples"],
            "hydrant_count": s["hydrant_count"],
            "accident_count": s["accident_count"],
            "accident_deaths": s["accident_deaths"],
            "accident_injuries": s["accident_injuries"],
            "accident_night_count": s["accident_night_count"],
            "accident_night_ratio": night_ratio,
            "top_accident_cause": top_cause,
            "disaster_park_count": s["disaster_park_count"],
            "disaster_park_capacity": s["disaster_park_capacity"],
            "disaster_park_names": s["disaster_park_names"],
            "evac_map_villages": s["evac_map_villages"],
        })

    # Compute normalized 0-100 Safety Resilience BI Index across 29 districts
    # Positive protection factors (log-scaled so urban & rural compare fairly):
    #   AED (25%), Shelters+Parks capacity (25%), Hydrants (20%), Hospitals (15%), Clean Air (15%)
    def norm_log(vals):
        logs = [math.log1p(max(0, v)) for v in vals]
        lo, hi = min(logs), max(logs)
        return [(x - lo) / (hi - lo) if hi > lo else 0.5 for x in logs]

    n_aed = norm_log([x["aed_count"] for x in summary_list])
    n_sh = norm_log([x["shelter_capacity"] + x["disaster_park_capacity"] for x in summary_list])
    n_hy = norm_log([x["hydrant_count"] for x in summary_list])
    n_ho = norm_log([x["hospital_count"] * 2 + x["heavy_hospital_count"] * 3 for x in summary_list])

    valid_pms = [x["avg_pm25"] for x in summary_list if x["avg_pm25"] is not None]
    pm_min = min(valid_pms) if valid_pms else 5.0
    pm_max = max(valid_pms) if valid_pms else 35.0
    pm_mid = sum(valid_pms) / len(valid_pms) if valid_pms else 15.0

    for i, x in enumerate(summary_list):
        pm = x["avg_pm25"] if x["avg_pm25"] is not None else pm_mid
        air_score = 1.0 - ((pm - pm_min) / (pm_max - pm_min) if pm_max > pm_min else 0.5)
        resilience = (
            0.25 * n_aed[i]
            + 0.25 * n_sh[i]
            + 0.20 * n_hy[i]
            + 0.15 * n_ho[i]
            + 0.15 * air_score
        )
        score = round(42 + resilience * 54, 1)
        x["safety_score"] = score
        if score >= 82:
            x["grade"] = "S"
        elif score >= 70:
            x["grade"] = "A"
        elif score >= 58:
            x["grade"] = "B"
        else:
            x["grade"] = "C"

    out = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "datasets": {k: {"name": v["name"], "rid": v["rid"]} for k, v in DATASETS.items()},
        "totals": {
            "aed": sum(x["aed_count"] for x in summary_list),
            "hospitals": sum(x["hospital_count"] for x in summary_list),
            "air_stations": sum(x["air_stations"] for x in summary_list),
            "shelters": sum(x["shelter_count"] for x in summary_list),
            "shelter_capacity": sum(x["shelter_capacity"] for x in summary_list),
            "hydrants": sum(x["hydrant_count"] for x in summary_list),
            "accidents": sum(x["accident_count"] for x in summary_list),
            "disaster_parks": sum(x["disaster_park_count"] for x in summary_list),
            "evac_maps": sum(x["evac_map_villages"] for x in summary_list),
        },
        "districts": summary_list,
    }
    out_file = DATA_DIR / "taichung_safety_29.json"
    out_file.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n=== AGGREGATION COMPLETE ===")
    print("Totals:", json.dumps(out["totals"], ensure_ascii=False))
    for x in sorted(summary_list, key=lambda item: item["safety_score"], reverse=True)[:10]:
        print(
            f"  {x['district']} [{x['grade']} {x['safety_score']}]: "
            f"AED={x['aed_count']}, Hosp={x['hospital_count']}(重{x['heavy_hospital_count']}), "
            f"Shelter={x['shelter_count']}({x['shelter_capacity']:,}人), "
            f"Hydrant={x['hydrant_count']}, Acc={x['accident_count']}, PM2.5={x['avg_pm25']}"
        )


if __name__ == "__main__":
    main()
