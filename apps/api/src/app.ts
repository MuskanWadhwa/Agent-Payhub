import express, { type Application } from "express";
import cors from "cors";
import { apiRouter } from "./routes/index.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";
import { env } from "./lib/env.js";
import { createLogger } from "./lib/logger.js";

const log = createLogger("http");

export function createApp(): Application {
  const app = express();

  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",").map((s) => s.trim()),
      credentials: true,
      // Expose x402 negotiation headers to browser clients.
      exposedHeaders: ["Accept-Payment"],
      allowedHeaders: ["Content-Type", "Authorization", "X-PAYMENT"],
    })
  );
  app.use(express.json({ limit: "1mb" }));

  // Request logging.
  app.use((req, _res, next) => {
    log.debug(`${req.method} ${req.originalUrl}`);
    next();
  });

  app.get("/", (_req, res) => {
    res.json({ name: "AgentPayHub API", version: "0.1.0", docs: "/api/health" });
  });

  app.use("/api", apiRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
