export const EARTH_VERT = /* glsl */ `
varying vec3 vObj;
varying vec3 vWorldN;
varying vec3 vViewN;
void main() {
  vObj = normalize(position);
  vWorldN = normalize(mat3(modelMatrix) * normal);
  vViewN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const EARTH_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform vec3 uSun;
varying vec3 vObj;
varying vec3 vWorldN;
varying vec3 vViewN;
const float PI = 3.14159265359;
void main() {
  vec2 uv = vec2(atan(vObj.x, vObj.z) / (2.0 * PI) + 0.5, asin(clamp(vObj.y, -1.0, 1.0)) / PI + 0.5);
  vec3 day = texture2D(uDay, uv).rgb;
  vec3 night = texture2D(uNight, uv).rgb;
  float ndl = dot(normalize(vWorldN), normalize(uSun));
  float m = smoothstep(-0.12, 0.22, ndl);
  float band = exp(-pow((ndl - 0.02) / 0.07, 2.0));
  vec3 lit = day * (0.25 + 0.95 * max(ndl, 0.0));
  vec3 dark = night * 1.6 + 0.012;
  vec3 c = mix(dark, lit, m);
  c = mix(c, vec3(0.91, 0.65, 0.37) * 0.9, 0.28 * band);
  float fres = pow(1.0 - max(vViewN.z, 0.0), 3.0);
  c = mix(c, vec3(0.56, 0.70, 0.87), 0.55 * fres * (0.35 + m));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export const ATMOS_VERT = /* glsl */ `
varying vec3 vViewN;
varying vec3 vWorldN;
void main() {
  vViewN = normalize(normalMatrix * normal);
  vWorldN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const ATMOS_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uSun;
varying vec3 vViewN;
varying vec3 vWorldN;
void main() {
  float i = pow(max(0.0, 0.7 - dot(vViewN, vec3(0.0, 0.0, 1.0))), 4.0);
  float side = 0.35 + 0.65 * smoothstep(-0.4, 0.5, dot(normalize(vWorldN), normalize(uSun)));
  gl_FragColor = vec4(vec3(0.56, 0.70, 0.87) * i * side * 0.8, i * side * 0.6);
  #include <colorspace_fragment>
}`;
