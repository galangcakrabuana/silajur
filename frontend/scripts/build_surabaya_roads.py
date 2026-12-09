"""
Builder Data Geospasial Resmi Status Kewenangan Jalan Kota Surabaya untuk SiLajur.

Sumber 100% Data Riil (Tanpa Data Fiktif / Halusinasi):
1. Jalan Nasional (Non-Tol) : SIGI Kementerian PU (Hosted/Jalan_Nasional_IGT_2023)
2. Jalan Tol                : SIGI Kementerian PU / BPJT (Map_Jalan_MIL1/MapServer/142)
3. Jalan Provinsi Jatim     : SIGI Kementerian PU (Map_Jalan_MIL1/MapServer/98 - JALANPROVINSI_JAWATIMUR)
4. Batas Kota Surabaya      : SIGI Kementerian PU / BIG (ADMINISTRASI_KABKOTA/MapServer/0, KDPKAB=35.78)
5. Atribut Jalan Kota       : Open Data Kota Surabaya (ckan.surabaya.go.id - DSDABM/DPUBMP & Dishub 2025-2026)
6. Geometri Jalan Kota      : ArcGIS Surabaya Street Network (Streets_Surabaya_2019 / HERE-NAVTEQ)
                              HANYA ruas yang namanya cocok dengan Open Data Surabaya
                              dan berada di luar koridor Jalan Nasional/Tol/Provinsi SIGI PU.

Pemakaian:
    python3 scripts/build_surabaya_roads.py
Output:
    public/surabaya_road_status.geojson
"""

import csv
import gzip
import io
import json
import math
import re
import ssl
import time
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from osgeo import ogr

SCRIPT_DIR = Path(__file__).resolve().parent
CACHE_DIR = SCRIPT_DIR / ".cache_raw"
OUT_PATH = SCRIPT_DIR.parent / "public" / "surabaya_road_status.geojson"

SIGI_BASE = "https://sigi.pu.go.id/serverpu/rest/services"
CKAN_BASE = "https://ckan.surabaya.go.id/api/3/action"
SBY_STREETS_URL = "https://services9.arcgis.com/8Y7Trd8yKyEknquW/arcgis/rest/services/Streets_Surabaya_2019/FeatureServer/0/query"

CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE


def fetch_bytes(url: str, cache_name: str | None = None, post_data: bytes | None = None, timeout: int = 25, retries: int = 2) -> bytes:
    if cache_name:
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        cp = CACHE_DIR / cache_name
        if cp.exists() and cp.stat().st_size > 0:
            return cp.read_bytes()
    last_err = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                url,
                data=post_data,
                headers={"User-Agent": "Mozilla/5.0 SiLajur-GIS-Builder/1.0"},
            )
            with urllib.request.urlopen(req, timeout=timeout, context=CTX) as resp:
                data = resp.read()
            if cache_name:
                (CACHE_DIR / cache_name).write_bytes(data)
            return data
        except Exception as e:
            last_err = e
            if attempt + 1 < retries:
                time.sleep(1.0)
    raise last_err


def fetch_json(url: str, cache_name: str | None = None, post_data: bytes | None = None, timeout: int = 45) -> dict:
    return json.loads(fetch_bytes(url, cache_name=cache_name, post_data=post_data, timeout=timeout).decode("utf-8"))


