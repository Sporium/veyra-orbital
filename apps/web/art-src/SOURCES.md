# Art sources

All imagery is public domain (US government work, NASA). NASA's media guidelines allow reuse
without permission; no NASA endorsement is implied. Credit line used on the site and in the repo:

> Imagery: NASA (public domain). Astronaut photography: ISS Crew Earth Observations, NASA/JSC.
> Maps: NASA Earth Observatory / Blue Marble Next Generation and Black Marble 2016 (Suomi NPP VIIRS).

Masters live in `art-src/masters/` (gitignored). Fetch them with `scripts/fetch-art-masters.sh`
(each URL is checked to return an image), then build with `pnpm --filter @veyra/web art`.
The one shared grade is `art-src/grade.json`; it is applied by `scripts/build-art.mjs` and never baked per image.
Grain is not baked either (the global overlay supplies it).

| Master                       | NASA id / source                                                                                                                | Subject                                                      | Used for                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------- |
| `limb-iss071e439624`         | ISS071-E-439624, images.nasa.gov                                                                                                | Orbital sunrise lights the atmosphere                        | `earth-limb`                              |
| `sunrise-iss069e032117`      | ISS069-E-032117, images.nasa.gov                                                                                                | Sun on the horizon, orbital sunrise                          | `sunrise-limb`, `window-wall`             |
| `night-limb-iss065e214537`   | ISS065-E-214537, images.nasa.gov                                                                                                | City lights and airglow at the limb                          | `night-earth`                             |
| `aurora-iss058e005282`       | ISS058-E-005282, images.nasa.gov                                                                                                | Aurora at the limb over snowy land (hardware cropped out)    | `aurora`                                  |
| `stars-iss071e418742`        | ISS071-E-418742, images.nasa.gov                                                                                                | Star field with the Magellanic Clouds (hardware cropped out) | `sky-stars`                               |
| `ocean-clouds-iss068e025397` | ISS068-E-025397, images.nasa.gov                                                                                                | Daylight ocean, clouds, Fernandina                           | `ocean-clouds`, `window-porthole`         |
| `sunglint-iss031e035310`     | ISS031-E-035310, images.nasa.gov                                                                                                | Sunglint and clouds off South America                        | `sunglint`, `window-dome`                 |
| `city-lights-iss040e091208`  | ISS040-E-091208, images.nasa.gov                                                                                                | Night pass over a city                                       | `city-lights`                             |
| `blue-marble-3840`           | Blue Marble Next Generation, land + shallow topography (Visible Earth 57752) via Wikimedia Commons `Land_shallow_topo_2048.jpg` | Day map                                                      | `textures/earth-day*`, `earth-fallback`   |
| `black-marble-3840`          | Black Marble 2016 (NASA Earth Observatory, Joshua Stevens, Suomi NPP VIIRS) via Commons `BlackMarble20161km.jpg`                | Night map                                                    | `textures/earth-night*`, `earth-fallback` |

`eoimages.gsfc.nasa.gov` timed out when the pipeline was built, so the two maps come from the Commons
copies of the NASA files (licence on Commons: public domain, NASA).
