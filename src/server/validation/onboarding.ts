import { z } from "zod";

// Branch options are constrained server-side; the client renders the same list.
export const BRANCHES = [
  "Computer Science",
  "Information Technology",
  "Electronics",
  "Electrical",
  "Mechanical",
  "Civil",
  "Chemical",
  "Aerospace",
  "Biotechnology",
  "Other",
] as const;

export const onboardingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters"),
  year: z
    .coerce.number()
    .int("Year must be a whole number")
    .min(1, "Year must be between 1 and 5")
    .max(5, "Year must be between 1 and 5"),
  branch: z.enum(BRANCHES, {
    errorMap: () => ({ message: "Select a valid branch" }),
  }),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
