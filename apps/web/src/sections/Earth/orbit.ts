/** Station orbit maths: 51.6 degree inclination, 92 minute period, circular. Pure. */
export const INCLINATION = (51.6 * Math.PI) / 180;
export const PERIOD_S = 92 * 60;
const EARTH_RATE = (2 * Math.PI) / 86_164; // sidereal rad/s
const D2R = Math.PI / 180;

/** Sub-satellite point `tSec` after epoch (ascending node at lon 0). Degrees. */
export function stationGroundPoint(tSec: number): { lat: number; lon: number } {
  const theta = (2 * Math.PI * tSec) / PERIOD_S;
  const lat = Math.asin(Math.sin(INCLINATION) * Math.sin(theta));
  const lonInertial = Math.atan2(Math.cos(INCLINATION) * Math.sin(theta), Math.cos(theta));
  let lon = lonInertial - EARTH_RATE * tSec;
  lon = ((((lon + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return { lat: lat / D2R, lon: lon / D2R };
}

const angularDistance = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const [p1, p2] = [a.lat * D2R, b.lat * D2R];
  const dl = (a.lon - b.lon) * D2R;
  const c = Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(dl);
  return Math.acos(Math.min(1, Math.max(-1, c))) / D2R;
};

/**
 * How many separate times the station's visible footprint (radius `radiusDeg`, about 20 degrees
 * from 408 km) covers a place during `days`. Sampled every 30 s.
 */
export function countPasses(
  place: { lat: number; lon: number },
  days = 7,
  radiusDeg = 15,
  stepS = 30,
): number {
  let passes = 0;
  let inside = false;
  for (let t = 0; t < days * 86_400; t += stepS) {
    const near = angularDistance(stationGroundPoint(t), place) <= radiusDeg;
    if (near && !inside) passes++;
    inside = near;
  }
  return passes;
}
