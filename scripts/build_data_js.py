import json
import math
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
IN_FILE = BASE_DIR / "data" / "taichung_safety_29.json"
OUT_FILE = BASE_DIR / "data.js"

# Geography-aware pointy-top axial grid (100% connected, mirrors real Taichung map)
DISTRICT_META = {
    # 市區核心 (8)
    "西屯區": {"id": "xitun", "en": "XITUN", "cat": "市區核心", "q": -1, "r": 0, "accent": "#db6a41", "deck": "#efe2d2", "style": "medical_hub"},
    "北屯區": {"id": "beitun", "en": "BEITUN", "cat": "市區核心", "q": 2, "r": -1, "accent": "#d45d48", "deck": "#ede0d5", "style": "fire_command"},
    "北區": {"id": "north", "en": "NORTH", "cat": "市區核心", "q": 0, "r": 0, "accent": "#c95360", "deck": "#eedfd9", "style": "medical_hub"},
    "中區": {"id": "central", "en": "CENTRAL", "cat": "市區核心", "q": 1, "r": 0, "accent": "#d98634", "deck": "#f0e3cf", "style": "civic_core"},
    "東區": {"id": "east", "en": "EAST", "cat": "市區核心", "q": 2, "r": 0, "accent": "#d46c3e", "deck": "#eee0d1", "style": "civic_core"},
    "南屯區": {"id": "nantun", "en": "NANTUN", "cat": "市區核心", "q": -1, "r": 1, "accent": "#c75d46", "deck": "#ebded4", "style": "green_park"},
    "西區": {"id": "west", "en": "WEST", "cat": "市區核心", "q": 0, "r": 1, "accent": "#db7d3b", "deck": "#efe4d1", "style": "civic_core"},
    "南區": {"id": "south", "en": "SOUTH", "cat": "市區核心", "q": 1, "r": 1, "accent": "#3f84bd", "deck": "#dfe8ef", "style": "medical_hub"},
    # 屯區生活圈 (4)
    "太平區": {"id": "taiping", "en": "TAIPING", "cat": "屯區生活圈", "q": 3, "r": 0, "accent": "#4f9468", "deck": "#d7e6d2", "style": "green_park"},
    "大里區": {"id": "dali", "en": "DALI", "cat": "屯區生活圈", "q": 2, "r": 1, "accent": "#468c6e", "deck": "#d9e7d6", "style": "fire_command"},
    "烏日區": {"id": "wuri", "en": "WURI", "cat": "屯區生活圈", "q": 0, "r": 2, "accent": "#5d9964", "deck": "#dce8d2", "style": "civic_core"},
    "霧峰區": {"id": "wufeng", "en": "WUFENG", "cat": "屯區生活圈", "q": 1, "r": 2, "accent": "#55945c", "deck": "#d5e6cc", "style": "green_park"},
    # 海線廊道 (8)
    "大安區": {"id": "daan", "en": "DAAN", "cat": "海線廊道", "q": -1, "r": -3, "accent": "#2d92ad", "deck": "#d8e9ec", "style": "port_wind"},
    "大甲區": {"id": "dajia", "en": "DAJIA", "cat": "海線廊道", "q": 0, "r": -3, "accent": "#3386b8", "deck": "#dce8ef", "style": "medical_hub"},
    "外埔區": {"id": "waipu", "en": "WAIPU", "cat": "海線廊道", "q": 1, "r": -3, "accent": "#4c9699", "deck": "#ddebe8", "style": "green_park"},
    "清水區": {"id": "qingshui", "en": "QINGSHUI", "cat": "海線廊道", "q": -1, "r": -2, "accent": "#2c8da8", "deck": "#d9eaec", "style": "port_wind"},
    "梧棲區": {"id": "wuqi", "en": "WUQI", "cat": "海線廊道", "q": -2, "r": -1, "accent": "#2581a6", "deck": "#d6e6ed", "style": "port_wind"},
    "沙鹿區": {"id": "shalu", "en": "SHALU", "cat": "海線廊道", "q": -1, "r": -1, "accent": "#3b88b8", "deck": "#dde8f0", "style": "medical_hub"},
    "龍井區": {"id": "longjing", "en": "LONGJING", "cat": "海線廊道", "q": -2, "r": 0, "accent": "#3c94a1", "deck": "#dceaea", "style": "port_wind"},
    "大肚區": {"id": "dadu", "en": "DADU", "cat": "海線廊道", "q": -2, "r": 1, "accent": "#4e929e", "deck": "#dfe9ea", "style": "fire_command"},
    # 山線聚落 (9)
    "后里區": {"id": "houli", "en": "HOULI", "cat": "山線聚落", "q": 2, "r": -3, "accent": "#6a9650", "deck": "#dde7cf", "style": "green_park"},
    "神岡區": {"id": "shengang", "en": "SHENGANG", "cat": "山線聚落", "q": 0, "r": -2, "accent": "#769454", "deck": "#e2e7d2", "style": "fire_command"},
    "豐原區": {"id": "fengyuan", "en": "FENGYUAN", "cat": "山線聚落", "q": 1, "r": -2, "accent": "#5d8e58", "deck": "#dae6d0", "style": "medical_hub"},
    "石岡區": {"id": "shigang", "en": "SHIGANG", "cat": "山線聚落", "q": 2, "r": -2, "accent": "#63965b", "deck": "#d6e6cc", "style": "mountain_rescue"},
    "東勢區": {"id": "dongshi", "en": "DONGSHI", "cat": "山線聚落", "q": 3, "r": -2, "accent": "#4d8a55", "deck": "#cfe3c6", "style": "mountain_rescue"},
    "和平區": {"id": "heping", "en": "HEPING", "cat": "山線聚落", "q": 4, "r": -2, "accent": "#3d7a4f", "deck": "#c7dec0", "style": "mountain_rescue"},
    "大雅區": {"id": "daya", "en": "DAYA", "cat": "山線聚落", "q": 0, "r": -1, "accent": "#7a8f5c", "deck": "#e3e7d5", "style": "fire_command"},
    "潭子區": {"id": "tanzi", "en": "TANZI", "cat": "山線聚落", "q": 1, "r": -1, "accent": "#4f8d72", "deck": "#d8e8df", "style": "medical_hub"},
    "新社區": {"id": "xinshe", "en": "XINSHE", "cat": "山線聚落", "q": 3, "r": -1, "accent": "#569152", "deck": "#cfe2c7", "style": "mountain_rescue"},
}

