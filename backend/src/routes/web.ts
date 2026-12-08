import * as express from "express";
import * as socketio from "socket.io";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default (app: express.Application, io: socketio.Server) => {

  app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../../views/index.html"));
  });

  app.get("/test", (req, res) => {
    res.json("test");
  });

};
