import express from "express";
import http from "node:http";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Server } from "socket.io";
import { rateLimit } from "express-rate-limit";
import { setupRooms } from "./controllers/gameController.js";

const root = fileURLToPath(new URL("./public/", import.meta.url));

export function createServer(options) {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, { maxHttpBufferSize: 8192 });
  app.disable("x-powered-by");
  if (process.env.RENDER === "true") app.set("trust proxy", 1);
  app.use((req, res, next) => {
    res.set({
      "Content-Security-Policy":
        "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    });
    next();
  });
  app.get("/health", (_, res) => res.json({ status: "ok" }));
  app.get("/", (_, res) => res.sendFile(path.join(root, "home/index.html")));
  app.get("/game", (_, res) =>
    res.sendFile(path.join(root, "game/index.html")),
  );
  app.use(express.static(root));
  app.use(express.json({ limit: "4kb" }));
  const limiter = rateLimit({
    windowMs: 60000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Muitas tentativas. Espere um minuto." },
  });
  const stopRooms = setupRooms(app, io, limiter, options);
  return {
    server,
    close: () => {
      stopRooms();
      return io.close();
    },
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const { server, close } = createServer();
  const port = Number(process.env.PORT || 3000);
  server.listen(port, "0.0.0.0", () =>
    console.log("Trunfo online na porta", server.address().port),
  );
  process.once("SIGTERM", close);
  process.once("SIGINT", close);
}
