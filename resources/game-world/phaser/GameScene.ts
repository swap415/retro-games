import Phaser from "phaser";
import { mapRoomToLayout, type TileType } from "./tile-mapper";

const TILE = 16;
const MAP = 10;

const TILE_COLORS: Record<TileType, number> = {
  grass:  0x306230,
  forest: 0x1a4a1a,
  house:  0x8b6914,
  cave:   0x3a3a3a,
  water:  0x2060a0,
  path:   0xc8b060,
  indoor: 0x705030,
  dark:   0x101010,
};

// Seeded pseudo-random for deterministic tile decoration
function tileSeed(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263 + 1274126177) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return (h >>> 0) / 4294967296;
}

export class GameScene extends Phaser.Scene {
  private waterTimer?: Phaser.Time.TimerEvent;
  private ambientTimer?: Phaser.Time.TimerEvent;

  constructor() {
    super({ key: "GameScene" });
  }

  create(data: {
    locationName: string;
    observation: string;
    objects: { name: string }[];
    validActions: string[];
  }) {
    this.children.removeAll(true);
    this.tweens.killAll();
    if (this.waterTimer) this.waterTimer.destroy();
    if (this.ambientTimer) this.ambientTimer.destroy();

    const layout = mapRoomToLayout(
      data.locationName,
      data.observation,
      data.objects,
      data.validActions
    );

    this.cameras.main.setBackgroundColor(0x0f380f);
    const base = TILE_COLORS[layout.tileType];

    // --- Fade-in transition ---
    this.cameras.main.setAlpha(0);
    this.tweens.add({
      targets: this.cameras.main,
      alpha: { from: 0, to: 1 },
      duration: 350,
      ease: "Sine.easeOut",
    });

    // --- Tile grid with texture ---
    const gfx = this.add.graphics();
    this.drawTiles(gfx, layout.tileType, base);

    // --- Water animation ---
    if (layout.tileType === "water") {
      let frame = 0;
      this.waterTimer = this.time.addEvent({
        delay: 500,
        loop: true,
        callback: () => {
          frame++;
          gfx.clear();
          this.drawTiles(gfx, "water", base, frame);
        },
      });
    }

    // --- Exit indicators (pulsing) ---
    this.drawExits(layout.exits);

    // --- Objects (staggered pop-in) ---
    layout.objectPositions.forEach((obj, i) => {
      this.drawObject(obj.name, obj.x, obj.y, i);
    });

    // --- Player (idle bob) ---
    this.drawPlayer(5, 5);

    // --- Ambient particles ---
    this.startAmbient(layout.tileType);
  }

  // ─── Tile rendering ──────────────────────────────────────────

  private drawTiles(gfx: Phaser.GameObjects.Graphics, type: TileType, base: number, frame = 0) {
    for (let y = 0; y < MAP; y++) {
      for (let x = 0; x < MAP; x++) {
        const px = x * TILE;
        const py = y * TILE;
        const r = tileSeed(x, y);

        switch (type) {
          case "grass": {
            const shade = (x + y) % 2 === 0 ? base : base + 0x081008;
            gfx.fillStyle(shade); gfx.fillRect(px, py, TILE, TILE);
            if (r < 0.2) { gfx.fillStyle(0x1a4a1a); gfx.fillRect(px + 4 + (r * 8 | 0), py + 6 + (r * 6 | 0), 2, 3); }
            break;
          }
          case "forest": {
            const shade = (x + y) % 2 === 0 ? 0x1a4a1a : 0x224e22;
            gfx.fillStyle(shade); gfx.fillRect(px, py, TILE, TILE);
            if (r < 0.35) {
              // tree: trunk + canopy
              gfx.fillStyle(0x5a3a1a); gfx.fillRect(px + 7, py + 10, 2, 5);
              gfx.fillStyle(0x0f380f); gfx.fillRect(px + 4, py + 3, 8, 8);
              gfx.fillStyle(0x143e14); gfx.fillRect(px + 5, py + 4, 6, 6);
            }
            break;
          }
          case "indoor": case "house": {
            const shade = type === "indoor" ? 0x705030 : 0x8b6914;
            gfx.fillStyle(shade); gfx.fillRect(px, py, TILE, TILE);
            // wood grain lines
            gfx.fillStyle(shade - 0x101008);
            for (let ly = 3; ly < TILE; ly += 5) gfx.fillRect(px, py + ly, TILE, 1);
            break;
          }
          case "cave": case "dark": {
            gfx.fillStyle(type === "dark" ? 0x080808 : 0x2a2a2a); gfx.fillRect(px, py, TILE, TILE);
            if (r < 0.25) { gfx.fillStyle(0x4a4a4a); gfx.fillRect(px + (r * 10 | 0), py + (r * 12 | 0), 2, 2); }
            if (r > 0.8) { gfx.fillStyle(0x3a3a3a); gfx.fillRect(px + 2, py + 8, 3, 2); }
            break;
          }
          case "water": {
            const waveShift = ((frame + x + y) % 3);
            const shade = waveShift === 0 ? 0x2060a0 : waveShift === 1 ? 0x2870b0 : 0x185090;
            gfx.fillStyle(shade); gfx.fillRect(px, py, TILE, TILE);
            // ripple highlight
            const rippleX = ((frame * 3 + x * 7 + y * 5) % 12);
            gfx.fillStyle(0x50a0e0); gfx.fillRect(px + rippleX, py + 4 + (frame % 3) * 3, 3, 1);
            break;
          }
          case "path": {
            gfx.fillStyle((x + y) % 2 === 0 ? 0xc8b060 : 0xb8a050); gfx.fillRect(px, py, TILE, TILE);
            if (r < 0.15) { gfx.fillStyle(0xa09040); gfx.fillRect(px + 5, py + 5, 2, 2); }
            break;
          }
        }
      }
    }
  }

