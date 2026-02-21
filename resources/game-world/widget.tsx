import { McpUseProvider, useWidget, type WidgetMetadata } from "mcp-use/react";
import React from "react";
import "../styles.css";
import type { GameWorldProps } from "./types";
import { propSchema } from "./types";

export const widgetMetadata: WidgetMetadata = {
  description: "GameBoy-style text display for interactive fiction game state",
  props: propSchema,
  exposeAsTool: false,
  metadata: {
    prefersBorder: false,
    invoking: "Loading game world...",
    invoked: "Game world loaded",
  },
};

const GameWorld: React.FC = () => {
  const { props, isPending } = useWidget<GameWorldProps>();

  if (isPending) {
    return (
      <McpUseProvider>
        <div style={styles.shell}>
          <div style={styles.header}>
            <span style={styles.textGreen}>Loading...</span>
          </div>
          <div style={styles.screen}>
            <div style={{ ...styles.textGreen, opacity: 0.5 }}>
              Booting up...
            </div>
          </div>
        </div>
      </McpUseProvider>
    );
  }

  const {
    observation,
    location,
    objects,
    inventory,
    validActions,
    score,
    moves,
    maxScore,
    done,
  } = props;

  const roomObjects = objects.filter(
    (o) => location && o.parent === location.num
  );

  const exits = validActions.filter((a) =>
    ["north", "south", "east", "west", "up", "down"].includes(a.toLowerCase())
  );

  return (
    <McpUseProvider>
      <div style={styles.shell}>
        {/* Header */}
        <div style={styles.header}>
          <span style={styles.textGreen}>
            {location?.name ?? "Unknown"}
          </span>
          <span style={styles.textSecondary}>
            Score: {score}{maxScore != null ? `/${maxScore}` : ""} | Moves: {moves}
          </span>
        </div>

        {/* Green screen placeholder for future Phaser canvas */}
        <div style={styles.screen}>
          <span style={styles.screenText}>[ Pixel world renders here ]</span>
        </div>

        {/* Observation */}
        <div style={styles.section}>
          <div style={styles.textBody}>{observation}</div>
        </div>

        {/* Objects in room */}
        {roomObjects.length > 0 && (
          <div style={styles.section}>
            <div style={styles.label}>Objects:</div>
            <div style={styles.textBody}>
              {roomObjects.map((o) => o.name).join(", ")}
            </div>
          </div>
        )}

        {/* Exits */}
        {exits.length > 0 && (
          <div style={styles.section}>
            <div style={styles.label}>Exits:</div>
            <div style={styles.textBody}>{exits.join(", ")}</div>
          </div>
        )}

        {/* Inventory */}
        {inventory.length > 0 && (
          <div style={styles.section}>
            <div style={styles.label}>Inventory:</div>
            <div style={styles.textBody}>
              {inventory.map((i) => i.name).join(", ")}
            </div>
          </div>
        )}

        {/* Game over */}
        {done && (
          <div style={{ ...styles.section, textAlign: "center" as const }}>
            <span style={styles.gameOver}>GAME OVER</span>
          </div>
        )}

        {/* Footer */}
        <div style={styles.footer}>
          <span style={styles.textSecondary}>
            Type commands in chat to play
          </span>
        </div>
      </div>
    </McpUseProvider>
  );
};

const styles = {
  shell: {
    maxWidth: 480,
    margin: "0 auto",
    background: "#0f0f23",
    fontFamily: "monospace",
    fontSize: 12,
    borderRadius: 8,
    overflow: "hidden",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "8px 12px",
    background: "#1a1a2e",
    borderBottom: "1px solid #306230",
  },
  screen: {
    margin: 12,
    padding: 24,
    background: "#306230",
    border: "2px solid #0f380f",
    borderRadius: 4,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 80,
  },
  screenText: {
    color: "#88c070",
    fontFamily: "monospace",
    fontSize: 14,
    opacity: 0.7,
  },
  section: {
    padding: "4px 12px",
  },
  label: {
    color: "#88c070",
    fontSize: 11,
    fontWeight: 600,
    marginBottom: 2,
  },
  textGreen: {
    color: "#88c070",
    fontWeight: 600,
  },
  textSecondary: {
    color: "#a0a0b0",
    fontSize: 11,
  },
  textBody: {
    color: "#c8c8d8",
    lineHeight: 1.5,
  },
  gameOver: {
    color: "#ff6b6b",
    fontSize: 16,
    fontWeight: 700,
    letterSpacing: 2,
  },
  footer: {
    padding: "8px 12px",
    background: "#1a1a2e",
    borderTop: "1px solid #306230",
    textAlign: "center" as const,
    marginTop: 8,
  },
} as const;

export default GameWorld;
