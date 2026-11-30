import { z } from "zod";
import { messages } from "@/lib/i18n/messages";
import { isGoodPassword } from "@/lib/auth/password-strength";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { isValidMoroccanPhone, phoneInvalidMessage } from "@/lib/validation/phone";

const v = messages.validation;

export const emailSchema = z
    .string()
    .trim()
    .min(1, v.required)
    .max(254, v.emailTooLong)
    .email(v.email);

/** Good is the minimum accepted level; Excellent (14+ characters) is optional. */
export const passwordSchema = z
    .string()
    .min(10, v.passwordMin)
    .max(128, v.passwordMax)
    .superRefine((password, context) => {
        if (password.length >= 10 && password.length <= 128 && !isGoodPassword(password)) {
            context.addIssue({ code: z.ZodIssueCode.custom, message: v.passwordGood });
        }
    });

/** The phone number is optional: empty is fine, anything typed must be a Moroccan number. */
export const phoneSchema = z
    .string()
    .trim()
    .max(30, v.phoneMax)
    .refine((phone) => phone === "" || isValidMoroccanPhone(phone), { message: phoneInvalidMessage.fr });

export const loginSchema = z.object({
    email: emailSchema,
    password: z.string().min(1, v.required).max(128, v.passwordMax),
});

export const registerSchema = z.object({
    fullName: z.string().trim().min(1, v.required).max(120, v.fullNameMax),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
    .object({ password: passwordSchema, confirm: z.string() })
    .refine((data) => data.password === data.confirm, { path: ["confirm"], message: v.passwordsDiffer });

/**
 * The first error message of each field, by field name.
 * The schema messages are French; pass the page language to get the phone message in that language.
 */
export function fieldErrors(error: z.ZodError, locale: SiteLocale = "fr"): Record<string, string> {
    const errors: Record<string, string> = {};
    for (const issue of error.issues) {
        const field = String(issue.path[0] ?? "form");
        if (!(field in errors)) errors[field] = issue.message === phoneInvalidMessage.fr ? phoneInvalidMessage[locale] : issue.message;
    }
    return errors;
}