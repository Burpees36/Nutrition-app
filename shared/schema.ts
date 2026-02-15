import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, real, timestamp, serial } from "drizzle-orm/pg-core";

import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const challenges = pgTable("challenges", {
  id: serial("id").primaryKey(),
  ownerUserId: varchar("owner_user_id").notNull(),
  name: text("name").notNull(),
  accessCode: varchar("access_code").notNull().unique(),
  durationWeeks: integer("duration_weeks").notNull().default(4),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const participants = pgTable("participants", {
  id: serial("id").primaryKey(),
  challengeId: integer("challenge_id").references(() => challenges.id),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  ageRange: text("age_range").notNull(),
  gender: text("gender").notNull(),
  baselineWeight: real("baseline_weight").notNull(),
  baselineRestingHr: integer("baseline_resting_hr"),
  classesPerWeek: text("classes_per_week").notNull(),
  sleepDuration: text("sleep_duration").notNull(),
  sleepQuality: integer("sleep_quality").notNull(),
  energyLevel: integer("energy_level").notNull(),
  dailyStress: integer("daily_stress").notNull(),
  nutritionConfidence: integer("nutrition_confidence").notNull(),
  wholeFoodsDays: text("whole_foods_days").notNull(),
  alcoholDays: text("alcohol_days").notNull(),
  restaurantMeals: text("restaurant_meals").notNull(),
  lifeFactors: text("life_factors").array().notNull(),
  primaryGoal: text("primary_goal").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const weeklyCheckins = pgTable("weekly_checkins", {
  id: serial("id").primaryKey(),
  participantId: integer("participant_id").notNull().references(() => participants.id),
  weekNumber: integer("week_number").notNull(),
  nutritionDescription: text("nutrition_description").notNull(),
  winsAndStruggles: text("wins_and_struggles").notNull(),
  coachQuestions: text("coach_questions").notNull(),
  bodyweight: real("bodyweight").notNull(),
  restingHr: integer("resting_hr"),
  energy: integer("energy").notNull(),
  sleepQuality: integer("sleep_quality").notNull(),
  stress: integer("stress").notNull(),
  classesAttended: text("classes_attended").notNull(),
  sleepDuration: text("sleep_duration").notNull(),
  alcoholDays: text("alcohol_days").notNull(),
  nutritionAdherence: text("nutrition_adherence").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  senderUserId: varchar("sender_user_id").notNull(),
  participantId: integer("participant_id").notNull().references(() => participants.id),
  body: text("body").notNull(),
  fromCoach: integer("from_coach").notNull().default(1),
  read: integer("read").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertChallengeSchema = createInsertSchema(challenges).omit({
  id: true,
  createdAt: true,
});

export const insertParticipantSchema = createInsertSchema(participants).omit({
  id: true,
  createdAt: true,
});

export const insertWeeklyCheckinSchema = createInsertSchema(weeklyCheckins).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type Challenge = typeof challenges.$inferSelect;
export type InsertChallenge = z.infer<typeof insertChallengeSchema>;
export type InsertParticipant = z.infer<typeof insertParticipantSchema>;
export type Participant = typeof participants.$inferSelect;
export type InsertWeeklyCheckin = z.infer<typeof insertWeeklyCheckinSchema>;
export type WeeklyCheckin = typeof weeklyCheckins.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export * from "./models/auth";
export { z };
