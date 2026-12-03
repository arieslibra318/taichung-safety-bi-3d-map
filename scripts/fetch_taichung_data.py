import csv
import io
import json
import math
import os
import re
import ssl
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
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
DISTRICT_SET = set(DISTRICTS)

# Sort longest first so 北屯區 matches before 北區, 南屯區 before 南區, 西屯區 before 西區
DISTRICT_MATCH_ORDER = sorted(DISTRICTS, key=len, reverse=True)

# Taichung postal code (3-digit prefix) -> district fallback
POSTAL_TO_DISTRICT = {
    "400": "中區", "401": "東區", "402": "南區", "403": "西區", "404": "北區",
    "406": "北屯區", "407": "西屯區", "408": "南屯區", "411": "太平區", "412": "大里區",
    "413": "霧峰區", "414": "烏日區", "420": "豐原區", "421": "后里區", "422": "石岡區",
    "423": "東勢區", "424": "和平區", "426": "新社區", "427": "潭子區", "428": "大雅區",
    "429": "神岡區", "432": "大肚區", "433": "沙鹿區", "434": "龍井區", "435": "梧棲區",
    "436": "清水區", "437": "大甲區", "438": "外埔區", "439": "大安區",
}

# Police precinct -> districts covered (used to disambiguate shelters with missing district text)
PRECINCT_TO_DISTRICTS = {
    "第一分局": ("中區", "西區"),
    "第二分局": ("北區",),
    "第三分局": ("東區", "南區"),
    "第四分局": ("南屯區",),
    "第五分局": ("北屯區",),
    "第六分局": ("西屯區",),
    "豐原分局": ("豐原區", "神岡區"),
    "霧峰分局": ("大里區", "霧峰區"),
    "烏日分局": ("烏日區", "大肚區", "龍井區"),
    "清水分局": ("清水區", "沙鹿區", "梧棲區"),
    "大甲分局": ("大甲區", "外埔區", "大安區", "后里區"),
    "太平分局": ("太平區",),
    "大雅分局": ("大雅區", "潭子區"),
    "東勢分局": ("東勢區", "石岡區", "新社區"),
    "和平分局": ("和平區",),
}

# Taichung City WGS84 geographic bounding box (including Heping mountain area)
TAICHUNG_LON_MIN, TAICHUNG_LON_MAX = 120.40, 121.55
TAICHUNG_LAT_MIN, TAICHUNG_LAT_MAX = 23.95, 24.55

# Minimum expected row counts per dataset to prevent cache poisoning from error pages / truncated responses
MIN_ROWS = {
    "aed": 100,
    "hospitals": 5,
    "air": 50,
    "shelters": 500,
    "hydrants": 1000,
    "accidents": 500,
    "disaster_parks": 5,
    "evac_maps": 50,
}

# National Police Agency (警政署) traffic accident primary cause code lookup table
# Covers both classic (01-67) and 112-revised expanded codes used by Taichung Police Open Data
ACCIDENT_CAUSE_MAP = {
    "1": "違規超車",
    "2": "爭(搶)道行駛",
    "3": "蛇行或方向不定",
    "4": "逆向行駛",
    "5": "未靠右行駛",
    "6": "未依規定讓車",
    "7": "變換車道或方向不當",
    "8": "左轉彎未依規定",
    "9": "右轉彎未依規定",
    "10": "迴轉未依規定",
    "11": "橫越道路不慎",
    "12": "倒車未依規定",
    "13": "超速失控",
    "14": "未依規定減速",
    "15": "搶越行人穿越道",
    "16": "未保持行車安全距離",
    "17": "未保持行車安全間隔",
    "18": "停車操作未注意安全",
    "19": "起步未注意人車安全",
    "20": "吸食違禁物後駕駛失控",
    "21": "酒後駕駛失控",
    "22": "疲勞或患病駕駛失控",
    "23": "未注意車前狀態",
    "24": "搶(闖)越平交道",
    "25": "違反號誌管制或指揮",
    "26": "違反特定標誌(線)禁制",
    "27": "未依規定使用燈光",
    "28": "暗處停車無燈光或標識",
    "29": "夜間行駛無燈光設備",
    "30": "裝載貨物不穩妥",
    "31": "載貨超重而失控",
    "32": "超載人員而失控",
    "33": "貨物超長寬高而肇事",
    "34": "裝卸貨不當",
    "35": "裝載危險物品未依規定",
    "36": "違規停車或暫停不當",
    "37": "開啟車門不當而肇事",
    "38": "使用手持行動電話失控",
    "39": "其他引起事故之違規或不當行為",
    "40": "未依規定保持安全距離",
    "41": "未依規定讓車或支幹道未停讓",
    "42": "轉彎車未讓直行車先行",
    "43": "恍神緊張心不在焉分心駕駛",
    "44": "操作不當或駕駛疏失",
    "45": "未依規定減速或超速行駛",
    "46": "煞車失靈",
    "47": "方向盤或傳動系統故障",
    "48": "輪胎爆裂或脫落",
    "49": "未注意車前狀態(行車疏失)",
    "50": "未保持行車安全間隔",
    "51": "未依規定讓車",
    "52": "行人不依規定穿越道路",
    "53": "行人未依號誌或手勢指揮",
    "54": "在道路上嬉戲或奔走",
    "55": "未待車輛停妥上下車",
    "56": "違規行駛禁行車道",
    "57": "闖紅燈或違反號誌管制",
    "58": "起步或倒車未注意安全",
    "59": "轉彎或變換車道未依規定",
    "60": "大型車視線死角與內輪差",
    "76": "違規停車影響通行",
    "78": "開啟車門未注意後方來車",
    "82": "行人或非駕駛人違規",
}

