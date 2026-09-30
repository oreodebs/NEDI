#!/usr/bin/env python3
"""
Fetch Ghana Region + District GeoJSON and align feature properties to GHEDI IDs.

Primary source:
  GhanaGeo public API (16 regions, 261 districts, boundary endpoint)
  https://api-geo.digitalghana.dev

Reference/official alternative:
  Ghana Statistical Service Census Atlas geofiles
  https://statsbank.statsghana.gov.gh/censusatlas/

Run from this folder:
  python fetch_ghana_geo.py

Requires only Python standard library.
"""
import csv, json, re, time
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode

HERE = Path(__file__).resolve().parent
DIST_CSV = HERE.parent / "data" / "dimensions" / "dim_districts.csv"
REG_CSV = HERE.parent / "data" / "dimensions" / "dim_regions.csv"
BASE = "https://api-geo.digitalghana.dev"

def get_json(url, retries=4):
    last = None
    for i in range(retries):
        try:
            req = Request(url, headers={"User-Agent":"GHEDI-prototype/1.0"})
            with urlopen(req, timeout=120) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:
            last = e
            time.sleep(3*(i+1))
    raise RuntimeError(f"Could not fetch {url}: {last}")

def norm(s):
    s = (s or "").lower()
    s = s.replace("&","and")
    s = re.sub(r"\b(metropolitan|municipal|district|assembly|area)\b"," ",s)
    s = re.sub(r"[^a-z0-9]+"," ",s)
    return " ".join(s.split())

def read_dim(path, key):
    with open(path, encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))

def get_all(endpoint, limit=500):
    # API list endpoints are cursor-paginated.
    url = f"{BASE}{endpoint}?limit={limit}"
    out=[]
    while url:
        payload=get_json(url)
        out.extend(payload.get("data", []))
        cursor=payload.get("nextCursor")
        if cursor:
            url=f"{BASE}{endpoint}?"+urlencode({"limit":limit,"cursor":cursor})
        else:
            url=None
    return out

def boundary_feature(entity_id):
    payload=get_json(f"{BASE}/v1/boundaries/{entity_id}")
    # Accept Feature, FeatureCollection, or envelope.
    if payload.get("type")=="Feature":
        return payload
    if payload.get("type")=="FeatureCollection":
        return payload["features"][0]
    if "data" in payload:
        d=payload["data"]
        if isinstance(d,dict) and d.get("type")=="Feature":
            return d
        if isinstance(d,dict) and d.get("geometry"):
            return {"type":"Feature","properties":d.get("properties",{}),"geometry":d["geometry"]}
    if payload.get("geometry"):
        return {"type":"Feature","properties":payload.get("properties",{}),"geometry":payload["geometry"]}
    raise ValueError(f"Unexpected boundary response for {entity_id}")

regions_dim=read_dim(REG_CSV,"region")
districts_dim=read_dim(DIST_CSV,"district")
regions_api=get_all("/v1/regions")
districts_api=get_all("/v1/districts")

reg_by_norm={norm(r.get("name")):r for r in regions_api}
dist_by_norm={norm(d.get("name")):d for d in districts_api}

# A few common naming aliases between GES and boundary sources.
aliases={
    norm("Kumasi"): norm("Kumasi Metropolitan"),
    norm("Accra"): norm("Accra Metropolitan"),
    norm("Sunyani"): norm("Sunyani Municipal"),
    norm("Obuasi"): norm("Obuasi Municipal"),
    norm("Techiman"): norm("Techiman Municipal"),
    norm("Cape Coast"): norm("Cape Coast Metropolitan"),
    norm("Sefwi-Wiawso"): norm("Sefwi Wiawso Municipal"),
    norm("Bunkpurugu Nyankpanduri"): norm("Bunkpurugu-Nakpanduri"),
    norm("Sekondi Takoradi Metropolitan"): norm("Sekondi-Takoradi Metropolitan"),
    norm("Atebubu-Amantin"): norm("Atebubu-Amanten"),
    norm("Twifo/Hemang/Lower Denkyira"): norm("Twifo/Heman/Lower Denkyira"),
    norm("Tatale Sanguli"): norm("Tatale Sangule"),
    norm("Kassena-Nankana Municipal"): norm("Kassena Nankana East"),
    norm("Afadzato South"): norm("Afadjato South"),
    norm("Amenfi Central"): norm("Wassa Amenfi Central"),
    norm("Amenfi West"): norm("Wassa Amenfi West"),
}
for a,b in list(aliases.items()):
    if b in dist_by_norm:
        dist_by_norm[a]=dist_by_norm[b]

region_features=[]
for r in regions_dim:
    api=reg_by_norm.get(norm(r["region"]))
    if not api:
        raise RuntimeError("Unmatched Region: "+r["region"])
    feat=boundary_feature(api["id"])
    feat["properties"]={
        "region_id":r["region_id"],
        "region":r["region"],
        "source_id":api["id"],
        "source":"GhanaGeo"
    }
    region_features.append(feat)

district_features=[]
unmatched=[]
for d in districts_dim:
    api=dist_by_norm.get(norm(d["district"]))
    if not api:
        unmatched.append(d["district"])
        continue
    feat=boundary_feature(api["id"])
    feat["properties"]={
        "district_id":d["district_id"],
        "district":d["district"],
        "region_id":d["region_id"],
        "region":d["region"],
        "source_id":api["id"],
        "source":"GhanaGeo"
    }
    district_features.append(feat)

if unmatched:
    (HERE/"UNMATCHED_DISTRICTS.txt").write_text("\n".join(unmatched),encoding="utf-8")
    raise RuntimeError(f"{len(unmatched)} districts could not be matched. See UNMATCHED_DISTRICTS.txt")

(HERE/"ghana_regions.geojson").write_text(
    json.dumps({"type":"FeatureCollection","features":region_features},separators=(",",":")),
    encoding="utf-8"
)
(HERE/"ghana_districts.geojson").write_text(
    json.dumps({"type":"FeatureCollection","features":district_features},separators=(",",":")),
    encoding="utf-8"
)

print(f"Wrote {len(region_features)} Regions and {len(district_features)} Districts.")
print("Files: ghana_regions.geojson, ghana_districts.geojson")
