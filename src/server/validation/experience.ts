import { ExperienceOutcome } from "@prisma/client";
import { z } from "zod";

export const experienceCreateSchema = z.object({
  company: z.string().trim().min(2).max(120),
  role: z.string().trim().min(2).max(120),
  interviewRounds: z.coerce.number().int().min(1).max(20),
  questionsAsked: z.string().trim().min(10).max(8000),
  preparationStrategy: z.string().trim().min(10).max(8000),
  tips: z.string().trim().min(5).max(4000),
  outcome: z.nativeEnum(ExperienceOutcome),
});

export type ExperienceCreateInput = z.infer<typeof experienceCreateSchema>;

export const experienceQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  cursor: z.string().cuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type ExperienceQuery = z.infer<typeof experienceQuerySchema>;
