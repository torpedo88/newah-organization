import { z } from "zod";
import {
  BRATABANDHA_MAX_GUESTS,
  BRATABANDHA_MAX_PARTICIPANTS,
  packageCents,
} from "@/lib/constants/bratabandha";
import { emailProblem, isValidPhone } from "@/lib/validation/contact";

/**
 * Ihi / Ketaa Pooja registration: one parent or guardian registers a
 * household's one or two participants. Same consent, phone/email and
 * submissionId rules as the Mha Puja schema.
 */
export const bratabandhaRegistrationSchema = z
  .object({
    fullName: z.string().trim().max(100, "Name must be less than 100 characters").optional(),
    phone: z.string().trim().optional(),
    email: z.string().email("Please enter a valid email").trim().toLowerCase().optional(),
    participants: z
      .array(
        z.object({
          name: z.string().trim().max(100, "Name must be less than 100 characters"),
          ceremony: z.enum(["ihi", "ketaa"]),
        }),
      )
      .min(1, "Add at least one participant")
      .max(
        BRATABANDHA_MAX_PARTICIPANTS,
        `For more than ${BRATABANDHA_MAX_PARTICIPANTS} participants, please contact the organizers`,
      ),
    guestCount: z
      .number()
      .int("Please enter a whole number")
      .min(0, "Count cannot be negative")
      .max(BRATABANDHA_MAX_GUESTS, `Please contact us for more than ${BRATABANDHA_MAX_GUESTS} guests`),
    consentGiven: z.boolean().optional(),
    submissionId: z.string().uuid().optional(),
  })
  .superRefine((data, ctx) => {
    const fail = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

    if (!data.fullName || data.fullName.trim().length < 2) fail(["fullName"], "Please enter your name");
    if (!data.phone || !isValidPhone(data.phone)) fail(["phone"], "Please enter a 10-digit US phone number");
    const emailIssue = emailProblem(data.email ?? "");
    if (emailIssue) fail(["email"], emailIssue);

    data.participants.forEach((p, i) => {
      if (p.name.trim().length < 2) fail(["participants", i, "name"], "Please enter the participant's name");
    });

    const { ihi, ketaa } = ceremonyCounts(data.participants);
    if (data.participants.length > 0 && packageCents(ihi, ketaa) === null) {
      fail(["participants"], "This combination has no listed price. Please contact the organizers.");
    }

    if (data.consentGiven !== true) fail(["consentGiven"], "Please agree before submitting");
  });

export type BratabandhaRegistration = z.infer<typeof bratabandhaRegistrationSchema>;

export function ceremonyCounts(participants: { ceremony: "ihi" | "ketaa" }[]) {
  return {
    ihi: participants.filter((p) => p.ceremony === "ihi").length,
    ketaa: participants.filter((p) => p.ceremony === "ketaa").length,
  };
}
