import { useLayoutEffect, useRef } from "react";
import layout from "../assets/library/body-assets/layout.json";
import { Librarian } from "./librarian";
import { LIBRARIAN_SHEET } from "./librarian_sheet";
import "../styles/library.css";

const images = import.meta.glob("../assets/library/body-assets/1x/*.png", {
  eager: true,
  import: "default",
});

function src(name) {
  return images[`../assets/library/body-assets/1x/${name}`];
}

const SCENE_WIDTH = layout.scene.width;
const SCENE_HEIGHT = layout.scene.height;
const FLOOR_TOP = SCENE_HEIGHT - 24;
const LIB_W = LIBRARIAN_SHEET.frameWidth;
const LIB_H = LIBRARIAN_SHEET.frameHeight;
const SPOT_X = 180 - Math.round(LIB_W / 2);
const SITTING = Boolean(LIBRARIAN_SHEET.animations.sitSad);
const SLUMP = 10;

const KEEP = new Set([
  "room-base.png",
  "carpet.png",
  "balcony-left.png",
  "balcony-right.png",
  "pot.png",
  "stairs.png",
  "chest.png",
  "ladder.png",
]);

const CENTER_LANTERN = layout.layers.find((l) => l.image === "lantern.png" && l.x > 150 && l.x < 210);
const SIDE_LANTERNS = layout.layers.filter((l) => l.image === "lantern.png" && l !== CENTER_LANTERN);

const FLOOR_CLUTTER = [
  { name: "open-book.png", x: 169, y: 180, z: 11 },
  { name: "book-stack.png", x: 142, y: 174, z: 11 },
  { name: "book-stack.png", x: 144, y: 166, z: 11 },
  { name: "book-stack.png", x: 200, y: 175, z: 11 },
  { name: "book-3.png", x: 128, y: 177, z: 11, turn: true },
  { name: "book-6.png", x: 222, y: 177, z: 11, turn: true },
  { name: "book-1.png", x: 232, y: 179, z: 11, turn: true },
  { name: "book-5.png", x: 116, y: 178, z: 11, turn: true },
];

function isTaken(slot) {
  return (slot.col * 3 + slot.row * 5) % 4 !== 0;
}

function Part({ name, x, y, z, turn = false }) {
  return (
    <img
      className="lib-part"
      src={src(name)}
      alt=""
      style={{ left: x, top: y, zIndex: z, transform: turn ? "rotate(90deg)" : undefined }}
      draggable="false"
    />
  );
}

export function LostLibraryScene({ children = null }) {
  const stageRef = useRef(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const fit = () => {
      const top = stage.getBoundingClientRect().top + window.scrollY;
      const frame = stage.querySelector(".lib-frame");
      const border = frame ? frame.offsetHeight - frame.clientHeight : 0;
      const availableHeight = Math.max(window.innerHeight - top - border, SCENE_HEIGHT);
      const scale = Math.min(stage.clientWidth / SCENE_WIDTH, availableHeight / SCENE_HEIGHT);
      stage.style.setProperty("--s", scale);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <div className="lib-stage lost-stage" ref={stageRef}>
      <div className="lib-frame">
        <div
          className="lib-scene"
          role="img"
          aria-label="A dark library with half-empty shelves. The librarian sits alone on the floor among dropped books, under the only lantern still lit."
        >
          {layout.shelves.slots.map((slot) => (
            <Part
              key={`${slot.col}-${slot.row}`}
              name={`shelf-${slot.shelf}${isTaken(slot) ? "-taken" : ""}.png`}
              x={slot.x}
              y={slot.y}
              z={layout.shelves.z}
            />
          ))}

          {layout.layers.map((layer, i) =>
            KEEP.has(layer.image) ? (
              <Part key={`${layer.image}-${i}`} name={layer.image} x={layer.x} y={layer.y} z={layer.z} />
            ) : null,
          )}

          {SIDE_LANTERNS.map((l) => (
            <Part key={`side-${l.x}`} name="lantern.png" x={l.x} y={l.y} z={11} />
          ))}

          {SITTING ? (
            <Librarian x={SPOT_X} y={FLOOR_TOP - LIB_H} facing="right" action="sitSad" moveSeconds={0} z={10} />
          ) : (
            <div
              className="lost-slump"
              style={{ left: SPOT_X, top: FLOOR_TOP - LIB_H + SLUMP, width: LIB_W, height: LIB_H - SLUMP }}
            >
              <Librarian x={0} y={0} facing="right" action="read" moveSeconds={0} z={1} />
            </div>
          )}

          {FLOOR_CLUTTER.map((part, i) => (
            <Part key={`clutter-${i}`} {...part} />
          ))}

          <div className="lost-darkness" aria-hidden="true" />
          <div className="lost-beam" aria-hidden="true" />
          <div className="lost-glow" aria-hidden="true" />
          <Part name="lantern.png" x={CENTER_LANTERN.x} y={CENTER_LANTERN.y} z={14} />
          <div className="lib-edges" aria-hidden="true" />
        </div>
      </div>

      <div className="lib-panels">{children}</div>
    </div>
  );
}
