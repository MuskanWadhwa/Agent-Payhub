import { Router } from "express";
import { agentsController, createAgentSchema } from "../controllers/agents.controller.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { asyncHandler } from "../middleware/error.middleware.js";

export const agentsRouter = Router();

agentsRouter.get("/", asyncHandler(agentsController.list));
agentsRouter.get("/discover", asyncHandler(agentsController.discover));
agentsRouter.get("/:id", asyncHandler(agentsController.getById));
agentsRouter.post(
  "/",
  validateBody(createAgentSchema),
  asyncHandler(agentsController.create)
);
