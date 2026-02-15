import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertParticipantSchema, insertWeeklyCheckinSchema, insertMessageSchema } from "@shared/schema";
import { ZodError } from "zod";
import { isAuthenticated } from "./replit_integrations/auth";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/me", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const email = req.user.claims.email;
      const user = await storage.getUserByEmail(email);
      const participant = email ? await storage.getParticipantByEmail(email) : undefined;

      res.json({
        userId,
        email,
        firstName: req.user.claims.first_name,
        lastName: req.user.claims.last_name,
        profileImageUrl: req.user.claims.profile_image_url,
        role: user?.role || "member",
        participantId: participant?.id || null,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user info" });
    }
  });

  app.post("/api/set-role", isAuthenticated, async (req: any, res) => {
    try {
      const callerUserId = req.user.claims.sub;
      const callerEmail = req.user.claims.email;
      const callerUser = callerEmail ? await storage.getUserByEmail(callerEmail) : undefined;

      if (callerUser?.role !== "owner") {
        return res.status(403).json({ message: "Only owners can change roles" });
      }

      const { userId, role } = req.body;
      if (!userId || !["owner", "member"].includes(role)) {
        return res.status(400).json({ message: "Invalid userId or role" });
      }

      const updated = await storage.updateUserRole(userId, role);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update role" });
    }
  });

  app.get("/api/participants", isAuthenticated, async (req: any, res) => {
    try {
      const email = req.user.claims.email;
      const user = email ? await storage.getUserByEmail(email) : undefined;

      if (user?.role === "owner") {
        const allParticipants = await storage.getParticipants();
        res.json(allParticipants);
      } else {
        const participant = email ? await storage.getParticipantByEmail(email) : undefined;
        if (participant) {
          res.json([participant]);
        } else {
          res.json([]);
        }
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch participants" });
    }
  });

  app.get("/api/participants/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

      const email = req.user.claims.email;
      const user = email ? await storage.getUserByEmail(email) : undefined;

      const participant = await storage.getParticipant(id);
      if (!participant) return res.status(404).json({ message: "Participant not found" });

      if (user?.role !== "owner") {
        const myParticipant = email ? await storage.getParticipantByEmail(email) : undefined;
        if (!myParticipant || myParticipant.id !== id) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      res.json(participant);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch participant" });
    }
  });

  app.post("/api/participants", isAuthenticated, async (req: any, res) => {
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

  app.get("/api/checkins", isAuthenticated, async (req: any, res) => {
    try {
      const email = req.user.claims.email;
      const user = email ? await storage.getUserByEmail(email) : undefined;

      if (user?.role === "owner") {
        const checkins = await storage.getCheckins();
        res.json(checkins);
      } else {
        const participant = email ? await storage.getParticipantByEmail(email) : undefined;
        if (participant) {
          const checkins = await storage.getCheckinsByParticipant(participant.id);
          res.json(checkins);
        } else {
          res.json([]);
        }
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch check-ins" });
    }
  });

  app.get("/api/participants/:id/checkins", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

      const email = req.user.claims.email;
      const user = email ? await storage.getUserByEmail(email) : undefined;

      if (user?.role !== "owner") {
        const myParticipant = email ? await storage.getParticipantByEmail(email) : undefined;
        if (!myParticipant || myParticipant.id !== id) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const checkins = await storage.getCheckinsByParticipant(id);
      res.json(checkins);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch check-ins" });
    }
  });

  app.post("/api/checkins", isAuthenticated, async (req: any, res) => {
    try {
      const data = insertWeeklyCheckinSchema.parse(req.body);

      const email = req.user.claims.email;
      const user = email ? await storage.getUserByEmail(email) : undefined;

      if (user?.role !== "owner") {
        const myParticipant = email ? await storage.getParticipantByEmail(email) : undefined;
        if (!myParticipant || myParticipant.id !== data.participantId) {
          return res.status(403).json({ message: "You can only submit check-ins for yourself" });
        }
      }

      const checkin = await storage.createCheckin(data);
      res.status(201).json(checkin);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: error.errors.map(e => e.message).join(", ") });
      }
      res.status(500).json({ message: "Failed to create check-in" });
    }
  });

  app.get("/api/attention-needed", isAuthenticated, async (req: any, res) => {
    try {
      const email = req.user.claims.email;
      const user = email ? await storage.getUserByEmail(email) : undefined;

      if (user?.role !== "owner") {
        return res.json([]);
      }

      const members = await storage.getAttentionNeeded();
      res.json(members);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch attention-needed members" });
    }
  });

  app.get("/api/progress", isAuthenticated, async (req: any, res) => {
    try {
      const allParticipants = await storage.getParticipants();
      const allCheckins = await storage.getCheckins();

      let makingProgress = 0;
      let totalWithCheckins = 0;

      for (const p of allParticipants) {
        const pCheckins = allCheckins
          .filter((c) => c.participantId === p.id)
          .sort((a, b) => a.weekNumber - b.weekNumber);

        if (pCheckins.length === 0) continue;
        totalWithCheckins++;

        const latest = pCheckins[pCheckins.length - 1];
        const goal = p.primaryGoal.toLowerCase();

        let isProgressing = false;

        if (goal.includes("fat loss")) {
          isProgressing = latest.bodyweight < p.baselineWeight;
        } else if (goal.includes("energy") || goal.includes("performance")) {
          isProgressing = latest.energy > p.energyLevel;
        } else if (goal.includes("health markers")) {
          const weightImproved = latest.bodyweight <= p.baselineWeight;
          const sleepImproved = latest.sleepQuality >= p.sleepQuality;
          const stressImproved = latest.stress <= p.dailyStress;
          isProgressing = (weightImproved ? 1 : 0) + (sleepImproved ? 1 : 0) + (stressImproved ? 1 : 0) >= 2;
        } else if (goal.includes("consistency") || goal.includes("habit")) {
          isProgressing = latest.nutritionAdherence === "Most days";
        } else {
          const energyUp = latest.energy >= p.energyLevel;
          const sleepUp = latest.sleepQuality >= p.sleepQuality;
          isProgressing = energyUp || sleepUp;
        }

        if (isProgressing) makingProgress++;
      }

      const percentage = totalWithCheckins > 0
        ? Math.round((makingProgress / totalWithCheckins) * 100)
        : 0;

      res.json({ makingProgress, totalWithCheckins, totalParticipants: allParticipants.length, percentage });
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate progress" });
    }
  });

  app.get("/api/messages/:participantId", isAuthenticated, async (req: any, res) => {
    try {
      const participantId = parseInt(req.params.participantId);
      if (isNaN(participantId)) return res.status(400).json({ message: "Invalid participant ID" });

      const email = req.user.claims.email;
      const user = email ? await storage.getUserByEmail(email) : undefined;

      if (user?.role !== "owner") {
        const myParticipant = email ? await storage.getParticipantByEmail(email) : undefined;
        if (!myParticipant || myParticipant.id !== participantId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const msgs = await storage.getMessagesByParticipant(participantId);
      res.json(msgs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post("/api/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const email = req.user.claims.email;
      const user = email ? await storage.getUserByEmail(email) : undefined;
      const isCoach = user?.role === "owner";

      const { participantId, body } = req.body;
      if (!participantId || !body?.trim()) {
        return res.status(400).json({ message: "participantId and body are required" });
      }

      if (!isCoach) {
        const myParticipant = email ? await storage.getParticipantByEmail(email) : undefined;
        if (!myParticipant || myParticipant.id !== participantId) {
          return res.status(403).json({ message: "You can only send messages for yourself" });
        }
      }

      const message = await storage.createMessage({
        senderUserId: userId,
        participantId: parseInt(participantId),
        body: body.trim(),
        fromCoach: isCoach ? 1 : 0,
        read: 0,
      });
      res.status(201).json(message);
    } catch (error) {
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  app.post("/api/messages/:participantId/read", isAuthenticated, async (req: any, res) => {
    try {
      const participantId = parseInt(req.params.participantId);
      if (isNaN(participantId)) return res.status(400).json({ message: "Invalid ID" });

      const email = req.user.claims.email;
      const user = email ? await storage.getUserByEmail(email) : undefined;
      const isCoach = user?.role === "owner";

      await storage.markMessagesRead(participantId, isCoach ? 0 : 1);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to mark messages read" });
    }
  });

  return httpServer;
}