# Non-informative / unfound cause values excluded when ranking top primary cause
EXCLUDED_ACCIDENT_CAUSES = {
    "",
    "無",
    "其他",
    "尚未發現肇事因素",
    "無(物或動物)",
    "84",   # 尚未發現肇事因素
    "85",   # 無法查明肇事因素 / 其他
    "86",   # 其他非駕駛人因素
    "87",   # 其他環境或不明原因
    "119",  # 肇事逃逸未查獲，無法查明肇因
}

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

# Precompiled anchored regexes for address-level district extraction
_ADDR_DISTRICT_RE = re.compile(
    r"(?:臺中市|中市)?(" + "|".join(d[:-1] for d in DISTRICT_MATCH_ORDER) + r")區"
)
# Repair addresses missing "區" on single-char districts (e.g. "臺中市西土庫23...", "臺中市西公民里...")
_ADDR_MISSING_QU_RE = re.compile(
    r"臺中市([中東南西北])(?=[\u4e00-\u9fff0-9]{1,8}(?:里|鄰|路|街|段|土庫))"
)
# DMS coordinate pattern: e.g. 120°41'03.8"E or 24°11'09.9"N
_DMS_RE = re.compile(
    r"^\s*(-?\d+(?:\.\d+)?)\s*[°度]\s*(\d+(?:\.\d+)?)\s*['′分]\s*(\d+(?:\.\d+)?)?\s*(?:[\"″秒])?\s*([NSEWnsew])?\s*$"
)


def atomic_write_bytes(path: Path, data: bytes) -> None:
    tmp_path = path.with_suffix(path.suffix + ".tmp")
    tmp_path.write_bytes(data)
    os.replace(tmp_path, path)


def atomic_write_text(path: Path, text: str, encoding: str = "utf-8") -> None:
    tmp_path = path.with_suffix(path.suffix + ".tmp")
    tmp_path.write_text(text, encoding=encoding)
    os.replace(tmp_path, path)


def decode_text(raw: bytes) -> str:
    # Strip arbitrary repeated UTF-8 BOMs (Taichung open data CSVs may carry 2-4 BOMs)
    stripped = raw
    while stripped.startswith(b"\xef\xbb\xbf"):
        stripped = stripped[3:]

    for enc in ("utf-8", "cp950", "big5"):
        try:
            return stripped.decode(enc)
        except UnicodeDecodeError:
            continue

    # Last resort: decode with cp950 replacement if likely Big5, otherwise utf-8 replacement
    print("[WARN] decode_text: strict decoding failed; falling back with replacement characters.", flush=True)
    try:
        cp_text = stripped.decode("cp950", errors="replace")
        utf_text = stripped.decode("utf-8", errors="replace")
        return cp_text if cp_text.count("\ufffd") < utf_text.count("\ufffd") else utf_text
    except Exception:
        return stripped.decode("utf-8", errors="replace")


def is_html_error_payload(raw: bytes) -> bool:
    head = raw.lstrip(b"\xef\xbb\xbf \t\r\n")[:256].lower()
    return head.startswith(b"<!doctype") or head.startswith(b"<html") or b"<title>" in head


