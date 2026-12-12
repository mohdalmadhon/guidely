export function PixelLock({ open = false, scale = 6 }) {
  return (
    <svg
      className={`pixel-lock ${open ? "is-open" : ""}`}
      viewBox="0 0 16 20"
      width={16 * scale}
      height={20 * scale}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <g className="pixel-lock-shackle">
        <rect x="3" y="1" width="10" height="2" fill="#000000" />
        <rect x="2" y="2" width="2" height="7" fill="#000000" />
        <rect x="12" y="2" width="2" height="7" fill="#000000" />
        <rect x="4" y="2" width="8" height="1" fill="#c9ced6" />
        <rect x="3" y="3" width="1" height="6" fill="#c9ced6" />
        <rect x="12" y="3" width="1" height="6" fill="#8d939c" />
        <rect x="4" y="3" width="8" height="1" fill="#000000" />
        <rect x="4" y="4" width="1" height="5" fill="#000000" />
        <rect x="11" y="4" width="1" height="5" fill="#000000" />
      </g>
      <rect x="1" y="8" width="14" height="11" fill="#000000" />
      <rect x="2" y="9" width="12" height="9" fill="#e0b04a" />
      <rect x="2" y="9" width="12" height="1" fill="#f6d27a" />
      <rect x="2" y="17" width="12" height="1" fill="#9a6a20" />
      <rect x="13" y="10" width="1" height="7" fill="#b8862e" />
      <rect x="3" y="11" width="1" height="1" fill="#f6d27a" />
      <rect x="12" y="11" width="1" height="1" fill="#b8862e" />
      <rect x="3" y="15" width="1" height="1" fill="#b8862e" />
      <rect x="12" y="15" width="1" height="1" fill="#b8862e" />
      <rect x="7" y="11" width="2" height="2" fill="#000000" />
      <rect x="7" y="13" width="2" height="3" fill="#000000" className="pixel-lock-keyhole" />
    </svg>
  );
}