  // ─── Exit arrows (pulsing) ───────────────────────────────────

  private drawExits(exits: Record<string, boolean>) {
    const positions: Record<string, [number, number][]> = {
      north: [[4, 0], [5, 0]],
      south: [[4, 9], [5, 9]],
      east:  [[9, 4], [9, 5]],
      west:  [[0, 4], [0, 5]],
    };

    for (const [dir, open] of Object.entries(exits)) {
      if (!open || !positions[dir]) continue;
      for (const [gx, gy] of positions[dir]) {
        const cx = gx * TILE + TILE / 2;
        const cy = gy * TILE + TILE / 2;
        const arrowGfx = this.add.graphics();

        arrowGfx.fillStyle(0xc8b060, 0.7);
        arrowGfx.fillRect(cx - TILE / 2, cy - TILE / 2, TILE, TILE);
        arrowGfx.fillStyle(0x0f380f);
        const s = 4;
        switch (dir) {
          case "north": arrowGfx.fillTriangle(cx, cy - s, cx - s, cy + s, cx + s, cy + s); break;
          case "south": arrowGfx.fillTriangle(cx, cy + s, cx - s, cy - s, cx + s, cy - s); break;
          case "east":  arrowGfx.fillTriangle(cx + s, cy, cx - s, cy - s, cx - s, cy + s); break;
          case "west":  arrowGfx.fillTriangle(cx - s, cy, cx + s, cy - s, cx + s, cy + s); break;
        }

        // Gentle pulse
        this.tweens.add({
          targets: arrowGfx,
          alpha: { from: 0.6, to: 1 },
          duration: 800,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }
    }
  }

  // ─── Object sprites (staggered pop-in + idle hover) ─────────

  private drawObject(name: string, gx: number, gy: number, index: number) {
    const cx = gx * TILE + TILE / 2;
    const cy = gy * TILE + TILE / 2;
    const g = this.add.graphics();
    const lower = name.toLowerCase();

    if (lower.includes("mail") || lower.includes("box")) {
      g.fillStyle(0x705030); g.fillRect(cx - 3, cy - 2, 6, 7);
      g.fillStyle(0xd44040); g.fillRect(cx + 3, cy - 4, 2, 5);
      g.fillStyle(0xd44040); g.fillRect(cx + 3, cy - 4, 4, 2);
    } else if (lower.includes("door") || lower.includes("gate")) {
      g.fillStyle(0x8b6914); g.fillRect(cx - 4, cy - 6, 8, 12);
      g.fillStyle(0xd4af37); g.fillCircle(cx + 2, cy, 1.5);
    } else if (lower.includes("sword") || lower.includes("knife") || lower.includes("blade")) {
      g.lineStyle(2, 0xc0c0c0);
      g.lineBetween(cx - 5, cy + 5, cx + 5, cy - 5);
      g.lineStyle(2, 0x8b6914);
      g.lineBetween(cx - 2, cy - 2, cx + 2, cy + 2);
    } else if (lower.includes("lamp") || lower.includes("lantern") || lower.includes("light")) {
      g.fillStyle(0x705030); g.fillRect(cx - 1, cy, 2, 6);
      g.fillStyle(0xe8c840); g.fillCircle(cx, cy - 1, 4);
      g.fillStyle(0xfff0a0); g.fillCircle(cx, cy - 1, 2);
    } else if (lower.includes("key")) {
      g.fillStyle(0xd4af37); g.fillCircle(cx - 2, cy - 2, 3);
      g.fillStyle(0x0f380f); g.fillCircle(cx - 2, cy - 2, 1.5);
      g.fillStyle(0xd4af37); g.fillRect(cx, cy - 1, 6, 2);
      g.fillStyle(0xd4af37); g.fillRect(cx + 4, cy + 1, 2, 2);
    } else if (lower.includes("bottle") || lower.includes("potion") || lower.includes("water")) {
      g.fillStyle(0x4080d0); g.fillRect(cx - 2, cy - 2, 4, 6);
      g.fillStyle(0x705030); g.fillRect(cx - 1, cy - 4, 2, 3);
    } else {
      g.fillStyle(0x8b6914); g.fillRect(cx - 5, cy - 3, 10, 7);
      g.fillStyle(0xd4af37); g.fillRect(cx - 1, cy - 1, 2, 2);
      g.lineStyle(1, 0x5a3a0a); g.lineBetween(cx - 5, cy, cx + 5, cy);
    }

    const label = this.add.text(cx, gy * TILE + TILE + 2, name, {
      fontSize: "6px", color: "#88c070", fontFamily: "monospace",
    }).setOrigin(0.5, 0);

    // Staggered pop-in: scale from 0
    g.setScale(0);
    label.setScale(0);
    const delay = 200 + index * 120;
    this.tweens.add({
      targets: [g, label],
      scaleX: { from: 0, to: 1 },
      scaleY: { from: 0, to: 1 },
      duration: 250,
      delay,
      ease: "Back.easeOut",
    });

    // Idle hover: gentle float
    this.tweens.add({
      targets: g,
      y: { from: g.y, to: g.y - 1 },
      duration: 1200 + index * 200,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
      delay: delay + 250,
    });
  }

  // ─── Player sprite (drop-in + idle bob) ──────────────────────

  private drawPlayer(gx: number, gy: number) {
    const cx = gx * TILE + TILE / 2;
    const cy = gy * TILE + TILE / 2;
    const g = this.add.graphics();

    // head
    g.fillStyle(0xa8e080); g.fillCircle(cx, cy - 4, 3);
    // body
    g.fillStyle(0x88c070); g.fillRect(cx - 3, cy - 1, 6, 6);
    // legs
    g.fillStyle(0x306230); g.fillRect(cx - 3, cy + 5, 2, 3);
    g.fillStyle(0x306230); g.fillRect(cx + 1, cy + 5, 2, 3);
    // eyes
    g.fillStyle(0x0f380f); g.fillRect(cx - 2, cy - 5, 1, 1);
    g.fillStyle(0x0f380f); g.fillRect(cx + 1, cy - 5, 1, 1);

    const label = this.add.text(cx, gy * TILE + TILE + 2, "you", {
      fontSize: "6px", color: "#88c070", fontFamily: "monospace",
    }).setOrigin(0.5, 0);

    // Drop-in from above
    g.setPosition(g.x, g.y - 12);
    g.setAlpha(0);
    label.setAlpha(0);
    this.tweens.add({
      targets: g,
      y: { from: g.y, to: g.y + 12 },
      alpha: { from: 0, to: 1 },
      duration: 300,
      delay: 100,
      ease: "Bounce.easeOut",
    });
    this.tweens.add({
      targets: label,
      alpha: { from: 0, to: 1 },
      duration: 200,
      delay: 350,
    });

    // Idle breathing bob
    this.tweens.add({
      targets: g,
      y: "+=0.8",
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
      delay: 500,
    });
  }

  // ─── Ambient particles ──────────────────────────────────────

  private startAmbient(tileType: TileType) {
    const configs: Partial<Record<TileType, { color: number; count: number; speed: number; dx: number }>> = {
      forest: { color: 0x88c070, count: 3, speed: 2500, dx: 12 },   // falling leaves
      cave:   { color: 0x6a6a7a, count: 2, speed: 4000, dx: 4 },    // dust motes
      dark:   { color: 0x3a3a4a, count: 2, speed: 5000, dx: 3 },    // darkness specks
      water:  { color: 0x90c8f0, count: 2, speed: 1500, dx: 2 },    // spray
    };

    const cfg = configs[tileType];
    if (!cfg) return;

    this.ambientTimer = this.time.addEvent({
      delay: 800,
      loop: true,
      callback: () => {
        for (let i = 0; i < cfg.count; i++) {
          const x = Phaser.Math.Between(4, 156);
          const startY = Phaser.Math.Between(0, 20);
          const p = this.add.rectangle(x, startY, 2, 2, cfg.color, 0.6);
          this.tweens.add({
            targets: p,
            y: startY + Phaser.Math.Between(60, 140),
            x: x + Phaser.Math.Between(-cfg.dx, cfg.dx),
            alpha: 0,
            duration: cfg.speed + Phaser.Math.Between(-500, 500),
            ease: "Sine.easeIn",
            onComplete: () => p.destroy(),
          });
        }
      },
    });
  }
}