ORDERED_DISTRICTS = [
    "西屯區", "北屯區", "北區", "南屯區", "西區", "南區", "東區", "中區",
    "太平區", "大里區", "烏日區", "霧峰區",
    "豐原區", "潭子區", "大雅區", "神岡區", "后里區", "東勢區", "新社區", "石岡區", "和平區",
    "沙鹿區", "清水區", "大甲區", "梧棲區", "龍井區", "大肚區", "外埔區", "大安區",
]


def safe_int(n, default: int = 0) -> int:
    if n is None or isinstance(n, bool):
        return default
    try:
        val = float(n)
        return int(round(val)) if math.isfinite(val) else default
    except (TypeError, ValueError):
        return default


def safe_float(n, default: float | None = None) -> float | None:
    if n is None or isinstance(n, bool):
        return default
    try:
        val = float(n)
        return val if math.isfinite(val) else default
    except (TypeError, ValueError):
        return default


def fmt_int(n) -> str:
    return f"{safe_int(n):,}"


def normalize_district_record(raw_d: dict | None, dist_name: str) -> dict:
    src = raw_d if isinstance(raw_d, dict) else {}
    hospitals = [
        {
            "name": str(h.get("name") or "").strip(),
            "level": str(h.get("level") or "急救責任醫院").strip(),
        }
        for h in (src.get("hospitals") or [])
        if isinstance(h, dict) and h.get("name")
    ]
    return {
        "district": dist_name,
        "safety_score": safe_float(src.get("safety_score"), 50.0),
        "grade": str(src.get("grade") or "C").strip(),
        "aed_count": max(0, safe_int(src.get("aed_count"), 0)),
        "aed_samples": [str(s).strip() for s in (src.get("aed_samples") or []) if s],
        "hospital_count": max(0, safe_int(src.get("hospital_count"), 0)),
        "heavy_hospital_count": max(0, safe_int(src.get("heavy_hospital_count"), 0)),
        "hospitals": hospitals,
        "air_stations": max(0, safe_int(src.get("air_stations"), 0)),
        "avg_pm25": safe_float(src.get("avg_pm25"), None),
        "avg_temp": safe_float(src.get("avg_temp"), None),
        "avg_hum": safe_float(src.get("avg_hum"), None),
        "shelter_count": max(0, safe_int(src.get("shelter_count"), 0)),
        "shelter_capacity": max(0, safe_int(src.get("shelter_capacity"), 0)),
        "shelter_samples": [str(s).strip() for s in (src.get("shelter_samples") or []) if s],
        "hydrant_count": max(0, safe_int(src.get("hydrant_count"), 0)),
        "accident_count": max(0, safe_int(src.get("accident_count"), 0)),
        "accident_deaths": max(0, safe_int(src.get("accident_deaths"), 0)),
        "accident_injuries": max(0, safe_int(src.get("accident_injuries"), 0)),
        "accident_night_ratio": max(0.0, safe_float(src.get("accident_night_ratio"), 0.0) or 0.0),
        "top_accident_cause": str(src.get("top_accident_cause") or "資料統計中").strip(),
        "disaster_park_count": max(0, safe_int(src.get("disaster_park_count"), 0)),
        "disaster_park_capacity": max(0, safe_int(src.get("disaster_park_capacity"), 0)),
        "disaster_park_names": [str(s).strip() for s in (src.get("disaster_park_names") or []) if s],
        "evac_map_villages": max(0, safe_int(src.get("evac_map_villages"), 0)),
    }


