import express from "express";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import request from "supertest";
import { Boku } from "../core/src/index.js";

// Helper to mount routes without starting the full server
const createAppWithRoutes = async () => {
  const app = express();
  const server = http.createServer(app);
  const io = new SocketIOServer(server);

  // Import and mount web routes
  const webRoutes = (await import("../routes/web.js")).default;
  webRoutes(app, io);

  const rooms = new Map();
  const prefixRoom = (room: string | undefined): string | undefined => {
    if (!room) return undefined;
    return `room_${room}`;
  };

  // Import and mount API routes
  const apiRoutes = (await import("../routes/api.js")).default;
  apiRoutes(app, io, prefixRoom, rooms);

  return { app, server, io, rooms, prefixRoom };
};

// Test web routes
describe("Web Routes", () => {
  describe("GET /test", () => {
    it("should return 'test'", async () => {
      const { app } = await createAppWithRoutes();
      const response = await request(app).get("/test");
      expect(response.status).toBe(200);
      expect(response.body).toBe("test");
    });
  });

  describe("GET /", () => {
    it("should serve the main page", async () => {
      const { app } = await createAppWithRoutes();
      const response = await request(app).get("/");
      expect(response.status).toBe(200);
    });
  });
});

// Test API routes with room data
interface TestRoomData {
  game: Boku;
  players: Array<{ socket_id: string; player: 1 | 2 }>;
}

const createAppWithGame = async () => {
  const app = express();
  const server = http.createServer(app);
  const io = new SocketIOServer(server);

  const webRoutes = (await import("../routes/web.js")).default;
  webRoutes(app, io);

  const rooms = new Map<string, TestRoomData>();
  const prefixRoom = (room: string | undefined): string | undefined => {
    if (!room) return undefined;
    return `room_${room}`;
  };

  const apiRoutes = (await import("../routes/api.js")).default;
  apiRoutes(app, io, prefixRoom, rooms);

  return { app, server, io, rooms, prefixRoom };
};