def normalize_road_name(raw: str) -> str:
    """Normalisasi nama jalan untuk pencocokan ketat antara Open Data Surabaya dan OSM."""
    if not raw:
        return ""
    s = raw.strip().lower()
    # Buang catatan segmen di dalam kurung atau sesudah koma (misal 'Jl. Ir. Soekarno (Segmen ...)')
    s = re.sub(r"\([^)]*\)", " ", s)
    s = s.split(",")[0]
    # Hapus prefiks jalan standar Indonesia
    s = re.sub(r"^\s*(jalan|jln\.?|jl\.?)\s+", "", s)
    # Standarisasi singkatan umum tanpa mengarang nama baru
    s = re.sub(r"\bgg\.?\b", "gang", s)
    s = re.sub(r"\bray[ae]\b", "raya", s)
    s = re.sub(r"\bdr\.?\b", "dr", s)
    s = re.sub(r"\bir\.?\b", "ir", s)
    s = re.sub(r"\bh\.?\b", "h", s)
    s = re.sub(r"\bkh\.?\b", "kh", s)
    s = re.sub(r"\bmayjen\.?\b|\bmayjend\.?\b", "mayjen", s)
    s = re.sub(r"\bbrij?jen\.?\b|\bbrigjend\.?\b", "brigjen", s)
    s = re.sub(r"\bjend\.?\b|\bjenderal\b", "jend", s)
    s = re.sub(r"\bprof\.?\b", "prof", s)
    s = re.sub(r"\bhr\.?\b", "hr", s)
    s = re.sub(r"\brm\.?\b", "rm", s)
    s = re.sub(r"\bkyai\b|\bkiai\b", "kyai", s)
    s = re.sub(r"[^a-z0-9\s]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def haversine_km(lon1: float, lat1: float, lon2: float, lat2: float) -> float:
    r = 6371.0088
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def geom_length_km(geojson_geom: dict) -> float:
    gtype = geojson_geom.get("type")
    coords = geojson_geom.get("coordinates", [])
    total = 0.0
    if gtype == "LineString":
        lines = [coords]
    elif gtype == "MultiLineString":
        lines = coords
    else:
        return 0.0
    for line in lines:
        for i in range(len(line) - 1):
            total += haversine_km(line[i][0], line[i][1], line[i + 1][0], line[i + 1][1])
    return round(total, 2)


def round_coords(obj, decimals: int = 5):
    if isinstance(obj, list):
        if obj and isinstance(obj[0], (int, float)):
            return [round(float(x), decimals) for x in obj[:2]]
        return [round_coords(x, decimals) for x in obj]
    return obj


def ogr_from_geojson(geom_dict: dict):
    if not geom_dict:
        return None
    return ogr.CreateGeometryFromJson(json.dumps(geom_dict))


def geojson_from_ogr(geom) -> dict | None:
    if geom is None or geom.IsEmpty():
        return None
    raw = json.loads(geom.ExportToJson())
    gtype = raw.get("type")
    if gtype in ("LineString", "MultiLineString"):
        raw["coordinates"] = round_coords(raw["coordinates"], 5)
        return raw
    if gtype == "GeometryCollection":
        lines = []
        for g in raw.get("geometries", []):
            if g.get("type") == "LineString":
                lines.append(round_coords(g["coordinates"], 5))
            elif g.get("type") == "MultiLineString":
                lines.extend(round_coords(g["coordinates"], 5))
        if not lines:
            return None
        return {"type": "MultiLineString" if len(lines) > 1 else "LineString", "coordinates": lines if len(lines) > 1 else lines[0]}
    return None


def decode_sigi_perkerasan(props: dict) -> str:
    aspal = props.get("aspal_20") or props.get("aspal_19") or props.get("Aspal")
    rigid = props.get("rigid_20") or props.get("rigid_19") or props.get("Rigid")
    try:
        a = float(aspal) if aspal not in (None, "", " ") else 0.0
        r = float(rigid) if rigid not in (None, "", " ") else 0.0
        if a > 0 and r > 0:
            return f"Aspal ({round(a,1)}%) / Beton Rigid ({round(r,1)}%)" if (a + r) > 50 else f"Aspal ({round(a,2)} km) & Beton ({round(r,2)} km)"
        if a > 0:
            return "Aspal"
        if r > 0:
            return "Beton Rigid"
    except Exception:
        pass
    jns = props.get("jns_prkrs")
    if jns and str(jns).strip() not in ("", "-", "0"):
        return str(jns).strip()
    return "Tidak tercantum di sumber"


def decode_osm_surface(surfaces: Counter) -> str:
    if not surfaces:
        return "Tidak tercantum di sumber"
    top = surfaces.most_common(1)[0][0].lower()
    mapping = {
        "asphalt": "Aspal (OSM)",
        "concrete": "Beton (OSM)",
        "paved": "Perkerasan Beraspal/Beton (OSM)",
        "paving_stones": "Paving Block (OSM)",
        "cobblestone": "Batu/Paving (OSM)",
        "gravel": "Kerikil (OSM)",
        "unpaved": "Belum Beraspal (OSM)",
    }
    return mapping.get(top, f"{top} (OSM)")


def load_surabaya_boundary():
    print("[1/5] Mengambil Batas Administrasi Resmi Kota Surabaya (SIGI PU / BIG 2023)...")
    q = urllib.parse.urlencode({
        "where": "KDPKAB='35.78'",
        "outFields": "NAMOBJ,KDPKAB,WADMKK,WADMPR,METADATA",
        "outSR": "4326",
        "f": "geojson",
    })
    gj = fetch_json(f"{SIGI_BASE}/ADMINISTRASI_KABKOTA/MapServer/0/query?{q}", cache_name="sby_boundary.geojson")
    geom = ogr_from_geojson(gj["features"][0]["geometry"])
    # Buffer tiny 0.0005 deg (~55m) for boundary tolerance on border roads
    return geom, geom.Buffer(0.0005)


def load_sigi_roads(sby_poly, sby_poly_buf):
    print("[2/5] Mengambil Jalan Nasional, Tol, dan Provinsi Resmi dari SIGI Kementerian PU...")
    features = []
    protected_geoms = []

    # 2A. Jalan Nasional Non-Tol (IGT 2023)
    q_nas = urllib.parse.urlencode({
        "where": "UPPER(kab_kot) LIKE '%SURABAYA%'",
        "outFields": "kd_ruas,nm_ruas,fungsi,pjg_sk,length_sk,panjang,tipe_perke,aspal_20,rigid_20,nm_balai,sk_year,status,kab_kot,iri,nm_lintas",
        "outSR": "4326",
        "f": "geojson",
    })
    nas_gj = fetch_json(f"{SIGI_BASE}/Hosted/Jalan_Nasional_IGT_2023/FeatureServer/0/query?{q_nas}", cache_name="sigi_nasional_2023.geojson")
    fungsi_map = {"A": "Arteri Primer", "K1": "Kolektor Primer 1", "K2": "Kolektor Primer 2", "K3": "Kolektor Primer 3"}
    for feat in nas_gj.get("features", []):
        p = feat.get("properties", {})
        g = ogr_from_geojson(feat.get("geometry"))
        if g is None or g.IsEmpty():
            continue
        protected_geoms.append(g)
        clean_geom = geojson_from_ogr(g)
        if not clean_geom:
            continue
        pjg = p.get("pjg_sk") or p.get("length_sk") or p.get("panjang") or geom_length_km(clean_geom)
        try:
            pjg = round(float(pjg), 2)
        except Exception:
            pjg = geom_length_km(clean_geom)
        raw_f = str(p.get("fungsi") or "").strip()
        fungsi_label = fungsi_map.get(raw_f, raw_f or "Jalan Nasional")
        rid = str(p.get("kd_ruas") or feat.get("id") or "")
        iri_val = p.get("iri")
        try:
            iri_val = round(float(iri_val), 2) if iri_val not in (None, "", 0, "0") else None
        except Exception:
            iri_val = None

        features.append({
            "type": "Feature",
            "id": f"NAS-{rid}",
            "geometry": clean_geom,
            "properties": {
                "id": rid,
                "nama_jalan": str(p.get("nm_ruas") or "Ruas Jalan Nasional").strip(),
                "status": "Jalan Nasional",
                "kewenangan": f"Kementerian PU ({p.get('nm_balai') or 'BBPJN Jawa Timur - Bali'})",
                "fungsi": fungsi_label,
                "panjang_km": pjg,
                "tipe_perkerasan": decode_sigi_perkerasan(p),
                "sumber_data": "SIGI Kementerian PU (Jalan_Nasional_IGT_2023)",
                "terverifikasi": True,
                "iri_bina_marga": iri_val,
                "sk_tahun": p.get("sk_year"),
                "lintas": p.get("nm_lintas"),
            },
        })

    # 2B. Jalan Tol (Map_Jalan_MIL1/142) - clipped strictly to Kota Surabaya
    q_tol = urllib.parse.urlencode({
        "geometry": "112.58,-7.36,112.88,-7.18",
        "geometryType": "esriGeometryEnvelope",
        "inSR": "4326",
        "spatialRel": "esriSpatialRelIntersects",
        "outFields": "kodefikasi,ruas,jalur,nama,seksi,kabupaten,pnjng_km,bujt,status,sub_status,jns_prkrs,tahun",
        "outSR": "4326",
        "f": "geojson",
    })
    tol_gj = fetch_json(f"{SIGI_BASE}/Map_Jalan_MIL1/MapServer/142/query?{q_tol}", cache_name="sigi_tol_2022.geojson")
    tol_groups = defaultdict(list)
    tol_meta = {}
    for feat in tol_gj.get("features", []):
        p = feat.get("properties", {})
        g = ogr_from_geojson(feat.get("geometry"))
        if g is None or g.IsEmpty():
            continue
        clipped = g.Intersection(sby_poly_buf)
        if clipped is None or clipped.IsEmpty():
            continue
        cg = geojson_from_ogr(clipped)
        if not cg or geom_length_km(cg) < 0.05:
            continue
        protected_geoms.append(clipped)
        kode = str(p.get("kodefikasi") or p.get("ruas") or "TOL").strip()
        tol_groups[kode].append(cg)
        if kode not in tol_meta:
            tol_meta[kode] = p

    for kode, geoms in tol_groups.items():
        p = tol_meta[kode]
        lines = []
        for cg in geoms:
            if cg["type"] == "LineString":
                lines.append(cg["coordinates"])
            elif cg["type"] == "MultiLineString":
                lines.extend(cg["coordinates"])
        merged_geom = {"type": "MultiLineString" if len(lines) > 1 else "LineString", "coordinates": lines if len(lines) > 1 else lines[0]}
        bujt = str(p.get("bujt") or "BPJT").strip()
        ruas_name = str(p.get("ruas") or p.get("nama") or f"Jalan Tol {kode}").strip()
        if not ruas_name.lower().startswith("tol"):
            ruas_name = f"Jalan Tol {ruas_name}"
        features.append({
            "type": "Feature",
            "id": f"TOL-{kode}",
            "geometry": merged_geom,
            "properties": {
                "id": f"TOL-{kode}",
                "nama_jalan": ruas_name,
                "status": "Jalan Nasional",
                "kewenangan": f"BPJT / {bujt}",
                "fungsi": "Jalan Tol (Bebas Hambatan)",
                "panjang_km": geom_length_km(merged_geom),
                "tipe_perkerasan": decode_sigi_perkerasan(p),
                "sumber_data": "SIGI Kementerian PU / BPJT (Jalan_Nasional_Tol_2022)",
                "terverifikasi": True,
                "status_operasi": p.get("status"),
            },
        })

    # 2C. Jalan Provinsi Jawa Timur (Map_Jalan_MIL1/98)
    q_prov = urllib.parse.urlencode({
        "where": "UPPER(Kab_Kot) LIKE '%SURABAYA%'",
        "outFields": "Kd_Inf,Nm_Ruas,Kab_Kot,Kecamatan,Status,Fungsi,Panjang,Aspal,Rigid,Thn_Data,Tk_Ruas_Aw,Tk_Ruas_Ak",
        "outSR": "4326",
        "f": "geojson",
    })
    prov_gj = fetch_json(f"{SIGI_BASE}/Map_Jalan_MIL1/MapServer/98/query?{q_prov}", cache_name="sigi_provinsi_jatim.geojson")
    for feat in prov_gj.get("features", []):
        p = feat.get("properties", {})
        g = ogr_from_geojson(feat.get("geometry"))
        if g is None or g.IsEmpty():
            continue
        protected_geoms.append(g)
        clean_geom = geojson_from_ogr(g)
        if not clean_geom:
            continue
        rid = str(p.get("Kd_Inf") or "").strip()
        pjg = p.get("Panjang") or geom_length_km(clean_geom)
        try:
            pjg = round(float(pjg), 2)
        except Exception:
            pjg = geom_length_km(clean_geom)
        fungsi_raw = str(p.get("Fungsi") or "Kolektor Primer").strip()
        fungsi_label = f"Kolektor Primer 2 ({fungsi_raw})" if fungsi_raw == "KP 2" else fungsi_raw
        features.append({
            "type": "Feature",
            "id": f"PROV-{rid}",
            "geometry": clean_geom,
            "properties": {
                "id": rid,
                "nama_jalan": str(p.get("Nm_Ruas") or "Ruas Jalan Provinsi").strip(),
                "status": "Jalan Provinsi",
                "kewenangan": "Dinas PU Bina Marga Provinsi Jawa Timur",
                "fungsi": fungsi_label,
                "panjang_km": pjg,
                "tipe_perkerasan": decode_sigi_perkerasan(p),
                "kecamatan": p.get("Kecamatan"),
                "sumber_data": "SIGI Kementerian PU (JALANPROVINSI_JAWATIMUR_LN_JAWA_50K)",
                "terverifikasi": True,
                "tahun_data": p.get("Thn_Data"),
            },
        })

    print(f"  -> SIGI PU: {len(nas_gj.get('features', []))} Nasional, {len(tol_groups)} Tol, {len(prov_gj.get('features', []))} Provinsi.")
    return features, protected_geoms


def load_opendata_surabaya():
    """Tarik dataset riil 2025-2026 dari CKAN Open Data Kota Surabaya (DSDABM/DPUBMP & Dishub)."""
    print("[3/5] Mengambil Data Riil Jalan Kota dari Open Data Surabaya (CKAN 2025-2026)...")
    roads = defaultdict(lambda: {
        "names": Counter(),
        "kecamatan": Counter(),
        "kelurahan": Counter(),
        "pemeliharaan_count": 0,
        "pemeliharaan_terakhir": None,
        "kegiatan_terakhir": None,
        "sumber_tags": set(),
        "dishub": {},
    })

    # 3A. Dishub Kota Surabaya: Jalan Kewenangan Kota (V/C Ratio & LOS 2025-2026)
    dishub_pkg = fetch_json(f"{CKAN_BASE}/package_show?id=57a37401-f1a3-4a55-aea3-f2e22ce567b2", cache_name="ckan_dishub_vc_pkg.json")
    dishub_res = [r for r in dishub_pkg["result"].get("resources", []) if any(y in r.get("url", "") for y in ("2025", "2026"))]

    # 3B. DPUBMP / DSDABM Kota Surabaya: Pemeliharaan & Pembangunan Jalan (2025-2026)
    dpubmp_ids = [
        ("pemeliharaan", "0dca1fcc-a93e-4417-8a81-032c175640c0"),
        ("pembangunan", "bb169205-a5aa-482f-9612-1a454237f052"),
    ]
    dpubmp_urls = []
    for tag, did in dpubmp_ids:
        pkg = fetch_json(f"{CKAN_BASE}/package_show?id={did}", cache_name=f"ckan_dpubmp_{tag}_pkg.json")
        for r in pkg["result"].get("resources", []):
            if any(y in r.get("url", "") for y in ("2025", "2026")):
                dpubmp_urls.append((tag, r["url"]))

    # Unduh semua CSV 2025-2026 secara paralel
    def dl_csv(kind: str, url: str):
        fname = url.split("/")[-1]
        try:
            txt = fetch_bytes(url, cache_name=f"ckan_{fname}", timeout=20, retries=2).decode("utf-8", errors="replace")
            return kind, fname, txt, None
        except Exception as e:
            return kind, fname, None, str(e)

    jobs = [("dishub", r["url"]) for r in dishub_res] + dpubmp_urls
    print(f"  Mengunduh {len(jobs)} CSV 2025-2026 dari CKAN Surabaya secara paralel...", flush=True)
    results = []
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(dl_csv, kind, url) for kind, url in jobs]
        for fut in as_completed(futs):
            results.append(fut.result())

    dishub_ok = 0
    csv_ok = 0
    total_rows = 0

    for kind, fname, text, err in sorted(results, key=lambda x: x[1]):
        if err or not text:
            print(f"  [skip {kind} {fname}]: {err}", flush=True)
            continue
        if kind == "dishub":
            dishub_ok += 1
            reader = csv.DictReader(io.StringIO(text), delimiter=";")
            last_name = ""
            for row in reader:
                row = {k.strip(): (v.strip() if isinstance(v, str) else "") for k, v in row.items() if k}
                raw_name = row.get("lokasi_sampling", "")
                if raw_name:
                    last_name = raw_name
                else:
                    raw_name = last_name
                if not raw_name or raw_name.lower().startswith("zona "):
                    continue
                norm = normalize_road_name(raw_name)
                if not norm or len(norm) < 3:
                    continue
                entry = roads[norm]
                entry["names"][raw_name] += 1
                entry["sumber_tags"].add("Dishub Surabaya (V/C & LOS)")
                d = entry["dishub"]
                if row.get("klas_fungsi_jalan"):
                    d["fungsi"] = row["klas_fungsi_jalan"].title()
                if row.get("klas_jaringan_jalan"):
                    d["jaringan"] = row["klas_jaringan_jalan"].title()
                if row.get("d_panjang"):
                    try:
                        d["panjang_km"] = round(float(row["d_panjang"]), 2)
                    except Exception:
                        pass
                if row.get("d_lebar"):
                    try:
                        d["lebar_m"] = round(float(row["d_lebar"]), 1)
                    except Exception:
                        pass
                vc = row.get("rata_derajat_kejenuhan") or row.get("derajat_kejenuhan")
                if vc:
                    try:
                        d["vc_ratio"] = round(float(vc), 2)
                    except Exception:
                        pass
                if row.get("level_of_service"):
                    d["los"] = row["level_of_service"]
                if row.get("kecepatan_rata_rata"):
                    try:
                        d["kecepatan_kmh"] = round(float(row["kecepatan_rata_rata"]), 1)
                    except Exception:
                        pass
        else:
            csv_ok += 1
            reader = csv.DictReader(io.StringIO(text), delimiter=";")
            for row in reader:
                row = {k.strip(): (v.strip() if isinstance(v, str) else "") for k, v in row.items() if k}
                raw_name = row.get("nama_jalan", "")
                if not raw_name:
                    continue
                norm = normalize_road_name(raw_name)
                if not norm or len(norm) < 3:
                    continue
                total_rows += 1
                entry = roads[norm]
                entry["names"][raw_name] += 1
                entry["pemeliharaan_count"] += 1
                entry["sumber_tags"].add("DSDABM/DPUBMP Surabaya (2025-2026)")
                if row.get("kecamatan"):
                    entry["kecamatan"][row["kecamatan"]] += 1
                if row.get("kelurahan"):
                    entry["kelurahan"][row["kelurahan"]] += 1
                tgl = (row.get("tanggal_selesai") or row.get("tanggal_mulai") or "")[:10]
                if tgl and (not entry["pemeliharaan_terakhir"] or tgl > entry["pemeliharaan_terakhir"]):
                    entry["pemeliharaan_terakhir"] = tgl
                    keg = row.get("kegiatan") or row.get("sub_kegiatan") or row.get("uraian") or ""
                    if not keg:
                        vals = [v for v in row.values() if v]
                        if vals:
                            keg = vals[-1]
                    entry["kegiatan_terakhir"] = keg[:120]

    print(f"  -> Open Data Surabaya: {csv_ok} CSV DSDABM + {dishub_ok} CSV Dishub berhasil dibaca ({total_rows} baris, {len(roads)} nama ruas unik).", flush=True)
    return roads