def parse_csv_bytes(raw: bytes) -> list[dict]:
    if is_html_error_payload(raw):
        raise ValueError("Payload appears to be an HTML error page instead of CSV")
    text = decode_text(raw)
    reader = csv.DictReader(io.StringIO(text))
    rows = []
    for row in reader:
        cleaned = {}
        for k, v in row.items():
            if k is None:
                # Extra comma overflow columns in malformed CSV row: safely ignore or skip
                continue
            key = k.lstrip("\ufeff").replace("\u3000", " ").strip()
            if isinstance(v, list):
                val = " ".join(str(item) for item in v if item is not None).strip()
            else:
                val = (v or "").lstrip("\ufeff").strip()
            cleaned[key] = val
        if any(cleaned.values()):
            rows.append(cleaned)
    return rows


def parse_json_bytes(raw: bytes) -> list[dict]:
    if is_html_error_payload(raw):
        raise ValueError("Payload appears to be an HTML error page instead of JSON")
    try:
        parsed = json.loads(decode_text(raw))
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid JSON payload: {exc}") from exc

    if isinstance(parsed, dict):
        # Reject explicit API error envelopes like {"success": false, "error": ...}
        if parsed.get("success") is False or parsed.get("ok") is False:
            raise ValueError(f"API returned error payload: {parsed}")
        rows = next((v for v in parsed.values() if isinstance(v, list)), [])
    elif isinstance(parsed, list):
        rows = parsed
    else:
        raise ValueError(f"Unexpected JSON root type: {type(parsed).__name__}")
    return [r for r in rows if isinstance(r, dict)]


def validate_raw_bytes(key: str, ext: str, raw: bytes) -> list[dict]:
    if not raw or len(raw) < 32:
        raise ValueError(f"Payload too small ({len(raw)} bytes)")
    rows = parse_csv_bytes(raw) if ext == "csv" else parse_json_bytes(raw)
    min_required = MIN_ROWS.get(key, 1)
    if len(rows) < min_required:
        raise ValueError(f"Parsed row count {len(rows)} below minimum threshold {min_required}")
    return rows


def download_file(key: str, rid: str, ext: str, force: bool = False) -> Path:
    url = f"https://newdatacenter.taichung.gov.tw/api/v1/no-auth/resource.download?rid={rid}"
    out_path = RAW_DIR / f"{key}.{ext}"

    # Prefer valid local cache unless force=True
    if not force and out_path.exists():
        try:
            cached_rows = validate_raw_bytes(key, ext, out_path.read_bytes())
            print(f"[CACHE] {key}: {out_path.name} ({out_path.stat().st_size:,} bytes, {len(cached_rows):,} rows)", flush=True)
            return out_path
        except ValueError as exc:
            print(f"[WARN] Existing cache for {key} failed validation ({exc}); re-downloading...", flush=True)

    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (TaichungSafetyBI/1.1)"},
    )
    ctx = ssl.create_default_context()
    last_err: Exception | None = None
    backoff_delays = (1, 3, 7)

    for attempt in range(1, len(backoff_delays) + 1):
        try:
            print(f"[GET] {key} (attempt {attempt}/{len(backoff_delays)}): {url}", flush=True)
            with urllib.request.urlopen(req, timeout=45, context=ctx) as resp:
                status = getattr(resp, "status", 200)
                if status != 200:
                    raise urllib.error.HTTPError(url, status, f"HTTP {status}", resp.headers, None)
                data = resp.read()
            rows = validate_raw_bytes(key, ext, data)
            atomic_write_bytes(out_path, data)
            print(f"  -> saved {out_path.name} ({len(data):,} bytes, {len(rows):,} rows)", flush=True)
            return out_path
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, ssl.SSLError, ValueError, OSError) as exc:
            last_err = exc
            print(f"  [WARN] {key} attempt {attempt} failed: {exc}", flush=True)
            if attempt < len(backoff_delays):
                time.sleep(backoff_delays[attempt - 1])

    # Stale-cache fallback: never destroy or halt if a previous valid local cache exists
    if out_path.exists():
        try:
            validate_raw_bytes(key, ext, out_path.read_bytes())
            print(f"[FALLBACK] {key}: using existing cached file {out_path.name} after download failure.", flush=True)
            return out_path
        except ValueError:
            pass

    raise RuntimeError(f"Failed to download {key} and no valid cache available: {last_err}")


