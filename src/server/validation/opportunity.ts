import { z } from "zod";

export const OPPORTUNITY_TYPES = [
  "INTERNSHIP",
  "HACKATHON",
  "CERTIFICATION",
] as const;

// Query schema for the public listing endpoint. All fields optional; coerced
// and bounded server-side to prevent abuse.
export const opportunityQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  type: z.enum(OPPORTUNITY_TYPES).optional(),
  cursor: z.string().cuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type OpportunityQuery = z.infer<typeof opportunityQuerySchema>;

// Create schema for privileged content creation (MODERATOR+).
export const opportunityCreateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(5000),
  type: z.enum(OPPORTUNITY_TYPES),
  organization: z.string().trim().min(2).max(120),
  applyLink: z.string().trim().url().max(2048),
  deadline: z.coerce.date().refine((d) => d.getTime() > Date.now(), {
    message: "Deadline must be in the future",
  }),
});

export type OpportunityCreateInput = z.infer<typeof opportunityCreateSchema>;
