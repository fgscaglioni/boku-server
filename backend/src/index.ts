import * as dotenv from "dotenv";
import express from "express";
import * as http from "http";
import * as path from "path";
import { fileURLToPath } from "url";
import { Server as SocketIOServer, Socket } from "socket.io";
import { Boku } from "./core/src/index.js";
import webRoutes from "./routes/web.js";
import apiRoutes from "./routes/api.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const port = (process.env as Record<string, string | undefined>)["SERVER_PORT"] ?? "3000";
const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server);

export interface RoomData {
  game: Boku;
  players: Array<{ socket_id: string; player: 1 | 2 }>;
}

const rooms = new Map<string, RoomData>();

const prefixRoom = (room: string | undefined): string | undefined => {
  if (!room) return undefined;
  return `room_${room}`;
};

webRoutes(app, io);
apiRoutes(app, io, prefixRoom, rooms);

app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

io.on("connection", (socket: Socket) => {
  console.log("user connected");
  const roomQuery = (socket.handshake.query as Record<string, string | undefined>)["room"];
  const room = prefixRoom(roomQuery || "default");

  const listRooms = () => {
    const roomNames = Array.from(rooms.keys())
      .filter((r) => r.startsWith("room_"))
      .map((r) => r.replace("room_", ""));
    io.emit("rooms", { rooms: roomNames });
  };

  listRooms();

  socket.on("create_room", (data: { room: string }) => {
    const roomName = prefixRoom(data.room);
    if (!roomName) return;

    if (rooms.has(roomName)) {
      listRooms();
      socket.emit("room_status", {
        code: "room_unavailable",
        message: "This room is already in use",
      });
      return;
    }

    const game = new Boku();

    socket.join(roomName);
    socket.emit("room_status", {
      code: "room_created",
      message: "This room was created",
    });

    rooms.set(roomName, {
      game,
      players: [{ socket_id: socket.id, player: 1 }],
    });

    io.in(roomName).emit("update");
    socket.emit("player_connected", 1);

    listRooms();
  });

  socket.on("join_room", (data: { room: string }) => {
    if (!data.room) return;
    const roomName = prefixRoom(data.room);
    if (!roomName) return;

    const roomData = rooms.get(roomName);
    if (!roomData) {
      socket.emit("room_status", {
        code: "room_not_found",
        message: "Room not found",
      });
      return;
    }

    // Check again after potential race condition
    if (roomData.players.length >= 2) {
      socket.emit("room_status", {
        code: "room_full",
        message: "This room already has two players",
      });
      return;
    }

    socket.join(roomName);
    io.in(roomName).emit("update");

    const opponent = roomData.players[0]!.player;
    const player = opponent === 1 ? 2 : 1;
    roomData.players.push({ socket_id: socket.id, player });
    socket.emit("player_connected", player);
  });

  socket.on("disconnect", () => {
    console.log("user disconnected: " + socket.id);
    let cleanedUp = false;
    for (const [roomName, roomData] of rooms.entries()) {
      const beforeLen = roomData.players.length;
      const players = roomData.players.filter((p) => p.socket_id !== socket.id);
      if (players.length !== beforeLen) {
        cleanedUp = true;
        roomData.players = players;
        if (players.length === 0) {
          rooms.delete(roomName);
        } else {
          // If room still has players, notify them
          io.in(roomName).emit("update");
        }
        io.in(roomName).emit("player_left", { socket_id: socket.id });
        // Clean up socket from room
        socket.leave(roomName);
      }
    }
    if (cleanedUp) {
      listRooms();
    }
  });
});

server.listen(port, () => {
  console.log(`server started at http://0.0.0.0:${port}`);
});