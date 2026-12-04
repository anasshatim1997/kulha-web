import { groupWeek, parseWeek } from "@/lib/merchant/opening-hours";
import type { merchantCopy } from "@/lib/i18n/merchant-copy";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { supportWhatsAppUrl } from "@/lib/support";
import type { PendingMerchant } from "../shop-setup/PendingReview";
import { documentsCopy } from "./documents-copy";
import { ChatIcon } from "./icons";
import styles from "./documents.module.css";

type Copy = (typeof merchantCopy)[SiteLocale];

/** "Message de l'équipe": the shared note published by the review team. */
export function MessageCard({ locale, message, time, authorFirstName }: {
    locale: SiteLocale;
    message: string;
    time: string;
    authorFirstName?: string;
}) {
    const copy = documentsCopy[locale];
    return (
        <section className={\`\${styles.card} \${styles.message}\`} aria-labelledby="message-title">
            <header className={styles.cardHead}>
                <h2 id="message-title">{copy.messageTitle}</h2>
                <time className={styles.muted}>{time}</time>
            </header>
            <div className={styles.cardBody}>
                <div className={styles.bubble}>
                    <span className={styles.avatar} aria-hidden="true">K</span>
                    <div>
                        <strong>{authorFirstName ? \`\${authorFirstName} · \${copy.teamName}\` : copy.teamName}</strong>
                        <p>{message}</p>
                    </div>
                </div>
                <div className={styles.messageFoot}>
                    <span className={styles.muted}>{copy.replyIn}</span>
                    {supportWhatsAppUrl && <a className={styles.whatsapp} href={supportWhatsAppUrl} target="_blank" rel="noopener noreferrer"><ChatIcon size={16} />{copy.whatsapp}</a>}
                </div>
            </div>
        </section>
    );
}

function HoursLines({ openingHours, t }: { openingHours: string; t: Copy }) {
    const week = parseWeek(openingHours);
    // Hours saved before the weekly picker existed are shown exactly as they were written.
    if (!week) return <>{openingHours}</>;
    return (
        <>
            {groupWeek(week).map((group) => {
                const days = group.from === group.to ? t.days[group.from] : \`\${t.daysShort[group.from]}–\${t.daysShort[group.to]}\`;
                return (
                    <span key={\`\${group.from}-\${group.to}\`} className={styles.hoursLine}>
                        {days} · {group.open ? <bdi dir="ltr">{group.opens}–{group.closes}</bdi> : t.hoursClosed}
                    </span>
                );
            })}
        </>
    );
}

/** "Votre commerce": what the team is reviewing, with a way to correct it. */
export function ShopCard({ locale, t, merchant, onEdit }: { locale: SiteLocale; t: Copy; merchant: PendingMerchant; onEdit?: () => void }) {
    const copy = documentsCopy[locale];
    const district = merchant.district?.trim() ?? "";
    const showDistrict = district !== "" && !merchant.address.toLocaleLowerCase().includes(district.toLocaleLowerCase());
    const place = [merchant.address, showDistrict ? district : "", merchant.city].filter(Boolean).join(locale === "ar" ? "، " : ", ");
    return (
        <section className={\`\${styles.card} \${styles.shop}\`} aria-labelledby="shop-title">
            <header className={styles.cardHead}>
                <h2 id="shop-title">{copy.shopTitle}</h2>
                {onEdit && <button type="button" className={styles.linkButton} onClick={onEdit}>{copy.edit}</button>}
            </header>
            <div className={styles.cardBody}>
                <p className={styles.shopName}>{merchant.name}</p>
                <p className={styles.shopType}>{t.types[merchant.businessType]}</p>
                <dl className={styles.facts}>
                    <div><dt>{copy.address}</dt><dd><bdi>{place}</bdi></dd></div>
                    <div><dt>{copy.phone}</dt><dd><bdi dir="ltr">{merchant.phone}</bdi></dd></div>
                    <div><dt>{copy.hours}</dt><dd><HoursLines openingHours={merchant.openingHours} t={t} /></dd></div>
                </dl>
            </div>
        </section>
    );
}
