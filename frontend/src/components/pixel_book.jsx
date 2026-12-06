const COVERS = [
  { cover: "#7a2e36", dark: "#4a1a22", light: "#a8484f" },
  { cover: "#3a4a72", dark: "#232e4a", light: "#56689a" },
  { cover: "#3a5a48", dark: "#22382c", light: "#56806a" },
  { cover: "#94703a", dark: "#5e4520", light: "#bc9454" },
  { cover: "#563a72", dark: "#35224a", light: "#7a569a" },
  { cover: "#6a5a46", dark: "#43382a", light: "#8e7c62" },
  { cover: "#2f5a5a", dark: "#1c3838", light: "#4a8080" },
  { cover: "#8a4a2a", dark: "#572c16", light: "#b06a42" },
];

const PAGE = "#f4ead2";
const PAGE_SHADE = "#cdbb94";
const GOLD = "#e0b04a";
const INK = "#241812";

export function coverFor(name) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return COVERS[hash % COVERS.length];
}

export function PixelBook({ name, scale = 5, className = "" }) {
  const { cover, dark, light } = coverFor(name);

  return (
    <svg
      className={`pixel-book ${className}`}
      viewBox="0 0 20 24"
      width={20 * scale}
      height={24 * scale}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="2" y="1" width="17" height="22" fill="#000000" />
      <rect x="4" y="3" width="14" height="19" fill={PAGE} />
      <rect x="17" y="4" width="1" height="1" fill={PAGE_SHADE} />
      <rect x="17" y="8" width="1" height="1" fill={PAGE_SHADE} />
      <rect x="17" y="12" width="1" height="1" fill={PAGE_SHADE} />
      <rect x="17" y="16" width="1" height="1" fill={PAGE_SHADE} />
      <rect x="6" y="21" width="1" height="1" fill={PAGE_SHADE} />
      <rect x="10" y="21" width="1" height="1" fill={PAGE_SHADE} />
      <rect x="14" y="21" width="1" height="1" fill={PAGE_SHADE} />
      <rect x="3" y="2" width="14" height="19" fill={cover} />
      <rect x="6" y="2" width="11" height="1" fill={light} />
      <rect x="16" y="3" width="1" height="17" fill={dark} />
      <rect x="6" y="20" width="11" height="1" fill={dark} />
      <rect x="3" y="2" width="3" height="19" fill={dark} />
      <rect x="5" y="2" width="1" height="19" fill="#000000" opacity="0.35" />
      <rect x="3" y="5" width="3" height="1" fill={GOLD} />
      <rect x="3" y="17" width="3" height="1" fill={GOLD} />
      <rect x="15" y="2" width="2" height="2" fill={GOLD} />
      <rect x="15" y="19" width="2" height="2" fill={GOLD} />
      <rect x="8" y="7" width="7" height="5" fill="#000000" />
      <rect x="9" y="8" width="5" height="3" fill={PAGE} />
      <rect x="10" y="9" width="3" height="1" fill={INK} />
    </svg>
  );
}
