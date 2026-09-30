# Ghana map files

## Fastest method
Open a terminal in this `geo` folder and run:

```bash
python fetch_ghana_geo.py
```

Expected outputs:
- `ghana_regions.geojson` — 16 Regions
- `ghana_districts.geojson` — 261 Districts

The script reads the GHEDI Region/District dimension CSVs, fetches boundaries, and writes
the exact GHEDI `region_id` / `district_id` into GeoJSON properties so Codex can join maps
without fragile display-name matching.

## Primary scripted boundary source
GhanaGeo public API:
https://api-geo.digitalghana.dev

Its published documentation reports 16 Region boundaries and 261/261 District boundaries.
It combines openly licensed geoBoundaries/OpenStreetMap inputs and preserves provenance.

## Official GSS alternative
Ghana Statistical Service exposes:
https://statsbank.statsghana.gov.gh/censusatlas/

Use **Download Geo-files (271 & 261 Districts)**.
Direct link currently exposed by the GSS site:
https://statsbank.statsghana.gov.gh/assets/geofiles.zip

If your team requires only official GSS geometry, download that ZIP, select the 261-district
layer, convert it to GeoJSON in QGIS/ogr2ogr, then align its Region/District names to
`data/dimensions/dim_districts.csv`.

## Important
Do not use Nigeria GeoJSON, State/LGA/Ward boundaries, or the old NEDI geography joins.
GHEDI map hierarchy is:
Ghana -> Region -> District
