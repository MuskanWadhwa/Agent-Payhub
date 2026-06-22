import { Router } from "express";
import { tasksController, createTaskSchema } from "../controllers/tasks.controller.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { asyncHandler } from "../middleware/error.middleware.js";

export const tasksRouter = Router();

tasksRouter.post(
  "/",
  validateBody(createTaskSchema),
  asyncHandler(tasksController.create)
);
tasksRouter.get("/", asyncHandler(tasksController.list));
tasksRouter.get("/stats", asyncHandler(tasksController.stats));
tasksRouter.get("/activity", asyncHandler(tasksController.activity));
tasksRouter.get("/:id", asyncHandler(tasksController.getById));
tasksRouter.post("/:id/retry", asyncHandler(tasksController.retry));
