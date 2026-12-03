# Drift Atlas - data document

Position data accessed October 22, 2026 - Release reviewed December 3, 2026
Mere Cui

## What I am planning to make

Drift Atlas will let a visitor choose an ocean area and a month, then find NOAA surface drifters that passed through that place. The result will not be a forecast or a live tracker. It will be a way to explore recorded surface-current paths and compare what happened to different instruments near the same place.

My pitch used NOAA's one-hour data to test the idea. For the final project I am switching the main source to NOAA's quality-controlled six-hour product. NOAA describes this version as suitable for larger-scale ocean processes, and the lower temporal resolution makes a full-year regional extract manageable without pretending that I need hour-by-hour precision.

## 1. Data sources

### Main source - NOAA Global Drifter Program

**Dataset:** Global Drifter Program - 6 Hour Interpolated QC Drifter Data  
**Producer:** NOAA Atlantic Oceanographic and Meteorological Laboratory, Global Drifter Program, Drifter Data Assembly Center  
**Dataset page:** [NOAA ERDDAP metadata and download interface](https://erddap.aoml.noaa.gov/gdp/erddap/info/drifter_6hour_qc/index.html)  
**DOI:** [10.25921/7ntx-z961](https://doi.org/10.25921/7ntx-z961)  
**Accessed:** October 22, 2026

The full dataset contains quality-controlled observations from satellite-tracked surface drifting buoys. NOAA interpolates the records to six-hour intervals using kriging. The source includes drifter identity, position, estimated eastward and northward velocity, sea-surface temperature when available, and information about when the drifter lost its underwater drogue. The drogue matters because it helps the instrument follow water at roughly 15 meters depth; after it is lost, wind and waves have a stronger effect on the path.

The full archive is too large to place in this repository, so I downloaded a working extract for the first version of the project:

- January 1 through December 31, 2024 UTC
- 30°N to 50°N
- 75°W to 40°W
- Eight variables needed for the planned interface

The exact ERDDAP request, file hashes, and download notes are recorded in [`data/SOURCE_QUERY.md`](data/SOURCE_QUERY.md). I downloaded the file successfully; it is 6,126,559 bytes, or about 6.1 MB.

### Supporting source - Natural Earth land boundaries

**Dataset:** Natural Earth 1:110m land polygons, distributed as `world-atlas` TopoJSON  
**Producers:** Natural Earth contributors; TopoJSON package maintained by Mike Bostock  
**File:** [world-atlas 2.0.2 land-110m.json](https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json)  
**Package information:** [world-atlas](https://www.npmjs.com/package/world-atlas)  
**Accessed:** October 22, 2026

This small file will draw land behind the drifter paths. It contains generalized global land polygons, not ocean observations. I downloaded and opened it successfully; it is 55,207 bytes.

**Visual revision, November 5, 2026:** The live interface now uses the more
detailed [world-atlas 2.0.2 land-50m.json](https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-50m.json),
downloaded November 5, 2026 (545,534 bytes). Its coastline is rendered as a
translucent cartographic annotation over the illustrative sea. It encodes no
terrain height or water depth. The original 1:110m file and its analysis below
remain in the repository as the earlier prototype reference.

## 2. Size and structure

### NOAA working extract

| Property | Result |
| --- | --- |
| Observation rows | 65,625 |
| Downloaded columns | 8 |
| Unique drifters | 150 |
| File format | CSV, with a header and a second metadata row for units |
| What one row represents | One quality-controlled, six-hour position estimate for one drifter |
| Time coverage | 2024-01-01 00:00 UTC to 2024-12-31 18:00 UTC |
| Realized latitude range | 30.000°N to 49.999°N |
| Realized longitude range | 74.999°W to 40.000°W |

The full NOAA source currently reports global coverage from February 15, 1979 through June 18, 2025. Its metadata was modified March 31, 2026. NOAA describes the product as delayed-mode data updated quarterly. It does not publish an exact date for the next update, so I will not claim that Drift Atlas is live or real-time.

#### Important columns

| Column | Type | Meaning | How I will use it |
| --- | --- | --- | --- |
| `ID` | Text identifier | NOAA Global Drifter Program buoy ID | Group observations into individual paths |
| `time` | UTC date-time | Time of the six-hour estimate | Filter by month and order each path |
| `latitude` | Decimal number | Latitude in degrees north | Position and spatial search |
| `longitude` | Decimal number | Longitude in degrees east; western longitudes are negative | Position and spatial search |
| `ve` | Decimal number | Eastward velocity from a 12-hour centered difference, in m/s | Direction and derived horizontal speed |
| `vn` | Decimal number | Northward velocity from a 12-hour centered difference, in m/s | Direction and derived horizontal speed |
| `sst` | Decimal number | Sea-surface bulk temperature in °C | Optional context, only where available |
| `drogue_lost_date` | UTC date-time or fill value | Recorded date of drogue loss; a fill value means it was still attached | Label each position as drogued or undrogued |

I derive `speed_m_s = sqrt(ve² + vn²)`. The ERDDAP CSV leaves the `ve` and `vn` unit cells blank, but NOAA's source NetCDF attributes identify both as 12-hour centered-difference velocities in m/s. Month, drogue status, and a five-degree grid cell are also derived for validation; they are not extra source columns.

### Natural Earth coastline file

This source is not a table, so row and column counts are not meaningful. It is a TopoJSON `Topology` with one `land` object. That object is a `GeometryCollection` containing one global `MultiPolygon`, encoded with 130 shared arcs. Its bounding box is 180°W to 180°E and approximately 85.61°S to 83.65°N. The coastline is intentionally generalized for a world-scale map and should not be treated as a precise shoreline survey. It has no time field and no update schedule attached to this fixed version.

## 3. License and allowed use

### NOAA data

The NOAA dataset is licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). It can be copied, redistributed, and adapted, including for commercial use, as long as attribution is given, a link to the license is included, and changes are indicated. The project will use NOAA's requested acknowledgement and identify the geographic and temporal subset.

Planned citation:

> Lumpkin, Rick; Centurioni, Luca (2019). Global Drifter Program quality-controlled 6-hour interpolated data from ocean surface drifting buoys. Western North Atlantic 2024 subset. NOAA National Centers for Environmental Information. Dataset. https://doi.org/10.25921/7ntx-z961. Accessed October 22, 2026.

### Coastline data

Natural Earth states that its map data are in the public domain, with no required attribution or restrictions on modification, redistribution, or commercial use. I will still add the courtesy credit “Made with Natural Earth.” The downloaded `world-atlas` distribution is released under the [ISC License](https://github.com/topojson/world-atlas/blob/master/LICENSE), so its copyright and permission notice is included in [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md). Natural Earth's terms are available [here](https://www.naturalearthdata.com/about/terms-of-use/).

## 4. Descriptive statistics

The complete machine-readable results are in [`analysis/numeric_summary.csv`](analysis/numeric_summary.csv), and the executed analysis is in [`analysis/drift_atlas_data_validation.ipynb`](analysis/drift_atlas_data_validation.ipynb).

### Numerical variables

| Variable | Valid n | Missing | Min | 25th percentile | Median | Mean | 75th percentile | Max | Range | Std. dev. | Shape |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Latitude, °N | 65,625 | 0 | 30.000 | 32.670 | 35.962 | 36.683 | 39.582 | 49.999 | 19.999 | 4.823 | Moderately right-skewed |
| Longitude, °E | 65,625 | 0 | -74.999 | -65.645 | -55.829 | -56.544 | -47.440 | -40.000 | 34.999 | 10.275 | Approximately symmetric |
| Eastward velocity, m/s | 65,542 | 83 | -1.642 | -0.130 | 0.021 | 0.059 | 0.194 | 2.426 | 4.068 | 0.343 | Right-skewed |
| Northward velocity, m/s | 65,542 | 83 | -2.805 | -0.141 | 0.005 | 0.012 | 0.157 | 2.208 | 5.014 | 0.306 | Slightly right-skewed |
| Sea-surface temperature, °C | 58,935 | 6,690 | 0.167 | 20.101 | 23.236 | 22.372 | 26.418 | 32.015 | 31.848 | 5.295 | Left-skewed |
| Derived horizontal speed, m/s | 65,542 | 83 | 0.000 | 0.158 | 0.272 | 0.354 | 0.445 | 2.969 | 2.969 | 0.300 | Strongly right-skewed |

Horizontal speed has a long right tail. Using the usual 1.5 × IQR rule, 4,171 records, or 6.36% of valid speeds, are statistical outliers above 0.876 m/s. I am not deleting them automatically: the source is already a NOAA Level 2 quality-controlled product, none of the cleaned speeds exceeds 3 m/s, and fast surface currents can be real. I will flag extreme values during design testing instead of treating “unusual” as “wrong.”

### Drifters and drogue status

There are 150 unique drifter IDs. A typical drifter contributes 390 positions in this regional extract; the mean is 437.5. The middle half contributes between 192.75 and 616.5 positions. The minimum is one position and the maximum is 1,464, with a standard deviation of 327.5 positions. Four drifters have fewer than ten positions, including one with only a single point.

The derived drogue-status counts are:

| Status at observation time | Positions | Share |
| --- | ---: | ---: |
| Drogue already lost | 47,111 | 71.79% |
| Drogue attached | 18,514 | 28.21% |

The 8,892 blank `drogue_lost_date` cells do not mean “unknown.” NOAA defines the fill value as “drogue still attached.” Treating those blanks as ordinary missing data would incorrectly remove valid observations.

### Time coverage

All timestamps fall on the expected 00:00, 06:00, 12:00, or 18:00 UTC clock. Every month of 2024 is represented, but not equally. September has the most records, with 8,639 positions; April has the fewest, with 2,010. This difference reflects how many drifters were inside the selected area, not a direct measure of data quality.

There are 149 within-drifter jumps longer than six hours, and the longest is 5,538 hours. Because the query only keeps positions inside the geographic box, a long gap can occur when a drifter leaves the box and later returns. The interface must break the line at these gaps instead of drawing a false straight path across months of unobserved travel.

### Geographic coverage

The observations occupy 30 derived five-degree grid cells. The most represented cell, 35°N to 40°N and 75°W to 70°W, contains 4,754 positions. Coverage is much thinner near some edges of the query. A few boundary cells contain only one record, partly because points exactly on the eastern boundary at 40°W fall into the next five-degree bin. I will use the grid only to describe coverage, not as an analytical region or a claim about ocean conditions.

### What a typical observation looks like

One source row identifies a drifter, a UTC timestamp, its latitude and longitude, two velocity components, sea-surface temperature if available, and the recorded drogue-loss date. A typical speed is close to the median of 0.272 m/s, but there is no single “typical route”: the number of records per drifter and the places occupied both vary substantially.

## 5. Validation findings and planned fixes

| Finding | Evidence | What I will do |
| --- | --- | --- |
| NOAA fill values appear in velocity fields | 83 rows contain `-999999` in `ve` or `vn` | Keep the raw CSV unchanged; convert the sentinel to missing before calculating speed |
| Temperature is incomplete | 6,690 rows, 10.19%, have no usable `sst` | Make temperature optional and never impute it |
| Blank drogue-loss dates have a documented meaning | 8,892 rows have the source fill value, which NOAA defines as still attached | Translate the field into an explicit attached/lost label |
| Regional paths have time gaps | 149 within-drifter transitions are longer than six hours | Split route lines at gaps; never connect them across unseen time |
| A few drifters barely enter the selected region | Four drifters have fewer than ten positions; one has one | Show a point instead of inventing a line and display the record count |
| Coverage is uneven by month and place | Monthly records range from 2,010 to 8,639; grid counts are also uneven | Always show the selected date, area, and number of matching drifters |
| The source is delayed, not real-time | Source coverage ends June 18, 2025, while metadata was modified March 31, 2026 | Label the project as a historical archive and show the source coverage date |
| No duplicate route keys were found | Zero duplicate `ID + time` pairs and zero exact duplicate source rows | Retain the current key and repeat this check after future downloads |
| Required route fields are complete and valid | No missing IDs, times, latitude, or longitude; all points fall inside the requested bounds | Keep these checks in the reproducible script |

The most important thing I learned is that the data should not be drawn as uninterrupted trails. The raw archive is clean enough to support the project, but spatial filtering creates discontinuities, and drogue status changes how a path should be interpreted. Both facts need to appear in the visual design rather than being hidden in a methods note.

## Reproducing the analysis

The raw source files remain in `data/`. The cleaning and validation code is in [`scripts/analyze_data.py`](scripts/analyze_data.py). It produces the CSV summaries, validation JSON, and charts in `analysis/`.

```bash
python3 -m pip install -r requirements.txt
python3 scripts/analyze_data.py
```

The executed notebook provides a readable audit trail: [`analysis/drift_atlas_data_validation.ipynb`](analysis/drift_atlas_data_validation.ipynb).

## Source links

- [NOAA Global Drifter Program six-hour dataset metadata](https://erddap.aoml.noaa.gov/gdp/erddap/info/drifter_6hour_qc/index.html)
- [NOAA Global Drifter Program data page](https://www.aoml.noaa.gov/phod/gdp/data.php)
- [NOAA drifter data FAQ](https://www.aoml.noaa.gov/phod/gdp/data_faq.php)
- [Dataset DOI](https://doi.org/10.25921/7ntx-z961)
- [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Natural Earth terms of use](https://www.naturalearthdata.com/about/terms-of-use/)
- [world-atlas license](https://github.com/topojson/world-atlas/blob/master/LICENSE)


## Journey endings and atmosphere

Updated November 27, 2026. All counts below use the unchanged 2024 regional extract.

A journey ends at the last included position for the selected instrument. The original eight-column working extract has no instrument end date or death code. That endpoint alone cannot identify a wreck, recovery, failure or lost instrument. A last point at December 31, 2024, 18:00 UTC is identified explicitly as reaching the extract’s year boundary. The December 3 revision below adds separate NOAA instrument metadata without changing these positions.

At instrument level, 113 of 150 have at least one included observation at or after their documented drogue-loss time. Of these, 98 are undrogued at every included observation, and 15 have included observations both before and after drogue loss. Another 37 retain their drogue throughout their included positions. These are counts within this extract, not a worldwide loss rate. A drogue-loss date may occur outside the region or before the first included position. No claim is made that the loss occurred within the regional box.

Displayed route length sums haversine distances (Earth radius 6,371 km) between successive included positions, skipping time gaps longer than 12 hours. It is an approximate length of the recorded polyline. No distance across missing segments is included. Elapsed days measure the time between first and last included positions, including gaps. The ending text reports separate segments when relevant. For drifter 300534061651020 there are 631 positions, 166.5 elapsed days, four segments and approximately 7,109 km of recorded path.

NOAA explains drogue presence and instrument end status at https://www.aoml.noaa.gov/phod/gdp/interpolated/meta/field_description.php and https://www.aoml.noaa.gov/proj/global-drifter-program/. A detached drogue does not mean a lost instrument.

SunCalc 1.9.0 calculates the sun and moon directions at the selected UTC timestamp, latitude and longitude. Angles are converted to the scene’s north (-Z), east (+X), up (+Y) frame. The rendering eases between samples. Daylight, twilight and night labels use solar elevation above 0 degrees, between 0 and -6 degrees, and below -6 degrees respectively. A continuous artistic lighting blend extends to -12 degrees. The sea chart uses a flat local frame, so its lighting is evaluated at the selected drifter rather than rendering spatially varying daylight over the entire map.

Clouds, mist, rain, wave shapes and star locations are illustrative. Weather choices are independent user settings, not weather observations or reconstructed conditions. The moon disk is stylized and slightly enlarged. The optional ocean field recording is a separate CC0 coastal recording, credited in About and THIRD_PARTY_LICENSES.md. Playback is opt-in and pauses in a background tab.

## Playback and temperature display

Updated November 28, 2026. The source CSV is unchanged.

Playback offers 1×, 1.5×, 2× and 3× relative to the original interface rate of one six-hour step every 0.9 seconds. The default is 1.5×, or one step every 0.6 seconds. These are display speeds, not instrument speeds. The drifter marker moves smoothly between adjacent recorded coordinates in the local Mercator frame; the camera reframes as needed. Intermediate positions are visual interpolation, not extra measurements. The numeric readout shows the selected six-hour NOAA record; the moving marker is labelled “Between recorded positions” while transitioning. Gaps longer than 12 hours are not animated or connected. A waterline trail can show the previous 7, 14 or 30 days; Sea chart shows the full included regional record.

The optional temperature palette uses the `sst` variable in degrees Celsius, with the same 0–33 °C scale for every drifter. The extract contains 58,935 usable temperature values, ranging from 0.167 to 32.015 °C. Colour is blended between adjacent valid values for drawing; it does not add temperature observations. Segments with an unavailable endpoint temperature are grey. The exact numeric temperature remains a source value at the selected record, or “Unavailable.” This palette describes water temperature measured by the instruments, not a reconstructed temperature field across the ocean.

Rendering adapts pixel density automatically on slower devices. The December 3 public-experience revision removes the manual Rendering menu. Pixel density does not change the data or geographic paths.

### Waterline motion

The illustrative wave field is anchored at the first included position of the selected journey. Dense water geometry follows the instrument for rendering quality, while wave height and surface texture are evaluated relative to that fixed origin. This lets the instrument move relative to the surface during accelerated historical playback. The camera holds a viewing area, then gently reframes when the instrument approaches its edge, with tighter framing on mobile. It recentres immediately when a user scrubs the timeline or a gap is crossed. Map positions and path coordinates retain the same Mercator transformation. The water, path height and contact ring share a wave definition with the CPU calculation of instrument height and surface slope in `sea-motion.js`. Instrument orientation eases toward that surface normal instead of following independent periodic rocking angles. The contact ring follows the water surface and no longer expands and contracts. These are illustrative presentation changes, not measured sea state, buoy attitude, physical dimensions or a hydrodynamic simulation. The source data is unchanged.

Updated December 3, 2026: the illustrative surface includes two shorter wave components, faster-moving fine ripple shading and more visible crest highlights. The waterline camera is closer to make vertical motion easier to see. Gentle, Rolling and Stronger swell multiply the same surface height and slopes for the water, instrument and annotations; the default is Rolling. Changing this setting eases the visual amplitude without changing any NOAA value, timestamp, search result or path coordinate. Waves on / off is independent of historical route playback. A reduced-motion system preference is respected at startup and the paused state is explicitly labelled Waves off.

Choosing Follow starts the historical route automatically, except when reduced motion is requested or only one position is available. Pause, timeline scrubbing, search and About stop that playback. Surface motion and route playback remain independent controls.

## Instrument metadata and release review - December 3, 2026

The ending now uses a separate download from the same NOAA six-hour product,
joined by the full instrument ID. The request selects `ID`, `deploy_date`,
`start_date`, `end_date`, `end_lat`, `end_lon` and `typedeath` for instruments
with a 2024 position in the original regional box, then applies `distinct()`.
The exact URL, access date and file size are in
[`data/noaa_metadata_download.json`](data/noaa_metadata_download.json).
The downloaded CSV has one units row and 150 metadata rows. All 150 original
instrument IDs match exactly once; no original positions were replaced.

NOAA defines `typedeath` as 0 alive, 1 ran aground, 2 picked up by vessel,
3 stopped transmitting, 4 sporadic transmissions, 5 bad batteries and
6 inactive. This subset contains 73 code-0, seven code-1, one code-2 and
69 code-3 instruments. The 77 nonzero codes cannot be described collectively
as "lost." An instrument that stopped transmitting has an unknown physical
fate in these records. Drogue loss is a different event.

The download date does not make these live statuses: the source snapshot
has data coverage through June 18, 2025. The interface says "active in the
source snapshot" rather than "active now." NOAA defines `end_date` as the
last good date/time derived by its Data Assembly Center quality control.
The interface reports this date by day, separately from interpolated
six-hour positions. For example, drifter 300534061651020 is coded as stopped
transmitting, with an end date of October 26, 2024; the last included
interpolated position is at 12:00 UTC that day. These are distinct fields.
Drifter 300534064908260 has a November 22, 2024 metadata end date outside
the regional extract; the application does not draw an invented path to it.

Source definitions: [NOAA ERDDAP metadata](https://erddap.aoml.noaa.gov/gdp/erddap/info/drifter_6hour_qc/index.html).
The metadata reuse has the same CC BY 4.0 terms and dataset citation as the
position data. [`scripts/review_release.py`](scripts/review_release.py)
validates keys, bounds, timestamps and joins, and creates the local
[`data/drifter_endings_20261203.json`](data/drifter_endings_20261203.json).
It also checks three route distances using independent spherical
unit-vector calculations, skipping the same gaps longer than 12 hours.
The results are in
[`analysis/release_validation_20261203.json`](analysis/release_validation_20261203.json).

The opening camera flight and soft clouds are procedural illustrations,
not a geographic journey or reconstructed weather. It lasts 5.8 seconds,
can be skipped and is bypassed for reduced-motion preferences. The overview
map uses the same included positions, disconnected gaps and Natural Earth
coastline as the main interface. Its date buttons return to actual included
records. CSV export contains the selected instrument's eight original
fields in time order; unavailable temperatures and velocities are blank,
while the documented blank drogue-loss value retains its meaning.

## Recorded journeys, comparisons and shared positions

The public-experience revision adds three entry points drawn from the
unchanged position extract: 300534061651020, 300234061193830 and
300534061754860. Their small route drawings use a Mercator transformation
and fit each path independently. They are visual indexes, with their
individual scales and disconnected gaps stated in the interface. The
full-year example has all 1,464 six-hour positions for leap year 2024;
its July 5 drogue-loss date is a source value, not an inferred event.

A comparison starts with two instruments that have a position within the
same selected radius and month. It displays their included 2024 regional
records, then intersects their timestamps exactly. Both markers, drogue
statuses, temperatures and separation values refer to the same UTC time.
No nearest-time match, temporal imputation or invented position is used.
If the selected journey date is unavailable for the pair, the comparison
opens at the nearest timestamp shared by both instruments and says so.
Playback steps through this timestamp intersection, skipping missing times.
Path segments retain the existing break rule for gaps longer than 12 hours.
The map fits both tracks and can change scale between pairs. Separation is
the approximate great-circle distance between the paired positions; it is
not a distance measured along a current or an explanation of why paths differ.

The independent comparison check in `scripts/review_release.py` uses
spherical unit vectors. Drifters 300534061651020 and 300534064908260 share
399 timestamps from May 13, 00:00 UTC to August 20, 12:00 UTC. Their
separations at those endpoints are approximately 0.0911 km and 222.89 km.
The interface displays approximately 0.1 km and 223 km, respectively.

Shared links encode the full instrument ID, exact included timestamp,
search center, month, radius and Waterline/Sea chart view. They reopen
paused and validate all requested fields against the local archive. They
do not imply a live position. The last-viewed link is saved only in local
browser storage and can be resumed from Recorded journeys. No new data
source, tracking service or account is needed for these functions.

### Rain as a visual setting

Rain and Heavy rain were added as explicitly illustrative scene options on
December 3, 2026. The source position file has no precipitation, cloud or
wind-weather variables. Particle positions, fall speeds, droplet density,
surface rings and cloud shading in `weather.js` are procedural visual
choices without physical measurement units. They do not reconstruct the
conditions experienced by a drifter or explain why its route changed.
The rings follow the same illustrative wave-height function as the water.
The selected NOAA position, timestamp, SST and drogue fields are unaffected,
as is the independently selected wave strength. The Waves on/off control
pauses the shared illustrative sea/weather clock. Reduced-motion devices
start that clock paused. Historical route playback remains separate.