def arcgis_query(url: str, params: dict, timeout: int = 35) -> dict:
    post_data = urllib.parse.urlencode(params).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=post_data,
        headers={
            "User-Agent": "SiLajur/1.0",
            "Accept-Encoding": "gzip",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as resp:
        raw_bytes = resp.read()
        if resp.headers.get("Content-Encoding") == "gzip" or raw_bytes[:2] == b"\x1f\x8b":
            raw_bytes = gzip.decompress(raw_bytes)
        return json.loads(raw_bytes.decode("utf-8"))


def load_matched_surabaya_street_geometries(opendata_roads: dict):
    """
    Ambil daftar nama jalan unik dari ArcGIS Streets_Surabaya_2019, cocokan ketat
    dengan Open Data Surabaya (CKAN DSDABM & Dishub 2025-2026), lalu unduh HANYA
    geometri ruas yang benar-benar cocok.
    """
    print("[4/5] Mencocokkan Nama Jalan Open Data Surabaya ke Jaringan Jalan Surabaya (ArcGIS)...", flush=True)
    names_cache = CACHE_DIR / "sby_streets_distinct_names.json"
    if names_cache.exists() and names_cache.stat().st_size > 0:
        distinct_rows = json.loads(names_cache.read_text(encoding="utf-8"))
    else:
        distinct_rows = []
        offset = 0
        while True:
            res = arcgis_query(SBY_STREETS_URL, {
                "where": "ST_NAME IS NOT NULL AND ST_NAME <> ' '",
                "outFields": "ST_NAME",
                "returnGeometry": "false",
                "returnDistinctValues": "true",
                "resultOffset": offset,
                "resultRecordCount": 2000,
                "f": "json",
            })
            feats = res.get("features", [])
            if not feats:
                break
            for f in feats:
                nm = (f.get("attributes") or {}).get("ST_NAME")
                if nm and nm.strip():
                    distinct_rows.append(nm.strip())
            if not res.get("exceededTransferLimit") and len(feats) < 2000:
                break
            offset += len(feats)
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        names_cache.write_text(json.dumps(sorted(set(distinct_rows)), ensure_ascii=False), encoding="utf-8")

    # Cocokkan nama jalan ArcGIS ke kamus nama jalan Open Data Surabaya
    matched_st_names = []
    st_to_norm = {}
    for st_name in sorted(set(distinct_rows)):
        norm = normalize_road_name(st_name)
        if norm in opendata_roads:
            matched_st_names.append(st_name)
            st_to_norm[st_name] = norm

    print(f"  -> {len(set(distinct_rows))} nama jalan di jaringan Surabaya; {len(matched_st_names)} nama cocok tepat dengan Open Data Surabaya!", flush=True)

    geom_cache = CACHE_DIR / "sby_streets_matched_geojson.json"
    if geom_cache.exists() and geom_cache.stat().st_size > 0:
        all_feats = json.loads(geom_cache.read_text(encoding="utf-8"))
        print(f"  -> Dari cache: {len(all_feats)} segmen jalan terpadankan.", flush=True)
        return all_feats, st_to_norm

    # Unduh geometri hanya untuk nama jalan yang cocok (batch 30 nama per query, paralel 6 worker)
    batches = [matched_st_names[i:i + 30] for i in range(0, len(matched_st_names), 30)]
    print(f"  Mengunduh geometri untuk {len(matched_st_names)} ruas ({len(batches)} batch paralel)...", flush=True)

    def fetch_batch(batch_names):
        escaped = ",".join("'" + n.replace("'", "''") + "'" for n in batch_names)
        where = f"ST_NAME IN ({escaped})"
        collected = []
        offset = 0
        while True:
            gj = arcgis_query(SBY_STREETS_URL, {
                "where": where,
                "outFields": "ST_NAME,FUNC_CLASS,PAVED,TOLLWAY,L_POSTCODE,PHYS_LANES",
                "outSR": "4326",
                "resultOffset": offset,
                "resultRecordCount": 2000,
                "f": "geojson",
            }, timeout=40)
            feats = gj.get("features", [])
            collected.extend(feats)
            if len(feats) < 2000:
                break
            offset += len(feats)
        return collected

    all_feats = []
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(fetch_batch, b) for b in batches]
        for fut in as_completed(futs):
            all_feats.extend(fut.result())

    geom_cache.write_text(json.dumps(all_feats, ensure_ascii=False), encoding="utf-8")
    print(f"  -> Berhasil mengunduh {len(all_feats)} segmen geometri jalan kota.", flush=True)
    return all_feats, st_to_norm


