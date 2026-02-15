import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertParticipantSchema, insertWeeklyCheckinSchema } from "@shared/schema";
import { ZodError } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/participants", async (_req, res) => {
    try {
      const participants = await storage.getParticipants();
      res.json(participants);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch participants" });
    }
  });

  app.get("/api/participants/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
      const participant = await storage.getParticipant(id);
      if (!participant) return res.status(404).json({ message: "Participant not found" });
      res.json(participant);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch participant" });
    }
  });

  app.post("/api/participants", async (req, res) => {
    try {
      const data = insertParticipantSchema.parse(req.body);
      const participant = await storage.createParticipant(data);
      res.status(201).json(participant);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: error.errors.map(e => e.message).join(", ") });
      }
      const msg = error instanceof Error ? error.message : "Failed to create participant";
      if (msg.includes("duplicate key") || msg.includes("unique")) {
        return res.status(409).json({ message: "A participant with this email already exists" });
      }
      res.status(500).json({ message: msg });
    }
  });

  app.get("/api/checkins", async (_req, res) => {
    try {
      const checkins = await storage.getCheckins();
      res.json(checkins);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch check-ins" });
    }
  });

  app.get("/api/participants/:id/checkins", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
      const checkins = await storage.getCheckinsByParticipant(id);
      res.json(checkins);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch check-ins" });
    }
  });

  app.post("/api/checkins", async (req, res) => {
    try {
      const data = insertWeeklyCheckinSchema.parse(req.body);
      const checkin = await storage.createCheckin(data);
      res.status(201).json(checkin);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: error.errors.map(e => e.message).join(", ") });
      }
      res.status(500).json({ message: "Failed to create check-in" });
    }
  });

  app.get("/api/attention-needed", async (_req, res) => {
    try {
      const members = await storage.getAttentionNeeded();
      res.json(members);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch attention-needed members" });
    }
  });

  return httpServer;
}
