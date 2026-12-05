/**
 * How shop owners reach the KULHA! team.
 *
 * NEXT_PUBLIC_SUPPORT_WHATSAPP: the team's WhatsApp number, digits only with country code
 *   (for example `212612345678`). Without it the "WhatsApp" links stay hidden.
 * NEXT_PUBLIC_SUPPORT_EMAIL: the team's e-mail address. Without it the "E-mail" actions stay hidden.
 */
const digits = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "").replace(/\D/g, "");
const email = (process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "").trim();

export const supportWhatsAppUrl: string | null = digits ? `https://wa.me/${digits}` : null;
export const supportEmail: string | null = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;

/** A WhatsApp link that opens the chat with the message already typed. */
export function supportWhatsAppLink(text: string): string | null {
    return supportWhatsAppUrl ? `${supportWhatsAppUrl}?text=${encodeURIComponent(text)}` : null;
}

/** A mailto link with subject and body already filled in. */
export function supportMailto(subject: string, body: string): string | null {
    return supportEmail ? `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : null;
}