import { db } from "./db";
import { participants, weeklyCheckins, challenges, challengeCoaches } from "@shared/schema";
import { users } from "@shared/models/auth";
import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";

export async function seedDatabase() {
  const existingUsers = await db.select({ count: sql<number>`count(*)` }).from(users);
  if (Number(existingUsers[0].count) > 0) return;

  const defaultHash = await bcrypt.hash("Password1", 10);

  const [coach] = await db.insert(users).values({
    email: "coach@417athletics.com",
    passwordHash: defaultHash,
    firstName: "Coach",
    lastName: "Admin",
    role: "owner",
  }).returning();

  const [challenge] = await db.insert(challenges).values({
    ownerUserId: coach.id,
    name: "417 Nutrition Challenge",
    accessCode: "417FIT",
    durationWeeks: 6,
  }).returning();

  await db.insert(challengeCoaches).values({
    challengeId: challenge.id,
    userId: coach.id,
  });

  const memberEmails = [
    { email: "sarah@example.com", name: "Sarah Mitchell" },
    { email: "zach@example.com", name: "Zach Wiese" },
    { email: "kara@example.com", name: "Kara Johnson" },
    { email: "tyler@example.com", name: "Tyler Brooks" },
  ];

  for (const m of memberEmails) {
    await db.insert(users).values({
      email: m.email,
      passwordHash: defaultHash,
      firstName: m.name.split(" ")[0],
      lastName: m.name.split(" ")[1],
      role: "member",
    });
  }

  const seedParticipants = [
    {
      challengeId: challenge.id,
      email: "sarah@example.com",
      name: "Sarah Mitchell",
      ageRange: "25-34",
      gender: "Female",
      baselineWeight: 148.0,
      baselineRestingHr: 62,
      classesPerWeek: "4-5",
      sleepDuration: "7-8",
      sleepQuality: 7,
      energyLevel: 6,
      dailyStress: 5,
      nutritionConfidence: 4,
      wholeFoodsDays: "4-5",
      alcoholDays: "0-1",
      restaurantMeals: "2-3",
      lifeFactors: ["High work stress"],
      primaryGoal: "Fat loss",
    },
    {
      challengeId: challenge.id,
      email: "zach@example.com",
      name: "Zach Wiese",
      ageRange: "25-34",
      gender: "Male",
      baselineWeight: 185.0,
      baselineRestingHr: 58,
      classesPerWeek: "5+",
      sleepDuration: "7-8",
      sleepQuality: 7,
      energyLevel: 7,
      dailyStress: 4,
      nutritionConfidence: 5,
      wholeFoodsDays: "4-5",
      alcoholDays: "0-1",
      restaurantMeals: "2-3",
      lifeFactors: ["None of the above"],
      primaryGoal: "Improved energy/performance",
    },
    {
      challengeId: challenge.id,
      email: "kara@example.com",
      name: "Kara Johnson",
      ageRange: "25-34",
      gender: "Female",
      baselineWeight: 135.0,
      baselineRestingHr: 60,
      classesPerWeek: "4-5",
      sleepDuration: "7-8",
      sleepQuality: 8,
      energyLevel: 8,
      dailyStress: 3,
      nutritionConfidence: 6,
      wholeFoodsDays: "6-7",
      alcoholDays: "0-1",
      restaurantMeals: "0-1",
      lifeFactors: ["None of the above"],
      primaryGoal: "Consistency & Habits",
    },
    {
      challengeId: challenge.id,
      email: "tyler@example.com",
      name: "Tyler Brooks",
      ageRange: "35-44",
      gender: "Male",
      baselineWeight: 210.0,
      baselineRestingHr: 68,
      classesPerWeek: "2-3",
      sleepDuration: "5-6",
      sleepQuality: 5,
      energyLevel: 5,
      dailyStress: 7,
      nutritionConfidence: 3,
      wholeFoodsDays: "2-3",
      alcoholDays: "2-3",
      restaurantMeals: "4-5",
      lifeFactors: ["High work stress", "Frequent travel"],
      primaryGoal: "Health markers (sleep, stress, body weight, heart rate)",
    },
  ];

  const inserted = await db.insert(participants).values(seedParticipants).returning();
  console.log(`Seeded ${inserted.length} participants`);

  const seedCheckins = [
    { participantId: inserted[0].id, weekNumber: 1, nutritionDescription: "Focused on meal prepping Sunday. Had chicken, rice, and veggies for most lunches. Struggled with snacking after work.", winsAndStruggles: "WIN: Meal prepped for the first time! STRUGGLE: Still reaching for chips when stressed.", coachQuestions: "What are some good high-protein snacks?", bodyweight: 147.2, restingHr: 61, energy: 7, sleepQuality: 7, stress: 5, classesAttended: "4-5", sleepDuration: "7-8", alcoholDays: "0", nutritionAdherence: "Most days" },
    { participantId: inserted[1].id, weekNumber: 1, nutritionDescription: "Ate mostly whole foods. Cooked all dinners at home. Still need to cut back on eating out for lunch.", winsAndStruggles: "WIN: Cooked every dinner at home. STRUGGLE: Lunch is still inconsistent.", coachQuestions: "Quick lunch ideas I can prep?", bodyweight: 184.0, restingHr: 57, energy: 7, sleepQuality: 7, stress: 4, classesAttended: "5+", sleepDuration: "7-8", alcoholDays: "0", nutritionAdherence: "Most days" },
    { participantId: inserted[2].id, weekNumber: 1, nutritionDescription: "Great week overall. Stayed consistent with whole foods and tried new recipes.", winsAndStruggles: "WIN: Tried 3 new recipes. STRUGGLE: Got bored with same meals by Thursday.", coachQuestions: "Recipe variety ideas?", bodyweight: 134.5, restingHr: 59, energy: 8, sleepQuality: 8, stress: 3, classesAttended: "4-5", sleepDuration: "7-8", alcoholDays: "0", nutritionAdherence: "Most days" },
    { participantId: inserted[3].id, weekNumber: 1, nutritionDescription: "Traveled Mon-Wed, ate at restaurants every meal. Better Thu-Sun at home.", winsAndStruggles: "WIN: Aware of my patterns now. STRUGGLE: Travel makes healthy eating very difficult.", coachQuestions: "Strategies for eating healthy while traveling?", bodyweight: 209.0, restingHr: 67, energy: 5, sleepQuality: 5, stress: 7, classesAttended: "0-1", sleepDuration: "5-6", alcoholDays: "2-3", nutritionAdherence: "Very few days" },
  ];

  await db.insert(weeklyCheckins).values(seedCheckins);
  console.log(`Seeded ${seedCheckins.length} check-ins`);
  console.log(`Coach login: coach@417athletics.com / Password1`);
  console.log(`Challenge access code: 417FIT`);
}
