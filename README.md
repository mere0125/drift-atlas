# Drift Atlas

Drift Atlas is an immersive ocean interface for exploring historical NOAA surface-drifter tracks. A visitor chooses a place in the western North Atlantic and a month in 2024, finds nearby instruments, then follows an individual regional record in the same ocean scene.

The site uses historical observations. It does not predict a future route or represent every current in the selected area.

## Current experience

The working prototype includes:

- a full-screen Three.js ocean with reflected sky, layered water normals, moving swells and a simplified floating instrument
- a separate introduction and source document accessed through About this project
- an archive search chart opened over the sea
- direct location and route selection on a Three.js sea chart
- actual Natural Earth coastlines, geographic graticules, rotation and zoom controls
- faint same-month records as coverage context, with search matches highlighted
- all twelve months of the 2024 regional extract
- map-based location selection
- an adjustable search radius
- real spatial filtering of NOAA observations
- interactive monthly routes and individual drifter details
- a full-record follow mode with smooth motion, play/pause, four playback speeds and a draggable timeline
- explicit before, near, and after stages around the selected place
- explicit drogue status and archive limitations
- an instrument introduction with a credited NOAA photograph
- a record ending with per-route duration, recorded distance, gaps and archive-wide sea-anchor counts
- calculated day, twilight and night lighting, with optional clouds, sea mist and illustrative rain
- optional locally hosted ocean field-recording audio
- optional sea-surface-temperature route colour, with a fixed Celsius legend and grey for missing values
- adjustable waterline trail length and automatic rendering adaptation
- route breaks wherever the regional extract has a gap longer than 12 hours
- a 5.8-second cloud-to-water opening, with Skip and a reduced-motion alternative
- a whole-record map with first, closest-pass and last-position shortcuts
- a CSV download of the selected instrument's included regional positions
- NOAA instrument end status and end date, joined separately from the position file
- three recorded journeys with small drawings generated from their actual paths
- synchronized comparisons of two drifters from the same search, using exact shared UTC timestamps
- links that reopen the selected instrument, date, search and chart view, with playback paused
- a last-viewed position stored on the visitor's device, available in Recorded journeys
- a date shortcut for sea-anchor loss when the extract contains positions on both sides of that event

The animated water and weather are illustrative. In follow mode, the drifter
and its route use a local Mercator frame calculated from the actual record.
The same geographic frame is used by the sea chart, the selected record and
the flat-chart alternative. The live scene uses the more detailed Natural
Earth 1:50m coastline as a translucent annotation; it is not a terrain or
bathymetry model. Settings and the route index open from a compact instrument
rail. A quiet mode hides text and controls while leaving the scene visible.
The sea chart can be rotated, zoomed
with a wheel or pinch gesture, and reset with the view controls.
Waterline and overhead views, pause/resume for the water, and the historical
record timeline are separate controls. The waterline camera can also be
rotated and moved closer to the instrument. Playback is accelerated.

Waterline view shows the previous 7, 14 or 30 days of track (14 by default), while Sea chart retains
the full visible 2024 regional record. The selected track conforms visually
to the illustrative waves without changing its geographic coordinates.
Line subdivision is a rendering operation and does not create observations.
The illustrative wave field is anchored at the first included position in a
journey, giving drift a visible reference. Dense water geometry stays near the
instrument for rendering quality without moving that wave field. The camera
holds its framing while the instrument drifts, then gently follows when it
approaches the edge of the viewing area. The water,
instrument tilt and contact ring share one illustrative wave definition in
`sea-motion.js`. The instrument's orientation eases toward the local surface
normal. Wave height, tilt and model size are illustrative; the dataset does
not provide these quantities. The geographic coordinates are unchanged.
The closer waterline view includes shorter moving ripples and more visible
crest highlights. View options offers Gentle, Rolling (default), and Stronger
swell settings. Waves on / off controls only this illustrative animation;
Play route controls the historical positions independently. A system preference
for reduced motion starts the sea paused, with the button labelled Waves off.
Choosing Follow also starts the historical route unless the device requests
reduced motion. Opening About or returning to search pauses that playback.
Playback defaults to 1.5 times the original playback rate: a six-hour record
step takes 0.6 seconds. Motion between adjacent records is interpolated;
the readout identifies the selected NOAA record. Gaps longer than 12 hours
are crossed without drawing or animating an invented connecting path.

The project uses 2024 because it is the latest complete calendar year in the
NOAA delayed-mode quality-controlled source used by this prototype. The source
metadata currently reports coverage through June 18, 2025, so the interface is
explicitly historical rather than real time.

