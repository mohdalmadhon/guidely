import { LIBRARIAN_SHEET } from "./librarian_sheet";

const POSES = {
  front: { row: 1, col: 5 },
  away: { row: 2, col: 0 },
  happy: { row: 6, col: 2 },
};

export function LoginLibrarian({ pose = "front", scale = 4 }) {
  const { row, col } = POSES[pose] ?? POSES.front;
  const width = LIBRARIAN_SHEET.frameWidth * scale;
  const height = LIBRARIAN_SHEET.frameHeight * scale;

  return (
    <div className="login-librarian" style={{ width, height }} aria-hidden="true">
      <div
        key={pose}
        className="login-librarian-sprite"
        style={{
          width,
          height,
          backgroundImage: `url(${LIBRARIAN_SHEET.src})`,
          backgroundSize: `${LIBRARIAN_SHEET.columns * width}px ${LIBRARIAN_SHEET.rowCount * height}px`,
          backgroundPosition: `${-col * width}px ${-row * height}px`,
        }}
      />
      <div className="login-librarian-shadow" />
    </div>
  );
}
