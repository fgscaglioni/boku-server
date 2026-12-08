import * as express from "express";
import { Server as SocketIOServer } from "socket.io";
import { Boku, MoveResultTuple } from "../core/src/index.js";
import { RoomData } from "../index.js";

interface ApiQuery {
  room?: string;
  player?: string;
  coluna?: string;
  linha?: string;
}

export default (
  app: express.Application,
  io: SocketIOServer,
  prefixRoom: (room: string | undefined) => string | undefined,
  rooms: Map<string, RoomData>
) => {
  app.use((req: express.Request, _res: express.Response, next: express.NextFunction) => {
    const query = req.query as ApiQuery;
    query.room = prefixRoom(query.room);
    next();
  });

  const getGame = (room: string | undefined): Boku | null => {
    if (!room) return null;
    const roomData = rooms.get(room);
    return roomData?.game ?? null;
  };

  app.get("/game_status", (req: express.Request, res: express.Response) => {
    const query = req.query as ApiQuery;
    const game = getGame(query.room);
    if (!game) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    res.json({
      player: game.player,
      board: game.getBoard(),
      final: game.isFinalState(),
      available_moviments: game.getAvailableMoves(),
      num_movimentos: game.movements,
      last_move: { column: game.lastColumn, line: game.lastLine },
    });
  });

  app.get("/is_my_turn", (req: express.Request, res: express.Response) => {
    const query = req.query as ApiQuery;
    const game = getGame(query.room);
    if (!game || !query.player) {
      res.json(false);
      return;
    }
    const player = Number(query.player);
    res.json(game.player === player);
  });

  app.get("/player", (req: express.Request, res: express.Response) => {
    const query = req.query as ApiQuery;
    const game = getGame(query.room);
    if (!game) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    res.json(game.ended ? 0 : game.player);
  });

  app.get("/board", (req: express.Request, res: express.Response) => {
    const query = req.query as ApiQuery;
    const game = getGame(query.room);
    if (!game) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    res.json(game.getBoard());
  });

  app.get("/final", (req: express.Request, res: express.Response) => {
    const query = req.query as ApiQuery;
    const game = getGame(query.room);
    if (!game) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    res.json(game.isFinalState());
  });

  app.get("/available_moviments", (req: express.Request, res: express.Response) => {
    const query = req.query as ApiQuery;
    const game = getGame(query.room);
    if (!game) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    res.json(game.getAvailableMoves());
  });

  app.get("/num_movimentos", (req: express.Request, res: express.Response) => {
    const query = req.query as ApiQuery;
    const game = getGame(query.room);
    if (!game) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    res.json(game.movements);
  });

  app.get("/last_move", (req: express.Request, res: express.Response) => {
    const query = req.query as ApiQuery;
    const game = getGame(query.room);
    if (!game) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    res.json({ column: game.lastColumn, line: game.lastLine });
  });

  app.get("/restart", (req: express.Request, res: express.Response) => {
    const query = req.query as ApiQuery;
    const game = getGame(query.room);
    if (!game) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    game.restartGame();
    if (query.room) {
      io.in(query.room).emit("update");
    }
    res.json("reiniciado");
  });

  app.get("/move", (req: express.Request, res: express.Response) => {
    const query = req.query as ApiQuery;
    const game = getGame(query.room);
    if (!game || !query.coluna || !query.linha || !query.player) {
      res.status(400).json({ error: "Missing parameters" });
      return;
    }
    const coluna = Number(query.coluna);
    const linha = Number(query.linha);
    const player = Number(query.player) as 1 | 2;
    const result: MoveResultTuple = game.makeMove(player, coluna, linha);
    if (query.room) {
      io.in(query.room).emit("update");
    }
    res.json(result);
  });
};