import { Router } from "express";
import { paymentsController } from "../controllers/payments.controller.js";
import { asyncHandler } from "../middleware/error.middleware.js";

export const paymentsRouter = Router();

paymentsRouter.get("/", asyncHandler(paymentsController.list));
paymentsRouter.get("/task/:taskId", asyncHandler(paymentsController.getByTask));

// x402 demonstration: 402 -> pay -> 200
paymentsRouter.get(
  "/x402-demo",
  asyncHandler(paymentsController.demoGate),
  paymentsController.demoResource
);
