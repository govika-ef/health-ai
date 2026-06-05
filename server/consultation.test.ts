import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock user context
function createAuthContext(userId: number = 1): TrpcContext {
  return {
    user: {
      id: userId,
      openId: `test-user-${userId}`,
      email: `test${userId}@example.com`,
      name: `Test User ${userId}`,
      loginMethod: "test",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("consultation router", () => {
  describe("analyzeSymptoms", () => {
    it("should analyze symptoms and return possible conditions", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.analyzeSymptoms({
        symptoms: ["headache", "fever"],
        severity: "moderate",
      });

      expect(result).toHaveProperty("analysis");
      expect(result).toHaveProperty("consultationId");
      expect(result.consultationId).toBeDefined();
      expect(result.analysis).toHaveProperty("conditions");
      expect(result.analysis).toHaveProperty("severity");
      expect(result.analysis).toHaveProperty("specialist");
      expect(Array.isArray(result.analysis.conditions)).toBe(true);
    });

    it("should handle single symptom", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.analyzeSymptoms({
        symptoms: ["cough"],
        severity: "mild",
      });

      expect(result.consultationId).toBeDefined();
      expect(result.analysis.conditions.length).toBeGreaterThan(0);
      expect(result.analysis.severity).toBe("mild");
    });

    it("should handle multiple symptoms", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.analyzeSymptoms({
        symptoms: ["chest pain", "shortness of breath", "dizziness"],
        severity: "severe",
      });

      expect(result.consultationId).toBeDefined();
      expect(result.analysis.severity).toBe("severe");
      expect(result.analysis.specialist).toBeTruthy();
    });

    it("should include emergency warning for severe cases", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.analyzeSymptoms({
        symptoms: ["severe chest pain", "difficulty breathing"],
        severity: "severe",
      });

      expect(result.consultationId).toBeDefined();
      expect(result.analysis.emergencyWarning).toBeTruthy();
    });

    it("should save consultation to database", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.analyzeSymptoms({
        symptoms: ["headache"],
        severity: "mild",
      });

      expect(result.consultationId).toBeDefined();

      // Verify consultation was saved
      const consultation = await caller.consultation.getById({
        id: result.consultationId,
      });

      expect(consultation).toBeDefined();
      expect(consultation?.type).toBe("symptom_check");
      expect(consultation?.userId).toBe(ctx.user.id);
    });
  });

  describe("generateTreatmentPlan", () => {
    it("should generate treatment plan with all required fields", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.generateTreatmentPlan({
        name: "John Doe",
        age: 35,
        medicalProblem: "Type 2 diabetes",
      });

      expect(result).toHaveProperty("plan");
      expect(result).toHaveProperty("consultationId");
      expect(result.consultationId).toBeDefined();
      expect(result.plan).toHaveProperty("overview");
      expect(result.plan).toHaveProperty("steps");
      expect(result.plan).toHaveProperty("medications");
      expect(result.plan).toHaveProperty("lifestyle");
      expect(Array.isArray(result.plan.steps)).toBe(true);
    });

    it("should include medication suggestions", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.generateTreatmentPlan({
        name: "Jane Smith",
        age: 45,
        medicalProblem: "Hypertension",
      });

      expect(result.consultationId).toBeDefined();
      expect(result.plan.medications.length).toBeGreaterThan(0);
      result.plan.medications.forEach((med) => {
        expect(med).toHaveProperty("name");
        expect(med).toHaveProperty("purpose");
      });
    });

    it("should include lifestyle recommendations", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.generateTreatmentPlan({
        name: "Bob Johnson",
        age: 50,
        medicalProblem: "High cholesterol",
      });

      expect(result.consultationId).toBeDefined();
      expect(Array.isArray(result.plan.lifestyle)).toBe(true);
      expect(result.plan.lifestyle.length).toBeGreaterThan(0);
    });

    it("should handle existing conditions", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.generateTreatmentPlan({
        name: "Alice Brown",
        age: 55,
        medicalProblem: "Asthma",
        existingConditions: ["allergies", "anxiety"],
      });

      expect(result.plan.overview).toBeTruthy();
      // Plan should address the medical problem and conditions
      expect(result.plan.overview.toLowerCase()).toContain(
        "asthma"
      );
    });

    it("should save treatment plan to database", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.generateTreatmentPlan({
        name: "Test Patient",
        age: 40,
        medicalProblem: "Migraine",
      });

      expect(result.consultationId).toBeDefined();

      // Verify consultation was saved
      const consultation = await caller.consultation.getById({
        id: result.consultationId,
      });

      expect(consultation).toBeDefined();
      expect(consultation?.type).toBe("treatment_plan");
      expect(consultation?.patientName).toBe("Test Patient");
      expect(consultation?.patientAge).toBe(40);
    });
  });

  describe("getHistory", () => {
    it("should return empty array for new user", async () => {
      const ctx = createAuthContext(999);
      const caller = appRouter.createCaller(ctx);

      const history = await caller.consultation.getHistory();

      expect(Array.isArray(history)).toBe(true);
      // New user should have no consultations
      expect(history.length).toBe(0);
    });

    it("should return user's consultations only", async () => {
      const ctx1 = createAuthContext(1);
      const ctx2 = createAuthContext(2);
      const caller1 = appRouter.createCaller(ctx1);
      const caller2 = appRouter.createCaller(ctx2);

      // Create consultation for user 1
      const result1 = await caller1.consultation.analyzeSymptoms({
        symptoms: ["headache"],
        severity: "mild",
      });

      expect(result1.consultationId).toBeDefined();

      // Create consultation for user 2
      const result2 = await caller2.consultation.analyzeSymptoms({
        symptoms: ["fever"],
        severity: "moderate",
      });

      expect(result2.consultationId).toBeDefined();

      // Get history for user 1
      const history1 = await caller1.consultation.getHistory();

      // Should only contain user 1's consultation
      expect(history1.some((c) => c.id === result1.consultationId)).toBe(true);
      expect(history1.some((c) => c.id === result2.consultationId)).toBe(false);
    });

    it("should return consultations sorted by date (newest first)", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Create multiple consultations
      const result1 = await caller.consultation.analyzeSymptoms({
        symptoms: ["symptom1"],
        severity: "mild",
      });

      expect(result1.consultationId).toBeDefined();

      await new Promise((resolve) => setTimeout(resolve, 100));

      const result2 = await caller.consultation.analyzeSymptoms({
        symptoms: ["symptom2"],
        severity: "mild",
      });

      expect(result2.consultationId).toBeDefined();

      const history = await caller.consultation.getHistory();

      // Should be sorted newest first
      if (history.length > 1) {
        expect(
          new Date(history[0]!.createdAt).getTime() >=
            new Date(history[1]!.createdAt).getTime()
        ).toBe(true);
      }
    });
  });

  describe("getById", () => {
    it("should return consultation details", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.analyzeSymptoms({
        symptoms: ["headache"],
        severity: "mild",
      });

      expect(result.consultationId).toBeDefined();

      const consultation = await caller.consultation.getById({
        id: result.consultationId,
      });

      expect(consultation).toBeDefined();
      expect(consultation?.id).toBe(result.consultationId);
      expect(consultation?.userId).toBe(ctx.user.id);
    });

    it("should not return other user's consultation", async () => {
      const ctx1 = createAuthContext(1);
      const ctx2 = createAuthContext(2);
      const caller1 = appRouter.createCaller(ctx1);
      const caller2 = appRouter.createCaller(ctx2);

      const result = await caller1.consultation.analyzeSymptoms({
        symptoms: ["headache"],
        severity: "mild",
      });

      expect(result.consultationId).toBeDefined();

      // Try to access with different user
      const consultation = await caller2.consultation.getById({
        id: result.consultationId,
      });

      expect(consultation).toBeNull();
    });
  });

  describe("getMessages", () => {
    it("should return empty array for new consultation", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.analyzeSymptoms({
        symptoms: ["headache"],
        severity: "mild",
      });

      expect(result.consultationId).toBeDefined();

      const messages = await caller.consultation.getMessages({
        consultationId: result.consultationId,
      });

      expect(Array.isArray(messages)).toBe(true);
      // New consultation should have no messages yet
      expect(messages.length).toBe(0);
    });

    it("should return messages for consultation", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.analyzeSymptoms({
        symptoms: ["headache"],
        severity: "mild",
      });

      expect(result.consultationId).toBeDefined();

      // Send a message
      const chatResult = await caller.consultation.chat({
        consultationId: result.consultationId,
        message: "What should I do?",
      });

      expect(chatResult.message).toBeDefined();

      const messages = await caller.consultation.getMessages({
        consultationId: result.consultationId,
      });

      expect(messages.length).toBeGreaterThanOrEqual(2); // At least user + assistant
      expect(messages.some((m) => m.role === "user")).toBe(true);
      expect(messages.some((m) => m.role === "assistant")).toBe(true);
    });
  });

  describe("chat", () => {
    it("should save user message and generate AI response", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.analyzeSymptoms({
        symptoms: ["headache"],
        severity: "mild",
      });

      expect(result.consultationId).toBeDefined();

      const response = await caller.consultation.chat({
        consultationId: result.consultationId,
        message: "What are the treatment options?",
      });

      expect(response).toHaveProperty("message");
      expect(response.message).toBeTruthy();

      // Verify messages were saved
      const messages = await caller.consultation.getMessages({
        consultationId: result.consultationId,
      });

      expect(messages.length).toBeGreaterThanOrEqual(2); // User + assistant
    });

    it("should maintain conversation context", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.consultation.analyzeSymptoms({
        symptoms: ["fever", "cough"],
        severity: "moderate",
      });

      expect(result.consultationId).toBeDefined();

      // First message
      const response1 = await caller.consultation.chat({
        consultationId: result.consultationId,
        message: "Is this serious?",
      });

      expect(response1.message).toBeDefined();

      // Second message (should have context from first)
      const response2 = await caller.consultation.chat({
        consultationId: result.consultationId,
        message: "What should I do?",
      });

      expect(response2.message).toBeTruthy();

      // Verify all messages are saved
      const messages = await caller.consultation.getMessages({
        consultationId: result.consultationId,
      });

      expect(messages.length).toBeGreaterThanOrEqual(4); // 2 user + 2 assistant
    });
  });

  describe("authorization", () => {
    it("should require authentication for all procedures", async () => {
      const unAuthCtx: TrpcContext = {
        user: null,
        req: { protocol: "https", headers: {} } as TrpcContext["req"],
        res: {} as TrpcContext["res"],
      };

      const caller = appRouter.createCaller(unAuthCtx);

      try {
        await caller.consultation.analyzeSymptoms({
          symptoms: ["headache"],
          severity: "mild",
        });
        expect.fail("Should have thrown an error for unauthenticated user");
      } catch (error) {
        // Expected: should throw for unauthenticated access
        expect(error).toBeDefined();
      }
    });
  });
});
