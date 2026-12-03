"""Check the fixed 2024 extract and join NOAA's separately downloaded metadata."""
import csv
import hashlib
import json
import math
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def vector_km(a, b):
    vectors = []
    for row in (a,b):
        lat,lon=map(math.radians,(float(row["latitude"]),float(row["longitude"])))
        vectors.append((math.cos(lat)*math.cos(lon),math.cos(lat)*math.sin(lon),math.sin(lat)))
    u,v=vectors
    cross=(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
    return 6371 * math.atan2(math.sqrt(sum(c*c for c in cross)),sum(x*y for x,y in zip(u,v)))

track_path = ROOT / "data/noaa_gdp_6hour_western_north_atlantic_2024.csv"
meta_path = ROOT / "data/noaa_drifter_metadata_20261203.csv"
rows = [r for r in csv.DictReader(track_path.open()) if r["ID"] and r["time"] != "UTC"]
metadata = [r for r in csv.DictReader(meta_path.open()) if r["ID"]]
by_id = defaultdict(list)
for row in rows:
    by_id[row["ID"]].append(row)
assert len({(r["ID"], r["time"]) for r in rows}) == len(rows), "Duplicate positions"
assert len({r["ID"] for r in metadata}) == len(metadata), "Metadata is not one row per ID"
assert {r["ID"] for r in metadata} == set(by_id), "Metadata population differs"
for row in rows:
    date = datetime.fromisoformat(row["time"].replace("Z", "+00:00"))
    assert date.year == 2024 and date.hour in (0, 6, 12, 18) and date.minute == date.second == 0
    assert 30 <= float(row["latitude"]) <= 50
    assert -75 <= float(row["longitude"]) <= -40

def numeric(value):
    if not value:
        return None
    number = float(value)
    return number if math.isfinite(number) and number > -999000 else None

statuses = Counter(int(r["typedeath"]) for r in metadata)
instruments = {}
for row in metadata:
    code = int(row["typedeath"])
    assert code in range(7), "Unknown NOAA status code"
    instruments[row["ID"]] = {
        "statusCode": code,
        "recordEndDate": row["end_date"][:10] or None,
        "endLatitude": numeric(row["end_lat"]),
        "endLongitude": numeric(row["end_lon"]),
    }
provenance = json.loads((ROOT / "data/noaa_metadata_download.json").read_text())
payload = {
    "source": {**provenance,
        "metadataUrl": "https://erddap.aoml.noaa.gov/gdp/erddap/info/drifter_6hour_qc/index.html",
        "coverageEnd": "2025-06-18T12:00:00Z",
        "license": "CC BY 4.0",
        "csvSha256": hashlib.sha256(meta_path.read_bytes()).hexdigest()},
    "counts": {str(k): v for k, v in sorted(statuses.items())},
    "instruments": instruments,
}
(ROOT / "data/drifter_endings_20261203.json").write_text(json.dumps(payload, indent=2) + "\n")
temperatures = [numeric(r["sst"]) for r in rows]
valid_temperatures = [v for v in temperatures if v is not None]
review = {
    "reviewed": "2026-12-03", "positions": len(rows), "instruments": len(by_id),
    "duplicateKeys": 0, "metadataJoin": "one-to-one; all IDs matched",
    "statusCounts": dict(sorted(statuses.items())),
    "sstMissing": len(rows) - len(valid_temperatures),
    "sstMinimum": min(valid_temperatures), "sstMaximum": max(valid_temperatures),
    "velocityMissing": sum(numeric(r["ve"]) is None or numeric(r["vn"]) is None for r in rows),
    "trackSha256": hashlib.sha256(track_path.read_bytes()).hexdigest(),
    "limits": ["Metadata status is from the source snapshot, not a live 2026 status.",
        "Metadata end dates are shown by day, separately from six-hour interpolated positions.",
        "No connecting path is inferred to an endpoint outside the regional extract.",
        "Instrument end status and drogue loss describe different events."],
}
samples = {}
for identifier in ("300534061651020", "300534064908260", "300534064909870"):
    records = sorted(by_id[identifier], key=lambda row: row["time"])
    length = 0.0
    gaps = 0
    for a,b in zip(records, records[1:]):
        delta = datetime.fromisoformat(b["time"].replace("Z","+00:00")) - datetime.fromisoformat(a["time"].replace("Z","+00:00"))
        if delta.total_seconds() > 43200:
            gaps += 1
            continue
        length += vector_km(a,b)
    samples[identifier] = {"positions":len(records),"first":records[0]["time"],"last":records[-1]["time"],"gapCount":gaps,"recordedKilometres":round(length),"statusCode":instruments[identifier]["statusCode"]}
review["independentVectorDistanceChecks"] = samples
first = {row["time"]: row for row in by_id["300534061651020"]}
second = {row["time"]: row for row in by_id["300534064908260"]}
shared = sorted(first.keys() & second.keys())
review["comparisonReference"] = {
    "ids": ["300534061651020", "300534064908260"],
    "sharedTimestamps": len(shared),
    "first": shared[0], "last": shared[-1],
    "firstSeparationKm": round(vector_km(first[shared[0]],second[shared[0]]),4),
    "lastSeparationKm": round(vector_km(first[shared[-1]],second[shared[-1]]),4),
}
year = sorted(by_id["300234061193830"],key=lambda row:row["time"])
assert len(year) == 1464 and all((datetime.fromisoformat(b["time"].replace("Z","+00:00"))-datetime.fromisoformat(a["time"].replace("Z","+00:00"))).total_seconds()==21600 for a,b in zip(year,year[1:]))
review["curatedFullYear"] = {"id":"300234061193830","positions":len(year),"first":year[0]["time"],"last":year[-1]["time"],"drogueLossDate":year[0]["drogue_lost_date"]}
(ROOT / "analysis/release_validation_20261203.json").write_text(json.dumps(review, indent=2) + "\n")
print(json.dumps(review, indent=2))
