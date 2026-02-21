import { McpUseProvider, useWidget, type WidgetMetadata } from "mcp-use/react";
import React, { useState } from "react";
import "../styles.css";
import type { GameCatalogProps } from "./types";
import { propSchema } from "./types";

export const widgetMetadata: WidgetMetadata = {
  description: "Retro catalog of available text adventure games",
  props: propSchema,
  exposeAsTool: false,
  metadata: {
    prefersBorder: false,
    invoking: "Loading catalog...",
    invoked: "Catalog loaded",
  },
};

// Injected once — all keyframe animations for the catalog
const Animations: React.FC = () => (
  <style>{`
    @keyframes cardIn {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes iconBob {
      0%, 100% { transform: translateY(0); }
      50%      { transform: translateY(-1.5px); }
    }
    @keyframes iconWiggle {
      0%, 100% { transform: rotate(0deg); }
      25%      { transform: rotate(-8deg); }
      75%      { transform: rotate(8deg); }
    }
    @keyframes blink {
      0%, 100% { opacity: 1; }
      50%      { opacity: 0; }
    }
    @keyframes scanline {
      0%   { transform: translateY(-100%); }
      100% { transform: translateY(100%); }
    }
    @keyframes pulseGlow {
      0%, 100% { box-shadow: 0 0 4px #30623040; }
      50%      { box-shadow: 0 0 8px #88c07060; }
    }
  `}</style>
);

// Pixel-art genre icons as tiny SVGs
const GENRE_ICONS: Record<string, { color: string; path: string }> = {
  adventure: { color: "#d4af37", path: "M4 1L7 5H1L4 1ZM3 5H5V8H3V5Z" },
  horror:    { color: "#ff6b6b", path: "M2 2C2 1 6 1 6 2L7 5L4 7L1 5L2 2Z" },
  mystery:   { color: "#a8e080", path: "M3 0A3 3 0 016 3L5 6H3L2 3A3 3 0 013 0Z" },
  scifi:     { color: "#70d0e0", path: "M4 0L6 3L8 2L6 5L4 8L2 5L0 2L2 3Z" },
  fantasy:   { color: "#c890ff", path: "M4 0L5 3L8 4L5 5L4 8L3 5L0 4L3 3Z" },
};

const HORROR_GAMES = new Set(["horror", "lurking", "theatre", "moonmist", "suspect", "deadline", "witness"]);
const SCIFI_GAMES = new Set(["planetfall", "stationfall", "hitchhike", "hhgg", "suspended", "starcross"]);
const MYSTERY_GAMES = new Set(["sherlock", "detective", "moonmist", "suspect", "deadline", "witness", "ballyhoo"]);
const FANTASY_GAMES = new Set(["enchanter", "sorcerer", "spellbrkr", "wishbringer", "beyondzo", "spirit"]);

function genreFor(game: string): string {
  const g = game.toLowerCase();
  if (HORROR_GAMES.has(g)) return "horror";
  if (SCIFI_GAMES.has(g)) return "scifi";
  if (MYSTERY_GAMES.has(g)) return "mystery";
  if (FANTASY_GAMES.has(g)) return "fantasy";
  return "adventure";
}

const GenreIcon: React.FC<{ genre: string; hovered: boolean }> = ({ genre, hovered }) => {
  const icon = GENRE_ICONS[genre] ?? GENRE_ICONS.adventure;
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 8 8"
      style={{
        imageRendering: "pixelated",
        animation: hovered
          ? "iconWiggle 0.3s ease-in-out"
          : "iconBob 2.5s ease-in-out infinite",
        flexShrink: 0,
      }}
    >
      <path d={icon.path} fill={icon.color} />
    </svg>
  );
};

const GameCard: React.FC<{ name: string; index: number }> = ({ name, index }) => {
  const [hovered, setHovered] = useState(false);
  const genre = genreFor(name);
  return (
    <div
      style={{
        ...styles.card,
        borderColor: hovered ? "#88c070" : "#306230",
        boxShadow: hovered ? "0 0 8px #88c07050" : "none",
        transform: hovered ? "translateY(-1px)" : "none",
        animation: `cardIn 0.25s ease-out ${index * 30}ms both`,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <GenreIcon genre={genre} hovered={hovered} />
      <span style={{
        ...styles.cardName,
        color: hovered ? "#88c070" : "#c8c8d8",
      }}>{name}</span>
    </div>
  );
};

const GameCatalog: React.FC = () => {
  const { props, isPending } = useWidget<GameCatalogProps>();
  const { games = [] } = isPending ? {} as Partial<GameCatalogProps> : props;

  if (isPending) {
    return (
      <McpUseProvider>
        <Animations />
        <div style={styles.shell}>
          <div style={styles.header}>
            <span style={styles.textGreen}>Loading...</span>
          </div>
          <div style={styles.body}>
            <div style={{ ...styles.textGreen, opacity: 0.5 }}>
              Scanning library...
            </div>
          </div>
        </div>
      </McpUseProvider>
    );
  }

  return (
    <McpUseProvider>
      <Animations />
      <div style={styles.shell}>
        {/* CRT scanline overlay */}
        <div style={styles.scanlineOverlay} />

        {/* Header */}
        <div style={styles.header}>
          <span style={styles.textGreen}>Game Catalog</span>
          <span style={styles.headerRight}>
            <span style={styles.textSecondary}>{games.length} games</span>
            <span style={styles.headerDot} />
          </span>
        </div>

        {/* Game grid */}
        <div style={styles.body}>
          <div style={styles.rpgBox}>
            <div style={styles.rpgBoxInner}>
              <div style={styles.grid}>
                {games.map((name, i) => (
                  <GameCard key={name} name={name} index={i} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={styles.footer}>
          <span style={styles.textSecondary}>
            Ask Claude to start any game
          </span>
          <span style={styles.cursor}>_</span>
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
    position: "relative" as const,
  },
  scanlineOverlay: {
    position: "absolute" as const,
    inset: 0,
    pointerEvents: "none" as const,
    zIndex: 10,
    background:
      "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.06) 2px, rgba(0,0,0,0.06) 4px)",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "8px 12px",
    background: "#1a1a2e",
    borderBottom: "1px solid #306230",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  headerDot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "#88c070",
    animation: "pulseGlow 2s ease-in-out infinite",
  },
  body: {
    padding: 12,
    maxHeight: 400,
    overflowY: "auto" as const,
  },
  rpgBox: {
    border: "2px solid #306230",
    borderRadius: 4,
    padding: 2,
    background: "#0f0f23",
  },
  rpgBoxInner: {
    border: "1px solid #1a4a1a",
    borderRadius: 2,
    padding: 8,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
    gap: 6,
  },
  card: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    padding: "5px 8px",
    border: "1px solid #306230",
    borderRadius: 3,
    background: "#1a1a2e",
    cursor: "default",
    transition: "border-color 0.15s, box-shadow 0.15s, transform 0.15s",
  },
  cardName: {
    fontSize: 11,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap" as const,
    transition: "color 0.15s",
  },
  textGreen: {
    color: "#88c070",
    fontWeight: 600,
  },
  textSecondary: {
    color: "#a0a0b0",
    fontSize: 11,
  },
  footer: {
    padding: "8px 12px",
    background: "#1a1a2e",
    borderTop: "1px solid #306230",
    textAlign: "center" as const,
  },
  cursor: {
    color: "#88c070",
    fontWeight: 700,
    marginLeft: 4,
    animation: "blink 1s step-end infinite",
  },
} as const;

export default GameCatalog;
