import { MCPServer, text, widget } from "mcp-use/server";
import { z } from "zod";

const server = new MCPServer({
  name: "game-motion",
  title: "Game Motion",
  version: "1.0.0",
  description: "Classic text adventures as pixel RPG worlds",
  baseUrl: process.env.MCP_URL || "http://localhost:3000",
  favicon: "favicon.ico",
  icons: [{ src: "icon.svg", mimeType: "image/svg+xml", sizes: ["512x512"] }],
});

server.tool(
  {
    name: "start-game",
    description: "Start a new interactive fiction game and display the world",
    schema: z.object({
      game: z.string().optional().describe("Game to play (default: zork1)"),
    }),
    widget: {
      name: "game-world",
      invoking: "Loading world...",
      invoked: "World loaded",
    },
  },
  async ({ game }) => {
    return widget({
      props: {
        observation: "You are standing in an open field west of a white house, with a boarded front door. There is a small mailbox here.",
        location: "West of House",
        objects: ["mailbox", "door"],
        exits: ["north", "south", "west"],
        score: 0,
        moves: 0,
      },
      output: text("Game started: Zork I. You are west of a white house."),
    });
  }
);

server.listen().then(() => {
  console.log("Game Motion server running");
});
