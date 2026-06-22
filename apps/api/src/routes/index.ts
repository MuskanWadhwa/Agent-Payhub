import { Router } from "express";
import { tasksRouter } from "./tasks.routes.js";
import { agentsRouter } from "./agents.routes.js";
import { paymentsRouter } from "./payments.routes.js";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "agentpayhub-api", time: new Date().toISOString() });
});

apiRouter.use("/tasks", tasksRouter);
apiRouter.use("/agents", agentsRouter);
apiRouter.use("/payments", paymentsRouter);