def read_csv_rows(path: Path) -> list[dict]:
    return parse_csv_bytes(path.read_bytes())


def read_json_rows(path: Path) -> list[dict]:
    return parse_json_bytes(path.read_bytes())


def pick_col(row: dict, *aliases: str, default: str = "") -> str:
    """Return the first non-empty value among candidate column aliases (case-insensitive fallback)."""
    for alias in aliases:
        if alias in row and row[alias] not in (None, ""):
            return str(row[alias]).strip()
    lower_map = {k.lower(): v for k, v in row.items()}
    for alias in aliases:
        val = lower_map.get(alias.lower())
        if val not in (None, ""):
            return str(val).strip()
    return default


def normalize_text(val: str) -> str:
    if not val:
        return ""
    s = re.sub(r"[\s\u3000]+", "", str(val))
    return s.replace("台", "臺")


def to_float(val) -> float | None:
    if val is None or isinstance(val, bool):
        return None
    s = str(val).strip().replace(",", "")
    if not s:
        return None
    # Try strict float first (handles scientific notation like 1.5e2)
    try:
        num = float(s)
        return num if math.isfinite(num) else None
    except ValueError:
        pass
    m = re.search(r"-?\d+(?:\.\d+)?", s)
    if not m:
        return None
    try:
        num = float(m.group(0))
        return num if math.isfinite(num) else None
    except ValueError:
        return None


def parse_single_coord(val) -> float | None:
    if val is None:
        return None
    s = str(val).strip()
    if not s:
        return None
    dms = _DMS_RE.match(s)
    if dms:
        deg = float(dms.group(1))
        mins = float(dms.group(2))
        secs = float(dms.group(3) or 0.0)
        hemi = (dms.group(4) or "").upper()
        dec = abs(deg) + mins / 60.0 + secs / 3600.0
        if deg < 0 or hemi in ("S", "W"):
            dec = -dec
        return dec if math.isfinite(dec) else None
    return to_float(s)


def parse_coord(lon_raw, lat_raw) -> tuple[float, float] | None:
    """Parse and validate (lon, lat) inside Taichung City bounds; auto-corrects swapped lat/lon and DMS."""
    lon = parse_single_coord(lon_raw)
    lat = parse_single_coord(lat_raw)
    if lon is None or lat is None:
        return None
    if lon == 0.0 and lat == 0.0:
        return None
    # Detect and fix swapped lat/lon
    if (
        TAICHUNG_LAT_MIN <= lon <= TAICHUNG_LAT_MAX
        and TAICHUNG_LON_MIN <= lat <= TAICHUNG_LON_MAX
    ):
        lon, lat = lat, lon
    if not (TAICHUNG_LON_MIN <= lon <= TAICHUNG_LON_MAX and TAICHUNG_LAT_MIN <= lat <= TAICHUNG_LAT_MAX):
        return None
    return (lon, lat)


def match_district_strict(text: str) -> str | None:
    """Match an explicit district field (exact or with '臺中市' prefix, no false cross-field hits)."""
    s = normalize_text(text)
    if not s:
        return None
    if s in DISTRICT_SET:
        return s
    cleaned = re.sub(r"^(?:臺中市|中市)", "", s)
    if cleaned in DISTRICT_SET:
        return cleaned
    if (cleaned + "區") in DISTRICT_SET:
        return cleaned + "區"
    for d in DISTRICT_MATCH_ORDER:
        if d in s:
            return d
    for d in DISTRICT_MATCH_ORDER:
        short = d[:-1]
        if len(short) >= 2 and cleaned == short:
            return d
    return None


def match_district_address(address: str) -> str | None:
    """Extract district from an address string using anchored patterns (avoids road-name false positives)."""
    s = normalize_text(address)
    if not s:
        return None
    m = _ADDR_DISTRICT_RE.search(s)
    if m:
        cand = m.group(1) + "區"
        if cand in DISTRICT_SET:
            return cand
    m_missing = _ADDR_MISSING_QU_RE.search(s)
    if m_missing:
        cand = m_missing.group(1) + "區"
        if cand in DISTRICT_SET:
            return cand
    return None


