import Phaser from "phaser";
import { mapRoomToLayout, type TileType } from "./tile-mapper";

const TILE_SIZE = 16;
const MAP_SIZE = 10;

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

export class GameScene extends Phaser.Scene {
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

    const layout = mapRoomToLayout(
      data.locationName,
      data.observation,
      data.objects,
      data.validActions
    );

    this.cameras.main.setBackgroundColor(0x0f380f);
    const baseColor = TILE_COLORS[layout.tileType];

    // Tile grid
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const variation = (x + y) % 2 === 0 ? 0x080808 : 0;
        this.add.rectangle(
          x * TILE_SIZE + TILE_SIZE / 2,
          y * TILE_SIZE + TILE_SIZE / 2,
          TILE_SIZE - 1,
          TILE_SIZE - 1,
          baseColor + variation
        );
      }
    }

    // Exit paths
    const exitPositions: Record<string, { x: number; y: number }[]> = {
      north: [{ x: 4, y: 0 }, { x: 5, y: 0 }],
      south: [{ x: 4, y: 9 }, { x: 5, y: 9 }],
      east:  [{ x: 9, y: 4 }, { x: 9, y: 5 }],
      west:  [{ x: 0, y: 4 }, { x: 0, y: 5 }],
    };

    for (const [dir, open] of Object.entries(layout.exits)) {
      if (open && exitPositions[dir]) {
        for (const pos of exitPositions[dir]) {
          this.add.rectangle(
            pos.x * TILE_SIZE + TILE_SIZE / 2,
            pos.y * TILE_SIZE + TILE_SIZE / 2,
            TILE_SIZE - 1,
            TILE_SIZE - 1,
            0xc8b060
          ).setAlpha(0.8);
        }
      }
    }

    // Objects
    for (const obj of layout.objectPositions) {
      this.add.rectangle(
        obj.x * TILE_SIZE + TILE_SIZE / 2,
        obj.y * TILE_SIZE + TILE_SIZE / 2,
        TILE_SIZE - 2,
        TILE_SIZE - 2,
        0xd4af37
      );
      this.add.text(
        obj.x * TILE_SIZE + TILE_SIZE / 2,
        obj.y * TILE_SIZE + TILE_SIZE + 2,
        obj.name,
        { fontSize: "6px", color: "#88c070", fontFamily: "monospace" }
      ).setOrigin(0.5, 0);
    }

    // Player in center
    this.add.rectangle(
      5 * TILE_SIZE + TILE_SIZE / 2,
      5 * TILE_SIZE + TILE_SIZE / 2,
      TILE_SIZE - 2,
      TILE_SIZE - 2,
      0x88c070
    );
    this.add.text(
      5 * TILE_SIZE + TILE_SIZE / 2,
      5 * TILE_SIZE + TILE_SIZE + 2,
      "you",
      { fontSize: "6px", color: "#88c070", fontFamily: "monospace" }
    ).setOrigin(0.5, 0);
  }
}