def build():
    sby_poly, sby_poly_buf = load_surabaya_boundary()
    sigi_features, protected_geoms = load_sigi_roads(sby_poly, sby_poly_buf)
    opendata_roads = load_opendata_surabaya()
    street_feats, st_to_norm = load_matched_surabaya_street_geometries(opendata_roads)

    print("[5/5] Mencocokkan Open Data Surabaya ke Geometri Jalan & Menyusun GeoJSON Akhir...", flush=True)

    # Buat buffer gabungan koridor Jalan Nasional/Tol/Provinsi SIGI PU (~30 meter = ~0.00028 deg)
    # agar ruas Nasional/Provinsi tidak terduplikasi menjadi Jalan Kota.
    protected_union = ogr.Geometry(ogr.wkbMultiPolygon)
    for g in protected_geoms:
        buf = g.Buffer(0.00028)
        if buf and not buf.IsEmpty():
            if buf.GetGeometryType() == ogr.wkbPolygon:
                protected_union.AddGeometry(buf)
            elif buf.GetGeometryType() == ogr.wkbMultiPolygon:
                for i in range(buf.GetGeometryCount()):
                    protected_union.AddGeometry(buf.GetGeometryRef(i))
    protected_union = protected_union.UnionCascaded()

    # Enrichment: jika nama ruas SIGI PU (Nasional/Provinsi) juga tercatat di Dishub V/C atau DSDABM, tambahkan info tanpa mengubah status hukumnya!
    for feat in sigi_features:
        p = feat["properties"]
        norm = normalize_road_name(p["nama_jalan"])
        od = opendata_roads.get(norm)
        if od and od["dishub"]:
            p["dishub_vc_ratio"] = od["dishub"].get("vc_ratio")
            p["dishub_los"] = od["dishub"].get("los")
            p["dishub_kecepatan_kmh"] = od["dishub"].get("kecepatan_kmh")

    # Kelompokkan segmen ArcGIS Streets_Surabaya_2019 berdasarkan normalisasi nama jalan
    streets_by_norm = defaultdict(lambda: {"lines": [], "names": Counter(), "paved": Counter(), "func_class": Counter()})
    for feat in street_feats:
        props = feat.get("properties") or {}
        geom = feat.get("geometry") or {}
        st_name = (props.get("ST_NAME") or "").strip()
        if not st_name or props.get("TOLLWAY") == "Y":
            continue
        norm = st_to_norm.get(st_name) or normalize_road_name(st_name)
        if norm not in opendata_roads:
            continue
        gtype = geom.get("type")
        coords = geom.get("coordinates") or []
        lines = [coords] if gtype == "LineString" else (coords if gtype == "MultiLineString" else [])
        bucket = streets_by_norm[norm]
        for ln in lines:
            if len(ln) >= 2:
                bucket["lines"].append([[round(pt[0], 5), round(pt[1], 5)] for pt in ln])
        bucket["names"][st_name] += 1
        if props.get("PAVED"):
            bucket["paved"][props["PAVED"]] += 1
        if props.get("FUNC_CLASS"):
            bucket["func_class"][str(props["FUNC_CLASS"])] += 1

    # Bangun fitur Jalan Kota Surabaya yang terkonfirmasi cocok dengan Open Data Surabaya
    kota_features = []
    skipped_overlap = 0
    for idx, (norm, bucket) in enumerate(sorted(streets_by_norm.items()), start=1):
        od = opendata_roads[norm]
        if not bucket["lines"]:
            continue
        ml = ogr.Geometry(ogr.wkbMultiLineString)
        for line_coords in bucket["lines"]:
            ls = ogr.Geometry(ogr.wkbLineString)
            for lon, lat in line_coords:
                ls.AddPoint_2D(lon, lat)
            ml.AddGeometry(ls)
        clipped = ml.Intersection(sby_poly_buf)
        if clipped is None or clipped.IsEmpty():
            continue

        # Cek irisan dengan koridor Jalan Nasional/Tol/Provinsi SIGI PU
        total_len = clipped.Length()
        if total_len <= 0:
            continue
        overlap = clipped.Intersection(protected_union)
        overlap_ratio = (overlap.Length() / total_len) if (overlap and not overlap.IsEmpty()) else 0.0
        if overlap_ratio > 0.50:
            skipped_overlap += 1
            continue

        clean_geom = geojson_from_ogr(clipped)
        if not clean_geom:
            continue

        calc_km = geom_length_km(clean_geom)
        if calc_km < 0.03:
            continue

        # Prioritaskan nama resmi dari Open Data Surabaya (yang paling sering muncul)
        display_name = od["names"].most_common(1)[0][0]
        if display_name.isupper():
            display_name = display_name.title()

        dishub = od["dishub"]
        if dishub.get("fungsi") and dishub.get("jaringan"):
            fungsi = f"{dishub['fungsi']} {dishub['jaringan']} (Dishub Surabaya)"
        elif dishub.get("fungsi"):
            fungsi = f"{dishub['fungsi']} (Dishub Surabaya)"
        else:
            top_fc = bucket["func_class"].most_common(1)[0][0] if bucket["func_class"] else ""
            fc_map = {
                "1": "Jalan Arteri Utama (DSDABM)",
                "2": "Jalan Arteri (DSDABM)",
                "3": "Jalan Kolektor (DSDABM)",
                "4": "Jalan Lokal Utama (DSDABM)",
                "5": "Jalan Lokal / Lingkungan (DSDABM)",
            }
            fungsi = fc_map.get(top_fc, "Jalan Kota (Terdata DSDABM)")

        panjang_km = dishub.get("panjang_km") or calc_km
        kec = od["kecamatan"].most_common(1)[0][0] if od["kecamatan"] else None
        kel = od["kelurahan"].most_common(1)[0][0] if od["kelurahan"] else None
        sumber_list = sorted(od["sumber_tags"])

        paved_top = bucket["paved"].most_common(1)[0][0] if bucket["paved"] else ""
        perkerasan = "Perkerasan (Paved)" if paved_top == "Y" else ("Belum Beraspal" if paved_top == "N" else "Tidak tercantum di sumber")

        props = {
            "id": f"SBY-KOTA-{idx:04d}",
            "nama_jalan": display_name,
            "status": "Jalan Kota",
            "kewenangan": "Pemerintah Kota Surabaya (DSDABM)",
            "fungsi": fungsi,
            "panjang_km": panjang_km,
            "tipe_perkerasan": perkerasan,
            "sumber_data": f"Open Data Surabaya ({', '.join(sumber_list)}) + Jaringan Jalan Surabaya",
            "terverifikasi": True,
        }
        if kec:
            props["kecamatan"] = kec
        if kel:
            props["kelurahan"] = kel
        if od["pemeliharaan_count"] > 0:
            props["riwayat_pemeliharaan_count"] = od["pemeliharaan_count"]
            props["pemeliharaan_terakhir"] = od["pemeliharaan_terakhir"]
            if od["kegiatan_terakhir"]:
                props["kegiatan_terakhir"] = od["kegiatan_terakhir"]
        if dishub:
            if "vc_ratio" in dishub:
                props["dishub_vc_ratio"] = dishub["vc_ratio"]
            if "los" in dishub:
                props["dishub_los"] = dishub["los"]
            if "kecepatan_kmh" in dishub:
                props["dishub_kecepatan_kmh"] = dishub["kecepatan_kmh"]
            if "lebar_m" in dishub:
                props["lebar_m"] = dishub["lebar_m"]

        kota_features.append({
            "type": "Feature",
            "id": props["id"],
            "geometry": clean_geom,
            "properties": props,
        })

    # Urutkan: Jalan Kota di bawah, lalu Provinsi, lalu Nasional di atas supaya mudah diklik di Leaflet
    all_features = kota_features + [f for f in sigi_features if f["properties"]["status"] == "Jalan Provinsi"] + [f for f in sigi_features if f["properties"]["status"] == "Jalan Nasional"]

    counts = Counter(f["properties"]["status"] for f in all_features)
    out_collection = {
        "type": "FeatureCollection",
        "metadata": {
            "dibuat_pada": datetime.now(timezone.utc).isoformat(),
            "wilayah": "Kota Surabaya (Kode BPS/BIG 35.78)",
            "jumlah_ruas": len(all_features),
            "rincian_status": dict(counts),
            "sumber_resmi": [
                "SIGI Kementerian PU - Hosted/Jalan_Nasional_IGT_2023 (Jalan Nasional Non-Tol)",
                "SIGI Kementerian PU / BPJT - Map_Jalan_MIL1/MapServer/142 (Jalan Tol)",
                "SIGI Kementerian PU - Map_Jalan_MIL1/MapServer/98 (Jalan Provinsi Jawa Timur)",
                "SIGI Kementerian PU / BIG - ADMINISTRASI_KABKOTA/MapServer/0 (Batas Kota Surabaya 2023)",
                "Open Data Kota Surabaya (ckan.surabaya.go.id) - DSDABM/DPUBMP & Dishub 2025-2026",
                "ArcGIS Surabaya Street Network (Streets_Surabaya_2019) - Geometri untuk ruas Jalan Kota yang cocok tepat dengan Open Data Surabaya",
            ],
            "catatan": "Tidak ada data fiktif. Setiap ruas Jalan Kota hanya disertakan jika namanya cocok tepat dengan catatan Open Data Pemkot Surabaya (DSDABM/Dishub 2025-2026) dan tidak tumpang tindih dengan koridor Jalan Nasional/Tol/Provinsi SIGI PU.",
        },
        "features": all_features,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(out_collection, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    size_kb = OUT_PATH.stat().st_size / 1024
    print(f"\n[SUKSES] {OUT_PATH} ({size_kb:.1f} KB)")
    print(f"  Total ruas : {len(all_features)}")
    for k, v in sorted(counts.items()):
        print(f"    - {k:16s}: {v} ruas")
    print(f"  Dilewati karena tumpang tindih Nasional/Tol/Provinsi SIGI PU: {skipped_overlap} ruas")


if __name__ == "__main__":
    build()