def extract_district(
    *,
    district_fields: tuple[str, ...] = (),
    address_fields: tuple[str, ...] = (),
    postal_code: str = "",
    village: str = "",
    precinct: str = "",
    coord: tuple[float, float] | None = None,
    village_index: dict[str, set[str]] | None = None,
    centroids: dict[str, tuple[float, float]] | None = None,
    fallback_fields: tuple[str, ...] = (),
) -> str | None:
    """Priority-ordered district resolver that prevents organization/station names from overriding explicit districts."""
    # Priority 1: Explicit district column(s)
    for val in district_fields:
        d = match_district_strict(val)
        if d:
            return d

    # Priority 2: Address column(s) with anchored regex + missing-'區' repair
    for val in address_fields:
        d = match_district_address(val)
        if d:
            return d

    # Priority 3: Postal code prefix (400-439)
    p = normalize_text(postal_code)[:3]
    if p in POSTAL_TO_DISTRICT:
        return POSTAL_TO_DISTRICT[p]

    # Priority 4: Police precinct + village cross-lookup (using evac_maps village directory)
    prec_clean = normalize_text(precinct)
    allowed_by_precinct = PRECINCT_TO_DISTRICTS.get(prec_clean)
    if allowed_by_precinct and len(allowed_by_precinct) == 1:
        return allowed_by_precinct[0]

    v_clean = normalize_text(village)
    if v_clean and village_index and v_clean in village_index:
        candidates = village_index[v_clean]
        if allowed_by_precinct:
            narrowed = candidates & set(allowed_by_precinct)
            if len(narrowed) == 1:
                return next(iter(narrowed))
        if len(candidates) == 1:
            return next(iter(candidates))

    # Priority 5: Validated WGS84 coordinate nearest-centroid rescue (scoped to precinct if known)
    if coord and centroids:
        lon, lat = coord
        pool = (
            {d: centroids[d] for d in allowed_by_precinct if d in centroids}
            if allowed_by_precinct
            else centroids
        )
        if pool:
            return min(pool.items(), key=lambda kv: (kv[1][0] - lon) ** 2 + (kv[1][1] - lat) ** 2)[0]

    # Priority 6: Last-resort fallback fields (e.g. landmark / unit name)
    for val in fallback_fields:
        d = match_district_address(val) or match_district_strict(val)
        if d:
            return d

    return None


def trimmed_mean(values: list[float], trim_ratio: float = 0.1) -> float | None:
    if not values:
        return None
    s = sorted(values)
    n = len(s)
    if n >= 5:
        k = max(1, int(n * trim_ratio))
        if n - 2 * k >= 1:
            s = s[k : n - k]
    return sum(s) / len(s)


def decode_accident_cause(raw_cause: str) -> str | None:
    s = str(raw_cause or "").strip()
    if not s:
        return None
    # Strip leading zeros for numeric codes (e.g. "07" -> "7")
    norm = str(int(s)) if s.isdigit() else s
    if norm in EXCLUDED_ACCIDENT_CAUSES or s in EXCLUDED_ACCIDENT_CAUSES:
        return None
    if norm in ACCIDENT_CAUSE_MAP:
        return ACCIDENT_CAUSE_MAP[norm]
    if s.isdigit():
        return "其他駕駛違規或疏失"
    return s


def parse_iso_timestamp(val: str) -> datetime | None:
    s = str(val or "").strip()
    if not s:
        return None
    try:
        return datetime.fromisoformat(s.replace("Z", "+00:00"))
    except ValueError:
        return None


