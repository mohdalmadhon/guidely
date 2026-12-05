import { LIBRARIAN_SHEET } from "./librarian_sheet";

export function Librarian({ x, y, facing, action, moveSeconds, z, sheet = LIBRARIAN_SHEET }) {
  const anim = sheet.animations[action] ?? sheet.animations.read;
  const flip = facing === "left" && !anim.noFlip;
  const lastFrame = -(anim.frames - 1) * sheet.frameWidth;

  return (
    <div
      className="lib-librarian"
      style={{
        left: x,
        top: y,
        zIndex: z,
        width: sheet.frameWidth,
        height: sheet.frameHeight,
        transition: `left ${moveSeconds}s linear, top ${moveSeconds}s linear`,
      }}
    >
      <div
        key={action}
        className="lib-sprite"
        style={{
          backgroundImage: `url(${sheet.src})`,
          backgroundSize: `${sheet.columns * sheet.frameWidth}px ${sheet.rowCount * sheet.frameHeight}px`,
          backgroundPositionY: `${-anim.row * sheet.frameHeight}px`,
          transform: flip ? "scaleX(-1)" : "none",
          "--strip": `${lastFrame}px`,
          animationDuration: `${anim.frames / anim.fps}s`,
          animationTimingFunction: `steps(${anim.frames}, jump-none)`,
          animationIterationCount: anim.loop ? "infinite" : 1,
          animationFillMode: "forwards",
        }}
      />
    </div>
  );
}
