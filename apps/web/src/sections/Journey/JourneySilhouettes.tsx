/**
 * Code silhouettes for the journey objects (Q6 = C: no hand-drawn raster). Hairline-edged dark
 * shapes with a rim light from a gradient. Plain SVG, positioned by journeyApply from the same
 * journeyState(p) frame. Decorative: aria-hidden at the stage level.
 */
export function CapsuleSvg() {
  return (
    <svg viewBox="0 0 120 200" width="120" height="200" focusable="false">
      <defs>
        <linearGradient id="cap-body" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#262b34" />
          <stop offset="0.55" stopColor="#0d1015" />
          <stop offset="1" stopColor="#1b1f27" />
        </linearGradient>
        <linearGradient id="cap-rim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f6d9b0" stopOpacity="0.95" />
          <stop offset="0.25" stopColor="#e8a65e" stopOpacity="0.4" />
          <stop offset="1" stopColor="#8fb3de" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <path
        d="M60 6 C82 30 100 84 104 150 L16 150 C20 84 38 30 60 6 Z"
        fill="url(#cap-body)"
        stroke="url(#cap-rim)"
        strokeWidth="1.2"
      />
      <path
        d="M16 150 H104 L96 172 Q60 184 24 172 Z"
        fill="#07090c"
        stroke="url(#cap-rim)"
        strokeWidth="1"
      />
      <circle cx="60" cy="92" r="9" fill="#050608" stroke="url(#cap-rim)" strokeWidth="0.9" />
      <circle cx="60" cy="122" r="6" fill="#050608" stroke="url(#cap-rim)" strokeWidth="0.8" />
    </svg>
  );
}

export function ChutesSvg() {
  return (
    <svg viewBox="0 0 320 300" width="320" height="300" focusable="false">
      <g fill="#c9c2b4" fillOpacity="0.18" stroke="#ece6da" strokeOpacity="0.5" strokeWidth="1">
        <path d="M20 90 Q60 0 100 90 Q60 70 20 90 Z" />
        <path d="M110 70 Q160 -20 210 70 Q160 48 110 70 Z" />
        <path d="M220 90 Q260 0 300 90 Q260 70 220 90 Z" />
      </g>
      <g stroke="#ece6da" strokeOpacity="0.3" strokeWidth="0.7">
        <path d="M60 80 L150 220 M160 62 L156 220 M260 80 L166 220" />
      </g>
      <path
        d="M138 220 h36 l-6 40 h-24 Z"
        fill="#0d1015"
        stroke="#e8a65e"
        strokeOpacity="0.6"
        strokeWidth="1"
      />
    </svg>
  );
}

export function StationSvg() {
  return (
    <svg viewBox="0 0 1000 260" width="1000" height="260" focusable="false">
      <defs>
        <linearGradient id="st-rim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f6d9b0" stopOpacity="0.8" />
          <stop offset="1" stopColor="#8fb3de" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id="st-panel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a2418" />
          <stop offset="1" stopColor="#0e0f12" />
        </linearGradient>
      </defs>
      <g stroke="url(#st-rim)" strokeWidth="1.2">
        <rect x="40" y="122" width="920" height="14" fill="#0b0d11" />
        <rect x="330" y="20" width="110" height="86" fill="url(#st-panel)" />
        <rect x="330" y="152" width="110" height="86" fill="url(#st-panel)" />
        <rect x="560" y="20" width="110" height="86" fill="url(#st-panel)" />
        <rect x="560" y="152" width="110" height="86" fill="url(#st-panel)" />
        <rect x="450" y="104" width="100" height="50" rx="6" fill="#10131a" />
        <circle cx="690" cy="129" r="34" fill="#0b0d11" />
        <circle cx="690" cy="129" r="14" fill="#050608" />
      </g>
      <g stroke="#ece6da" strokeOpacity="0.15" strokeWidth="0.8">
        <path d="M345 20v86M360 20v86M375 20v86M390 20v86M405 20v86M420 20v86" />
        <path d="M345 152v86M360 152v86M375 152v86M390 152v86M405 152v86M420 152v86" />
        <path d="M575 20v86M590 20v86M605 20v86M620 20v86M635 20v86M650 20v86" />
        <path d="M575 152v86M590 152v86M605 152v86M620 152v86M635 152v86M650 152v86" />
      </g>
    </svg>
  );
}

export function SpaceportSvg() {
  return (
    <svg
      viewBox="0 0 1600 200"
      preserveAspectRatio="none"
      width="1600"
      height="200"
      focusable="false"
    >
      <path
        d="M0 200 V150 Q200 138 420 150 T900 146 H1010 V70 H1018 V30 H1022 V70 H1030 V146 Q1300 134 1600 150 V200 Z"
        fill="#06070a"
        stroke="#e8a65e"
        strokeOpacity="0.35"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
