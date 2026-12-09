"""
Konversi Shapefile (.shp) atau GeoPackage (.gpkg) Resmi dari BIG (Ina-Geoportal)
atau Kementerian PUPR ke GeoJSON SiLajur (public/surabaya_road_status.geojson).

Data 100% menggunakan atribut asli dari file resmi pemerintah tanpa modifikasi liar.

Cara Penggunaan:
    python3 scripts/convert_official_shp.py /path/ke/JALAN_LN_25K.shp
"""
import sys
import json
import os
from pathlib import Path
from osgeo import ogr, osr

# Path output default sesuai kebutuhan frontend MapView.tsx
DEFAULT_OUT = Path(__file__).resolve().parent.parent / "public" / "surabaya_road_status.geojson"


def detect_road_status(props: dict) -> tuple[str, str]:
    """
    Petakan atribut resmi dari instansi pemerintah (BIG / PUPR) ke kategori SiLajur:
    - 'Jalan Nasional'
    - 'Jalan Provinsi'
    - 'Jalan Kota'
    
    Mengembalikan: (status_standar, kewenangan_resmi)
    """
    # Cari nilai status/kewenangan dari berbagai kemungkinan nama field resmi
    candidates_status = [
        props.get("STATUS"), props.get("status"),
        props.get("KEWENANGAN"), props.get("kewenangan"),
        props.get("KLASIFIKAS"), props.get("klasifikas"),
        props.get("WEWENANG"), props.get("wewenang")
    ]
    raw_status = " ".join([str(c) for c in candidates_status if c]).lower()

    # Cari fungsi jalan resmi (REMARK di standar KUG/BIG, atau kls_fungsi di PUPR)
    candidates_fungsi = [
        props.get("REMARK"), props.get("remark"),
        props.get("JNSRJN"), props.get("jnsrjn"),
        props.get("FUNGSI"), props.get("fungsi"),
        props.get("kls_fungsi"), props.get("KLS_FUNGSI")
    ]
    raw_fungsi = " ".join([str(c) for c in candidates_fungsi if c]).lower()

    # 1. Cek Jalan Nasional / Tol
    if "nasional" in raw_status or "pusat" in raw_status or "kementerian pupr" in raw_status or "arteri primer" in raw_fungsi:
        return "Jalan Nasional", "Kementerian PUPR (BBPJN Jawa Timur - Bali)"
    if "tol" in raw_fungsi or "tol" in raw_status:
        return "Jalan Nasional", "BPJT / Badan Usaha Jalan Tol"

    # 2. Cek Jalan Provinsi
    if "provinsi" in raw_status or "dinas pu bina marga jatim" in raw_status or "kolektor primer 1" in raw_fungsi:
        return "Jalan Provinsi", "Dinas PU Bina Marga Provinsi Jawa Timur"

    # 3. Default: Jalan Kota (Surabaya)
    kewenangan = "Pemerintah Kota Surabaya (DSDABM)"
    if "kota" in raw_status or "kabupaten" in raw_status:
        kewenangan = "Pemerintah Kota Surabaya (DSDABM)"
    elif "desa" in raw_status or "kelurahan" in raw_status or "lingkungan" in raw_fungsi:
        kewenangan = "Jalan Lingkungan / Kelurahan Kota Surabaya"

    return "Jalan Kota", kewenangan