def main(force: bool = False):
    paths = {}
    for key, meta in DATASETS.items():
        paths[key] = download_file(key, meta["rid"], meta["ext"], force=force)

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
            "hum_fallback_values": [],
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

    unmatched_counts: Counter = Counter()
    coord_anomalies: Counter = Counter()

    # Pre-load 8. Evac maps first so we build an authoritative village -> district lookup table
    em_rows = read_csv_rows(paths["evac_maps"])
    print(f"Evac maps rows: {len(em_rows)} | cols: {list(em_rows[0].keys()) if em_rows else []}")
    village_index: dict[str, set[str]] = defaultdict(set)
    for r in em_rows:
        d = extract_district(
            district_fields=(pick_col(r, "區別", "行政區", "區", "鄉鎮市區"),),
        )
        if d:
            stats[d]["evac_map_villages"] += 1
            vil = normalize_text(pick_col(r, "里別", "村里別", "村里"))
            if vil:
                village_index[vil].add(d)
        else:
            unmatched_counts["evac_maps"] += 1

    # Pre-load 6. Accidents to build empirical median WGS84 district centroids for coordinate rescue
    acc_rows = read_csv_rows(paths["accidents"])
    print(f"Accidents rows: {len(acc_rows)} | cols: {list(acc_rows[0].keys()) if acc_rows else []}")
    centroid_lons: dict[str, list[float]] = defaultdict(list)
    centroid_lats: dict[str, list[float]] = defaultdict(list)
    for r in acc_rows:
        d_raw = match_district_strict(pick_col(r, "區", "行政區", "發生市區鄉鎮"))
        coord = parse_coord(
            pick_col(r, "GPS座標X", "經度", "lon", "longitude"),
            pick_col(r, "GPS座標Y", "緯度", "lat", "latitude"),
        )
        if d_raw and coord:
            centroid_lons[d_raw].append(coord[0])
            centroid_lats[d_raw].append(coord[1])
    centroids: dict[str, tuple[float, float]] = {
        d: (
            sorted(centroid_lons[d])[len(centroid_lons[d]) // 2],
            sorted(centroid_lats[d])[len(centroid_lats[d]) // 2],
        )
        for d in DISTRICTS
        if centroid_lons[d]
    }

    # Aggregate 6. Accidents
    for r in acc_rows:
        coord = parse_coord(
            pick_col(r, "GPS座標X", "經度", "lon", "longitude"),
            pick_col(r, "GPS座標Y", "緯度", "lat", "latitude"),
        )
        if coord is None:
            coord_anomalies["accidents"] += 1
        d = extract_district(
            district_fields=(pick_col(r, "區", "行政區", "發生市區鄉鎮"),),
            address_fields=(pick_col(r, "發生地點", "事故位置"),),
            coord=coord,
            centroids=centroids,
        )
        if d:
            stats[d]["accident_count"] += 1
            deaths = max(0, int(round(to_float(pick_col(r, "死亡數量", "死亡人數")) or 0)))
            injuries = max(0, int(round(to_float(pick_col(r, "受傷數量", "受傷人數")) or 0)))
            stats[d]["accident_deaths"] += deaths
            stats[d]["accident_injuries"] += injuries
            hr = to_float(pick_col(r, "時", "發生時"))
            if hr is not None and 0 <= hr < 24 and (hr >= 18 or hr < 6):
                stats[d]["accident_night_count"] += 1
            cause_label = decode_accident_cause(pick_col(r, "肇事因素主要", "主要肇因"))
            if cause_label:
                stats[d]["accident_causes"][cause_label] += 1
        else:
            unmatched_counts["accidents"] += 1

    # 1. AED
    aed_rows = read_csv_rows(paths["aed"])
    print(f"AED rows: {len(aed_rows)} | cols: {list(aed_rows[0].keys()) if aed_rows else []}")
    for r in aed_rows:
        d = extract_district(
            district_fields=(pick_col(r, "場所區域", "行政區", "區別"),),
            address_fields=(pick_col(r, "場所地址", "地址"),),
            fallback_fields=(pick_col(r, "場所名稱"),),
        )
        if d:
            stats[d]["aed_count"] += 1
            place = pick_col(r, "場所名稱", "名稱")
            if place and len(stats[d]["aed_samples"]) < 4 and place not in stats[d]["aed_samples"]:
                stats[d]["aed_samples"].append(place)
        else:
            unmatched_counts["aed"] += 1

    # 2. Hospitals
    hosp_rows = read_csv_rows(paths["hospitals"])
    print(f"Hospitals rows: {len(hosp_rows)} | cols: {list(hosp_rows[0].keys()) if hosp_rows else []}")
    for r in hosp_rows:
        d = extract_district(
            district_fields=(pick_col(r, "行政區", "區別"),),
            address_fields=(pick_col(r, "地址", "醫院地址"),),
            postal_code=pick_col(r, "郵遞區號"),
            fallback_fields=(pick_col(r, "醫院名稱"),),
        )
        if d:
            name = pick_col(r, "醫院名稱", "機構名稱")
            level = pick_col(r, "能力分級", "分級")
            stats[d]["hospital_count"] += 1
            if "重度" in level:
                stats[d]["heavy_hospital_count"] += 1
            stats[d]["hospitals"].append({"name": name, "level": level})
        else:
            unmatched_counts["hospitals"] += 1

    # 3. Air quality micro-sensors (stale-sensor & outlier filtering + trimmed mean)
    air_rows = read_json_rows(paths["air"])
    print(f"Air rows: {len(air_rows)} | sample keys: {list(air_rows[0].keys()) if air_rows else []}")
    parsed_times = [parse_iso_timestamp(pick_col(r, "Time", "time", "timestamp")) for r in air_rows]
    valid_times = [t for t in parsed_times if t is not None]
    latest_time = max(valid_times) if valid_times else None
    stale_cutoff = latest_time - timedelta(hours=2) if latest_time else None
    stale_air_count = 0

    for r, ts in zip(air_rows, parsed_times):
        if stale_cutoff is not None and ts is not None and ts < stale_cutoff:
            stale_air_count += 1
            continue
        coord = parse_coord(
            pick_col(r, "Coordinatelongitude", "CoordinateLongitude", "lon", "longitude", "經度"),
            pick_col(r, "CoordinateLatitude", "CoordinateLatitude", "lat", "latitude", "緯度"),
        )
        if coord is None:
            coord_anomalies["air"] += 1
        d = extract_district(
            district_fields=(pick_col(r, "Town", "townName", "行政區", "區"),),
            address_fields=(pick_col(r, "Landmark", "Address", "地址"),),
            coord=coord,
            centroids=centroids,
        )
        if not d:
            unmatched_counts["air"] += 1
            continue

        pm = to_float(pick_col(r, "PM2.5", "PM2_5", "pm25", "pm2_5"))
        tp = to_float(pick_col(r, "Temp", "temperature", "溫度"))
        hm = to_float(pick_col(r, "Hum", "humidity", "濕度"))

        has_valid_reading = False
        if pm is not None and 0 < pm <= 250:
            stats[d]["pm25_values"].append(pm)
            has_valid_reading = True
        if tp is not None and -5 <= tp <= 50:
            stats[d]["temp_values"].append(tp)
            has_valid_reading = True
        if hm is not None and 0 < hm < 100:
            stats[d]["hum_values"].append(hm)
            has_valid_reading = True
        elif hm is not None and 0 < hm <= 100:
            stats[d]["hum_fallback_values"].append(hm)
            has_valid_reading = True

        if has_valid_reading:
            stats[d]["air_stations"] += 1

    if stale_air_count:
        print(f"  [INFO] Filtered {stale_air_count} stale air micro-sensors (>2h behind latest batch).", flush=True)

    # 4. Air-Raid & Evacuation Shelters (CSV, 10,354 facilities)
    sh_rows = read_csv_rows(paths["shelters"])
    print(f"Shelters rows: {len(sh_rows)} | cols: {list(sh_rows[0].keys()) if sh_rows else []}")
    for r in sh_rows:
        coord = parse_coord(
            pick_col(r, "經度", "lon", "longitude"),
            pick_col(r, "緯度", "lat", "latitude"),
        )
        if coord is None:
            coord_anomalies["shelters"] += 1
        d = extract_district(
            district_fields=(pick_col(r, "行政區", "區別"),),
            address_fields=(pick_col(r, "地址", "設施地址"),),
            village=pick_col(r, "里別", "村里別"),
            precinct=pick_col(r, "轄區分局", "分局"),
            coord=coord,
            village_index=village_index,
            centroids=centroids,
        )
        if d:
            stats[d]["shelter_count"] += 1
            cap = to_float(pick_col(r, "可容納人數", "收容人數", "容納人數"))
            if cap is not None and cap > 0:
                stats[d]["shelter_capacity"] += int(round(cap))
            sname = pick_col(r, "地址", "類別")
            if sname and len(stats[d]["shelter_samples"]) < 3 and sname not in stats[d]["shelter_samples"]:
                stats[d]["shelter_samples"].append(sname)
        else:
            unmatched_counts["shelters"] += 1

    # 5. Hydrants
    hy_rows = read_csv_rows(paths["hydrants"])
    print(f"Hydrants rows: {len(hy_rows)} | cols: {list(hy_rows[0].keys()) if hy_rows else []}")
    for r in hy_rows:
        coord = parse_coord(
            pick_col(r, "經度", "lon", "longitude"),
            pick_col(r, "緯度", "lat", "latitude"),
        )
        if coord is None:
            coord_anomalies["hydrants"] += 1
        d = extract_district(
            district_fields=(pick_col(r, "區鄉鎮市名稱", "行政區", "區別"),),
            address_fields=(pick_col(r, "消防栓位置", "地址"),),
            coord=coord,
            centroids=centroids,
            fallback_fields=(pick_col(r, "單位名稱"),),
        )
        if d:
            stats[d]["hydrant_count"] += 1
        else:
            unmatched_counts["hydrants"] += 1

    # 7. Disaster parks
    dp_rows = read_csv_rows(paths["disaster_parks"])
    print(f"Disaster parks rows: {len(dp_rows)} | cols: {list(dp_rows[0].keys()) if dp_rows else []}")
    for r in dp_rows:
        d = extract_district(
            district_fields=(pick_col(r, "轄區", "行政區", "區別"),),
            address_fields=(pick_col(r, "公園位置", "地址"),),
            fallback_fields=(pick_col(r, "公園名稱"),),
        )
        if d:
            stats[d]["disaster_park_count"] += 1
            cap = to_float(pick_col(r, "容納人數", "可容納人數", "收容人數"))
            if cap is not None and cap > 0:
                stats[d]["disaster_park_capacity"] += int(round(cap))
            pname = pick_col(r, "公園名稱", "名稱")
            if pname:
                stats[d]["disaster_park_names"].append(pname)
        else:
            unmatched_counts["disaster_parks"] += 1

    if unmatched_counts:
        print(f"[WARN] Unmatched district rows: {dict(unmatched_counts)}", flush=True)
    if coord_anomalies:
        print(f"[INFO] Filtered out-of-bounds/invalid coordinates: {dict(coord_anomalies)}", flush=True)

    # Finalize averages & composite BI safety score
    summary_list = []
    for d in DISTRICTS:
        s = stats[d]
        pm_mean = trimmed_mean(s["pm25_values"], trim_ratio=0.1)
        tp_mean = trimmed_mean(s["temp_values"], trim_ratio=0.1)
        hm_source = s["hum_values"] if s["hum_values"] else s["hum_fallback_values"]
        hm_mean = trimmed_mean(hm_source, trim_ratio=0.1)

        avg_pm25 = round(pm_mean, 1) if pm_mean is not None else None
        avg_temp = round(tp_mean, 1) if tp_mean is not None else None
        avg_hum = round(hm_mean, 1) if hm_mean is not None else None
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

    totals = {
        "aed": sum(x["aed_count"] for x in summary_list),
        "hospitals": sum(x["hospital_count"] for x in summary_list),
        "air_stations": sum(x["air_stations"] for x in summary_list),
        "shelters": sum(x["shelter_count"] for x in summary_list),
        "shelter_capacity": sum(x["shelter_capacity"] for x in summary_list),
        "hydrants": sum(x["hydrant_count"] for x in summary_list),
        "accidents": sum(x["accident_count"] for x in summary_list),
        "disaster_parks": sum(x["disaster_park_count"] for x in summary_list),
        "evac_maps": sum(x["evac_map_villages"] for x in summary_list),
    }

    # Final sanity check: refuse to overwrite good JSON with empty/broken aggregation
    if totals["aed"] < MIN_ROWS["aed"] or totals["hydrants"] < MIN_ROWS["hydrants"]:
        raise RuntimeError(f"Sanity check failed; refusing to overwrite output JSON: {totals}")

    out = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "datasets": {k: {"name": v["name"], "rid": v["rid"]} for k, v in DATASETS.items()},
        "totals": totals,
        "districts": summary_list,
    }
    out_file = DATA_DIR / "taichung_safety_29.json"
    atomic_write_text(out_file, json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n=== AGGREGATION COMPLETE ===")
    print("Totals:", json.dumps(out["totals"], ensure_ascii=False))
    for x in sorted(summary_list, key=lambda item: item["safety_score"], reverse=True)[:10]:
        print(
            f"  {x['district']} [{x['grade']} {x['safety_score']}]: "
            f"AED={x['aed_count']}, Hosp={x['hospital_count']}(重{x['heavy_hospital_count']}), "
            f"Shelter={x['shelter_count']}({x['shelter_capacity']:,}人), "
            f"Hydrant={x['hydrant_count']}, Acc={x['accident_count']}, "
            f"PM2.5={x['avg_pm25']}, Cause={x['top_accident_cause']}"
        )


if __name__ == "__main__":
    main()