def build_summary(d: dict, cat: str) -> str:
    pm_text = f"即時感測均 PM2.5 約 {d['avg_pm25']} μg/m³" if d["avg_pm25"] is not None else "目前無即時空品微測站"
    hosp_text = (
        f"設有 {d['hospital_count']} 家急救責任醫院（含重度級 {d['heavy_hospital_count']} 家）"
        if d["heavy_hospital_count"] > 0
        else (f"設有 {d['hospital_count']} 家急救責任醫院" if d["hospital_count"] > 0 else "區內無急救責任醫院，仰賴跨區轉診支援")
    )
    return (
        f"屬於「{cat}」，綜合生活安全韌性指標 {d['safety_score']} 分（{d['grade']} 級）。"
        f"{hosp_text}、建置 {fmt_int(d['aed_count'])} 處公共 AED 與 {fmt_int(d['hydrant_count'])} 支消防栓；"
        f"防空避難設施可容納 {fmt_int(d['shelter_capacity'])} 人，{pm_text}。"
    )


def build_items(d: dict) -> list[dict]:
    # 1. Medical & AED
    hosp_names = "、".join(f"{h['name']}({h['level']})" for h in d["hospitals"][:2])
    aed_sample = "、".join(d["aed_samples"][:2])
    if hosp_names:
        med_desc = f"急救醫院：{hosp_names}。代表 AED 據點含 {aed_sample or '區公所與公共場館'} 等共 {fmt_int(d['aed_count'])} 處。"
    else:
        med_desc = f"區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 {fmt_int(d['aed_count'])} 處 AED（含 {aed_sample or '社區與學校'}）。"

    # 2. Shelters & Disaster Parks
    dp_names = "、".join(d["disaster_park_names"][:2])
    dp_part = (
        f"防災公園 {d['disaster_park_count']} 座（{dp_names or '區內防災公園'}，可容納 {fmt_int(d['disaster_park_capacity'])} 人）"
        if d["disaster_park_count"] > 0
        else "以鄰里學校及防空避難地下室為主"
    )
    evac_desc = (
        f"防空避難設施共 {fmt_int(d['shelter_count'])} 處、總容納 {fmt_int(d['shelter_capacity'])} 人；"
        f"{dp_part}，並完整建置 {d['evac_map_villages']} 里簡易疏散避難圖。"
    )

    # 3. Fire, Air & Traffic Risk
    risk_desc = (
        f"消防栓水源 {fmt_int(d['hydrant_count'])} 支；115年9月交通事故 {fmt_int(d['accident_count'])} 件"
        f"（傷 {fmt_int(d['accident_injuries'])}、亡 {d['accident_deaths']}，夜間佔 {d['accident_night_ratio']}%），"
        f"主因為「{d['top_accident_cause']}」。"
    )

    return [
        {
            "title": "醫療急救與 AED 防線",
            "tag": f"AED {fmt_int(d['aed_count'])} 處 · 醫院 {d['hospital_count']} 家",
            "desc": med_desc,
        },
        {
            "title": "防空避難與防災公園",
            "tag": f"容納 {fmt_int(d['shelter_capacity'])} 人",
            "desc": evac_desc,
        },
        {
            "title": "消防水源・空品・交通風險",
            "tag": f"PM2.5 {d['avg_pm25'] if d['avg_pm25'] is not None else '—'} · 事故 {fmt_int(d['accident_count'])}",
            "desc": risk_desc,
        },
    ]


