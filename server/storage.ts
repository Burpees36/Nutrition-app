import { eq, desc, and } from "drizzle-orm";
import { db } from "./db";
import {
  participants,
  weeklyCheckins,
  type Participant,
  type InsertParticipant,
  type WeeklyCheckin,
  type InsertWeeklyCheckin,
} from "@shared/schema";

export interface IStorage {
  getParticipants(): Promise<Participant[]>;
  getParticipant(id: number): Promise<Participant | undefined>;
  createParticipant(data: InsertParticipant): Promise<Participant>;
  getCheckins(): Promise<WeeklyCheckin[]>;
  getCheckinsByParticipant(participantId: number): Promise<WeeklyCheckin[]>;
  createCheckin(data: InsertWeeklyCheckin): Promise<WeeklyCheckin>;
  getAttentionNeeded(): Promise<(Participant & { reason: string; lastCheckinWeek: number | null; trend: string })[]>;
}

export class DatabaseStorage implements IStorage {
  async getParticipants(): Promise<Participant[]> {
    return db.select().from(participants).orderBy(desc(participants.createdAt));
  }

  async getParticipant(id: number): Promise<Participant | undefined> {
    const [result] = await db.select().from(participants).where(eq(participants.id, id));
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

  async getAttentionNeeded(): Promise<(Participant & { reason: string; lastCheckinWeek: number | null; trend: string })[]> {
    const allParticipants = await this.getParticipants();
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
}

export const storage = new DatabaseStorage();
