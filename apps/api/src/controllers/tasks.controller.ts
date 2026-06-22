import type { Request, Response } from "express";
import { z } from "zod";
import { taskService } from "../services/task.service.js";
import { orchestratorService } from "../services/orchestrator.service.js";
import { toUsdcBaseUnits } from "../config/chains.js";
import { serialize } from "../lib/serialize.js";
import { HttpError } from "../middleware/error.middleware.js";

export const createTaskSchema = z.object({
  title: z.string().min(3).max(200),
  prompt: z.string().min(10).max(8000),
  /** Budget in human USDC (e.g. 5 = 5 USDC). Defaults to 5. */
  budget: z.number().positive().max(1000).default(5),
  userId: z.string().uuid().optional(),
});

export const tasksController = {
  async create(req: Request, res: Response) {
    const body = req.body as z.infer<typeof createTaskSchema>;

    const task = await taskService.create({
      title: body.title,
      prompt: body.prompt,
      budget: toUsdcBaseUnits(body.budget),
      userId: body.userId,
    });

    // Fire-and-forget the multi-agent workflow.
    await orchestratorService.start(task.id);

    res.status(201).json(serialize(task));
  },

  async list(_req: Request, res: Response) {
    const tasks = await taskService.list();
    res.json(serialize(tasks));
  },

  async getById(req: Request, res: Response) {
    const id = req.params.id;
    if (!id) throw new HttpError(400, "Missing task id");
    const task = await taskService.getById(id);
    if (!task) throw new HttpError(404, "Task not found");
    res.json(serialize(task));
  },

  async retry(req: Request, res: Response) {
    const id = req.params.id;
    if (!id) throw new HttpError(400, "Missing task id");
    const task = await taskService.getById(id);
    if (!task) throw new HttpError(404, "Task not found");
    await orchestratorService.start(id);
    res.json({ ok: true, taskId: id });
  },

  async stats(_req: Request, res: Response) {
    const stats = await orchestratorService.stats();
    res.json(stats);
  },

  async activity(_req: Request, res: Response) {
    const activity = await taskService.recentActivity();
    res.json(serialize(activity));
  },
};
