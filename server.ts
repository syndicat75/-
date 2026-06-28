import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { buildSnapshotByDate } from "./src/lib/kbo/buildSnapshotByDate";
import { simulateSeason } from "./src/lib/simulation/simulateSeason";
import { SimulationModel } from "./src/lib/simulation/types";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON request body parser
  app.use(express.json());

  // API Route 1: Get standings for a date
  app.get("/api/kbo/standings", async (req, res) => {
    try {
      const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
      const forceRefresh = req.query.force === "true";
      
      const { standings } = await buildSnapshotByDate(date, forceRefresh);
      res.json(standings);
    } catch (err: any) {
      console.error("Error in /api/kbo/standings:", err);
      res.status(500).json({
        error: "Failed to get standings",
        message: err.message || "Unknown error",
      });
    }
  });

  // API Route 2: Get remaining schedule
  app.get("/api/kbo/schedule", async (req, res) => {
    try {
      const from = (req.query.from as string) || new Date().toISOString().split("T")[0];
      const forceRefresh = req.query.force === "true";

      const { schedule } = await buildSnapshotByDate(from, forceRefresh);
      res.json(schedule);
    } catch (err: any) {
      console.error("Error in /api/kbo/schedule:", err);
      res.status(500).json({
        error: "Failed to get schedule",
        message: err.message || "Unknown error",
      });
    }
  });

  // API Route 3: Run Monte Carlo Simulation
  app.get("/api/simulate", async (req, res) => {
    try {
      const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
      const iterationsRaw = parseInt(req.query.iterations as string, 10);
      const iterations = isNaN(iterationsRaw) ? 50000 : iterationsRaw;
      const model = (req.query.model as SimulationModel) || "winRate";
      const seedRaw = req.query.seed ? parseInt(req.query.seed as string, 10) : undefined;
      const forceRefresh = req.query.force === "true";

      // Build data snapshot
      const { standings, schedule } = await buildSnapshotByDate(date, forceRefresh);

      // Run simulation
      const simulationResult = simulateSeason(standings, schedule, iterations, model, seedRaw);
      res.json(simulationResult);
    } catch (err: any) {
      console.error("Error in /api/simulate:", err);
      res.status(500).json({
        error: "Simulation failed",
        message: err.message || "Unknown error",
      });
    }
  });

  // Vite Dev Server Middleware integration or production static file serving
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start fullstack server:", err);
});