describe("API Routes with Game", () => {
  describe("GET /game_status", () => {
    it("should return 404 when room not found", async () => {
      const { app } = await createAppWithGame();
      const response = await request(app).get("/game_status?room=nonexistent");
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("error", "Room not found");
    });

    it("should return game status when room exists", async () => {
      const { app, rooms } = await createAppWithGame();

      rooms.set("room_test", {
        game: new Boku(),
        players: [{ socket_id: "socket1", player: 1 }],
      });

      const response = await request(app).get("/game_status?room=test");
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("player");
      expect(response.body).toHaveProperty("board");
      expect(response.body).toHaveProperty("final");
      expect(response.body).toHaveProperty("available_moviments");
    });
  });

  describe("GET /is_my_turn", () => {
    it("should return false when room is null", async () => {
      const { app } = await createAppWithGame();
      const response = await request(app).get("/is_my_turn?room=nonexistent&player=1");
      expect(response.body).toBe(false);
    });

    it("should return true when it is player's turn", async () => {
      const { app, rooms } = await createAppWithGame();
      const game = new Boku();
      rooms.set("room_test", {
        game,
        players: [{ socket_id: "socket1", player: 1 }],
      });

      const response = await request(app).get("/is_my_turn?room=test&player=1");
      expect(response.body).toBe(true);
    });

    it("should return false when it is not player's turn", async () => {
      const { app, rooms } = await createAppWithGame();
      const game = new Boku();
      game.makeMove(1, 1, 1); // Player 1 moves, now it's player 2's turn
      rooms.set("room_test", {
        game,
        players: [
          { socket_id: "socket1", player: 1 },
          { socket_id: "socket2", player: 2 },
        ],
      });

      const response = await request(app).get("/is_my_turn?room=test&player=1");
      expect(response.body).toBe(false);
    });
  });

  describe("GET /player", () => {
    it("should return 404 when room not found", async () => {
      const { app } = await createAppWithGame();
      const response = await request(app).get("/player?room=nonexistent");
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("error", "Room not found");
    });

    it("should return current player number", async () => {
      const { app, rooms } = await createAppWithGame();
      rooms.set("room_test", {
        game: new Boku(),
        players: [{ socket_id: "socket1", player: 1 }],
      });

      const response = await request(app).get("/player?room=test");
      expect(response.body).toBe(1);
    });
  });

  describe("GET /board", () => {
    it("should return 404 when room not found", async () => {
      const { app } = await createAppWithGame();
      const response = await request(app).get("/board?room=nonexistent");
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("error", "Room not found");
    });

    it("should return game board", async () => {
      const { app, rooms } = await createAppWithGame();
      const game = new Boku();
      game.makeMove(1, 1, 1);
      rooms.set("room_test", {
        game,
        players: [{ socket_id: "socket1", player: 1 }],
      });

      const response = await request(app).get("/board?room=test");
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe("GET /num_movimentos", () => {
    it("should return 404 when room not found", async () => {
      const { app } = await createAppWithGame();
      const response = await request(app).get("/num_movimentos?room=nonexistent");
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("error", "Room not found");
    });

    it("should return movement count", async () => {
      const { app, rooms } = await createAppWithGame();
      const game = new Boku();
      game.makeMove(1, 1, 1);
      rooms.set("room_test", {
        game,
        players: [{ socket_id: "socket1", player: 1 }],
      });

      const response = await request(app).get("/num_movimentos?room=test");
      expect(response.body).toBe(1);
    });
  });

  describe("GET /last_move", () => {
    it("should return 404 when room not found", async () => {
      const { app } = await createAppWithGame();
      const response = await request(app).get("/last_move?room=nonexistent");
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("error", "Room not found");
    });

    it("should return last move position", async () => {
      const { app, rooms } = await createAppWithGame();
      const game = new Boku();
      game.makeMove(1, 3, 5);
      rooms.set("room_test", {
        game,
        players: [{ socket_id: "socket1", player: 1 }],
      });

      const response = await request(app).get("/last_move?room=test");
      expect(response.body).toEqual({ column: 3, line: 5 });
    });

    it("should return -1, -1 when no move made", async () => {
      const { app, rooms } = await createAppWithGame();
      rooms.set("room_test", {
        game: new Boku(),
        players: [{ socket_id: "socket1", player: 1 }],
      });

      const response = await request(app).get("/last_move?room=test");
      expect(response.body).toEqual({ column: -1, line: -1 });
    });
  });

  describe("GET /move", () => {
    it("should return 400 when missing parameters", async () => {
      const { app } = await createAppWithGame();
      const response = await request(app).get("/move?room=test");
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty("error", "Missing parameters");
    });

    it("should return 400 when room not found (because game is null)", async () => {
      const { app } = await createAppWithGame();
      // When room doesn't exist, getGame returns null, and the move endpoint returns 400
      const response = await request(app).get("/move?room=nonexistent&coluna=1&linha=1&player=1");
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty("error", "Missing parameters");
    });

    it("should execute valid move", async () => {
      const { app, rooms } = await createAppWithGame();
      rooms.set("room_test", {
        game: new Boku(),
        players: [{ socket_id: "socket1", player: 1 }],
      });

      const response = await request(app).get("/move?room=test&coluna=1&linha=1&player=1");
      expect(response.body).toEqual([1, "ok"]);
    });

    it("should reject move by wrong player", async () => {
      const { app, rooms } = await createAppWithGame();
      const game = new Boku();
      rooms.set("room_test", {
        game,
        players: [{ socket_id: "socket1", player: 1 }],
      });

      // It's player 1's turn, but we try player 2
      const response = await request(app).get("/move?room=test&coluna=1&linha=1&player=2");
      expect(response.body).toEqual([-2, "Not your turn"]);
    });
  });

  describe("GET /restart", () => {
    it("should return 404 when room not found", async () => {
      const { app } = await createAppWithGame();
      const response = await request(app).get("/restart?room=nonexistent");
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("error", "Room not found");
    });

    it("should restart game", async () => {
      const { app, rooms } = await createAppWithGame();
      const game = new Boku();
      game.makeMove(1, 1, 1);
      rooms.set("room_test", {
        game,
        players: [{ socket_id: "socket1", player: 1 }],
      });

      const response = await request(app).get("/restart?room=test");
      expect(response.body).toBe("reiniciado");

      // Verify game was reset
      expect(game.player).toBe(1);
      expect(game.movements).toBe(0);
    });
  });

  describe("GET /available_moviments", () => {
    it("should return 404 when room not found", async () => {
      const { app } = await createAppWithGame();
      const response = await request(app).get("/available_moviments?room=nonexistent");
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("error", "Room not found");
    });

    it("should return available moves for valid room", async () => {
      const { app, rooms } = await createAppWithGame();
      rooms.set("room_test", {
        game: new Boku(),
        players: [{ socket_id: "socket1", player: 1 }],
      });

      const response = await request(app).get("/available_moviments?room=test");
      expect(response.body).toHaveProperty("waitingRemoval");
      expect(response.body).toHaveProperty("positions");
      expect(Array.isArray(response.body.positions)).toBe(true);
    });
  });
});

// Test prefixRoom function directly
describe("prefixRoom function", () => {
  const prefixRoom = (room: string | undefined): string | undefined => {
    if (!room) return undefined;
    return `room_${room}`;
  };

  it("should return undefined for undefined input", () => {
    expect(prefixRoom(undefined)).toBeUndefined();
  });

  it("should add room_ prefix to valid room name", () => {
    expect(prefixRoom("test123")).toBe("room_test123");
  });

  it("should return undefined for empty string (falsy value)", () => {
    expect(prefixRoom("")).toBeUndefined();
  });
});