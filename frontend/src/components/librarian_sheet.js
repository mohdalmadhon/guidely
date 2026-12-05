import sheetImage from "../assets/librarian_spritesheet.png";

export const LIBRARIAN_SHEET = {
  src: sheetImage,
  frameWidth: 32,
  frameHeight: 48,
  columns: 6,
  rowCount: 7,
  animations: {
    read: { row: 0, frames: 6, fps: 5, loop: true },
    walk: { row: 1, frames: 6, fps: 10, loop: true },
    climb: { row: 2, frames: 4, fps: 6, loop: true, noFlip: true },
    reach: { row: 3, frames: 4, fps: 8, loop: false },
    hold: { row: 4, frames: 2, fps: 3, loop: true },
    readLadder: { row: 5, frames: 4, fps: 5, loop: true },
    found: { row: 6, frames: 3, fps: 6, loop: true },
  },
};
