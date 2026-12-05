import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
const LIGHT_LAYERS = new Set(["light-multiply.png", "light-glow.png"]);
const LIBRARIAN_Z = layout.layers.find((l) => l.image.startsWith("("))?.z ?? 9;

const LIB_W = LIBRARIAN_SHEET.frameWidth;
const FLOOR_Y = layout.scene.height - 24 - LIBRARIAN_SHEET.frameHeight;
const DESK_SPOT = { x: 180 - Math.round(LIB_W / 2), y: FLOOR_Y };
const LADDER = layout.layers.find((l) => l.image === "ladder.png");
const LADDER_X = LADDER.x + 12 - Math.round(LIB_W / 2);
const FOUND_SPOT = { x: 218, y: FLOOR_Y };
const WALK_SPEED = 34;
const CLIMB_SPEED = 26;

const REACHABLE = layout.shelves.slots.filter((s) => [1, 3].includes(s.col) && s.row >= 5 && s.row <= 7);

function slotKey(slot) {
  return `${slot.col}-${slot.row}`;
}

function shelfLevel(slot) {
  return Math.min(FLOOR_Y, Math.max(LADDER.y - 22, slot.y - 18));
}

function Part({ name, x, y, z }) {
  return (
    <img
      className="lib-part"
      src={src(name)}
      alt=""
      style={{ left: x, top: y, zIndex: z }}
      draggable="false"
    />
  );
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function LibraryScene({ state = "idle", citedDoc = null, listening = false, bubble = "", children = null }) {
  const stageRef = useRef(null);
  const posRef = useRef({ ...DESK_SPOT });
  const [lib, setLib] = useState({ ...DESK_SPOT, facing: "right", action: "read", moveSeconds: 0 });
  const [takenKey, setTakenKey] = useState(null);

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

  const attentive = state === "idle" && listening;

  useEffect(() => {
    let cancelled = false;
    const reduced = prefersReducedMotion();
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, reduced ? Math.min(ms, 50) : ms));

    const pose = (patch) => setLib((prev) => ({ ...prev, moveSeconds: 0, ...patch }));

    const moveTo = async (x, y, speed, action) => {
      const from = posRef.current;
      const dist = Math.hypot(x - from.x, y - from.y);
      if (dist < 0.5) return;
      const seconds = reduced ? 0 : dist / speed;
      setLib((prev) => ({
        ...prev,
        x,
        y,
        action,
        moveSeconds: seconds,
        facing: x < from.x ? "left" : x > from.x ? "right" : prev.facing,
      }));
      posRef.current = { x, y };
      await sleep(seconds * 1000);
    };

    const goToFloor = async () => {
      if (posRef.current.x === LADDER_X && posRef.current.y < FLOOR_Y) {
        await moveTo(LADDER_X, FLOOR_Y, CLIMB_SPEED, "climb");
      }
    };

    const runIdle = async () => {
      setTakenKey(null);
      await goToFloor();
      if (cancelled) return;
      await moveTo(DESK_SPOT.x, DESK_SPOT.y, WALK_SPEED, "walk");
      if (cancelled) return;
      pose({ facing: "right", action: attentive ? "hold" : "read" });
    };

    const runSearch = async () => {
      pose({ action: "hold" });
      await sleep(300);
      if (cancelled) return;
      if (posRef.current.x !== LADDER_X) {
        await moveTo(LADDER_X, FLOOR_Y, WALK_SPEED, "walk");
        if (cancelled) return;
      }
      let last = null;
      while (!cancelled) {
        const options = REACHABLE.filter((s) => s !== last);
        const slot = options[Math.floor(Math.random() * options.length)];
        last = slot;
        await moveTo(LADDER_X, shelfLevel(slot), CLIMB_SPEED, "climb");
        if (cancelled) return;
        pose({ action: "reach", facing: slot.col < 2 ? "left" : "right" });
        await sleep(500);
        if (cancelled) return;
        setTakenKey(slotKey(slot));
        pose({ action: "hold" });
        await sleep(600);
        if (cancelled) return;
        pose({ action: "readLadder" });
        await sleep(1800);
        if (cancelled) return;
        pose({ action: "hold" });
        await sleep(450);
        if (cancelled) return;
        setTakenKey(null);
        await sleep(250);
      }
    };

    const runFound = async () => {
      const cited = layout.shelves.slots.find((s) => s.doc && s.doc === citedDoc);
      setTakenKey(cited ? slotKey(cited) : null);
      pose({ action: "hold" });
      await sleep(300);
      if (cancelled) return;
      await goToFloor();
      if (cancelled) return;
      await moveTo(FOUND_SPOT.x, FOUND_SPOT.y, WALK_SPEED, "walk");
      if (cancelled) return;
      pose({ facing: "right", action: "found" });
      await sleep(1600);
      if (cancelled) return;
      pose({ action: "read" });
    };

    if (state === "searching") runSearch();
    else if (state === "found") runFound();
    else runIdle();

    return () => {
      cancelled = true;
    };
  }, [state, citedDoc, attentive]);

  return (
    <div className="lib-stage" ref={stageRef}>
      <div className="lib-frame">
      <div
        className="lib-scene"
        role="img"
        aria-label="A candlelit two-floor library with tall bookshelves, a balcony, a ladder and a desk, looked after by a librarian."
      >
        {layout.shelves.slots.map((slot) => (
          <Part
            key={slotKey(slot)}
            name={`shelf-${slot.shelf}${takenKey === slotKey(slot) ? "-taken" : ""}.png`}
            x={slot.x}
            y={slot.y}
            z={layout.shelves.z}
          />
        ))}

        {layout.layers.map((layer, i) => {
          if (LIGHT_LAYERS.has(layer.image)) return null;
          if (layer.image.startsWith("(")) return null;
          if (layer.image === "open-book.png" && state !== "searching") return null;
          return <Part key={`${layer.image}-${i}`} name={layer.image} x={layer.x} y={layer.y} z={layer.z} />;
        })}

        <Librarian {...lib} z={LIBRARIAN_Z} />

        <div className="lib-darkness" aria-hidden="true" />
        <div className="lib-glow" aria-hidden="true" />
        <div className="lib-edges" aria-hidden="true" />
      </div>

      <div className="lib-overlay">
        {bubble && (
          <p
            className={`lib-bubble ${lib.x > SCENE_WIDTH / 2 ? "lib-bubble-left" : ""}`}
            role="status"
            style={{
              left: `calc(var(--s) * ${lib.x > SCENE_WIDTH / 2 ? lib.x + 4 : lib.x + LIB_W - 4}px)`,
              top: `calc(var(--s) * ${lib.y + 2}px)`,
              transition: `left ${lib.moveSeconds}s linear, top ${lib.moveSeconds}s linear`,
            }}
          >
            {bubble}
          </p>
        )}
      </div>
      </div>

      <div className="lib-panels">{children}</div>
    </div>
  );
}