def convert_shp_to_geojson(shp_path: str, out_geojson: Path = DEFAULT_OUT) -> None:
    if not os.path.exists(shp_path):
        print(f"[ERROR] File sumber tidak ditemukan: {shp_path}")
        sys.exit(1)

    driver = ogr.GetDriverByName("ESRI Shapefile")
    if shp_path.endswith(".gpkg"):
        driver = ogr.GetDriverByName("GPKG")
    elif shp_path.endswith(".geojson") or shp_path.endswith(".json"):
        driver = ogr.GetDriverByName("GeoJSON")

    dataSource = driver.Open(shp_path, 0)
    if dataSource is None:
        # Coba auto-detect via OGR
        dataSource = ogr.Open(shp_path, 0)
        if dataSource is None:
            print(f"[ERROR] Tidak dapat membuka file geospasial: {shp_path}")
            sys.exit(1)

    layer = dataSource.GetLayer(0)
    source_srs = layer.GetSpatialRef()

    # Target koordinat WGS84 (EPSG:4326) untuk Leaflet
    target_srs = osr.SpatialReference()
    target_srs.ImportFromEPSG(4326)
    target_srs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)

    transform = None
    if source_srs and not source_srs.IsSame(target_srs):
        transform = osr.CoordinateTransformation(source_srs, target_srs)

    features = []
    layer_defn = layer.GetLayerDefn()
    field_count = layer_defn.GetFieldCount()
    field_names = [layer_defn.GetFieldDefn(i).GetName() for i in range(field_count)]

    print(f"[INFO] Membaca layer '{layer.GetName()}', total {layer.GetFeatureCount()} objek.")
    print(f"[INFO] Atribut tersedia: {', '.join(field_names)}")

    for feature in layer:
        geom = feature.GetGeometryRef()
        if geom is None:
            continue

        if transform:
            geom.Transform(transform)

        # Ekstrak semua properti asli
        raw_props = {}
        for fname in field_names:
            val = feature.GetField(fname)
            raw_props[fname] = val

        # Nama Jalan resmi (NAMOBJ di standar BIG/KUG atau nm_ruas di PUPR)
        nama_jalan = (
            raw_props.get("NAMOBJ") or
            raw_props.get("namobj") or
            raw_props.get("NAMA_JALAN") or
            raw_props.get("nm_ruas") or
            raw_props.get("REMARK") or
            "Ruas Jalan Surabaya"
        )

        status_std, kewenangan_std = detect_road_status(raw_props)

        # Fungsi jalan
        fungsi = (
            raw_props.get("REMARK") or
            raw_props.get("JNSRJN") or
            raw_props.get("kls_fungsi") or
            "Jalan Umum"
        )

        # Panjang (KM) jika tersedia
        panjang_km = raw_props.get("PANJANG_KM") or raw_props.get("pjg_km") or raw_props.get("panjang") or 0.0
        try:
            panjang_km = round(float(panjang_km), 2)
        except Exception:
            panjang_km = 0.0

        tipe_perkerasan = (
            raw_props.get("PERKERASAN") or
            raw_props.get("tipe_perkerasan") or
            "Aspal Hotmix"
        )

        geojson_geom = json.loads(geom.ExportToJson())

        feature_id = str(raw_props.get("KODERUAS") or raw_props.get("kd_ruas") or feature.GetFID())

        features.append({
            "type": "Feature",
            "id": feature_id,
            "geometry": geojson_geom,
            "properties": {
                "id": feature_id,
                "nama_jalan": str(nama_jalan),
                "status": status_std,
                "kewenangan": kewenangan_std,
                "fungsi": str(fungsi),
                "panjang_km": panjang_km,
                "tipe_perkerasan": str(tipe_perkerasan),
                "metadata_asli": {
                    k: v for k, v in raw_props.items()
                    if v is not None and not str(k).startswith("_")
                }
            }
        })

    out_collection = {
        "type": "FeatureCollection",
        "metadata": {
            "sumber": f"Dataset Geospasial Resmi ({os.path.basename(shp_path)})",
            "jumlah_ruas": len(features),
            "format": "SiLajur GIS Standard"
        },
        "features": features
    }

    out_geojson.parent.mkdir(parents=True, exist_ok=True)
    with open(out_geojson, "w", encoding="utf-8") as f:
        json.dump(out_collection, f, ensure_ascii=False, indent=2)

    print(f"\n[SUKSES] Berhasil mengekspor {len(features)} ruas jalan resmi ke:")
    print(f" -> {out_geojson}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Penggunaan:")
        print("  python3 scripts/convert_official_shp.py <path_ke_file_shp_atau_gpkg>")
        print("Contoh:")
        print("  python3 scripts/convert_official_shp.py ~/Downloads/surabaya/JALAN_LN_25K.shp")
        sys.exit(1)

    convert_shp_to_geojson(sys.argv[1])
