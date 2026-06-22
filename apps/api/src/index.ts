import { createApp } from "./app.js";
import { env } from "./lib/env.js";
import { prisma } from "./lib/prisma.js";
import { createLogger } from "./lib/logger.js";

const log = createLogger("server");

async function main() {
  // Verify DB connectivity at boot.
  await prisma.$connect();
  log.info("Database connected");

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    log.info(`AgentPayHub API listening on http://localhost:${env.PORT}`, {
      env: env.NODE_ENV,
      chainId: env.CHAIN_ID,
    });
  });

  const shutdown = async (signal: string) => {
    log.info(`Received ${signal}, shutting down`);
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((err) => {
  log.error("Fatal boot error", { err: String(err) });
  process.exit(1);
});
