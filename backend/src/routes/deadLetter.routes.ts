import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { listDeadLetters, replayDeadLetter } from "../queue/deadLetterQueue";

export const deadLetterRouter = Router();
deadLetterRouter.use(requireAuth);

deadLetterRouter.get("/", async (_req, res) => {
  const jobs = await listDeadLetters();
  res.json({ jobs });
});

deadLetterRouter.post("/:id/replay", async (req, res) => {
  const replayed = await replayDeadLetter(req.params.id);
  if (!replayed) {
    res.status(404).json({ error: "not_found" });
    return;
  }
  res.json({ replayed: true });
});