The ending distinguishes the last position in this regional extract from
NOAA's separate instrument metadata. Metadata downloaded December 3, 2026
matches all 150 instruments: 73 were active in that source snapshot, 69 had
stopped transmitting, seven ran aground and one was picked up by a vessel.
These are archive statuses, not live 2026 observations or a count of floats
lost at sea. End dates are displayed by day; they are not substituted for
the six-hour position estimates. No route is inferred beyond the extract.

## Release checks - December 3, 2026

Run `python3 scripts/review_release.py` to check the unchanged position file,
the metadata join and example route distances. Results are saved in
[`analysis/release_validation_20261203.json`](analysis/release_validation_20261203.json).
The review found 65,625 positions, 150 instruments, no duplicate ID-time keys,
and one metadata row per instrument. Missing temperature and velocity values
remain unavailable. Independent vector-distance checks agree with the three
example route summaries. The browser review covers opening/skip, searching,
following, timeline jumps, endings, the overview map and CSV export. The
export was checked against all 631 included positions for drifter 651020.
Phone layouts were checked at 390 by 844 pixels. Both the transmission-stop
ending and a year-boundary ending for an archive-active instrument were
checked in the working interface; the browser reported no script errors.

The public-experience revision was checked on desktop and at 390 by 844
pixels. Comparisons use exact timestamp intersections: drifters 651020 and
908260 have 399 shared timestamps, from May 13 to August 20. Independent
spherical-vector calculations give approximately 0.1 km separation at the
first shared time and 223 km at the last; both match the interface. Drifter
193830 has all 1,464 six-hour positions in leap year 2024 and a July 5 drogue
loss date. Copying and reopening a link was checked at that exact date and
in Sea chart view. Invalid shared records return a clear message, and the
last-viewed position can be resumed without starting playback.

The Rendering menu has been removed. Pixel density still adapts in the
background. Last-viewed links stay in local browser storage; the project
does not send this history to an account or server.

The record controls and current readout now share one column. When a short
window cannot fit them, the readout moves to the right; smaller phone
layouts retain a scrollable column. Its bounds are measured between the
scene controls and timeline. Action links use the same 14px font and weight.
Compare drifters is visible beside Choose another and is also available at
the record ending. Checks at 1280 by 720, 900 by 560 and 390 by 844 cover
the normal and short layouts, direct comparison access and the temperature
legend. Measured panel bounds do not overlap in the reviewed short layout.

Rain and Heavy rain are optional illustrative modes with particle streaks,
surface rings and cloud shading. They are labelled as illustrative in the
selector and footer. Changing weather left the selected date, coordinates,
distance, drogue status and SST unchanged. The rainfall is procedural;
neither its intensity nor its drop positions are NOAA measurements. It does
not alter the trajectory or the selected wave-strength setting.

The supplied prototype requirements are covered by the introduction, source
data, written explanation and working interactions. This review does not
substitute for a separate final-assignment rubric.

## Open the website locally

The site loads local CSV and TopoJSON files, so it must run through a web server rather than by double-clicking `index.html`.

```bash
python3 -m http.server 8765
```

Then open `http://localhost:8765/`.

## Assignment document

Read [DATA_DOCUMENT.md](DATA_DOCUMENT.md) for the complete data sources, dimensions, licenses, descriptive statistics, validation findings, and planned fixes.

## Repository contents

- `index.html`, `styles.css`, `app.js`, `ocean.js`, `atlas-scene.js`, `experience.js` - the published interactive site
- `assets/` - credited NOAA photographs used by the narrative
- `vendor/` - local copies of D3 and topojson-client
- `data/` - the downloaded NOAA working extract, coastline data, and exact download record
- `analysis/` - descriptive-statistics tables, charts, validation results, and the executed notebook
- `scripts/` - reproducible Python analysis and notebook builder
- `THIRD_PARTY_LICENSES.md` - the license notice required by the redistributed map file

## Reproduce the analysis

```bash
python3 -m pip install -r requirements.txt
python3 scripts/analyze_data.py
python3 scripts/build_notebook.py
jupyter nbconvert --to notebook --execute analysis/drift_atlas_data_validation.ipynb \
  --output drift_atlas_data_validation.ipynb \
  --output-dir analysis
```

The source CSV is left unchanged. Cleaning decisions, including the treatment of NOAA fill values, happen in `scripts/analyze_data.py`.