def atomic_write_text(path: Path, text: str, encoding: str = "utf-8") -> None:
    tmp_path = path.with_suffix(path.suffix + ".tmp")
    tmp_path.write_text(text, encoding=encoding)
    os.replace(tmp_path, path)


def main():
    if not IN_FILE.exists():
        raise FileNotFoundError(f"Missing aggregated JSON: {IN_FILE}. Run scripts/fetch_taichung_data.py first.")

    raw = json.loads(IN_FILE.read_text(encoding="utf-8"))
    if not isinstance(raw, dict) or not isinstance(raw.get("districts"), list):
        raise ValueError("Invalid taichung_safety_29.json structure: expected dict with 'districts' list.")

    by_name = {}
    for item in raw["districts"]:
        if isinstance(item, dict) and item.get("district"):
            key = str(item["district"]).strip().replace("台", "臺")
            by_name[key] = item

    islands = []
    missing_districts = []
    for idx, dist_name in enumerate(ORDERED_DISTRICTS, start=1):
        if dist_name not in by_name:
            missing_districts.append(dist_name)
        d = normalize_district_record(by_name.get(dist_name), dist_name)
        meta = DISTRICT_META[dist_name]
        pm_label = f"PM2.5 {d['avg_pm25']} μg/m³" if d["avg_pm25"] is not None else "無微測站"
        islands.append({
            "id": meta["id"],
            "num": f"{idx:02d}",
            "name": dist_name,
            "subtitle": f"{meta['en']} DISTRICT · 韌性 {d['safety_score']} 分（{d['grade']} 級）",
            "district": meta["cat"],
            "category": meta["cat"],
            "q": meta["q"],
            "r": meta["r"],
            "accentColor": meta["accent"],
            "deckColor": meta["deck"],
            "landmarkStyle": meta["style"],
            "transit": f"🛡️ 安全評級 {d['grade']} 級（{d['safety_score']} 分）｜💨 {pm_label}｜🌙 夜間事故佔比 {d['accident_night_ratio']}%",
            "summary": build_summary(d, meta["cat"]),
            "items": build_items(d),
            "metrics": {
                "safetyScore": d["safety_score"],
                "grade": d["grade"],
                "aedCount": d["aed_count"],
                "hospitalCount": d["hospital_count"],
                "heavyHospitalCount": d["heavy_hospital_count"],
                "airStations": d["air_stations"],
                "avgPm25": d["avg_pm25"],
                "avgTemp": d["avg_temp"],
                "avgHum": d["avg_hum"],
                "shelterCount": d["shelter_count"],
                "shelterCapacity": d["shelter_capacity"],
                "hydrantCount": d["hydrant_count"],
                "accidentCount": d["accident_count"],
                "accidentDeaths": d["accident_deaths"],
                "accidentInjuries": d["accident_injuries"],
                "accidentNightRatio": d["accident_night_ratio"],
                "topCause": d["top_accident_cause"],
                "disasterParkCount": d["disaster_park_count"],
                "disasterParkCapacity": d["disaster_park_capacity"],
                "evacMapVillages": d["evac_map_villages"],
            },
        })

    if missing_districts:
        print(f"[WARN] Missing districts in JSON (filled with safe defaults): {missing_districts}", flush=True)

    # Verify all 29 islands are connected via hex adjacency
    coords = {i["id"]: (i["q"], i["r"]) for i in islands}
    adj = {iid: [] for iid in coords}
    ids = list(coords.keys())
    for i in range(len(ids)):
        for j in range(i + 1, len(ids)):
            a, b = ids[i], ids[j]
            dq = coords[a][0] - coords[b][0]
            dr = coords[a][1] - coords[b][1]
            dist = (abs(dq) + abs(dq + dr) + abs(dr)) / 2
            if dist == 1:
                adj[a].append(b)
                adj[b].append(a)
    seen = set()
    stack = [ids[0]]
    while stack:
        cur = stack.pop()
        if cur in seen:
            continue
        seen.add(cur)
        stack.extend(adj[cur])
    assert len(seen) == 29, f"Graph not fully connected! Reachable: {len(seen)}/29"

    flows = [
        {"id": "F1", "from": "heping", "to": "dongshi", "role": "山區救災隊", "resource": "急難救援物資", "color": "#3d7a4f", "title": "和平偏鄉→東勢防災前進基地", "description": "台8線山區易成孤島區域防救災聯防軸線，由和平區緊急後送與物資補給銜接東勢農民醫院與前進基地。"},
        {"id": "F2", "from": "dongshi", "to": "fengyuan", "role": "緊急救護員", "resource": "山線轉診支援", "color": "#4f8d72", "title": "東勢→石岡→豐原山線醫療線", "description": "串聯東勢、石岡至山線核心豐原醫院與豐原消防救災樞紐，強化山城緊急救護與消防水源調度。"},
        {"id": "F3", "from": "fengyuan", "to": "tanzi", "role": "重症救護車", "resource": "重度急救轉診", "color": "#3a9ea5", "title": "豐原→潭子慈濟重度急救線", "description": "山線重症患者經潭子區直達重度級急救責任醫院（台中慈濟醫院），縮短黃金救治時間。"},
        {"id": "F4", "from": "xinshe", "to": "beitun", "role": "防災巡檢員", "resource": "疏散避難圖資", "color": "#569152", "title": "新社→北屯山城防救聯防線", "description": "透過東山路與台74廊道，讓無急救醫院的新社區與北屯大型防災公園、消防水源群無縫支援。"},
        {"id": "F5", "from": "daan", "to": "dajia", "role": "海線巡迴醫護", "resource": "AED 急救包", "color": "#2d92ad", "title": "大安海濱→大甲重度急救線", "description": "大安區與外埔區濱海聚落仰賴大甲區重度級急救責任醫院（大甲光田與李綜合醫院）守護北台中海線。"},
        {"id": "F6", "from": "waipu", "to": "houli", "role": "農村防災員", "resource": "防災水源調度", "color": "#4c9699", "title": "外埔↔后里甲安埔聯防帶", "description": "銜接外埔與后里消防栓水源網與跨區疏散點，強化大安溪南岸農業區與工業區防救能量。"},
        {"id": "F7", "from": "wuqi", "to": "shalu", "role": "港區救護隊", "resource": "海線重症轉診", "color": "#2581a6", "title": "台中港梧棲→沙鹿重度醫療線", "description": "串聯台中港區梧棲童綜合與沙鹿光田重度急救體系，覆蓋港區、風電與台灣大道西段急救需求。"},
        {"id": "F8", "from": "qingshui", "to": "shalu", "role": "空品監測員", "resource": "PM2.5 感測流", "color": "#3b88b8", "title": "清水→沙鹿海線空品與救護軸", "description": "追蹤海風由清水、梧棲向內陸沙鹿與大雅吹送的 PM2.5 微型感測變化，同步聯動醫療救援。"},
        {"id": "F9", "from": "longjing", "to": "xitun", "role": "環境監測車", "resource": "即時空品數據", "color": "#3c94a1", "title": "龍井→西屯台灣大道空品醫療廊", "description": "橫跨大肚山串聯龍井與西屯兩大重度急救醫學中心（台中榮總、澄清中港），同時監測工業區空品擴散。"},
        {"id": "F10", "from": "dadu", "to": "nantun", "role": "交通安防員", "resource": "事故熱點預警", "color": "#4e929e", "title": "大肚→南屯工業區通勤安全線", "description": "針對精密園區與工業區上下班車流，串聯大肚與南屯進行交通事故預警與 AED 快速響應。"},
        {"id": "F11", "from": "xitun", "to": "north", "role": "醫學中心聯網", "resource": "急診滿載分流", "color": "#db6a41", "title": "西屯↔北區雙重度醫學中心軸", "description": "連結西屯（台中榮總）與北區（中國附醫）兩大重度級醫學中心與高密度防空避難網，構成市區核心防線。"},
        {"id": "F12", "from": "xitun", "to": "beitun", "role": "交通快反隊", "resource": "熱點安全稽查", "color": "#d45d48", "title": "西屯↔北屯台74事故熱點聯防", "description": "臺中市事故件數最高的兩大人口熱區（西屯與北屯），強化夜間照明、號誌與消防快速反應支援。"},
        {"id": "F13", "from": "central", "to": "north", "role": "舊城守護員", "resource": "避難容納調度", "color": "#d98634", "title": "中區↔北區高密度避難生活圈", "description": "舊城核心中區整合周邊西區、東區與北區密集防空避難室與公共 AED，形成步行可達的都會防護網。"},
        {"id": "F14", "from": "east", "to": "taiping", "role": "消防水務隊", "resource": "防災公園聯動", "color": "#4f9468", "title": "東區↔太平坪林防災公園軸", "description": "東區火車站生活圈銜接太平 3 座醫院與坪林大型防災公園，支援東台中高密度住宅避難需求。"},
        {"id": "F15", "from": "south", "to": "dali", "role": "急診救護隊", "resource": "南區轉診資源", "color": "#3f84bd", "title": "大里→南區中山附醫急救廊道", "description": "串聯大里高人口屯區與南區重度級急救責任醫院（中山附醫），並聯動大里區豐富消防栓水源網。"},
        {"id": "F16", "from": "wufeng", "to": "dali", "role": "屯區防災車", "resource": "社區避難物資", "color": "#55945c", "title": "霧峰↔大里國道3號防災支援線", "description": "由霧峰亞大附醫與防災公園銜接大里、南區，提供南台中地震斷層帶周邊的疏散與醫療後援。"},
        {"id": "F17", "from": "wuri", "to": "south", "role": "高鐵聯防隊", "resource": "公共AED巡檢", "color": "#5d9964", "title": "烏日高鐵→南區醫療通勤廊", "description": "串聯烏日高鐵轉運樞紐、林新烏日院區與南區中山附醫，守護南台中軌道交通與通勤安全。"},
        {"id": "F18", "from": "daya", "to": "shengang", "role": "工業區安檢隊", "resource": "消防水源巡檢", "color": "#7a8f5c", "title": "大雅↔神岡中科清泉崗安全帶", "description": "覆蓋中科周邊、清泉崗與神岡工業聚落，整合密集消防栓水源與 10 分鐘即時微型空品感測網。"},
    ]

    valid_pms = [i["metrics"]["avgPm25"] for i in islands if i["metrics"]["avgPm25"] is not None]
    city_avg_pm25 = round(sum(valid_pms) / len(valid_pms), 1) if valid_pms else 0.0

    raw_totals = raw.get("totals") if isinstance(raw.get("totals"), dict) else {}
    totals = {
        "aed": safe_int(raw_totals.get("aed"), sum(i["metrics"]["aedCount"] for i in islands)),
        "hospitals": safe_int(raw_totals.get("hospitals"), sum(i["metrics"]["hospitalCount"] for i in islands)),
        "air_stations": safe_int(raw_totals.get("air_stations"), sum(i["metrics"]["airStations"] for i in islands)),
        "shelters": safe_int(raw_totals.get("shelters"), sum(i["metrics"]["shelterCount"] for i in islands)),
        "shelter_capacity": safe_int(raw_totals.get("shelter_capacity"), sum(i["metrics"]["shelterCapacity"] for i in islands)),
        "hydrants": safe_int(raw_totals.get("hydrants"), sum(i["metrics"]["hydrantCount"] for i in islands)),
        "accidents": safe_int(raw_totals.get("accidents"), sum(i["metrics"]["accidentCount"] for i in islands)),
        "disaster_parks": safe_int(raw_totals.get("disaster_parks"), sum(i["metrics"]["disasterParkCount"] for i in islands)),
        "evac_maps": safe_int(raw_totals.get("evac_maps"), sum(i["metrics"]["evacMapVillages"] for i in islands)),
    }

    city_summary = {
        "generatedAt": str(raw.get("generated_at") or ""),
        "totals": totals,
        "avgPm25": city_avg_pm25,
        "districtCount": len(islands),
        "flowCount": len(flows),
        "datasets": raw.get("datasets") if isinstance(raw.get("datasets"), dict) else {},
    }

    day_presets = {
        "dawn": {
            "label": "清晨",
            "zenith": "#6488b8",
            "horizon": "#f7c59f",
            "ground": "#e9c7b0",
            "sunPos": [34, 14, 18],
            "sunColor": "#ffbe82",
            "sunIntensity": 1.45,
            "hemiSky": "#ffd9b8",
            "hemiGround": "#7e6d68",
            "hemiIntensity": 0.95,
            "waterColor": "#5c9aa8",
            "nightFactor": 0.15,
        },
        "day": {
            "label": "白天",
            "zenith": "#7ab9d9",
            "horizon": "#f7efe3",
            "ground": "#e7d9cd",
            "sunPos": [22, 32, 18],
            "sunColor": "#fff5e4",
            "sunIntensity": 2.15,
            "hemiSky": "#fffaf0",
            "hemiGround": "#8b7b70",
            "hemiIntensity": 1.15,
            "waterColor": "#5db1b6",
            "nightFactor": 0.0,
        },
        "dusk": {
            "label": "黃昏",
            "zenith": "#464d7a",
            "horizon": "#ee8b68",
            "ground": "#9d6a64",
            "sunPos": [-30, 12, 16],
            "sunColor": "#ff8e5c",
            "sunIntensity": 1.55,
            "hemiSky": "#ff9d78",
            "hemiGround": "#51414e",
            "hemiIntensity": 0.85,
            "waterColor": "#48798e",
            "nightFactor": 0.45,
        },
        "night": {
            "label": "夜晚",
            "zenith": "#11192e",
            "horizon": "#263455",
            "ground": "#161c2c",
            "sunPos": [-16, 22, -18],
            "sunColor": "#9ab6ff",
            "sunIntensity": 0.72,
            "hemiSky": "#435a8a",
            "hemiGround": "#1b2030",
            "hemiIntensity": 0.58,
            "waterColor": "#214559",
            "nightFactor": 1.0,
        },
    }

    js_code = (
        "// Auto-generated from real Taichung City Open Data (data/taichung_safety_29.json)\n"
        "export const HEX_R = 2.02;\n"
        "export const HEX_SPACING = 2.34;\n\n"
        f"export const CITY_SUMMARY = {json.dumps(city_summary, ensure_ascii=False, indent=2)};\n\n"
        f"export const ISLANDS = {json.dumps(islands, ensure_ascii=False, indent=2)};\n\n"
        f"export const FLOWS = {json.dumps(flows, ensure_ascii=False, indent=2)};\n\n"
        f"export const DAY_PRESETS = {json.dumps(day_presets, ensure_ascii=False, indent=2)};\n"
    )
    atomic_write_text(OUT_FILE, js_code, encoding="utf-8")
    print(f"Generated {OUT_FILE.name}: {len(islands)} islands (100% connected), {len(flows)} flows, {len(js_code):,} chars.")


if __name__ == "__main__":
    main()
