import { eq, desc, and } from "drizzle-orm";
import { db } from "./db";
import {
  challenges,
  participants,
  weeklyCheckins,
  messages,
  users,
  type Challenge,
  type InsertChallenge,
  type Participant,
  type InsertParticipant,
  type WeeklyCheckin,
  type InsertWeeklyCheckin,
  type Message,
  type InsertMessage,
  type User,
} from "@shared/schema";

export interface IStorage {
  createChallenge(data: InsertChallenge): Promise<Challenge>;
  getChallengeByOwner(ownerUserId: string): Promise<Challenge | undefined>;
  getChallengeByAccessCode(accessCode: string): Promise<Challenge | undefined>;
  getChallenge(id: number): Promise<Challenge | undefined>;
  getParticipants(): Promise<Participant[]>;
  getParticipantsByChallengeId(challengeId: number): Promise<Participant[]>;
  getParticipant(id: number): Promise<Participant | undefined>;
  getParticipantByEmail(email: string): Promise<Participant | undefined>;
  createParticipant(data: InsertParticipant): Promise<Participant>;
  getCheckins(): Promise<WeeklyCheckin[]>;
  getCheckinsByParticipant(participantId: number): Promise<WeeklyCheckin[]>;
  createCheckin(data: InsertWeeklyCheckin): Promise<WeeklyCheckin>;
  getAttentionNeeded(challengeId?: number): Promise<(Participant & { reason: string; lastCheckinWeek: number | null; trend: string })[]>;
  getMessagesByParticipant(participantId: number): Promise<Message[]>;
  getMessagesByChallengeId(challengeId: number): Promise<(Message & { participantName: string })[]>;
  createMessage(data: InsertMessage): Promise<Message>;
  markMessagesRead(participantId: number, fromCoach: number): Promise<void>;
  getUnreadMessageCount(participantId: number, fromCoach: number): Promise<number>;
  getUserByEmail(email: string): Promise<User | undefined>;
  updateUserRole(userId: string, role: string): Promise<User>;
}

function generateAccessCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export class DatabaseStorage implements IStorage {
  async createChallenge(data: InsertChallenge): Promise<Challenge> {
    const accessCode = data.accessCode || generateAccessCode();
    const [result] = await db.insert(challenges).values({ ...data, accessCode }).returning();
    return result;
  }

  async getChallengeByOwner(ownerUserId: string): Promise<Challenge | undefined> {
    const [result] = await db.select().from(challenges).where(eq(challenges.ownerUserId, ownerUserId));
    return result;
  }

  async getChallengeByAccessCode(accessCode: string): Promise<Challenge | undefined> {
    const [result] = await db.select().from(challenges).where(eq(challenges.accessCode, accessCode.toUpperCase()));
    return result;
  }

  async getChallenge(id: number): Promise<Challenge | undefined> {
    const [result] = await db.select().from(challenges).where(eq(challenges.id, id));
    return result;
  }

  async getParticipants(): Promise<Participant[]> {
    return db.select().from(participants).orderBy(desc(participants.createdAt));
  }

  async getParticipantsByChallengeId(challengeId: number): Promise<Participant[]> {
    return db.select().from(participants).where(eq(participants.challengeId, challengeId)).orderBy(desc(participants.createdAt));
  }

  async getParticipant(id: number): Promise<Participant | undefined> {
    const [result] = await db.select().from(participants).where(eq(participants.id, id));
    return result;
  }

  async getParticipantByEmail(email: string): Promise<Participant | undefined> {
    const [result] = await db.select().from(participants).where(eq(participants.email, email));
    return result;
  }

  async createParticipant(data: InsertParticipant): Promise<Participant> {
    const [result] = await db.insert(participants).values(data).returning();
    return result;
  }

  async getCheckins(): Promise<WeeklyCheckin[]> {
    return db.select().from(weeklyCheckins).orderBy(desc(weeklyCheckins.createdAt));
  }

  async getCheckinsByParticipant(participantId: number): Promise<WeeklyCheckin[]> {
    return db
      .select()
      .from(weeklyCheckins)
      .where(eq(weeklyCheckins.participantId, participantId))
      .orderBy(weeklyCheckins.weekNumber);
  }

  async createCheckin(data: InsertWeeklyCheckin): Promise<WeeklyCheckin> {
    const [result] = await db.insert(weeklyCheckins).values(data).returning();
    return result;
  }

  async getAttentionNeeded(challengeId?: number): Promise<(Participant & { reason: string; lastCheckinWeek: number | null; trend: string })[]> {
    const allParticipants = challengeId
      ? await this.getParticipantsByChallengeId(challengeId)
      : await this.getParticipants();
    const allCheckins = await this.getCheckins();

    const maxWeek = allCheckins.length > 0
      ? Math.max(...allCheckins.map((c) => c.weekNumber))
      : 1;

    const results: (Participant & { reason: string; lastCheckinWeek: number | null; trend: string })[] = [];

    for (const p of allParticipants) {
      const pCheckins = allCheckins
        .filter((c) => c.participantId === p.id)
        .sort((a, b) => a.weekNumber - b.weekNumber);

      const lastCheckinWeek = pCheckins.length > 0
        ? pCheckins[pCheckins.length - 1].weekNumber
        : null;

      if (lastCheckinWeek === null || lastCheckinWeek < maxWeek) {
        results.push({
          ...p,
          reason: lastCheckinWeek === null
            ? "Has not submitted any check-ins"
            : `Last check-in was Week ${lastCheckinWeek} (missed ${maxWeek - lastCheckinWeek} week${maxWeek - lastCheckinWeek > 1 ? "s" : ""})`,
          lastCheckinWeek,
          trend: "missed",
        });
        continue;
      }

      if (pCheckins.length >= 2) {
        const recent = pCheckins[pCheckins.length - 1];
        const previous = pCheckins[pCheckins.length - 2];

        const energyDrop = previous.energy - recent.energy;
        const sleepDrop = previous.sleepQuality - recent.sleepQuality;
        const stressRise = recent.stress - previous.stress;

        if (energyDrop >= 3 || sleepDrop >= 3 || stressRise >= 3) {
          const reasons: string[] = [];
          if (energyDrop >= 3) reasons.push(`energy dropped ${energyDrop} pts`);
          if (sleepDrop >= 3) reasons.push(`sleep dropped ${sleepDrop} pts`);
          if (stressRise >= 3) reasons.push(`stress rose ${stressRise} pts`);
          results.push({
            ...p,
            reason: `Week ${recent.weekNumber}: ${reasons.join(", ")}`,
            lastCheckinWeek,
            trend: "declining",
          });
          continue;
        }

        if (recent.nutritionAdherence === "Very few days" && previous.nutritionAdherence !== "Very few days") {
          results.push({
            ...p,
            reason: `Nutrition adherence dropped to "Very few days" in Week ${recent.weekNumber}`,
            lastCheckinWeek,
            trend: "declining",
          });
        }
      }
    }

    return results;
  }

  async getMessagesByParticipant(participantId: number): Promise<Message[]> {
    return db
      .select()
      .from(messages)
      .where(eq(messages.participantId, participantId))
      .orderBy(messages.createdAt);
  }

  async getMessagesByChallengeId(challengeId: number): Promise<(Message & { participantName: string })[]> {
    const result = await db
      .select({
        id: messages.id,
        senderUserId: messages.senderUserId,
        participantId: messages.participantId,
        body: messages.body,
        fromCoach: messages.fromCoach,
        read: messages.read,
        createdAt: messages.createdAt,
        participantName: participants.name,
      })
      .from(messages)
      .innerJoin(participants, eq(messages.participantId, participants.id))
      .where(eq(participants.challengeId, challengeId))
      .orderBy(messages.createdAt);
    return result;
  }

  async createMessage(data: InsertMessage): Promise<Message> {
    const [result] = await db.insert(messages).values(data).returning();
    return result;
  }

  async markMessagesRead(participantId: number, fromCoach: number): Promise<void> {
    await db
      .update(messages)
      .set({ read: 1 })
      .where(and(eq(messages.participantId, participantId), eq(messages.fromCoach, fromCoach)));
  }

  async getUnreadMessageCount(participantId: number, fromCoach: number): Promise<number> {
    const result = await db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.participantId, participantId),
          eq(messages.fromCoach, fromCoach),
          eq(messages.read, 0)
        )
      );
    return result.length;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [result] = await db.select().from(users).where(eq(users.email, email));
    return result;
  }

  async updateUserRole(userId: string, role: string): Promise<User> {
    const [result] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return result;
  }
}

export const storage = new DatabaseStorage();
