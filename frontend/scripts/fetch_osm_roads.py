"""
Ambil data jalan Kota Surabaya dari OpenStreetMap (Overpass API) -> GeoJSON.

Tidak ada data yang dikarang: semua garis, nama, dan tag berasal langsung dari OSM.
Kolom `status_osm` adalah turunan dari tag `highway` mengikuti konvensi komunitas
OSM Indonesia (wiki.openstreetmap.org/wiki/Indonesia:Tags/Highway). Konvensi ini
BUKAN penetapan hukum (SK); gunakan sebagai indikasi, bukan acuan resmi.

Pemakaian:
    python3 scripts/fetch_osm_roads.py
Output:
    public/surabaya_road_status.geojson
"""
import json
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

OVERPASS_URLS = [
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass-api.de/api/interpreter",
]
OUT = Path(__file__).resolve().parent.parent / "public" / "surabaya_road_status.geojson"

QUERY = """
[out:json][timeout:180];
area["boundary"="administrative"]["admin_level"="5"]["name"~"^(Kota )?Surabaya$"]->.sby;
way(area.sby)["highway"~"^(motorway|trunk|primary|secondary)(_link)?$"];
out tags geom;
"""

# Konvensi OSM Indonesia, bukan status hukum
STATUS_BY_HIGHWAY = {
    "motorway": "Jalan Tol (OSM: motorway)",
    "trunk": "Indikasi Jalan Nasional (OSM: trunk)",
    "primary": "Indikasi Jalan Provinsi/Arteri (OSM: primary)",
    "secondary": "Indikasi Jalan Kota/Kolektor (OSM: secondary)",
}

KEEP_TAGS = ["name", "ref", "highway", "operator", "lanes", "surface", "oneway", "maxspeed"]


def main() -> None:
    data = urllib.parse.urlencode({"data": QUERY}).encode()
    raw = None
    for url in OVERPASS_URLS:
        try:
            print(f"Mencoba {url} ...", flush=True)
            req = urllib.request.Request(url, data=data, headers={"User-Agent": "SiLajur/1.0"})
            with urllib.request.urlopen(req, timeout=120) as resp:
                raw = json.load(resp)
            break
        except Exception as e:  # coba server berikutnya
            print(f"  gagal: {e}", flush=True)
    if raw is None:
        raise SystemExit("Semua server Overpass gagal. Coba lagi nanti.")

    features = []
    for el in raw.get("elements", []):
        if el.get("type") != "way" or "geometry" not in el:
            continue
        tags = el.get("tags", {})
        base = tags.get("highway", "").removesuffix("_link")
        props = {k: tags[k] for k in KEEP_TAGS if k in tags}
        props["osm_id"] = el["id"]
        props["status_osm"] = STATUS_BY_HIGHWAY.get(base, "Lainnya")
        features.append({
            "type": "Feature",
            "id": f"way/{el['id']}",
            "properties": props,
            "geometry": {
                "type": "LineString",
                "coordinates": [[p["lon"], p["lat"]] for p in el["geometry"]],
            },
        })

    out = {
        "type": "FeatureCollection",
        "metadata": {
            "sumber": "OpenStreetMap contributors (ODbL) via Overpass API",
            "diambil_pada": datetime.now(timezone.utc).isoformat(),
            "catatan": "status_osm diturunkan dari tag highway sesuai konvensi OSM Indonesia; bukan SK resmi.",
            "jumlah_ruas": len(features),
        },
        "features": features,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")

    counts = {}
    for f in features:
        counts[f["properties"]["status_osm"]] = counts.get(f["properties"]["status_osm"], 0) + 1
    print(f"Tersimpan: {OUT} ({len(features)} ruas)")
    for k, v in sorted(counts.items()):
        print(f"  {v:5d}  {k}")


if __name__ == "__main__":
    main()
