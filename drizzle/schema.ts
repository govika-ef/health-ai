import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Consultations table: stores symptom checks and treatment plans
 */
export const consultations = mysqlTable("consultations", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  type: mysqlEnum("type", ["symptom_check", "treatment_plan"]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  
  // For symptom checks
  symptoms: text("symptoms"), // JSON array of symptoms
  severity: varchar("severity", { length: 50 }), // mild, moderate, severe
  possibleConditions: text("possibleConditions"), // JSON array of conditions with descriptions
  specialistRecommendation: varchar("specialistRecommendation", { length: 255 }),
  
  // For treatment plans
  patientName: varchar("patientName", { length: 255 }),
  patientAge: int("patientAge"),
  medicalProblem: text("medicalProblem"),
  treatmentPlan: text("treatmentPlan"), // JSON with steps, medications, lifestyle advice
  emergencyGuidance: text("emergencyGuidance"),
  
  // AI response metadata
  aiResponse: text("aiResponse"), // Full AI response for reference
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Consultation = typeof consultations.$inferSelect;
export type InsertConsultation = typeof consultations.$inferInsert;

/**
 * Consultation messages: stores AI chat history per consultation
 */
export const consultationMessages = mysqlTable("consultationMessages", {
  id: int("id").autoincrement().primaryKey(),
  consultationId: int("consultationId").notNull().references(() => consultations.id),
  role: mysqlEnum("role", ["user", "assistant"]).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ConsultationMessage = typeof consultationMessages.$inferSelect;
export type InsertConsultationMessage = typeof consultationMessages.$inferInsert;

/**
 * Specialist recommendations: stores specialist suggestions for clinics
 */
export const specialistRecommendations = mysqlTable("specialistRecommendations", {
  id: int("id").autoincrement().primaryKey(),
  consultationId: int("consultationId").notNull().references(() => consultations.id),
  specialistType: varchar("specialistType", { length: 255 }).notNull(),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SpecialistRecommendation = typeof specialistRecommendations.$inferSelect;
export type InsertSpecialistRecommendation = typeof specialistRecommendations.$inferInsert;