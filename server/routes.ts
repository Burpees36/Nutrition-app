import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertParticipantSchema, insertWeeklyCheckinSchema, insertMessageSchema, insertChallengeSchema } from "@shared/schema";
import { ZodError } from "zod";
import { isAuthenticated } from "./replit_integrations/auth";
import bcrypt from "bcryptjs";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/me", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const participant = user.email ? await storage.getParticipantByEmail(user.email) : undefined;
      const challenge = user.role === "owner"
        ? await storage.getChallengeForCoach(userId)
        : participant?.challengeId
          ? await storage.getChallenge(participant.challengeId)
          : undefined;

      res.json({
        userId: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        role: user.role,
        participantId: participant?.id || null,
        challengeId: challenge?.id || null,
        challengeName: challenge?.name || null,
        durationWeeks: challenge?.durationWeeks || null,
        accessCode: user.role === "owner" ? challenge?.accessCode || null : null,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user info" });
    }
  });

  app.post("/api/challenges", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await storage.getUser(userId);

      if (user?.role !== "owner") {
        return res.status(403).json({ message: "Only coaches can create challenges" });
      }

      const existing = await storage.getChallengeForCoach(userId);
      if (existing) {
        return res.status(409).json({ message: "You already have a challenge. Edit it instead." });
      }

      const { name, durationWeeks } = req.body;
      if (!name?.trim()) {
        return res.status(400).json({ message: "Challenge name is required" });
      }
      const weeks = parseInt(durationWeeks);
      if (isNaN(weeks) || weeks < 1 || weeks > 52) {
        return res.status(400).json({ message: "Duration must be between 1 and 52 weeks" });
      }

      const challenge = await storage.createChallenge({
        ownerUserId: userId,
        name: name.trim(),
        accessCode: "",
        durationWeeks: weeks,
      });

      await storage.addCoachToChallenge(challenge.id, userId);

      res.status(201).json(challenge);
    } catch (error) {
      res.status(500).json({ message: "Failed to create challenge" });
    }
  });

  app.get("/api/challenges/mine", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const challenge = await storage.getChallengeForCoach(userId);
      if (!challenge) {
        return res.status(404).json({ message: "No challenge found" });
      }
      res.json(challenge);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch challenge" });
    }
  });

  app.get("/api/challenges/lookup/:code", isAuthenticated, async (req: any, res) => {
    try {
      const code = req.params.code;
      const challenge = await storage.getChallengeByAccessCode(code);
      if (!challenge) {
        return res.status(404).json({ message: "Invalid access code" });
      }
      res.json({ id: challenge.id, name: challenge.name, durationWeeks: challenge.durationWeeks });
    } catch (error) {
      res.status(500).json({ message: "Failed to look up challenge" });
    }
  });

  app.post("/api/set-role", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const callerUser = await storage.getUser(userId);

      if (callerUser?.role !== "owner") {
        return res.status(403).json({ message: "Only owners can change roles" });
      }

      const { userId: targetUserId, role } = req.body;
      if (!targetUserId || !["owner", "member"].includes(role)) {
        return res.status(400).json({ message: "Invalid userId or role" });
      }

      const updated = await storage.updateUserRole(targetUserId, role);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update role" });
    }
  });

  app.post("/api/coaches/add", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const callerUser = await storage.getUser(userId);
      if (callerUser?.role !== "owner") {
        return res.status(403).json({ message: "Only coaches can add other coaches" });
      }

      const challenge = await storage.getChallengeForCoach(userId);
      if (!challenge) {
        return res.status(404).json({ message: "No challenge found" });
      }

      const { email } = req.body;
      if (!email?.trim()) {
        return res.status(400).json({ message: "Email is required" });
      }

      const normalizedEmail = email.toLowerCase().trim();
      let targetUser = await storage.getUserByEmail(normalizedEmail);

      if (!targetUser) {
        const { db } = await import("./db");
        const { users } = await import("@shared/schema");
        const defaultHash = await bcrypt.hash("Password1", 10);
        const [newUser] = await db.insert(users).values({
          email: normalizedEmail,
          passwordHash: defaultHash,
          role: "owner",
        }).returning();
        targetUser = newUser;
      } else {
        await storage.updateUserRole(targetUser.id, "owner");
      }

      await storage.addCoachToChallenge(challenge.id, targetUser.id);
      res.json({ message: `${normalizedEmail} added as a coach` });
    } catch (error) {
      res.status(500).json({ message: "Failed to add coach" });
    }
  });

  app.get("/api/coaches", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      if (user?.role !== "owner") {
        return res.status(403).json({ message: "Only coaches can view coaches" });
      }

      const challenge = await storage.getChallengeForCoach(userId);
      if (!challenge) {
        return res.json([]);
      }

      const coaches = await storage.getCoachesByChallengeId(challenge.id);
      res.json(coaches.map((c) => ({ id: c.id, email: c.email, firstName: c.firstName, lastName: c.lastName })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch coaches" });
    }
  });

  app.get("/api/participants", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await storage.getUser(userId);

      if (user?.role === "owner") {
        const challenge = await storage.getChallengeForCoach(userId);
        if (challenge) {
          const pts = await storage.getParticipantsByChallengeId(challenge.id);
          res.json(pts);
        } else {
          res.json([]);
        }
      } else {
        const participant = user?.email ? await storage.getParticipantByEmail(user.email) : undefined;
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

      const userId = req.session.userId;
      const user = await storage.getUser(userId);

      const participant = await storage.getParticipant(id);
      if (!participant) return res.status(404).json({ message: "Participant not found" });

      if (user?.role !== "owner") {
        const myParticipant = user?.email ? await storage.getParticipantByEmail(user.email) : undefined;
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

      const userId = req.session.userId;
      const user = await storage.getUser(userId);

      if (user?.role !== "owner") {
        if (data.email !== user?.email) {
          return res.status(403).json({ message: "You can only register yourself" });
        }
        if (!data.challengeId) {
          return res.status(400).json({ message: "Access code is required to join a challenge" });
        }
        const challenge = await storage.getChallenge(data.challengeId);
        if (!challenge) {
          return res.status(400).json({ message: "Invalid challenge. Please check your access code." });
        }
      } else {
        const ownerChallenge = await storage.getChallengeForCoach(userId);
        if (ownerChallenge && !data.challengeId) {
          data.challengeId = ownerChallenge.id;
        }
      }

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
      const userId = req.session.userId;
      const user = await storage.getUser(userId);

      if (user?.role === "owner") {
        const challenge = await storage.getChallengeForCoach(userId);
        if (challenge) {
          const checkins = await storage.getCheckinsByChallengeId(challenge.id);
          res.json(checkins);
        } else {
          res.json([]);
        }
      } else {
        const participant = user?.email ? await storage.getParticipantByEmail(user.email) : undefined;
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

      const userId = req.session.userId;
      const user = await storage.getUser(userId);

      if (user?.role !== "owner") {
        const myParticipant = user?.email ? await storage.getParticipantByEmail(user.email) : undefined;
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

      const userId = req.session.userId;
      const user = await storage.getUser(userId);

      if (user?.role !== "owner") {
        const myParticipant = user?.email ? await storage.getParticipantByEmail(user.email) : undefined;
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
      const userId = req.session.userId;
      const user = await storage.getUser(userId);

      if (user?.role !== "owner") {
        return res.json([]);
      }

      const challenge = await storage.getChallengeForCoach(userId);
      const members = await storage.getAttentionNeeded(challenge?.id);
      res.json(members);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch attention-needed members" });
    }
  });

  app.get("/api/progress", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await storage.getUser(userId);

      const challenge = user?.role === "owner" ? await storage.getChallengeForCoach(userId) : undefined;
      const allParticipants = challenge
        ? await storage.getParticipantsByChallengeId(challenge.id)
        : [];
      const allCheckins = challenge
        ? await storage.getCheckinsByChallengeId(challenge.id)
        : [];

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

  app.get("/api/messages/threads", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      if (user?.role !== "owner") {
        return res.status(403).json({ message: "Only coaches can view all threads" });
      }
      const challenge = await storage.getChallengeForCoach(userId);
      if (!challenge) {
        return res.status(404).json({ message: "No challenge found" });
      }
      const allMessages = await storage.getMessagesByChallengeId(challenge.id);
      res.json(allMessages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch message threads" });
    }
  });

  app.get("/api/messages/:participantId", isAuthenticated, async (req: any, res) => {
    try {
      const participantId = parseInt(req.params.participantId);
      if (isNaN(participantId)) return res.status(400).json({ message: "Invalid participant ID" });

      const userId = req.session.userId;
      const user = await storage.getUser(userId);

      if (user?.role !== "owner") {
        const myParticipant = user?.email ? await storage.getParticipantByEmail(user.email) : undefined;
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
      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      const isCoach = user?.role === "owner";

      const { participantId, body } = req.body;
      if (!participantId || !body?.trim()) {
        return res.status(400).json({ message: "participantId and body are required" });
      }

      if (!isCoach) {
        const myParticipant = user?.email ? await storage.getParticipantByEmail(user.email) : undefined;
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

      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      const isCoach = user?.role === "owner";

      await storage.markMessagesRead(participantId, isCoach ? 0 : 1);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to mark messages read" });
    }
  });

  return httpServer;
}
