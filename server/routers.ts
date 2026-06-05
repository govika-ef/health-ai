import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import {
  getUserConsultations,
  getConsultationById,
  createConsultation,
  getConsultationMessages,
  addConsultationMessage,
  getSpecialistRecommendations,
  addSpecialistRecommendation,
} from "./db";
import { invokeLLM, type Message } from "./_core/llm";
import { TRPCError } from "@trpc/server";


export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Health consultation routers
  consultation: router({
    /**
     * Analyze symptoms and provide AI-generated diagnosis and specialist recommendations
     */
    analyzeSymptoms: protectedProcedure
      .input(
        z.object({
          symptoms: z.array(z.string()).min(1, "At least one symptom is required"),
          duration: z.string().optional(),
          severity: z.enum(["mild", "moderate", "severe"]).optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          const symptomsText = input.symptoms.join(", ");
          const durationText = input.duration ? ` for ${input.duration}` : "";
          const severityText = input.severity ? ` (severity: ${input.severity})` : "";

          const systemPrompt = `You are a knowledgeable health information assistant. Analyze the following symptoms and provide:
1. Possible conditions (list 3-5 most likely conditions)
2. Severity assessment (mild, moderate, severe)
3. Recommended specialist type to consult
4. General information about each condition
5. When to seek emergency care

Format your response as JSON with keys: conditions (array with name, description, likelihood), severity, specialist, emergencyWarning.
IMPORTANT: Always remind that this is not a medical diagnosis and they must consult a real doctor.`;

          const response = await invokeLLM({
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: `Patient symptoms: ${symptomsText}${durationText}${severityText}`,
              },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "symptom_analysis",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    conditions: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          name: { type: "string" },
                          description: { type: "string" },
                          likelihood: { type: "string", enum: ["high", "medium", "low"] },
                        },
                        required: ["name", "description", "likelihood"],
                      },
                    },
                    severity: { type: "string", enum: ["mild", "moderate", "severe"] },
                    specialist: { type: "string" },
                    emergencyWarning: { type: "string" },
                  },
                  required: ["conditions", "severity", "specialist", "emergencyWarning"],
                  additionalProperties: false,
                },
              },
            },
          });

          const aiContent = response.choices[0]?.message.content;
          if (!aiContent || typeof aiContent !== "string") {
            throw new Error("No response from AI");
          }

          const analysisData = JSON.parse(aiContent);

          // Save consultation to database
          const consultation = await createConsultation(ctx.user.id, {
            type: "symptom_check",
            title: `Symptom Check: ${input.symptoms.slice(0, 2).join(", ")}${input.symptoms.length > 2 ? "..." : ""}`,
            description: `Symptoms: ${symptomsText}`,
            symptoms: JSON.stringify(input.symptoms),
            severity: analysisData.severity,
            possibleConditions: JSON.stringify(analysisData.conditions),
            specialistRecommendation: analysisData.specialist,
            aiResponse: aiContent,
          });

          // Add specialist recommendation
          if (consultation) {
            const consultationId = (consultation as any).insertId || consultation;
            if (consultationId) {
              await addSpecialistRecommendation(
                consultationId,
                analysisData.specialist,
                `Recommended for: ${input.symptoms.join(", ")}`
              );
            }
          }

          const consultationId = (consultation as any)?.insertId || consultation;
          return {
            consultationId,
            analysis: analysisData,
          };
        } catch (error) {
          console.error("Error analyzing symptoms:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to analyze symptoms. Please try again.",
          });
        }
      }),

    /**
     * Generate personalized treatment plan
     */
    generateTreatmentPlan: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1, "Name is required"),
          age: z.number().min(1).max(150),
          medicalProblem: z.string().min(1, "Medical problem is required"),
          existingConditions: z.array(z.string()).optional(),
          currentMedications: z.array(z.string()).optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          const systemPrompt = `You are a health information specialist. Create a personalized treatment plan for the patient with the following details:
Generate a comprehensive treatment plan that includes:
1. Understanding of the condition
2. Step-by-step treatment approach
3. Medication suggestions (with disclaimers)
4. Lifestyle modifications
5. When to seek emergency care
6. Follow-up recommendations

Format as JSON with keys: overview, steps (array of treatment steps), medications (array with name, purpose, notes), lifestyle, emergencyWarning, followUp.
IMPORTANT: Include clear disclaimers that this is not medical advice and they must consult their doctor.`;

          const existingText = input.existingConditions?.length
            ? `\nExisting conditions: ${input.existingConditions.join(", ")}`
            : "";
          const medicationsText = input.currentMedications?.length
            ? `\nCurrent medications: ${input.currentMedications.join(", ")}`
            : "";

          const response = await invokeLLM({
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: `Patient: ${input.name}, Age: ${input.age}\nMedical Problem: ${input.medicalProblem}${existingText}${medicationsText}`,
              },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "treatment_plan",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    overview: { type: "string" },
                    steps: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          step: { type: "number" },
                          title: { type: "string" },
                          description: { type: "string" },
                          duration: { type: "string" },
                        },
                        required: ["step", "title", "description"],
                      },
                    },
                    medications: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          name: { type: "string" },
                          purpose: { type: "string" },
                          notes: { type: "string" },
                        },
                        required: ["name", "purpose"],
                      },
                    },
                    lifestyle: {
                      type: "array",
                      items: { type: "string" },
                    },
                    emergencyWarning: { type: "string" },
                    followUp: { type: "string" },
                  },
                  required: ["overview", "steps", "medications", "lifestyle", "emergencyWarning", "followUp"],
                  additionalProperties: false,
                },
              },
            },
          });

          const aiContent = response.choices[0]?.message.content;
          if (!aiContent || typeof aiContent !== "string") {
            throw new Error("No response from AI");
          }

          const planData = JSON.parse(aiContent);

          // Save consultation to database
          const consultation = await createConsultation(ctx.user.id, {
            type: "treatment_plan",
            title: `Treatment Plan: ${input.medicalProblem}`,
            description: `For ${input.name}, age ${input.age}`,
            patientName: input.name,
            patientAge: input.age,
            medicalProblem: input.medicalProblem,
            treatmentPlan: JSON.stringify(planData),
            emergencyGuidance: planData.emergencyWarning,
            aiResponse: aiContent,
          });

          const consultationId = (consultation as any)?.insertId || consultation;
          return {
            consultationId,
            plan: planData,
          };
        } catch (error) {
          console.error("Error generating treatment plan:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to generate treatment plan. Please try again.",
          });
        }
      }),

    /**
     * Get all consultations for the current user
     */
    getHistory: protectedProcedure.query(async ({ ctx }) => {
      try {
        const consultations = await getUserConsultations(ctx.user.id);
        return consultations;
      } catch (error) {
        console.error("Error fetching consultation history:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch consultation history",
        });
      }
    }),

    /**
     * Get a specific consultation by ID
     */
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        try {
          const consultation = await getConsultationById(input.id, ctx.user.id);
          if (!consultation) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Consultation not found",
            });
          }
          return consultation;
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          console.error("Error fetching consultation:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to fetch consultation",
          });
        }
      }),

    /**
     * Get messages for a consultation
     */
    getMessages: protectedProcedure
      .input(z.object({ consultationId: z.number() }))
      .query(async ({ ctx, input }) => {
        try {
          // Verify consultation belongs to user
          const consultation = await getConsultationById(input.consultationId, ctx.user.id);
          if (!consultation) {
            throw new TRPCError({
              code: "FORBIDDEN",
              message: "Access denied",
            });
          }

          const messages = await getConsultationMessages(input.consultationId);
          return messages;
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          console.error("Error fetching messages:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to fetch messages",
          });
        }
      }),

    /**
     * Add a message to a consultation (for AI chat)
     */
    addMessage: protectedProcedure
      .input(
        z.object({
          consultationId: z.number(),
          role: z.enum(["user", "assistant"]),
          content: z.string().min(1),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          // Verify consultation belongs to user
          const consultation = await getConsultationById(input.consultationId, ctx.user.id);
          if (!consultation) {
            throw new TRPCError({
              code: "FORBIDDEN",
              message: "Access denied",
            });
          }

          const result = await addConsultationMessage(
            input.consultationId,
            input.role,
            input.content
          );
          return result;
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          console.error("Error adding message:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to add message",
          });
        }
      }),

    /**
     * Chat with AI about a consultation
     */
    chat: protectedProcedure
      .input(
        z.object({
          consultationId: z.number(),
          message: z.string().min(1),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          // Verify consultation belongs to user
          const consultation = await getConsultationById(input.consultationId, ctx.user.id);
          if (!consultation) {
            throw new TRPCError({
              code: "FORBIDDEN",
              message: "Access denied",
            });
          }

          // Save user message
          await addConsultationMessage(input.consultationId, "user", input.message);

          // Get conversation history
          const messages = await getConsultationMessages(input.consultationId);

          // Build context from consultation
          let consultationContext = "";
          if (consultation.type === "symptom_check") {
            consultationContext = `Previous consultation: Symptom check for ${consultation.symptoms}. Analysis: ${consultation.possibleConditions}`;
          } else if (consultation.type === "treatment_plan") {
            consultationContext = `Previous consultation: Treatment plan for ${consultation.medicalProblem} for patient ${consultation.patientName}, age ${consultation.patientAge}. Plan: ${consultation.treatmentPlan}`;
          }

          // Call AI with conversation history
          const systemPrompt = `You are a helpful health information assistant. You have access to the patient's previous consultation:
${consultationContext}

Answer follow-up questions about their health consultation. Always remind them to consult a real doctor for medical decisions.`;

          const conversationMessages: Array<{ role: "user" | "assistant"; content: string }> = messages.map((msg) => ({
            role: msg.role as "user" | "assistant",
            content: msg.content,
          }));

          const response = await invokeLLM({
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              ...(conversationMessages as any[]),
            ],
          });

          const responseContent = response.choices[0]?.message.content;
          const aiContent = typeof responseContent === "string" ? responseContent : "";

          // Save AI response
          await addConsultationMessage(input.consultationId, "assistant", aiContent);

          return {
            message: aiContent,
          };
        } catch (error) {
          console.error("Error in chat:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to process chat message",
          });
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
