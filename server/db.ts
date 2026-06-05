import { eq, and, desc, asc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, consultations, consultationMessages, specialistRecommendations, type InsertConsultation } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * Get all consultations for a user
 */
export async function getUserConsultations(userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get consultations: database not available");
    return [];
  }

  try {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (result.length === 0) return [];

    return await db
      .select()
      .from(consultations)
      .where(eq(consultations.userId, userId))
      .orderBy(desc(consultations.createdAt));
  } catch (error) {
    console.error("[Database] Failed to get consultations:", error);
    throw error;
  }
}

/**
 * Get a specific consultation by ID
 */
export async function getConsultationById(consultationId: number, userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get consultation: database not available");
    return undefined;
  }

  try {
    const result = await db
      .select()
      .from(consultations)
      .where(
        and(
          eq(consultations.id, consultationId),
          eq(consultations.userId, userId)
        )
      )
      .limit(1);

    return result.length > 0 ? result[0] : undefined;
  } catch (error) {
    console.error("[Database] Failed to get consultation:", error);
    throw error;
  }
}

/**
 * Create a new consultation
 */
export async function createConsultation(
  userId: number,
  data: Omit<InsertConsultation, "userId">
) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create consultation: database not available");
    return undefined;
  }

  try {
    // Use insertInto with returning to get the inserted ID
    const result = await db
      .insert(consultations)
      .values({
        ...data,
        userId,
      })
      .$returningId();

    // The result should be an array with the inserted row
    if (Array.isArray(result) && result.length > 0) {
      const insertedId = (result[0] as any)?.id || (result as any)?.insertId;
      if (insertedId) {
        return insertedId;
      }
    }

    // Fallback: try to get insertId from the result object
    const insertId = (result as any)?.insertId;
    if (insertId) {
      return insertId;
    }

    console.error("[Database] Could not extract ID from insert result:", result);
    return undefined;
  } catch (error) {
    console.error("[Database] Failed to create consultation:", error);
    throw error;
  }
}

/**
 * Get messages for a consultation
 */
export async function getConsultationMessages(consultationId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get messages: database not available");
    return [];
  }

  try {
    return await db
      .select()
      .from(consultationMessages)
      .where(eq(consultationMessages.consultationId, consultationId))
      .orderBy(asc(consultationMessages.createdAt));
  } catch (error) {
    console.error("[Database] Failed to get messages:", error);
    throw error;
  }
}

/**
 * Add a message to a consultation
 */
export async function addConsultationMessage(
  consultationId: number,
  role: "user" | "assistant",
  content: string
) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot add message: database not available");
    return undefined;
  }

  try {
    const result = await db.insert(consultationMessages).values({
      consultationId,
      role,
      content,
    });
    return result;
  } catch (error) {
    console.error("[Database] Failed to add message:", error);
    throw error;
  }
}

/**
 * Get specialist recommendations for a consultation
 */
export async function getSpecialistRecommendations(consultationId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get recommendations: database not available");
    return [];
  }

  try {
    return await db
      .select()
      .from(specialistRecommendations)
      .where(eq(specialistRecommendations.consultationId, consultationId));
  } catch (error) {
    console.error("[Database] Failed to get recommendations:", error);
    throw error;
  }
}

/**
 * Add specialist recommendation
 */
export async function addSpecialistRecommendation(
  consultationId: number,
  specialistType: string,
  reason?: string
) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot add recommendation: database not available");
    return undefined;
  }

  try {
    const result = await db.insert(specialistRecommendations).values({
      consultationId,
      specialistType,
      reason,
    });
    return result;
  } catch (error) {
    console.error("[Database] Failed to add recommendation:", error);
    throw error;
  }
}


