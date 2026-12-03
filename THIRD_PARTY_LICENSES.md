# Third-party licenses

## NOAA drifter data

The position extract and the instrument metadata downloaded December 3,
2026 come from NOAA's Global Drifter Program six-hour quality-controlled
interpolated product. They are redistributed under CC BY 4.0:
https://creativecommons.org/licenses/by/4.0/.

Lumpkin, Rick; Centurioni, Luca (2019). Global Drifter Program
quality-controlled 6-hour interpolated data from ocean surface drifting
buoys. NOAA NCEI. https://doi.org/10.25921/7ntx-z961.

Changes: geographic and temporal subsetting, derived end-status JSON,
and blank unavailable values in the optional per-instrument CSV export.
Raw downloaded files remain unchanged in `data/`.

## D3

The file `vendor/d3.min.js` is D3 7.9.0.

Copyright 2010-2023 Mike Bostock

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.

Source: https://github.com/d3/d3/blob/main/LICENSE

## topojson-client

The file `vendor/topojson-client.min.js` is topojson-client 3.1.0.

Copyright 2012-2016 Mike Bostock

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.

Source: https://github.com/topojson/topojson-client/blob/master/LICENSE

## NOAA photographs

The photographs in `assets/` come from NOAA Atlantic Oceanographic and
Meteorological Laboratory pages and retain visible credit on the site.

- https://www.aoml.noaa.gov/ocean-dynamics-data-improves-forecasting-and-safety/
- https://www.aoml.noaa.gov/wp-content/uploads/2018/09/Drifter_in_Water.jpg
- https://www.aoml.noaa.gov/wp-content/uploads/2018/06/deploying_drifter_1_copy-740x416.jpg

## world-atlas

The files `data/land-110m.json` and `data/land-50m.json` are from world-atlas 2.0.2.

Copyright 2013-2019 Michael Bostock

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED “AS IS” AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.

Source: https://github.com/topojson/world-atlas/blob/master/LICENSE

The underlying Natural Earth map data are public domain under the terms at
https://www.naturalearthdata.com/about/terms-of-use/.

## Three.js

The file `vendor/three.min.js` is the ES module build of Three.js 0.160.1.

Copyright © 2010-2024 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Source: https://github.com/mrdoob/three.js/blob/r160/LICENSE

The same Three.js MIT license applies to the locally bundled r160 example
modules `vendor/Water.js` and `vendor/Sky.js`, and the example texture
`assets/waternormals.jpg`. The module imports have been changed to the local
Three.js file. The application adds water displacement and procedural clouds
at runtime.

Sources:
- https://github.com/mrdoob/three.js/blob/r160/examples/jsm/objects/Water.js
- https://github.com/mrdoob/three.js/blob/r160/examples/jsm/objects/Sky.js
- https://github.com/mrdoob/three.js/blob/r160/examples/textures/waternormals.jpg


## Ocean field recording

`assets/ocean-waves.mp3` is the high-quality MP3 preview of “Calm ocean waves” by SamsterBirdies (June 29, 2021), Freesound sound 578524. Recorded at Whidbey Island, Washington. The recording is used as optional ambience and is not linked to the NOAA drifter observations. The file is bundled locally and is unchanged.

- Recording and CC0 notice: https://freesound.org/people/SamsterBirdies/sounds/578524/
- Download: https://cdn.freesound.org/previews/578/578524_5487341-hq.mp3
- License: CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/

## SunCalc 1.9.0

`vendor/suncalc.js` is bundled without modification from https://cdn.jsdelivr.net/npm/suncalc@1.9.0/suncalc.js. This version returns angles in radians with azimuth measured from south towards west. Sun and moon positions are calculated from the UTC timestamp and geographic position of each selected NOAA observation.

Copyright (c) 2014, Vladimir Agafonkin
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are
permitted provided that the following conditions are met:

   1. Redistributions of source code must retain the above copyright notice, this list of
      conditions and the following disclaimer.

   2. Redistributions in binary form must reproduce the above copyright notice, this list
      of conditions and the following disclaimer in the documentation and/or other materials
      provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY
EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE
COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION)
HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR
TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
