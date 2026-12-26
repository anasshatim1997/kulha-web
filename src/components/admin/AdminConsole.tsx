"use client";
import { casablancaTimeZone } from "@/lib/time/casablanca";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject, type SyntheticEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api/client";
import { canRevealSupportCustomerDetails, SUPPORT_DISCLOSURE_REASON_MAX_LENGTH } from "@/lib/auth/admin-access";
import { useSession } from "@/components/session/SessionProvider";
import { AlertTriangle, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Download, Eye, EyeOff, FileText, Flag, Home, Image as ImageIcon, Inbox, Languages, LifeBuoy, Lock, LogOut, MessageSquare, PhoneCall, Search, ShieldCheck, Store, Tag, UserCheck, X } from "lucide-react";
import styles from "./AdminConsole.module.css";
import { MerchantDocumentsReview, summarizeDocuments, type DocumentLike, type DocumentSummary } from "@/components/admin/MerchantDocumentsReview";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localePath, switchLocalePath } from "@/lib/navigation";

type PageKey="overview"|"merchant-review"|"offer-moderation"|"support-cases"|"audit-log";
type Merchant={id:string;ownerUserId:string;ownerEmail:string;name:string;businessType:string;address:string;city:string;phone:string;openingHours:string;status:string;decisionReason:string|null;createdAt:string};
type Offer={id:string;title:string;shopName:string;city:string;priceMinor:number;originalPriceMinor:number|null;quantityTotal:number;quantityReserved:number;allergensStatus:string;allergens:string|null;foodNotes:string|null;status:string;reportedCount:number;pickupStart:string|null;pickupEnd:string|null;imageUrl:string|null;createdAt?:string};
type CaseItem={id:string;reference:string;category:string;subject:string;description:string;priority:string;status:string;customerUserId:string;customerLabel:string;merchantId:string|null;merchantName:string|null;offerId:string|null;offerTitle:string|null;reservationReference:string|null;assignedTo:string|null;assigneeName:string|null;hiddenOffer:boolean;createdAt:string;updatedAt:string;resolvedAt:string|null};
type Timeline={id:string;authorType:string;authorUserId:string|null;authorLabel:string;visibility:string;message:string;createdAt:string};
type AuditRow={id:string;actorUserId:string;actorName:string;action:string;targetType:string;targetId:string;reason:string|null;result:string;correlationId:string|null;createdAt:string};
type Page<T>={items:T[];page:number;size:number;total:number};
type AuditPage=Page<AuditRow>;
type OverviewData={merchants:Page<Merchant>|null;offers:Page<Offer>|null;cases:Page<CaseItem>|null;escalated:Page<CaseItem>|null;audit:AuditPage|null;actionsToday:number|null};
type LabelMap=Record<string,string>;

const words={
    fr:{all:"Toutes",merchantTitle:"Revue des commerces",merchantLead:"",offersTitle:"Modération des offres",offersLead:"Masquer, demander une correction ou rétablir une offre.",casesTitle:"Dossiers support",casesLead:"Réclamations clients et commerces, avec priorité à la sécurité alimentaire.",auditTitle:"Journal d’audit",auditLead:"Qui a fait quoi, sur quel dossier et pour quelle raison.",pending:"En attente",info:"Informations requises",approved:"Approuvés",rejected:"Refusés",review:"Fiche du commerce",businessDetails:"Informations sur le commerce",business:"Type d’activité",owner:"Propriétaire",phone:"Téléphone",email:"E-mail",address:"Adresse",hours:"Horaires",documents:"Documents",documentsMissing:"Le dépôt et le stockage des documents d’immatriculation et d’identité ne sont pas encore disponibles. Aucun fichier à consulter.",checklist:"Liste de vérification",locationChecked:"Adresse et localisation vérifiées",phoneChecked:"Téléphone joignable",docsChecked:"Documents lisibles et valides",decision:"Décision",approve:"Approuver",requestInfo:"Demander des informations",reject:"Refuser",reason:"Motif obligatoire",internalNote:"Note interne",save:"Enregistrer la décision",offer:"Offre",shop:"Commerce",price:"Prix",foodInfo:"Informations alimentaires",reports:"Signalements",status:"Statut",hide:"Masquer l’offre",askEdit:"Demander une correction",putLive:"Rétablir en ligne",keepHidden:"Garder masquée",open:"Ouvert",foodSafety:"Sécurité alimentaire",waiting:"En attente de réponse",resolved:"Résolu",high:"Élevée",medium:"Moyenne",low:"Faible",customer:"Client",reveal:"Révéler",masked:"Les informations du client sont masquées. Toute révélation est limitée par rôle, motivée et enregistrée.",disclosureReason:"Motif obligatoire de consultation",timeline:"Historique",reply:"Répondre au client",internal:"Note interne",send:"Envoyer",contactShop:"Contacter le commerce",escalate:"Escalader",resolve:"Résoudre le dossier",assign:"M’assigner",keepOffer:"Garder l’offre masquée",audit:"Événements",today:"Aujourd’hui",person:"Personne",action:"Action",record:"Dossier",result:"Résultat",success:"Succès",denied:"Refusé",export:"Exporter (journalisé)",immutable:"Les entrées ne peuvent pas être modifiées ou supprimées.",from:"Du",to:"Au",filter:"Filtrer",loading:"Chargement…",retry:"Réessayer",empty:"Aucun élément à afficher.",error:"Impossible de charger les données.",saveReason:"Un motif est requis pour cette action.",hiddenAllergens:"Non renseigné",note:"Les allergènes inconnus restent « Non renseigné »."},
    en:{all:"All",merchantTitle:"Merchant review",merchantLead:"",offersTitle:"Offer moderation",offersLead:"Hide, request a correction or restore an offer.",casesTitle:"Support cases",casesLead:"Customer and shop reports, with food safety first.",auditTitle:"Audit log",auditLead:"Who did what, on which record, and why.",pending:"Pending",info:"Info required",approved:"Approved",rejected:"Rejected",review:"Merchant details",businessDetails:"Business details",business:"Business type",owner:"Owner",phone:"Phone",email:"Email",address:"Address",hours:"Opening hours",documents:"Documents",documentsMissing:"Business-registration and owner-ID document upload/storage is not available in the current backend. There are no files to view.",checklist:"Review checklist",locationChecked:"Address and location checked",phoneChecked:"Phone number reachable",docsChecked:"Documents readable and valid",decision:"Decision",approve:"Approve",requestInfo:"Request information",reject:"Reject",reason:"Reason (required)",internalNote:"Internal note",save:"Submit decision",offer:"Offer",shop:"Shop",price:"Price",foodInfo:"Food information",reports:"Reports",status:"Status",hide:"Hide offer",askEdit:"Ask shop to edit",putLive:"Put back live",keepHidden:"Keep hidden",open:"Open",foodSafety:"Food safety",waiting:"Waiting for reply",resolved:"Resolved",high:"High",medium:"Medium",low:"Low",customer:"Customer",reveal:"Reveal",masked:"Customer details stay masked by default. Authorized disclosures require a reason and are audited.",disclosureReason:"Reason for viewing customer details (required)",timeline:"Timeline",reply:"Reply to customer",internal:"Internal note",send:"Send",contactShop:"Contact shop",escalate:"Escalate",resolve:"Resolve case",assign:"Assign to me",keepOffer:"Keep offer hidden",audit:"Audit entries",today:"Today",person:"Person",action:"Action",record:"Record",result:"Result",success:"Success",denied:"Denied",export:"Export (logged)",immutable:"Entries cannot be edited or deleted.",from:"From",to:"To",filter:"Filter",loading:"Loading…",retry:"Retry",empty:"Nothing to show yet.",error:"Could not load the data.",saveReason:"A reason is required for this action.",hiddenAllergens:"Not provided",note:"Unknown allergens remain “Not provided”."},
    ar:{all:"الكل",merchantTitle:"مراجعة المتاجر",merchantLead:"",offersTitle:"مراجعة العروض",offersLead:"إخفاء العرض أو طلب تعديله أو إعادته للنشر.",casesTitle:"طلبات الدعم",casesLead:"بلاغات العملاء والمتاجر مع أولوية سلامة الغذاء.",auditTitle:"سجل التدقيق",auditLead:"من قام بماذا وعلى أي سجل ولماذا.",pending:"قيد الانتظار",info:"معلومات مطلوبة",approved:"معتمد",rejected:"مرفوض",review:"بيانات المتجر",businessDetails:"تفاصيل النشاط التجاري",business:"نوع النشاط",owner:"المالك",phone:"الهاتف",email:"البريد",address:"العنوان",hours:"ساعات العمل",documents:"الوثائق",documentsMissing:"رفع وتخزين وثائق التسجيل وهوية المالك غير متاح حالياً في النظام. لا توجد ملفات للعرض.",checklist:"قائمة التحقق",locationChecked:"تم التحقق من العنوان والموقع",phoneChecked:"رقم الهاتف يعمل",docsChecked:"الوثائق واضحة وصالحة",decision:"القرار",approve:"موافقة",requestInfo:"طلب معلومات",reject:"رفض",reason:"السبب مطلوب",internalNote:"ملاحظة داخلية",save:"إرسال القرار",offer:"العرض",shop:"المتجر",price:"السعر",foodInfo:"معلومات الطعام",reports:"البلاغات",status:"الحالة",hide:"إخفاء العرض",askEdit:"طلب تعديل",putLive:"إعادة النشر",keepHidden:"إبقاء مخفي",open:"مفتوح",foodSafety:"سلامة الغذاء",waiting:"بانتظار الرد",resolved:"تم الحل",high:"مرتفع",medium:"متوسط",low:"منخفض",customer:"العميل",reveal:"إظهار",masked:"تبقى بيانات العميل مخفية افتراضياً. يتطلب إظهارها سبباً وصلاحية ويتم تسجيله.",disclosureReason:"سبب الاطلاع على بيانات العميل (مطلوب)",timeline:"السجل الزمني",reply:"الرد على العميل",internal:"ملاحظة داخلية",send:"إرسال",contactShop:"التواصل مع المتجر",escalate:"تصعيد",resolve:"حل الطلب",assign:"تعيين لي",keepOffer:"إبقاء العرض مخفياً",audit:"سجلات التدقيق",today:"اليوم",person:"الشخص",action:"الإجراء",record:"السجل",result:"النتيجة",success:"نجاح",denied:"مرفوض",export:"تصدير (مسجل)",immutable:"لا يمكن تعديل السجلات أو حذفها.",from:"من",to:"إلى",filter:"تصفية",loading:"جارٍ التحميل…",retry:"إعادة المحاولة",empty:"لا توجد عناصر للعرض.",error:"تعذر تحميل البيانات.",saveReason:"السبب مطلوب لهذا الإجراء.",hiddenAllergens:"غير محدد",note:"تبقى مسببات الحساسية غير المعروفة «غير محددة»."}
} as const;


const more={
    fr:{search:"Rechercher…",searchMerchant:"Rechercher commerces, propriétaires, villes",searchOffers:"Rechercher offres, commerces, villes",searchCases:"Rechercher dossiers, références, commerces",searchAudit:"Rechercher personnes, actions, dossiers, motifs",offerQueueEyebrow:"FILE DE MODÉRATION",offerQueueTitle:"À examiner",offerQueueHint:"Priorité aux signalements et aux informations alimentaires",offerMetricsScope:"Sur les résultats chargés",offerFactsTitle:"Informations de l’offre",offerFoodTitle:"Informations alimentaires",offerAllergensLabel:"Allergènes",offerNotesLabel:"Notes alimentaires",offerDecisionTitle:"Décision de modération",offerDecisionLead:"Choisissez une action et indiquez le motif correspondant.",offerReasonPlaceholder:"Décrivez le problème constaté et la correction attendue…",offerRecordDecision:"Enregistrer la décision",offerImageMissing:"Aucune photo transmise",offerReportedFlag:"Offre signalée",offerCheckAllergens:"Informations à vérifier",submitted:"Envoyée",stageApplication:"Demande",stageChecks:"Vérifications",stageDecision:"Décision",noDocumentsTitle:"Aucun document transmis",noDocumentsBody:"Le dépôt et le stockage des justificatifs ne sont pas encore disponibles dans KULHA.",approveUnlocks:"L’approbation est disponible après les trois vérifications.",caseReservation:"Réservation",caseOffer:"Offre",caseShop:"Commerce",replyToCustomer:"Répondre au client",internalNoteTab:"Note interne",replyVisibleHint:"Le client verra cette réponse.",internalVisibleHint:"Cette note reste visible uniquement par l’équipe KULHA.",selectedRecord:"Dossier sélectionné",when:"Quand",recordValue:"Enregistrement",application:"Dossier",escalated:"Escaladés",live:"En ligne",hiddenS:"Masquée",draftS:"Brouillon",expiredS:"Expirée",cancelledS:"Annulée",unpublishedS:"Dépubliée",complete:"Complet",report:"signalement",reportsN:"signalements",decisionNote:"Votre décision, le motif et votre nom sont enregistrés dans le journal d’audit.",actionNote:"Chaque action, motif et nom est enregistré dans le journal d’audit.",selectedOffer:"Offre sélectionnée",openOfferReview:"Ouvrir la modération",offerReviewHint:"Vérifiez les détails, les signalements et les informations alimentaires avant de prendre une décision.",offerDetails:"Détails de l’offre",needsReview:"À vérifier",reportedMetric:"Signalées",hiddenMetric:"Masquées",liveNow:"En ligne",reportedFilter:"Signalées",allergensUnknown:"Allergènes inconnus",hiddenFilter:"Masquées",foodSafetyTitle:"Sécurité alimentaire : allergènes inconnus",foodSafetyBody:"Les informations sur les allergènes doivent être vérifiées avant la remise en ligne.",stock:"Stock",reserved:"réservés",pickup:"Retrait",pickupUnavailable:"Créneau non renseigné",originalPrice:"Prix initial",reportsTitle:"Signalements",reportReceived:"signalements reçus pour cette offre.",noReports:"Aucun signalement n’a été reçu.",reasonMisleading:"Prix trompeur",reasonAllergens:"Allergènes manquants",reasonPhoto:"Photo incorrecte",reasonOther:"Autre",reinstateOnlyHidden:"La remise en ligne est réservée aux offres masquées.",keepHidden:"Garder masquée",auditRecorded:"Votre décision est enregistrée dans le journal d’audit.",originalValue:"Valeur d’origine",notVerified:"non vérifiée",assignedTo:"Assigné à",replyNote:"Réponse ou note interne",writeMessage:"Écrire un message…",visibleCustomer:"Visible par le client",sendCustomer:"Envoyer au client",saveNote:"Enregistrer la note interne",actionReason:"Motif de l’action (obligatoire pour contacter, escalader ou résoudre)",optional:"Facultatif",allResults:"Tous les résultats",docsTitle:"Documents",needsReason:"Choisissez une décision et indiquez un motif.",system:"Système",customerRole:"Client",openReview:"Ouvrir la vérification",closeReview:"Fermer",reviewHint:"Vérifiez les informations, complétez la checklist et prenez une décision.",merchantListTitle:"Commerces",merchantListSubtitle:"Demandes et établissements selon leur statut",merchantRecords:"commerces",merchantVerifyButton:"Vérifier la demande",merchantReadButton:"Voir les informations",merchantIdentityGroup:"Identité du commerce",merchantContactGroup:"Contact du propriétaire",merchantEstablishmentGroup:"Établissement",merchantVerificationTitle:"Vérifications à effectuer",merchantVerificationLead:"Validez chaque point avant de prendre votre décision.",merchantIdentityCheck:"Identité du commerce",merchantIdentityCheckHelp:"Nom, activité et cohérence de l’établissement",merchantContactCheck:"Coordonnées du propriétaire",merchantContactCheckHelp:"E-mail et numéro du propriétaire",merchantAddressCheck:"Adresse et horaires",merchantAddressCheckHelp:"Adresse complète et horaires d’ouverture",merchantCheckPending:"À vérifier",merchantCheckComplete:"Vérifié",merchantSelectEmpty:"Sélectionnez un commerce pour consulter son dossier."},
    en:{search:"Search…",searchMerchant:"Search shops, owners, cities",searchOffers:"Search offers, shops, cities",searchCases:"Search cases, references, shops",searchAudit:"Search people, actions, records, reasons",offerQueueEyebrow:"MODERATION QUEUE",offerQueueTitle:"To review",offerQueueHint:"Prioritise reports and incomplete food information",offerMetricsScope:"Across loaded results",offerFactsTitle:"Offer information",offerFoodTitle:"Food information",offerAllergensLabel:"Allergens",offerNotesLabel:"Food notes",offerDecisionTitle:"Moderation decision",offerDecisionLead:"Choose an action and provide the matching reason.",offerReasonPlaceholder:"Describe the issue found and the correction expected…",offerRecordDecision:"Record decision",offerImageMissing:"No photo submitted",offerReportedFlag:"Reported offer",offerCheckAllergens:"Information needs review",submitted:"Submitted",stageApplication:"Application",stageChecks:"Checks",stageDecision:"Decision",noDocumentsTitle:"No documents uploaded",noDocumentsBody:"Document upload and storage are not available in KULHA yet.",approveUnlocks:"Approval unlocks once all three checks are ticked.",caseReservation:"Reservation",caseOffer:"Offer",caseShop:"Shop",replyToCustomer:"Reply to customer",internalNoteTab:"Internal note",replyVisibleHint:"The customer will see this reply.",internalVisibleHint:"This note is visible only to the KULHA team.",selectedRecord:"Selected record",when:"When",recordValue:"Record",application:"Application",escalated:"Escalated",live:"Live",hiddenS:"Hidden",draftS:"Draft",expiredS:"Expired",cancelledS:"Cancelled",unpublishedS:"Unpublished",complete:"Complete",report:"report",reportsN:"reports",decisionNote:"Your decision, reason and name are saved in the audit log.",actionNote:"Every action, reason and name is saved in the audit log.",selectedOffer:"Selected offer",openOfferReview:"Open moderation",offerReviewHint:"Review the details, customer reports and food-safety information before recording a decision.",offerDetails:"Offer details",needsReview:"Needs review",reportedMetric:"Reported",hiddenMetric:"Hidden",liveNow:"Live now",reportedFilter:"Reported",allergensUnknown:"Allergens unknown",hiddenFilter:"Hidden",foodSafetyTitle:"Food safety: allergens unknown",foodSafetyBody:"Allergen information must be checked before this offer is restored.",stock:"Stock",reserved:"reserved",pickup:"Pickup",pickupUnavailable:"Pickup window not provided",originalPrice:"Original price",reportsTitle:"Reports",reportReceived:"reports received for this offer.",noReports:"No customer reports have been received.",reasonMisleading:"Misleading price",reasonAllergens:"Missing allergens",reasonPhoto:"Wrong photo",reasonOther:"Other",reinstateOnlyHidden:"Put live is only available for hidden offers.",keepHidden:"Keep hidden",auditRecorded:"Your decision is recorded in the audit log.",originalValue:"Original value",notVerified:"not verified",assignedTo:"Assigned to",replyNote:"Reply or internal note",writeMessage:"Write a message…",visibleCustomer:"Visible to the customer",sendCustomer:"Send to customer",saveNote:"Save internal note",actionReason:"Reason for the action (required to contact, escalate or resolve)",optional:"Optional",allResults:"All results",docsTitle:"Documents",needsReason:"Pick a decision and give a reason.",system:"System",customerRole:"Customer",openReview:"Review application",closeReview:"Close",reviewHint:"Check the business details, complete the checklist and record your decision.",merchantListTitle:"Merchants",merchantListSubtitle:"Applications and businesses grouped by status",merchantRecords:"merchants",merchantVerifyButton:"Review application",merchantReadButton:"View information",merchantIdentityGroup:"Business identity",merchantContactGroup:"Owner contact",merchantEstablishmentGroup:"Establishment",merchantVerificationTitle:"Checks to complete",merchantVerificationLead:"Confirm each point before recording your decision.",merchantIdentityCheck:"Business identity",merchantIdentityCheckHelp:"Business name, activity and consistency",merchantContactCheck:"Owner contact details",merchantContactCheckHelp:"Owner email address and phone number",merchantAddressCheck:"Address and opening hours",merchantAddressCheckHelp:"Full address and business opening hours",merchantCheckPending:"To verify",merchantCheckComplete:"Verified",merchantSelectEmpty:"Select a merchant to view its application."},
    ar:{search:"بحث…",searchMerchant:"ابحث عن المتاجر والمالكين والمدن",searchOffers:"ابحث عن العروض والمتاجر والمدن",searchCases:"ابحث عن الحالات والمراجع والمتاجر",searchAudit:"ابحث عن الأشخاص والإجراءات والسجلات والأسباب",offerQueueEyebrow:"قائمة مراجعة العروض",offerQueueTitle:"بحاجة إلى مراجعة",offerQueueHint:"ابدأ بالبلاغات ومعلومات الطعام غير المكتملة",offerMetricsScope:"ضمن النتائج المحمّلة",offerFactsTitle:"معلومات العرض",offerFoodTitle:"معلومات الطعام",offerAllergensLabel:"مسببات الحساسية",offerNotesLabel:"ملاحظات الطعام",offerDecisionTitle:"قرار المراجعة",offerDecisionLead:"اختر الإجراء واكتب السبب المناسب.",offerReasonPlaceholder:"اشرح المشكلة والتعديل المطلوب…",offerRecordDecision:"حفظ القرار",offerImageMissing:"لم يتم إرسال صورة",offerReportedFlag:"عرض تم الإبلاغ عنه",offerCheckAllergens:"معلومات تحتاج إلى مراجعة",submitted:"تاريخ الإرسال",stageApplication:"الطلب",stageChecks:"التحقق",stageDecision:"القرار",noDocumentsTitle:"لم يتم رفع أي وثائق",noDocumentsBody:"رفع الوثائق وتخزينها غير متاح حالياً في KULHA.",approveUnlocks:"تُتاح الموافقة بعد إكمال عمليات التحقق الثلاث.",caseReservation:"الحجز",caseOffer:"العرض",caseShop:"المتجر",replyToCustomer:"الرد على العميل",internalNoteTab:"ملاحظة داخلية",replyVisibleHint:"سيتمكن العميل من رؤية هذا الرد.",internalVisibleHint:"هذه الملاحظة مرئية لفريق KULHA فقط.",selectedRecord:"السجل المحدد",when:"التوقيت",recordValue:"السجل",application:"طلب",escalated:"مصعّدة",live:"منشور",hiddenS:"مخفي",draftS:"مسودة",expiredS:"منتهي",cancelledS:"ملغى",unpublishedS:"غير منشور",complete:"مكتمل",report:"بلاغ",reportsN:"بلاغات",decisionNote:"يتم حفظ قرارك والسبب واسمك في سجل التدقيق.",actionNote:"يتم حفظ كل إجراء وسببه واسمك في سجل التدقيق.",selectedOffer:"العرض المحدد",openOfferReview:"فتح المراجعة",offerReviewHint:"راجع التفاصيل وبلاغات العملاء ومعلومات سلامة الغذاء قبل تسجيل القرار.",offerDetails:"تفاصيل العرض",needsReview:"بحاجة إلى مراجعة",reportedMetric:"مُبلّغ عنها",hiddenMetric:"مخفية",liveNow:"منشورة الآن",reportedFilter:"المُبلّغ عنها",allergensUnknown:"مسببات الحساسية غير معروفة",hiddenFilter:"مخفية",foodSafetyTitle:"سلامة الغذاء: مسببات الحساسية غير معروفة",foodSafetyBody:"يجب التحقق من معلومات مسببات الحساسية قبل إعادة نشر العرض.",stock:"المخزون",reserved:"محجوز",pickup:"الاستلام",pickupUnavailable:"موعد الاستلام غير محدد",originalPrice:"السعر الأصلي",reportsTitle:"البلاغات",reportReceived:"بلاغات واردة عن هذا العرض.",noReports:"لا توجد بلاغات من العملاء.",reasonMisleading:"سعر مضلل",reasonAllergens:"مسببات الحساسية ناقصة",reasonPhoto:"صورة غير صحيحة",reasonOther:"أخرى",reinstateOnlyHidden:"إعادة النشر متاحة للعروض المخفية فقط.",keepHidden:"إبقاء مخفي",auditRecorded:"تم تسجيل قرارك في سجل التدقيق.",originalValue:"القيمة الأصلية",notVerified:"غير موثقة",assignedTo:"مُسند إلى",replyNote:"رد أو ملاحظة داخلية",writeMessage:"اكتب رسالة…",visibleCustomer:"ظاهر للعميل",sendCustomer:"إرسال للعميل",saveNote:"حفظ الملاحظة الداخلية",actionReason:"سبب الإجراء (مطلوب للتواصل أو التصعيد أو الحل)",optional:"اختياري",allResults:"كل النتائج",docsTitle:"الوثائق",needsReason:"اختر قراراً واذكر السبب.",system:"النظام",customerRole:"العميل",openReview:"مراجعة الطلب",closeReview:"إغلاق",reviewHint:"تحقق من بيانات المتجر وأكمل قائمة التحقق ثم سجل قرارك.",merchantListTitle:"المتاجر",merchantListSubtitle:"طلبات المتاجر مرتبة حسب الحالة",merchantRecords:"متاجر",merchantVerifyButton:"التحقق من الطلب",merchantReadButton:"عرض المعلومات",merchantIdentityGroup:"هوية المتجر",merchantContactGroup:"بيانات تواصل المالك",merchantEstablishmentGroup:"معلومات المنشأة",merchantVerificationTitle:"عمليات التحقق المطلوبة",merchantVerificationLead:"تحقق من كل نقطة قبل تسجيل القرار.",merchantIdentityCheck:"هوية المتجر",merchantIdentityCheckHelp:"اسم النشاط ونوعه ومدى اتساق المعلومات",merchantContactCheck:"بيانات تواصل المالك",merchantContactCheckHelp:"البريد الإلكتروني ورقم هاتف المالك",merchantAddressCheck:"العنوان وساعات العمل",merchantAddressCheckHelp:"العنوان الكامل وساعات عمل المتجر",merchantCheckPending:"بانتظار التحقق",merchantCheckComplete:"تم التحقق",merchantSelectEmpty:"اختر متجراً لعرض ملفه."}
} as const;

const loc=(l:SiteLocale)=>l==="ar"?"ar-MA":l==="en"?"en-MA":"fr-MA";
function amount(minor:number,l:SiteLocale){return new Intl.NumberFormat(loc(l),{maximumFractionDigits:2}).format(minor/100);}
function dateTime(value:string,l:SiteLocale){return new Intl.DateTimeFormat(loc(l),{timeZone:casablancaTimeZone(value),weekday:"short",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(value));}
function shortDateTime(value:string,l:SiteLocale){return new Intl.DateTimeFormat(loc(l),{timeZone:casablancaTimeZone(value),day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(value));}

const auditText={
    fr:{history:"Historique des activités",latest:"Plus récentes en premier",eventDetails:"Détails de l’événement",adminAction:"Action administrative",affected:"Élément concerné",dateTime:"Date et heure",category:"Catégorie",technicalAction:"Action technique",eventId:"Identifiant de l’événement",entityType:"Type d’enregistrement",identifier:"Identifiant",immutableNotice:"Cette entrée d’audit ne peut être ni modifiée ni supprimée.",pageSize:"Lignes par page",noMatches:"Aucun résultat pour cette recherche.",close:"Fermer",failed:"Échoué",searchHint:"Recherche dans les événements correspondants",searchLabel:"Recherche",exportCsv:"Exporter CSV",correlationId:"ID de corrélation"},
    en:{history:"Activity history",latest:"Newest first",eventDetails:"Event details",adminAction:"Administrative action",affected:"Affected record",dateTime:"Date and time",category:"Category",technicalAction:"Technical action",eventId:"Event ID",entityType:"Record type",identifier:"Identifier",immutableNotice:"This audit entry cannot be edited or deleted.",pageSize:"Rows per page",noMatches:"No events match your search.",close:"Close",failed:"Failed",searchHint:"Search matching audit events",searchLabel:"Search",exportCsv:"Export CSV",correlationId:"Correlation ID"},
    ar:{history:"سجل الأنشطة",latest:"الأحدث أولاً",eventDetails:"تفاصيل الحدث",adminAction:"الإجراء الإداري",affected:"السجل المتأثر",dateTime:"التاريخ والوقت",category:"التصنيف",technicalAction:"الإجراء التقني",eventId:"معرّف الحدث",entityType:"نوع السجل",identifier:"المعرّف",immutableNotice:"لا يمكن تعديل سجل التدقيق هذا أو حذفه.",pageSize:"عدد السجلات في الصفحة",noMatches:"لا توجد أحداث تطابق البحث.",close:"إغلاق",failed:"فشل",searchHint:"البحث في أحداث التدقيق المطابقة",searchLabel:"بحث",exportCsv:"تصدير CSV",correlationId:"معرّف الترابط"}
} as const;

/* NOTE: keep a space before "=" after a generic type annotation.
   `Record<A,Record<B,C>>={` is tokenised as `>>=` (right-shift-assign) and WebStorm's parser
   reports "',' expected" and then cascades into hundreds of follow-up errors. */
const supportCopy={
    fr:{inbox:"Boîte de réception",queue:"File des dossiers",queueHint:"Priorité aux urgences et à la sécurité alimentaire",conversation:"Conversation",context:"Contexte du dossier",customerDetails:"Informations du client",management:"Gestion du dossier",latestActivity:"Dernière activité",messages:"échanges",foodSafety:"Sécurité alimentaire",unassigned:"Non assigné",noReservation:"Aucune réservation liée",noOffer:"Aucune offre liée",noShop:"Aucun commerce lié",emptyQueue:"Aucun dossier dans cette file",emptyQueueHint:"Essayez un autre statut ou modifiez votre recherche.",selectTitle:"Sélectionnez un dossier",selectHint:"Choisissez une demande dans la file pour consulter les échanges et les actions disponibles.",initialMessage:"Message initial du client",teamMessage:"Équipe KULHA",customerMessage:"Client",internalNote:"Note interne",replyPlaceholder:"Rédigez une réponse claire au client…",notePlaceholder:"Rédigez une note réservée à l’équipe…",replyMode:"Réponse au client",noteMode:"Note interne",replyHint:"Cette réponse sera visible par le client.",noteHint:"Cette note reste privée et visible uniquement par l’équipe.",sendReply:"Envoyer la réponse",saveInternal:"Enregistrer la note",caseReasonHint:"Un motif est requis pour chaque action de gestion.",foodSafetyFlag:"À traiter en priorité",customerMaskedTitle:"Identité protégée",customerMaskedBody:"Les coordonnées restent masquées jusqu’à une consultation autorisée et motivée.",noMessages:"Aucun message supplémentaire pour le moment.",reference:"Référence",created:"Créé le",updated:"Mis à jour",customer:"Client",caseCount:"dossiers",linkedRecords:"Éléments liés",assignee:"Responsable",replyComposer:"Votre message",reasonPlaceholder:"Expliquez le motif de cette action…",privacyAudit:"La consultation des coordonnées est enregistrée dans le journal d’audit."},
    en:{inbox:"Support inbox",queue:"Case queue",queueHint:"Prioritise urgent cases and food safety",conversation:"Conversation",context:"Case context",customerDetails:"Customer details",management:"Case management",latestActivity:"Last activity",messages:"messages",foodSafety:"Food safety",unassigned:"Unassigned",noReservation:"No linked reservation",noOffer:"No linked offer",noShop:"No linked shop",emptyQueue:"No cases in this queue",emptyQueueHint:"Try another status or adjust your search.",selectTitle:"Select a case",selectHint:"Choose a request from the queue to review its conversation and available actions.",initialMessage:"Customer’s original message",teamMessage:"KULHA team",customerMessage:"Customer",internalNote:"Internal note",replyPlaceholder:"Write a clear reply to the customer…",notePlaceholder:"Write a note for the team only…",replyMode:"Customer reply",noteMode:"Internal note",replyHint:"The customer will be able to see this reply.",noteHint:"This note stays private to the KULHA team.",sendReply:"Send reply",saveInternal:"Save internal note",caseReasonHint:"A reason is required for every case-management action.",foodSafetyFlag:"Priority review",customerMaskedTitle:"Customer identity protected",customerMaskedBody:"Contact details stay masked until an authorized, reasoned disclosure.",noMessages:"No additional messages yet.",reference:"Reference",created:"Created",updated:"Updated",customer:"Customer",caseCount:"cases",linkedRecords:"Linked records",assignee:"Assignee",replyComposer:"Your message",reasonPlaceholder:"Explain why you are taking this action…",privacyAudit:"Customer-detail disclosures are recorded in the audit log."},
    ar:{inbox:"صندوق الدعم",queue:"قائمة الطلبات",queueHint:"أولوية للحالات العاجلة وسلامة الغذاء",conversation:"المحادثة",context:"سياق الحالة",customerDetails:"بيانات العميل",management:"إدارة الحالة",latestActivity:"آخر نشاط",messages:"رسائل",foodSafety:"سلامة الغذاء",unassigned:"غير معيّن",noReservation:"لا يوجد حجز مرتبط",noOffer:"لا يوجد عرض مرتبط",noShop:"لا يوجد متجر مرتبط",emptyQueue:"لا توجد حالات في هذه القائمة",emptyQueueHint:"جرّب حالة أخرى أو عدّل البحث.",selectTitle:"اختر حالة",selectHint:"اختر طلباً من القائمة لمراجعة المحادثة والإجراءات المتاحة.",initialMessage:"رسالة العميل الأصلية",teamMessage:"فريق KULHA",customerMessage:"العميل",internalNote:"ملاحظة داخلية",replyPlaceholder:"اكتب رداً واضحاً للعميل…",notePlaceholder:"اكتب ملاحظة للفريق فقط…",replyMode:"رد على العميل",noteMode:"ملاحظة داخلية",replyHint:"سيتمكن العميل من رؤية هذا الرد.",noteHint:"تبقى هذه الملاحظة خاصة بفريق KULHA.",sendReply:"إرسال الرد",saveInternal:"حفظ الملاحظة",caseReasonHint:"السبب مطلوب لكل إجراء إداري على الحالة.",foodSafetyFlag:"مراجعة ذات أولوية",customerMaskedTitle:"هوية العميل محمية",customerMaskedBody:"تبقى بيانات الاتصال مخفية حتى يتم الاطلاع عليها بصلاحية وسبب.",noMessages:"لا توجد رسائل إضافية حالياً.",reference:"المرجع",created:"تاريخ الإنشاء",updated:"آخر تحديث",customer:"العميل",caseCount:"حالات",linkedRecords:"السجلات المرتبطة",assignee:"المسؤول",replyComposer:"رسالتك",reasonPlaceholder:"اشرح سبب هذا الإجراء…",privacyAudit:"يتم تسجيل الاطلاع على بيانات العميل في سجل التدقيق."}
} as const;

const auditActionNames:Record<SiteLocale,LabelMap> = {
    fr:{"offer.suspend":"Offre masquée","offer.reinstate":"Offre remise en ligne","offer.request-edit":"Correction demandée","support.reply":"Réponse envoyée","support.assign":"Dossier assigné","support.escalate":"Dossier escaladé","support.resolve":"Dossier résolu","merchant.request-info":"Informations demandées","merchant.approve":"Commerce approuvé","merchant.reject":"Commerce refusé"},
    en:{"offer.suspend":"Offer hidden","offer.reinstate":"Offer restored","offer.request-edit":"Correction requested","support.reply":"Reply sent","support.assign":"Case assigned","support.escalate":"Case escalated","support.resolve":"Case resolved","merchant.request-info":"Information requested","merchant.approve":"Merchant approved","merchant.reject":"Merchant rejected"},
    ar:{"offer.suspend":"تم إخفاء العرض","offer.reinstate":"تمت إعادة نشر العرض","offer.request-edit":"طُلب تعديل العرض","support.reply":"تم إرسال الرد","support.assign":"تم تعيين الحالة","support.escalate":"تم تصعيد الحالة","support.resolve":"تم حل الحالة","merchant.request-info":"طُلبت معلومات إضافية","merchant.approve":"تم اعتماد المتجر","merchant.reject":"تم رفض المتجر"}
};
const auditCategoryNames:Record<SiteLocale,LabelMap> = {
    fr:{offer:"Modération des offres",merchant:"Revue des commerces",support:"Support",security:"Sécurité",auth:"Authentification"},
    en:{offer:"Offer moderation",merchant:"Merchant review",support:"Support",security:"Security",auth:"Authentication"},
    ar:{offer:"مراجعة العروض",merchant:"مراجعة المتاجر",support:"الدعم",security:"الأمان",auth:"المصادقة"}
};
function auditActionLabel(action:string,locale:SiteLocale){
    const translated=auditActionNames[locale][action];
    if(translated)return translated;
    return action.split(/[._-]+/).filter(Boolean).map(part=>part.charAt(0).toLocaleUpperCase(locale)+part.slice(1)).join(" ");
}
function auditCategoryLabel(action:string,locale:SiteLocale){
    const prefix=action.split(".")[0];
    return auditCategoryNames[locale][prefix]??prefix;
}

/** Closes a popover when the user clicks outside `ref` or presses Escape. */
function useDismiss(open:boolean,ref:RefObject<HTMLElement|null>,setOpen:(open:boolean)=>void){
    useEffect(()=>{
        if(!open)return;
        const onPointerDown=(event:PointerEvent)=>{if(!ref.current?.contains(event.target as Node))setOpen(false);};
        const onKeyDown=(event:KeyboardEvent)=>{if(event.key==="Escape")setOpen(false);};
        document.addEventListener("pointerdown",onPointerDown);
        document.addEventListener("keydown",onKeyDown);
        return()=>{document.removeEventListener("pointerdown",onPointerDown);document.removeEventListener("keydown",onKeyDown);};
    },[open,ref,setOpen]);
}

/** Offer photos are merchant-supplied URLs on arbitrary hosts. next/image would need each host
 *  whitelisted in next.config (images.remotePatterns), so a plain <img> is used on purpose here. */
function OfferImage({src,alt,lazy=false}:{src:string;alt:string;lazy?:boolean}){
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={lazy?"lazy":undefined}/>;
}

type AuditDatePickerProps={label:string;value:string;onChange:(value:string)=>void;locale:SiteLocale;min?:string;max?:string;placeholder:string};
function auditDateFromValue(value:string){
    if(!value)return new Date();
    const [year,month,day]=value.split("-").map(Number);
    return new Date(year,month-1,day);
}
function auditDateValue(date:Date){
    return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}
function AuditDatePicker({label,value,onChange,locale,min,max,placeholder}:AuditDatePickerProps){
    const [open,setOpen]=useState(false);
    const [visibleMonth,setVisibleMonth]=useState(()=>{const d=auditDateFromValue(value);return new Date(d.getFullYear(),d.getMonth(),1);});
    const rootRef=useRef<HTMLDivElement>(null);
    useDismiss(open,rootRef,setOpen);
    const firstDay=new Date(visibleMonth.getFullYear(),visibleMonth.getMonth(),1);
    const offset=(firstDay.getDay()+6)%7;
    const days=Array.from({length:42},(_,index)=>new Date(visibleMonth.getFullYear(),visibleMonth.getMonth(),index-offset+1));
    const weekdays=Array.from({length:7},(_,index)=>new Intl.DateTimeFormat(loc(locale),{weekday:"short"}).format(new Date(2024,0,1+index)).replace(/\.$/,""));
    const monthLabel=new Intl.DateTimeFormat(loc(locale),{month:"long",year:"numeric"}).format(visibleMonth);
    const displayValue=value?new Intl.DateTimeFormat(loc(locale),{day:"2-digit",month:"short",year:"numeric"}).format(auditDateFromValue(value)):placeholder;
    const today=auditDateValue(new Date());
    const rtl=locale==="ar";
    return <div className={styles.auditDatePicker} ref={rootRef} dir={rtl?"rtl":"ltr"}>
        <span className={styles.auditFilterLabel}>{label}</span>
        <div className={styles.auditDateTriggerRow}>
            <button type="button" className={`${styles.auditDateTrigger} ${open?styles.auditDateTriggerOpen:""}`} aria-label={label} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>
                <CalendarDays size={18} className={styles.auditDateTriggerIcon} aria-hidden="true"/>
                <span className={`${styles.auditDateValue} ${value?"":styles.auditDatePlaceholder}`}>{displayValue}</span>
                <ChevronDown size={17} className={styles.auditDateChevron} aria-hidden="true"/>
            </button>
            {value&&<button type="button" className={styles.auditDateClear} aria-label={locale==="fr"?"Effacer la date":locale==="ar"?"مسح التاريخ":"Clear date"} onClick={()=>{onChange("");setOpen(false);}}><X size={14}/></button>}
        </div>
        {open&&<div className={styles.auditCalendarPopover} role="dialog" aria-label={label}>
            <div className={styles.auditCalendarHeader}>
                <button type="button" aria-label={locale==="fr"?"Mois précédent":locale==="ar"?"الشهر السابق":"Previous month"} onClick={()=>setVisibleMonth(new Date(visibleMonth.getFullYear(),visibleMonth.getMonth()-1,1))}><ChevronLeft size={17}/></button>
                <strong>{monthLabel}</strong>
                <button type="button" aria-label={locale==="fr"?"Mois suivant":locale==="ar"?"الشهر التالي":"Next month"} onClick={()=>setVisibleMonth(new Date(visibleMonth.getFullYear(),visibleMonth.getMonth()+1,1))}><ChevronRight size={17}/></button>
            </div>
            <div className={styles.auditCalendarGrid}>
                {weekdays.map((day,index)=><span key={`weekday-${index}`} className={styles.auditCalendarWeekday}>{day}</span>)}
                {days.map((day,index)=>{
                    const iso=auditDateValue(day);
                    const disabled=Boolean((min&&iso<min)||(max&&iso>max));
                    const outside=day.getMonth()!==visibleMonth.getMonth();
                    const selected=iso===value;
                    return <button key={iso+index} type="button" disabled={disabled} aria-pressed={selected} className={`${styles.auditCalendarDay} ${outside?styles.auditCalendarOutside:""} ${selected?styles.auditCalendarSelected:""} ${iso===today?styles.auditCalendarToday:""}`} onClick={()=>{onChange(iso);setVisibleMonth(new Date(day.getFullYear(),day.getMonth(),1));setOpen(false);}}>{day.getDate()}</button>;
                })}
            </div>
            <div className={styles.auditCalendarFooter}>
                <button type="button" onClick={()=>{onChange(today);setVisibleMonth(new Date(new Date().getFullYear(),new Date().getMonth(),1));setOpen(false);}}>{locale==="fr"?"Aujourd’hui":locale==="ar"?"اليوم":"Today"}</button>
                <button type="button" onClick={()=>setOpen(false)}>{locale==="fr"?"Fermer":locale==="ar"?"إغلاق":"Close"}</button>
            </div>
        </div>}
    </div>;
}

type AuditSelectOption={value:string;label:string;description?:string};
type AuditSelectProps={label:string;value:string;options:AuditSelectOption[];onChange:(value:string)=>void;icon?:ReactNode;className?:string;menuPlacement?:"top"|"bottom"};
function AuditSelect({label,value,options,onChange,icon,className,menuPlacement="bottom"}:AuditSelectProps){
    const [open,setOpen]=useState(false);
    const rootRef=useRef<HTMLDivElement>(null);
    useDismiss(open,rootRef,setOpen);
    const selected=options.find(option=>option.value===value)??options[0];
    return <div className={`${styles.auditSelectField} ${className||""}`} ref={rootRef}>
        <span className={styles.auditFilterLabel}>{label}</span>
        <button type="button" className={`${styles.auditSelectTrigger} ${open?styles.auditSelectTriggerOpen:""}`} aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>
            {icon&&<span className={styles.auditSelectIcon}>{icon}</span>}
            <span className={styles.auditSelectSelected}>
                <strong>{selected?.label??label}</strong>
                {selected?.description&&<small>{selected.description}</small>}
            </span>
            <ChevronDown size={17} className={styles.auditSelectChevron}/>
        </button>
        {open&&<div className={`${styles.auditSelectMenu} ${menuPlacement==="top"?styles.auditSelectMenuTop:""}`} role="listbox" aria-label={label}>
            {options.map(option=><button key={option.value||"__all"} type="button" role="option" aria-selected={option.value===value} className={`${styles.auditSelectOption} ${option.value===value?styles.auditSelectOptionSelected:""}`} onClick={()=>{onChange(option.value);setOpen(false);}}>
                <span>{option.label}</span>{option.description&&<small>{option.description}</small>}
                {option.value===value&&<span className={styles.auditSelectCheck}>✓</span>}
            </button>)}
        </div>}
    </div>;
}

type PaginationLabels={previous:string;next:string;of:string;label:string};
function AdminPagination({page,pageCount,total,size,labels,onChange,loading}:{page:number;pageCount:number;total:number;size:number;labels:PaginationLabels;onChange:(page:number)=>void;loading:boolean}){
    const from=total===0?0:page*size+1;
    const to=Math.min(total,(page+1)*size);
    return <nav className={styles.pagination} aria-label={labels.label}>
        <span>{from}–{to} {labels.of} {total}</span>
        <span className={styles.paginationControls}>
            <button type="button" aria-label={labels.previous} title={labels.previous} disabled={loading||page===0} onClick={()=>onChange(Math.max(0,page-1))}><ChevronLeft size={16}/></button>
            <button type="button" aria-label={labels.next} title={labels.next} disabled={loading||page>=pageCount-1} onClick={()=>onChange(Math.min(pageCount-1,page+1))}><ChevronRight size={16}/></button>
        </span>
    </nav>;
}

/* Strings introduced by the redesign. */
const ui={
    fr:{hello:"Bonjour",todayLead:"voici ce qui demande votre attention.",pendingMerchants:"Commerces en attente",oldest:"le plus ancien",offersToReview:"Offres à examiner",ofWhichReported:"signalées",supportCases:"Dossiers support",ofWhichFood:"sécurité alimentaire",actionsToday:"Actions aujourd’hui",allLogged:"toutes au journal d’audit",handleNow:"À traiter maintenant",items:"éléments",byUrgency:"par urgence",nothing:"Rien d’urgent pour le moment.",openCase:"Ouvrir le dossier",reviewOffer:"Examiner l’offre",unassigned:"Non assigné",reportedTag:"Offre signalée",docsTag:"Pièces à examiner",allergenTag:"Allergènes inconnus",merchantTag:"Nouveau commerce",waitingTag:"Attend le commerçant",readyTag:"Pièces validées",newTag:"Nouveau",caseTag:"Support",escalatedTag:"Escaladé",readyTitle:"Prêts pour la dernière vérification",readyHint:"pièces validées",readyEmpty:"Aucun commerce n’a encore toutes ses pièces validées.",review:"Vérifier",teamActivity:"Activité de l’équipe",journal:"Journal",noActivity:"Aucune activité récente.",partial:"Certaines données n’ont pas pu être chargées. Les chiffres concernés sont affichés « — ».",allFilter:"Tout",merchantsFilter:"Commerces",offersFilter:"Offres",supportFilter:"Support",merchants:"Commerces",offers:"Offres",support:"Support",infos:"Infos",today:"Aujourd’hui",steer:"PILOTAGE",todo:"À TRAITER",control:"CONTRÔLE",collapse:"Réduire la barre",expand:"Développer la barre",team:"Équipe KULHA!",signOut:"Déconnexion",language:"Langue",account:"Compte",keys:"J / K pour naviguer",sent:"Envoyée le",owner:"Propriétaire",checks:"Vérifications",declared:"Informations déclarées",markChecked:"Marquer vérifié",undo:"Annuler",lastDecision:"Dernier motif de décision",remaining:"Approbation après les 4 vérifications · il en reste {n}.",allDone:"Les 4 vérifications sont faites.",logged:"Votre nom et le motif sont enregistrés dans le journal d’audit.",confirm:"Confirmer",cancel:"Annuler",approveTitle:"Approuver ce commerce",infoTitle:"Demander des informations",rejectTitle:"Refuser ce commerce",saved:"Décision enregistrée.",messageSaved:"Message enregistré.",published:"Créée le",hideHint:"Retirée de l’application jusqu’à correction",keepHint:"L’offre reste retirée de l’application",editHint:"Le commerçant est prévenu",restoreHint:"Réservé aux offres masquées",reportsReceived:"reçus",reason:"Motif",loadedOnly:"Filtres et recherche portent sur les offres chargées.",keepSearch:"La recherche porte sur la page affichée.",close:"Fermer",toggleDetails:"Détails",noRecord:"Sélectionnez un élément dans la liste.",notAvailable:"—",min:"min",hour:"h",day:"j"},
    en:{hello:"Hello",todayLead:"here is what needs your attention.",pendingMerchants:"Merchants pending",oldest:"oldest",offersToReview:"Offers to review",ofWhichReported:"reported",supportCases:"Support cases",ofWhichFood:"food safety",actionsToday:"Actions today",allLogged:"all in the audit log",handleNow:"Handle now",items:"items",byUrgency:"by urgency",nothing:"Nothing urgent right now.",openCase:"Open case",reviewOffer:"Review the offer",unassigned:"Unassigned",reportedTag:"Reported offer",docsTag:"Documents to review",allergenTag:"Allergens unknown",merchantTag:"New merchant",waitingTag:"Waiting for merchant",readyTag:"Documents accepted",newTag:"New",caseTag:"Support",escalatedTag:"Escalated",readyTitle:"Ready for final check",readyHint:"documents accepted",readyEmpty:"No merchant has all documents accepted yet.",review:"Review",teamActivity:"Team activity",journal:"Audit log",noActivity:"No recent activity.",partial:"Some data could not be loaded. Affected figures show “—”.",allFilter:"All",merchantsFilter:"Merchants",offersFilter:"Offers",supportFilter:"Support",merchants:"Merchants",offers:"Offers",support:"Support",infos:"Info",today:"Today",steer:"OVERVIEW",todo:"TO PROCESS",control:"CONTROL",collapse:"Collapse sidebar",expand:"Expand sidebar",team:"KULHA! team",signOut:"Sign out",language:"Language",account:"Account",keys:"J / K to move",sent:"Submitted",owner:"Owner",checks:"Checks",declared:"Declared information",markChecked:"Mark verified",undo:"Undo",lastDecision:"Last decision reason",remaining:"Approval unlocks after 4 checks · {n} left.",allDone:"All 4 checks are done.",logged:"Your name and reason are saved in the audit log.",confirm:"Confirm",cancel:"Cancel",approveTitle:"Approve this merchant",infoTitle:"Request information",rejectTitle:"Reject this merchant",saved:"Decision saved.",messageSaved:"Message saved.",published:"Created",hideHint:"Removed from the app until corrected",keepHint:"The offer stays removed from the app",editHint:"The merchant is notified",restoreHint:"Only for hidden offers",reportsReceived:"received",reason:"Reason",loadedOnly:"Filters and search cover the loaded offers.",keepSearch:"Search covers the page shown.",close:"Close",toggleDetails:"Details",noRecord:"Select an item from the list.",notAvailable:"—",min:"min",hour:"h",day:"d"},
    ar:{hello:"مرحباً",todayLead:"إليك ما يحتاج إلى انتباهك.",pendingMerchants:"متاجر قيد الانتظار",oldest:"الأقدم",offersToReview:"عروض للمراجعة",ofWhichReported:"مُبلّغ عنها",supportCases:"طلبات الدعم",ofWhichFood:"سلامة الغذاء",actionsToday:"إجراءات اليوم",allLogged:"كلها في سجل التدقيق",handleNow:"للمعالجة الآن",items:"عناصر",byUrgency:"حسب الأولوية",nothing:"لا يوجد ما هو عاجل حالياً.",openCase:"فتح الملف",reviewOffer:"مراجعة العرض",unassigned:"غير معيّن",reportedTag:"عرض مُبلّغ عنه",docsTag:"وثائق للمراجعة",allergenTag:"مسببات حساسية غير معروفة",merchantTag:"متجر جديد",waitingTag:"بانتظار التاجر",readyTag:"الوثائق مقبولة",newTag:"جديد",caseTag:"الدعم",escalatedTag:"مصعّد",readyTitle:"جاهزة للتحقق النهائي",readyHint:"الوثائق مقبولة",readyEmpty:"لا يوجد متجر قُبلت كل وثائقه بعد.",review:"مراجعة",teamActivity:"نشاط الفريق",journal:"السجل",noActivity:"لا توجد أنشطة حديثة.",partial:"تعذر تحميل بعض البيانات. تظهر الأرقام المعنية على شكل «—».",allFilter:"الكل",merchantsFilter:"المتاجر",offersFilter:"العروض",supportFilter:"الدعم",merchants:"المتاجر",offers:"العروض",support:"الدعم",infos:"معلومات",today:"اليوم",steer:"القيادة",todo:"للمعالجة",control:"المراقبة",collapse:"طي القائمة",expand:"توسيع القائمة",team:"فريق KULHA!",signOut:"تسجيل الخروج",language:"اللغة",account:"الحساب",keys:"J / K للتنقل",sent:"أُرسل في",owner:"المالك",checks:"عمليات التحقق",declared:"المعلومات المصرح بها",markChecked:"تأكيد التحقق",undo:"تراجع",lastDecision:"سبب آخر قرار",remaining:"تتاح الموافقة بعد 4 عمليات تحقق · المتبقي {n}.",allDone:"اكتملت عمليات التحقق الأربع.",logged:"يُحفظ اسمك والسبب في سجل التدقيق.",confirm:"تأكيد",cancel:"إلغاء",approveTitle:"اعتماد هذا المتجر",infoTitle:"طلب معلومات",rejectTitle:"رفض هذا المتجر",saved:"تم حفظ القرار.",messageSaved:"تم حفظ الرسالة.",published:"أُنشئ في",hideHint:"يُسحب من التطبيق إلى حين تصحيحه",keepHint:"يبقى العرض مسحوباً من التطبيق",editHint:"يتم إشعار التاجر",restoreHint:"للعروض المخفية فقط",reportsReceived:"واردة",reason:"السبب",loadedOnly:"التصفية والبحث يشملان العروض المحمّلة.",keepSearch:"البحث يشمل الصفحة المعروضة.",close:"إغلاق",toggleDetails:"التفاصيل",noRecord:"اختر عنصراً من القائمة.",notAvailable:"—",min:"د",hour:"س",day:"ي"}
} as const;

const merchantStatuses=["PENDING","INFO_REQUIRED","APPROVED","REJECTED"] as const;
const caseStatuses=["OPEN","ESCALATED","WAITING_REPLY","RESOLVED"] as const;
const MERCHANT_PAGE_SIZE=8;
const OFFER_PAGE_SIZE=30;
const CASE_PAGE_SIZE=8;
const AUDIT_PAGE_SIZE=20;
/** How many pending merchants get a document summary on the Today page. */
const TODAY_DOCUMENT_LOOKUPS=8;

type MerchantAction="approve"|"request-information"|"reject";
type OfferAction="suspend"|"request-edit"|"reinstate";
type CaseDetail={summary:CaseItem;timeline:Timeline[]};
type Customer={fullName:string;email:string;phone:string|null};
type Tone="ok"|"warn"|"bad"|"info"|"muted";
type NavCounts={merchants:number|null;offers:number|null;support:number|null};
type QueueFilter="all"|"merchant"|"offer"|"case";
type QueueEntry={key:string;kind:Exclude<QueueFilter,"all">;rank:number;weight?:number;createdAt?:string;tag:string;tone:Tone;title:string;subtitle:string;assignee:string|null|undefined;href:string};

const isFoodSafetyCase=(...values:(string|null|undefined)[])=>/(food|allergen|safety|aliment|allerg|sécurité alimentaire|سلامة|غذاء|حساسية)/i.test(values.filter(Boolean).join(" "));
const needsReview=(offer:Offer)=>(offer.reportedCount>0||offer.allergensStatus==="UNKNOWN")&&!["SUSPENDED","EXPIRED","CANCELLED"].includes(offer.status);
const offerWeight=(offer:Offer)=>(needsReview(offer)?1000:0)+offer.reportedCount*10+(offer.allergensStatus==="UNKNOWN"?1:0);
const time=(value?:string)=>{const parsed=value?Date.parse(value):Number.NaN;return Number.isFinite(parsed)?parsed:Number.MAX_SAFE_INTEGER;};

async function loadDocumentSummaries(ids:string[]){
    const results=await Promise.allSettled(ids.map(id=>api.get<DocumentLike[]>("/admin/merchants/"+id+"/documents")));
    const summaries:Record<string,DocumentSummary>={};
    results.forEach((result,index)=>{if(result.status==="fulfilled")summaries[ids[index]]=summarizeDocuments(result.value);});
    return summaries;
}


const minuteClockListeners = new Set<() => void>();
let minuteClockInterval: number | null = null;
function subscribeToMinuteClock(listener: () => void) {
    minuteClockListeners.add(listener);
    if (minuteClockInterval === null) {
        minuteClockInterval = window.setInterval(() => {
            for (const subscriber of minuteClockListeners) subscriber();
        }, 60_000);
    }
    return () => {
        minuteClockListeners.delete(listener);
        if (minuteClockListeners.size === 0 && minuteClockInterval !== null) {
            window.clearInterval(minuteClockInterval);
            minuteClockInterval = null;
        }
    };
}
function getMinuteClockSnapshot() {
    return Math.floor(Date.now() / 60_000);
}
function getServerMinuteClockSnapshot() {
    return 0;
}

export function AdminConsole({locale,page}:{locale:SiteLocale;page:PageKey}){
    const pathname=usePathname();const router=useRouter();const searchParams=useSearchParams();const searchInputRef=useRef<HTMLInputElement>(null);
    const t={...words[locale],...more[locale]};
    const s=ui[locale];
    const supportText=supportCopy[locale];
    const auditUi=auditText[locale];
    const now = useSyncExternalStore(subscribeToMinuteClock, getMinuteClockSnapshot, getServerMinuteClockSnapshot) * 60_000;
    const {state,signOut}=useSession();
    const actorId=state.status==="authenticated"?state.user.id:"";
    const roles=state.status==="authenticated"?state.user.roles:[];
    const isSupportOnly=roles.includes("SUPPORT")&&!roles.includes("ADMIN")&&!roles.includes("SUPER_ADMIN");
    const userName=state.status==="authenticated"?(state.user.fullName||state.user.email):"Admin";
    const isQueuePage=page==="merchant-review"||page==="offer-moderation"||page==="support-cases";

    const [loading,setLoading]=useState(true);const [failed,setFailed]=useState(false);const [reload,setReload]=useState(0);
    const [toast,setToast]=useState<{text:string;error:boolean}|null>(null);
    const [query,setQuery]=useState("");
    const [sidebarChoice,setSidebarChoice]=useState<boolean|null>(null);
    const sidebarCollapsed=sidebarChoice??isQueuePage;
    const [accountOpen,setAccountOpen]=useState(false);const accountRef=useRef<HTMLDivElement>(null);
    useDismiss(accountOpen,accountRef,setAccountOpen);
    const [navCounts,setNavCounts]=useState<NavCounts>({merchants:null,offers:null,support:null});

    const [overview,setOverview]=useState<OverviewData|null>(null);const [queueFilter,setQueueFilter]=useState<QueueFilter>("all");
    const [docSummaries,setDocSummaries]=useState<Record<string,DocumentSummary>>({});

    const [merchants,setMerchants]=useState<Page<Merchant>|null>(null);const [merchantStatus,setMerchantStatus]=useState("PENDING");const [merchantPage,setMerchantPage]=useState(()=>Math.max(0,Number(searchParams.get("page"))||0));const requestedMerchantId=useRef(page==="merchant-review"?searchParams.get("selected"):null);const [selectedMerchant,setSelectedMerchant]=useState<Merchant|null>(null);const [merchantAction,setMerchantAction]=useState<MerchantAction|null>(null);const [checks,setChecks]=useState([false,false,false]);const [documentsReady,setDocumentsReady]=useState<Record<string,boolean>>({});const [tabCounts,setTabCounts]=useState<Record<string,number|null>>({});

    const [offers,setOffers]=useState<Page<Offer>|null>(null);const [offerStatus,setOfferStatus]=useState("");const [offerPage,setOfferPage]=useState(()=>Math.max(0,Number(searchParams.get("page"))||0));const requestedOfferId=useRef(page==="offer-moderation"?searchParams.get("selected"):null);const [selectedOffer,setSelectedOffer]=useState<Offer|null>(null);const [offerAction,setOfferAction]=useState<OfferAction>("suspend");

    const [cases,setCases]=useState<Page<CaseItem>|null>(null);
    const [caseStatus,setCaseStatus]=useState<string>(()=>{const requested=searchParams.get("status");return requested&&(caseStatuses as readonly string[]).includes(requested)?requested:"OPEN";});
    const [casePage,setCasePage]=useState(()=>Math.max(0,Number(searchParams.get("page"))||0));const requestedCaseReference=useRef(page==="support-cases"?searchParams.get("selected"):null);const [selectedCase,setSelectedCase]=useState<CaseDetail|null>(null);const [caseCounts,setCaseCounts]=useState<Record<string,number|null>>({});const caseRequest=useRef(0);

    const [audit,setAudit]=useState<AuditPage|null>(null);const [auditPage,setAuditPage]=useState(0);const [auditPageSize,setAuditPageSize]=useState(AUDIT_PAGE_SIZE);const [selectedAuditId,setSelectedAuditId]=useState<string|null>(null);const [auditSearch,setAuditSearch]=useState("");const [auditFrom,setAuditFrom]=useState("");const [auditTo,setAuditTo]=useState("");const [auditAction,setAuditAction]=useState("");const [auditResult,setAuditResult]=useState("");const [auditQuickRange,setAuditQuickRange]=useState<"today"|"7"|"30"|null>(null);

    const [reason,setReason]=useState("");const [disclosureReason,setDisclosureReason]=useState("");const [internalNote,setInternalNote]=useState("");const [draftMessage,setDraftMessage]=useState("");const [sendToCustomer,setSendToCustomer]=useState(true);
    /* Disclosed customer details are tied to the case they were requested for. */
    const [disclosure,setDisclosure]=useState<{reference:string;customer:Customer}|null>(null);
    const [working,setWorking]=useState(false);

    const notify=(text:string)=>setToast({text,error:false});
    const warn=(text:string)=>setToast({text,error:true});
    useEffect(()=>{if(!toast||toast.error)return;const timeout=window.setTimeout(()=>setToast(null),4000);return()=>window.clearTimeout(timeout);},[toast]);

    function resetMerchantDecision(){setMerchantAction(null);setChecks([false,false,false]);setReason("");setInternalNote("");}

    /* Drafts and disclosed details are cleared when a case is selected or reloaded. */
    const selectedReference=selectedCase?.summary.reference??null;

    useEffect(()=>{if(page!=="audit-log")return;const timeout=window.setTimeout(()=>setAuditSearch(query.trim()),280);return()=>window.clearTimeout(timeout);},[page,query]);
    useEffect(()=>{const onShortcut=(event:KeyboardEvent)=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="k"){event.preventDefault();searchInputRef.current?.focus();}};window.addEventListener("keydown",onShortcut);return()=>window.removeEventListener("keydown",onShortcut);},[]);

    /* Navigation badges. The Today page derives them from its own data instead. */
    useEffect(()=>{if(page==="overview")return;let active=true;
        void Promise.allSettled([api.get<Page<Merchant>>("/admin/merchants?status=PENDING&page=0&size=1"),api.get<Page<Offer>>("/admin/offers?page=0&size="+OFFER_PAGE_SIZE),api.get<Page<CaseItem>>("/admin/support-cases?status=OPEN&page=0&size=1")]).then(([m,o,c])=>{
            if(active)setNavCounts({merchants:m.status==="fulfilled"?m.value.total:null,offers:o.status==="fulfilled"?o.value.items.filter(needsReview).length:null,support:c.status==="fulfilled"?c.value.total:null});
        });
        return()=>{active=false;};
    },[page,reload]);

    useEffect(()=>{let active=true;
        const load=async()=>{try{
            if(page==="overview"){
                const today=auditDateValue(new Date());
                const [m,o,open,escalated,log,todayLog]=await Promise.allSettled([
                    api.get<Page<Merchant>>("/admin/merchants?status=PENDING&page=0&size=30"),
                    api.get<Page<Offer>>("/admin/offers?page=0&size="+OFFER_PAGE_SIZE),
                    api.get<Page<CaseItem>>("/admin/support-cases?status=OPEN&page=0&size=30"),
                    api.get<Page<CaseItem>>("/admin/support-cases?status=ESCALATED&page=0&size=30"),
                    api.get<AuditPage>("/admin/audit-log?page=0&size=5"),
                    api.get<AuditPage>("/admin/audit-log?from="+today+"&result=SUCCESS&page=0&size=1")
                ]);
                if([m,o,open,escalated,log].every(result=>result.status==="rejected"))throw new Error("overview");
                if(!active)return;
                const value=<T,>(result:PromiseSettledResult<T>):T|null=>result.status==="fulfilled"?result.value:null;
                setOverview({merchants:value(m),offers:value(o),cases:value(open),escalated:value(escalated),audit:value(log),actionsToday:value(todayLog)?.total??null});
                setFailed(false);
                const oldest=[...(value(m)?.items??[])].sort((a,b)=>time(a.createdAt)-time(b.createdAt)).slice(0,TODAY_DOCUMENT_LOOKUPS);
                const summaries=await loadDocumentSummaries(oldest.map(item=>item.id));
                if(active)setDocSummaries(summaries);
            }
            if(page==="merchant-review"){
                const data=await api.get<Page<Merchant>>("/admin/merchants?status="+merchantStatus+"&page="+merchantPage+"&size="+MERCHANT_PAGE_SIZE);
                if(!active)return;
                const lastPage=Math.max(0,Math.ceil(data.total/Math.max(1,data.size))-1);if(merchantPage>lastPage){setMerchantPage(lastPage);return;}
                setMerchants(data);setFailed(false);
                const chosenMerchant=data.items.find(item=>item.id===requestedMerchantId.current)??data.items[0]??null;
                if(chosenMerchant)setDocumentsReady(current=>({...current,[chosenMerchant.id]:false}));
                setSelectedMerchant(chosenMerchant);requestedMerchantId.current=null;resetMerchantDecision();setLoading(false);
                const stats=await Promise.allSettled(merchantStatuses.map(status=>status===merchantStatus?Promise.resolve(data):api.get<Page<Merchant>>("/admin/merchants?status="+status+"&page=0&size=1")));
                if(active)setTabCounts(Object.fromEntries(merchantStatuses.map((status,index)=>{const result=stats[index];return[status,result.status==="fulfilled"?result.value.total:null];})));
                if(merchantStatus==="PENDING"||merchantStatus==="INFO_REQUIRED"){const summaries=await loadDocumentSummaries(data.items.map(item=>item.id));if(active)setDocSummaries(current=>({...current,...summaries}));}
            }
            if(page==="offer-moderation"){
                const data=await api.get<Page<Offer>>(`/admin/offers?page=${offerPage}&size=${OFFER_PAGE_SIZE}`);
                if(!active)return;
                const lastPage=Math.max(0,Math.ceil(data.total/Math.max(1,data.size))-1);if(offerPage>lastPage){setOfferPage(lastPage);return;}
                setOffers(data);setFailed(false);
                const first=[...data.items].sort((a,b)=>offerWeight(b)-offerWeight(a))[0]??null;
                const chosen=data.items.find(item=>item.id===requestedOfferId.current)??first;
                setSelectedOffer(chosen);requestedOfferId.current=null;setReason("");setOfferAction(chosen?.status==="SUSPENDED"?"reinstate":"suspend");
            }
            if(page==="support-cases"){
                const data=await api.get<Page<CaseItem>>("/admin/support-cases?status="+caseStatus+"&page="+casePage+"&size="+CASE_PAGE_SIZE);
                if(!active)return;
                setCases(data);setFailed(false);
                const stats=await Promise.allSettled(caseStatuses.map(status=>api.get<Page<CaseItem>>("/admin/support-cases?status="+status+"&page=0&size=1")));
                if(!active)return;
                setCaseCounts(Object.fromEntries(caseStatuses.map((status,index)=>{const result=stats[index];return[status,result.status==="fulfilled"?result.value.total:null];})));
                const chosen=data.items.find(item=>item.reference===requestedCaseReference.current)??data.items[0];requestedCaseReference.current=null;
                const sequence=++caseRequest.current;
                if(chosen){const detail=await api.get<CaseDetail>("/admin/support-cases/"+chosen.reference);if(active&&sequence===caseRequest.current){setDisclosure(null);setDisclosureReason("");setDraftMessage("");setSendToCustomer(true);setReason("");setSelectedCase(detail);}}
                else setSelectedCase(null);
            }
            if(page==="audit-log"){const q=new URLSearchParams();if(auditFrom)q.set("from",auditFrom);if(auditTo)q.set("to",auditTo);if(auditAction)q.set("action",auditAction);if(auditResult)q.set("result",auditResult);if(auditSearch)q.set("q",auditSearch);q.set("page",String(auditPage));q.set("size",String(auditPageSize));const data=await api.get<AuditPage>("/admin/audit-log?"+q.toString());if(active){setAudit(data);setSelectedAuditId(data.items[0]?.id??null);setFailed(false);}}
        }catch{if(active)setFailed(true);}finally{if(active)setLoading(false);}};
        void load();return()=>{active=false;};
    },[page,reload,merchantStatus,merchantPage,caseStatus,casePage,auditFrom,auditTo,auditAction,auditResult,auditPage,auditPageSize,auditSearch,offerPage]);

    const merchantId=selectedMerchant?.id??null;
    const onDocumentsReady=useCallback((ready:boolean)=>{if(merchantId)setDocumentsReady(current=>({...current,[merchantId]:ready}));},[merchantId]);
    const onDocumentsChange=useCallback((items:DocumentLike[])=>{if(merchantId)setDocSummaries(current=>({...current,[merchantId]:summarizeDocuments(items)}));},[merchantId]);
    const merchantDocumentsReady=merchantId?documentsReady[merchantId]===true:false;
    const checksDone=checks.filter(Boolean).length+(merchantDocumentsReady?1:0);
    const canApprove=merchantDocumentsReady&&checks.every(Boolean);

    const q=query.trim().toLocaleLowerCase(locale);
    const match=(...values:(string|null|undefined)[])=>!q||values.some(v=>(v||"").toLocaleLowerCase(locale).includes(q));
    const merchantLabel=(status:string)=>status==="PENDING"?t.pending:status==="INFO_REQUIRED"?t.info:status==="APPROVED"?t.approved:t.rejected;
    const merchantTone=(status:string):Tone=>status==="PENDING"?"warn":status==="INFO_REQUIRED"?"info":status==="APPROVED"?"ok":"bad";
    const offerLabel=(status:string)=>({PUBLISHED:t.live,SUSPENDED:t.hiddenS,UNPUBLISHED:t.unpublishedS,DRAFT:t.draftS,EXPIRED:t.expiredS,CANCELLED:t.cancelledS} as Record<string,string>)[status]??status;
    const offerTone=(status:string):Tone=>status==="PUBLISHED"?"ok":status==="SUSPENDED"?"bad":status==="DRAFT"?"warn":"muted";
    const priorityLabel=(priority:string)=>priority==="HIGH"?t.high:priority==="MEDIUM"?t.medium:priority==="LOW"?t.low:priority;
    const priorityTone=(priority:string):Tone=>priority==="HIGH"?"bad":priority==="MEDIUM"?"warn":priority==="LOW"?"muted":"info";
    const caseStatusLabel=(status:string)=>status==="OPEN"?t.open:status==="ESCALATED"?t.escalated:status==="WAITING_REPLY"?t.waiting:status==="RESOLVED"?t.resolved:status;
    const caseStatusTone=(status:string):Tone=>status==="RESOLVED"?"ok":status==="ESCALATED"?"bad":status==="WAITING_REPLY"?"info":"muted";
    const discount=(offer:Offer)=>offer.originalPriceMinor&&offer.originalPriceMinor>offer.priceMinor?Math.round((1-offer.priceMinor/offer.originalPriceMinor)*100):null;
    const docTag=(summary?:DocumentSummary):{label:string;tone:Tone}|null=>!summary?null:summary.state==="review"?{label:s.docsTag,tone:"warn"}:summary.state==="complete"?{label:s.readyTag,tone:"ok"}:summary.state==="waiting"?{label:s.waitingTag,tone:"info"}:{label:s.newTag,tone:"muted"};
    const pill=(label:ReactNode,tone:Tone)=><span className={styles.pill} data-tone={tone}>{label}</span>;
    const age=(value?:string)=>{if(!value||!now)return "";const minutes=Math.max(0,Math.floor((now-Date.parse(value))/60000));if(!Number.isFinite(minutes))return "";return minutes<60?minutes+" "+s.min:minutes<1440?Math.floor(minutes/60)+" "+s.hour:Math.floor(minutes/1440)+" "+s.day;};
    const shortDate=(value:string)=>new Intl.DateTimeFormat(loc(locale),{timeZone:casablancaTimeZone(value),day:"numeric",month:"short"}).format(new Date(value));
    const clock=(value:string)=>new Intl.DateTimeFormat(loc(locale),{timeZone:casablancaTimeZone(value),hour:"2-digit",minute:"2-digit"}).format(new Date(value));

    const merchantItems=merchants?.items.filter(m=>match(m.name,m.businessType,m.city,m.ownerEmail))??[];
    const allOfferItems=offers?.items??[];
    const offerFilter=(offer:Offer,filter:string)=>!filter||(filter==="REPORTED"&&offer.reportedCount>0)||(filter==="ALLERGENS_UNKNOWN"&&offer.allergensStatus==="UNKNOWN")||(filter==="SUSPENDED"&&offer.status==="SUSPENDED");
    const offerItems=allOfferItems.filter(o=>match(o.title,o.shopName,o.city)&&offerFilter(o,offerStatus)).sort((a,b)=>offerWeight(b)-offerWeight(a));
    const caseItems=cases?.items.filter(c=>match(c.subject,c.reference,c.merchantName,c.reservationReference,c.offerTitle))??[];
    /* The audit search is server-side; filtering again here would hide valid matches. */
    const auditItems=audit?.items??[];

    async function handleLoadMerchant(id:string){setWorking(true);setToast(null);setDocumentsReady(current=>({...current,[id]:false}));try{const data=await api.get<Merchant>("/admin/merchants/"+id);setSelectedMerchant(data);resetMerchantDecision();}catch{warn(t.error);}finally{setWorking(false);}}
    async function submitMerchant(){
        if(!selectedMerchant)return;if(!merchantAction||!reason.trim()){warn(t.needsReason);return;}if(merchantAction==="approve"&&!merchantDocumentsReady){warn(locale==="fr"?"Toutes les pièces obligatoires doivent être validées.":locale==="ar"?"يجب قبول جميع الوثائق الإلزامية أولاً.":"All required documents must be accepted first.");return;}if(merchantAction==="approve"&&checks.some(value=>!value)){warn(t.approveUnlocks);return;}setWorking(true);setToast(null);
        try{await api.post("/admin/merchants/"+selectedMerchant.id+"/"+merchantAction,{reason:reason.trim(),internalNote:internalNote.trim()});notify(s.saved);setReload(v=>v+1);setSelectedMerchant(null);resetMerchantDecision();}
        catch{warn(t.error);}finally{setWorking(false);}
    }
    function chooseOffer(offer:Offer){setSelectedOffer(offer);setReason("");setOfferAction(offer.status==="SUSPENDED"?"reinstate":"suspend");}
    async function submitOffer(){
        if(!selectedOffer)return;if(!reason.trim()){warn(t.saveReason);return;}setWorking(true);setToast(null);
        try{await api.post("/admin/offers/"+selectedOffer.id+"/"+offerAction,{reason:reason.trim()});notify(s.saved);setReload(v=>v+1);setSelectedOffer(null);setReason("");}
        catch{warn(t.error);}finally{setWorking(false);}
    }
    async function handleLoadCase(reference:string){setWorking(true);setDisclosure(null);setDisclosureReason("");setDraftMessage("");setSendToCustomer(true);try{const detail=await api.get<CaseDetail>("/admin/support-cases/"+reference);setSelectedCase(detail);setReason("");}catch{warn(t.error);}finally{setWorking(false);}}
    async function caseAction(action:string){if(!selectedCase)return;if(!reason.trim()){warn(t.saveReason);return;}setWorking(true);try{const reference=selectedCase.summary.reference;await api.post("/admin/support-cases/"+reference+"/actions",{action,reason:reason.trim()});notify(s.saved);await handleLoadCase(reference);requestedCaseReference.current=reference;setReload(v=>v+1);}catch{warn(t.error);}finally{setWorking(false);}}
    async function sendMessage(event:SyntheticEvent<HTMLFormElement>){event.preventDefault();if(!selectedCase||!draftMessage.trim())return;setWorking(true);try{await api.post("/admin/support-cases/"+selectedCase.summary.reference+"/messages",{message:draftMessage.trim(),sendToCustomer});setDraftMessage("");await handleLoadCase(selectedCase.summary.reference);notify(s.messageSaved);}catch{warn(t.error);}finally{setWorking(false);}}
    async function revealCustomer(){if(!selectedCase)return;if(!disclosureReason.trim()){warn(t.saveReason);return;}setWorking(true);try{const reference=selectedCase.summary.reference;const customer=await api.post<Customer>("/admin/support-cases/"+reference+"/reveal-customer",{reason:disclosureReason.trim()});setDisclosure({reference,customer});setDisclosureReason("");}catch{warn(t.error);}finally{setWorking(false);}}
    async function assignToMe(){if(!selectedCase||!actorId)return;setWorking(true);try{await api.put("/admin/support-cases/"+selectedCase.summary.reference+"/assignee",{assignedTo:actorId});await handleLoadCase(selectedCase.summary.reference);notify(s.saved);}catch{warn(t.error);}finally{setWorking(false);}}
    function exportAudit(){const p=new URLSearchParams();if(auditFrom)p.set("from",auditFrom);if(auditTo)p.set("to",auditTo);if(auditAction)p.set("action",auditAction);if(auditResult)p.set("result",auditResult);if(auditSearch)p.set("q",auditSearch);const a=document.createElement("a");a.href="/api/bff/admin/audit-log/export?"+p.toString();a.download="kulha-audit-log.csv";a.click();}
    function applyAuditRange(range:"today"|"7"|"30"){
        const days=range==="today"?1:Number(range);
        const end=new Date();end.setHours(0,0,0,0);
        const start=new Date(end);start.setDate(start.getDate()-(days-1));
        setAuditFrom(auditDateValue(start));setAuditTo(auditDateValue(end));setAuditQuickRange(range);setAuditPage(0);
    }
    const switchTab=(apply:()=>void)=>{setLoading(true);setFailed(false);apply();};

    /* J / K move through the current queue without leaving the keyboard. */
    const moveRef=useRef<(step:number)=>void>(()=>{});
    useEffect(()=>{moveRef.current=(step:number)=>{
        const next=<T,>(items:T[],current:number):T|undefined=>items[Math.min(items.length-1,Math.max(0,current+step))];
        if(page==="merchant-review"){const item=next(merchantItems,merchantItems.findIndex(m=>m.id===selectedMerchant?.id));if(item&&item.id!==selectedMerchant?.id)void handleLoadMerchant(item.id);}
        if(page==="offer-moderation"){const item=next(offerItems,offerItems.findIndex(o=>o.id===selectedOffer?.id));if(item&&item.id!==selectedOffer?.id)chooseOffer(item);}
        if(page==="support-cases"){const item=next(caseItems,caseItems.findIndex(c=>c.reference===selectedReference));if(item&&item.reference!==selectedReference)void handleLoadCase(item.reference);}
    };});
    useEffect(()=>{const onKey=(event:KeyboardEvent)=>{
        const target=event.target as HTMLElement|null;
        if(event.metaKey||event.ctrlKey||event.altKey||target?.closest("input,textarea,select,[contenteditable=true]"))return;
        const key=event.key.toLowerCase();if(key==="j")moveRef.current(1);if(key==="k")moveRef.current(-1);
    };window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey);},[]);

    /* ---------------------------------------------------------------- Shell */
    const searchPlaceholder=page==="overview"?(locale==="fr"?"Rechercher commerces, offres, dossiers":locale==="ar"?"ابحث عن المتاجر والعروض والملفات":"Search merchants, offers, cases"):page==="merchant-review"?t.searchMerchant:page==="offer-moderation"?t.searchOffers:page==="support-cases"?t.searchCases:t.searchAudit;
    const counts:NavCounts=page==="overview"?{
        merchants:overview?.merchants?.total??null,
        offers:overview?.offers?overview.offers.items.filter(needsReview).length:null,
        support:overview?.cases?.total??null
    }:{merchants:navCounts.merchants,offers:navCounts.offers,support:navCounts.support};
    const todayLabel=s.today;
    const auditLabel=locale==="fr"?"Journal d’audit":locale==="ar"?"سجل التدقيق":"Audit log";
    const navGroups=[
        {label:s.steer,items:[{key:"overview" as PageKey,href:"/admin",label:todayLabel,icon:Home,count:null as number|null,tone:"gold"}]},
        {label:s.todo,items:[
            {key:"merchant-review" as PageKey,href:"/admin/merchant-review",label:s.merchants,icon:Store,count:counts.merchants,tone:"gold"},
            {key:"offer-moderation" as PageKey,href:"/admin/offer-moderation",label:s.offers,icon:Tag,count:counts.offers,tone:"gold"},
            {key:"support-cases" as PageKey,href:"/admin/support-cases",label:s.support,icon:MessageSquare,count:counts.support,tone:"red"}
        ]},
        {label:s.control,items:[{key:"audit-log" as PageKey,href:"/admin/audit-log",label:auditLabel,icon:FileText,count:null,tone:"gold"}]}
    ];
    const changeLocale=(nextLocale:SiteLocale)=>{window.dispatchEvent(new Event("kulha:navigation-start"));router.push(switchLocalePath(pathname,nextLocale));};
    const collapseLabel=sidebarCollapsed?s.expand:s.collapse;

    const searchField=(testId:string,inputTestId?:string)=><label className={styles.search} data-testid={testId}>
        <Search size={16} aria-hidden="true"/>
        <span className="sr-only">{searchPlaceholder}</span>
        <input ref={searchInputRef} type="search" data-testid={inputTestId} value={query} placeholder={searchPlaceholder} onChange={event=>{setQuery(event.target.value);if(page==="audit-log")setAuditPage(0);}}/>
        {!isQueuePage&&<kbd>Ctrl K</kbd>}
    </label>;

    const frame=(content:ReactNode)=><div className={`${styles.shell} kulhaAdminShell`} data-page={page} data-collapsed={sidebarCollapsed} dir={locale==="ar"?"rtl":"ltr"}>
        <aside className={styles.sidebar} aria-label={locale==="fr"?"Navigation d’administration":locale==="ar"?"قائمة الإدارة":"Admin navigation"}>
            <Link href={localePath(locale,"/admin")} className={styles.brand} aria-label="KULHA Administration">
                <span className={styles.brandMark} aria-hidden="true"/>
                <span className={styles.brandWord} dir="ltr">Kulha<b>!</b></span>
            </Link>
            <nav className={styles.nav} aria-label={locale==="fr"?"Sections":locale==="ar"?"الأقسام":"Sections"}>
                {navGroups.map(group=><div key={group.label} className={styles.navGroup}>
                    <span className={styles.navGroupLabel}>{group.label}</span>
                    {group.items.map(item=>{const Icon=item.icon;return <Link key={item.key} href={localePath(locale,item.href)} className={styles.navLink} aria-current={page===item.key?"page":undefined} aria-label={item.count?`${item.label} (${item.count})`:item.label} title={item.label}>
                        <Icon size={18} aria-hidden="true"/>
                        <span className={styles.navText}>{item.label}</span>
                        {!!item.count&&<em className={styles.navCount} data-tone={item.tone}>{item.count>99?"99+":item.count}</em>}
                    </Link>;})}
                </div>)}
            </nav>
            <div className={styles.sidebarFooter}>
                <button type="button" className={styles.collapse} onClick={()=>setSidebarChoice(!sidebarCollapsed)} aria-expanded={!sidebarCollapsed} aria-label={collapseLabel} title={collapseLabel}>
                    {sidebarCollapsed?<ChevronRight size={17}/>:<ChevronLeft size={17}/>}<span className={styles.navText}>{collapseLabel}</span>
                </button>
                <div className={styles.account} ref={accountRef}>
                    <button type="button" className={styles.accountButton} aria-haspopup="true" aria-expanded={accountOpen} aria-label={s.account+" · "+userName} onClick={()=>setAccountOpen(open=>!open)}>
                        <span className={styles.avatar} data-tone="gold">{userName.slice(0,1).toUpperCase()}</span>
                        <span className={styles.accountCopy}><strong>{userName}</strong><small>{s.team} · {locale.toUpperCase()}</small></span>
                    </button>
                    {accountOpen&&<div className={styles.accountMenu}>
                        <strong>{userName}</strong>
                        <label><Languages size={15} aria-hidden="true"/><span>{s.language}</span>
                            <select value={locale} onChange={event=>changeLocale(event.target.value as SiteLocale)}><option value="fr">FR</option><option value="en">EN</option><option value="ar">عربي</option></select>
                        </label>
                        <button type="button" onClick={()=>void signOut()}><LogOut size={15} aria-hidden="true"/>{s.signOut}</button>
                    </div>}
                </div>
            </div>
        </aside>
        <main className={styles.main}>{content}</main>
        {toast&&<div className={styles.toast} data-error={toast.error} role={toast.error?"alert":"status"}>
            {toast.error?<AlertTriangle size={17}/>:<CheckCircle2 size={17}/>}<span>{toast.text}</span>
            <button type="button" aria-label={s.close} onClick={()=>setToast(null)}><X size={15}/></button>
        </div>}
    </div>;

    if(loading)return frame(<div className={styles.loading} aria-busy="true"><span className="sr-only">{t.loading}</span><i/><i/><i/></div>);
    if(failed)return frame(<div className={styles.failure} role="alert"><AlertTriangle size={26}/><p>{t.error}</p><button type="button" className={styles.button} data-variant="primary" onClick={()=>{setLoading(true);setFailed(false);setReload(v=>v+1);}}>{t.retry}</button></div>);

    const pagerLabels:PaginationLabels=locale==="fr"?{previous:"Précédent",next:"Suivant",of:"sur",label:"Pagination"}:locale==="ar"?{previous:"السابق",next:"التالي",of:"من",label:"التنقل بين الصفحات"}:{previous:"Previous",next:"Next",of:"of",label:"Pagination"};
    const pageCountOf=(data:{total:number;size:number}|null,size:number)=>Math.max(1,Math.ceil((data?.total??0)/Math.max(1,data?.size||size)));

    /* ---------------------------------------------------------------- Today */
    const renderOverview=()=>{
        if(!overview)return null;
        const merchantList=overview.merchants?.items??[];
        const offerList=overview.offers?.items??[];
        const openCases=overview.cases?.items??[];
        const caseList=[...openCases,...(overview.escalated?.items??[])];
        const flagged=offerList.filter(needsReview);
        const foodCases=caseList.filter(c=>isFoodSafetyCase(c.category,c.subject,c.description));
        const caseTotal=overview.cases&&overview.escalated?overview.cases.total+overview.escalated.total:null;
        const oldestMerchant=overview.merchants&&overview.merchants.total<=merchantList.length?[...merchantList].sort((a,b)=>time(a.createdAt)-time(b.createdAt))[0]:undefined;
        const hrefFor=(path:string,index:number,size:number,id:string,extra="")=>`${localePath(locale,path)}?page=${Math.floor(Math.max(0,index)/size)}&selected=${encodeURIComponent(id)}${extra}`;
        const caseHref=(item:CaseItem)=>{const list=item.status==="ESCALATED"?(overview.escalated?.items??[]):openCases;return hrefFor("/admin/support-cases",list.findIndex(c=>c.reference===item.reference),CASE_PAGE_SIZE,item.reference,"&status="+encodeURIComponent(item.status));};
        const offerHref=(id:string)=>hrefFor("/admin/offer-moderation",offerList.findIndex(o=>o.id===id),OFFER_PAGE_SIZE,id);
        const merchantHref=(id:string)=>hrefFor("/admin/merchant-review",merchantList.findIndex(m=>m.id===id),MERCHANT_PAGE_SIZE,id);

        /* Urgency: food safety, escalations, customer reports, documents, allergens, other support, new merchants. */
        const entries:QueueEntry[]=[
            ...caseList.filter(c=>match(c.subject,c.reference,c.merchantName,c.offerTitle)).map((item):QueueEntry=>{
                const food=isFoodSafetyCase(item.category,item.subject,item.description);const escalated=item.status==="ESCALATED";
                return{key:"case-"+item.reference,kind:"case",rank:food?0:escalated||item.priority==="HIGH"?1:5,createdAt:item.createdAt,tag:food?supportText.foodSafety:escalated?s.escalatedTag:s.caseTag,tone:food||escalated?"bad":"info",title:item.subject,subtitle:item.reference+(item.merchantName?" · "+item.merchantName:""),assignee:item.assigneeName,href:caseHref(item)};
            }),
            ...flagged.filter(o=>match(o.title,o.shopName,o.city)).map((item):QueueEntry=>({key:"offer-"+item.id,kind:"offer",rank:item.reportedCount>0?2:4,weight:item.reportedCount,createdAt:item.createdAt,tag:item.reportedCount>0?s.reportedTag+" ×"+item.reportedCount:s.allergenTag,tone:item.reportedCount>0?"bad":"warn",title:item.title,subtitle:item.shopName+" · "+item.city,assignee:undefined,href:offerHref(item.id)})),
            ...merchantList.filter(m=>match(m.name,m.businessType,m.city,m.ownerEmail)).map((item):QueueEntry=>{
                const summary=docSummaries[item.id];const tag=docTag(summary);
                return{key:"merchant-"+item.id,kind:"merchant",rank:summary?.state==="review"?3:summary?.state==="waiting"?7:6,createdAt:summary?.state==="review"?summary.uploadedAt??item.createdAt:item.createdAt,tag:tag&&summary?.state!=="none"?tag.label:s.merchantTag,tone:tag&&summary?.state!=="none"?tag.tone:"muted",title:summary?.submittedTitle??item.name,subtitle:summary?.submittedTitle?item.name:item.businessType+" · "+item.city,assignee:undefined,href:merchantHref(item.id)};
            })
        ].sort((a,b)=>a.rank-b.rank||(b.weight??0)-(a.weight??0)||time(a.createdAt)-time(b.createdAt));
        const visible=entries.filter(entry=>queueFilter==="all"||entry.kind===queueFilter);
        const urgentCase=(queueFilter==="all"||queueFilter==="case")?foodCases.filter(c=>match(c.subject,c.reference,c.merchantName,c.offerTitle)).sort((a,b)=>time(a.createdAt)-time(b.createdAt))[0]:undefined;
        const rows=visible.filter(entry=>entry.key!==(urgentCase?"case-"+urgentCase.reference:""));
        const urgentOffer=urgentCase?.offerId&&!urgentCase.hiddenOffer&&!isSupportOnly?urgentCase.offerId:null;
        const ready=merchantList.filter(m=>docSummaries[m.id]?.state==="complete");
        const figure=(value:number|null|undefined)=>typeof value==="number"?value.toLocaleString(locale):s.notAvailable;
        const stats=[
            {value:figure(overview.merchants?.total),label:s.pendingMerchants,hint:oldestMerchant?s.oldest+" : "+age(oldestMerchant.createdAt):"",href:"/admin/merchant-review"},
            {value:figure(overview.offers?flagged.length:null),label:s.offersToReview,hint:overview.offers?flagged.filter(o=>o.reportedCount>0).length+" "+s.ofWhichReported:"",href:"/admin/offer-moderation"},
            {value:figure(caseTotal),label:s.supportCases,hint:foodCases.length+" "+s.ofWhichFood,href:"/admin/support-cases",alert:foodCases.length>0},
            {value:figure(overview.actionsToday),label:s.actionsToday,hint:s.allLogged,href:"/admin/audit-log",apart:true}
        ];
        const incomplete=!overview.merchants||!overview.offers||!overview.cases||!overview.escalated||!overview.audit;
        const today=new Date();
        const dateLine=new Intl.DateTimeFormat(loc(locale),{timeZone:casablancaTimeZone(today),weekday:"long",day:"numeric",month:"long"}).format(today);
        const filters:[QueueFilter,string][]=[["all",s.allFilter],["case",s.supportFilter],["offer",s.offersFilter],["merchant",s.merchantsFilter]];

        return <div className={styles.scrollPage} data-testid="admin-today-workspace">
            <header className={styles.topbar} data-testid="admin-console-topbar">{searchField("admin-console-search","admin-global-search")}</header>
            <header className={styles.pageHeading} data-testid="admin-page-heading">
                <div><h1>{s.hello} {userName.split(/[\s@]+/)[0]}</h1><p><span className={styles.capitalize}>{dateLine}</span> · {s.todayLead}</p></div>
            </header>
            {incomplete&&<p className={styles.banner} role="status"><AlertTriangle size={16}/>{s.partial}</p>}
            <nav className={styles.stats} aria-label={todayLabel}>
                {stats.map(stat=><Link key={stat.label} href={localePath(locale,stat.href)} className={styles.stat} data-alert={stat.alert||undefined} data-apart={stat.apart||undefined}>
                    <strong>{stat.value}</strong><span>{stat.label}</span><small>{stat.hint}</small>
                </Link>)}
            </nav>
            <div className={styles.todayGrid}>
                <section className={styles.panel}>
                    <header className={styles.panelHeader}>
                        <h2>{s.handleNow}</h2><span>{visible.length} {s.items} · {s.byUrgency}</span>
                        <div className={styles.chips} role="group" aria-label={t.filter}>
                            {filters.map(([value,label])=><button key={value} type="button" className={styles.chip} aria-pressed={queueFilter===value} onClick={()=>setQueueFilter(value)}>{label}</button>)}
                        </div>
                    </header>
                    {urgentCase&&<article className={styles.spotlight}>
                        <p className={styles.spotlightMeta}>{pill(supportText.foodSafety,"bad")}<span>{urgentCase.reference} · {age(urgentCase.createdAt)} · {urgentCase.assigneeName||s.unassigned}</span></p>
                        <h3>{urgentCase.subject}</h3>
                        <p className={styles.spotlightText}>{urgentCase.description}</p>
                        <div className={styles.buttonRow}>
                            <Link className={styles.button} data-variant="alert" href={caseHref(urgentCase)}>{s.openCase}</Link>
                            {urgentOffer&&<Link className={styles.button} data-variant="danger" href={offerHref(urgentOffer)}>{s.reviewOffer}</Link>}
                        </div>
                    </article>}
                    <ul className={styles.queueRows}>
                        {rows.map(entry=><li key={entry.key}><Link href={entry.href} className={styles.queueRow}>
                            {pill(entry.tag,entry.tone)}
                            <span className={styles.queueRowCopy}><strong>{entry.title}</strong><small>{entry.subtitle}</small></span>
                            <span className={styles.queueRowAge}>{age(entry.createdAt)}</span>
                            <span className={styles.queueRowAssignee}>{entry.assignee?<><span className={styles.avatar}>{entry.assignee.slice(0,1).toUpperCase()}</span>{entry.assignee}</>:entry.assignee===null?<em>{s.unassigned}</em>:null}</span>
                            <ChevronRight size={16} aria-hidden="true"/>
                        </Link></li>)}
                    </ul>
                    {!visible.length&&<div className={styles.empty}><ShieldCheck size={24}/><p>{s.nothing}</p></div>}
                </section>
                <aside className={styles.todayAside}>
                    <section>
                        <header className={styles.asideHeader}><h2>{s.readyTitle}</h2><span>{s.readyHint}</span></header>
                        {ready.slice(0,4).map(item=><div key={item.id} className={styles.readyRow}>
                            <span><strong>{item.name}</strong><small>{item.city} · {s.sent} {shortDate(item.createdAt)}</small></span>
                            <Link href={merchantHref(item.id)} className={styles.button} data-variant="confirm">{s.review}</Link>
                        </div>)}
                        {!ready.length&&<p className={styles.hint}>{s.readyEmpty}</p>}
                    </section>
                    <section>
                        <header className={styles.asideHeader}><h2>{s.teamActivity}</h2><Link href={localePath(locale,"/admin/audit-log")}>{s.journal}</Link></header>
                        {(overview.audit?.items??[]).map(item=><article key={item.id} className={styles.activity}>
                            <span className={styles.avatar}>{item.actorName.slice(0,1).toUpperCase()}</span>
                            <p><strong>{item.actorName}</strong> · {auditActionLabel(item.action,locale)}<small>{shortDateTime(item.createdAt,locale)}{item.reason?" · "+item.reason:""}</small></p>
                        </article>)}
                        {!overview.audit?.items.length&&<p className={styles.hint}>{s.noActivity}</p>}
                    </section>
                </aside>
            </div>
        </div>;
    };

    /* ------------------------------------------------------------ Merchants */
    const renderMerchants=()=>{
        if(!merchants)return null;
        const merchant=selectedMerchant;
        const declared=merchant?[
            {title:t.merchantIdentityCheck,lines:[merchant.name+" · "+merchant.businessType]},
            {title:t.merchantContactCheck,lines:[[merchant.ownerEmail,merchant.phone].filter(Boolean).join(" · ")||"—"]},
            {title:t.merchantAddressCheck,lines:[[merchant.address,merchant.city].filter(Boolean).join(", ")||"—",merchant.openingHours||"—"]}
        ]:[];
        const actionTitle=merchantAction==="approve"?s.approveTitle:merchantAction==="reject"?s.rejectTitle:s.infoTitle;
        return <div className={styles.workspace} data-testid="merchant-review-workspace">
            <section className={styles.queue} aria-label={t.merchantTitle}>
                <header className={styles.queueHeader}>
                    <h1>{s.merchants}</h1>
                    {searchField("admin-queue-search")}
                    <div className={styles.chips} role="tablist" aria-label={t.merchantTitle}>
                        {merchantStatuses.map(value=>{const count=value===merchantStatus?merchants.total:tabCounts[value];return <button key={value} type="button" role="tab" className={styles.chip} aria-selected={merchantStatus===value} onClick={()=>{if(merchantStatus===value)return;switchTab(()=>{setMerchantStatus(value);setMerchantPage(0);setSelectedMerchant(null);resetMerchantDecision();});}}>{value==="INFO_REQUIRED"?s.infos:merchantLabel(value)}{typeof count==="number"&&<b>{count}</b>}</button>;})}
                    </div>
                </header>
                <div className={styles.queueList} data-testid="merchant-review-list">
                    {merchantItems.map(item=>{const open=item.status==="PENDING"||item.status==="INFO_REQUIRED";const tag=open?docTag(docSummaries[item.id]):null;return <button key={item.id} type="button" className={styles.queueItem} disabled={loading||working} aria-pressed={merchant?.id===item.id} onClick={()=>void handleLoadMerchant(item.id)}>
                        <strong>{item.name}</strong>
                        <small>{item.businessType} · {item.city} · {shortDate(item.createdAt)}</small>
                        <span className={styles.queueItemFoot}>{tag?pill(tag.label,tag.tone):pill(merchantLabel(item.status),merchantTone(item.status))}<span>{age(item.createdAt)}</span></span>
                    </button>;})}
                    {!merchantItems.length&&<div className={styles.empty}><Store size={24}/><p>{t.empty}</p></div>}
                </div>
                <footer className={styles.queueFooter}>
                    <AdminPagination page={merchantPage} pageCount={pageCountOf(merchants,MERCHANT_PAGE_SIZE)} total={merchants.total} size={merchants.size||MERCHANT_PAGE_SIZE} labels={pagerLabels} loading={loading} onChange={next=>{setLoading(true);setMerchantPage(next);setSelectedMerchant(null);}}/>
                    <small>{s.keys} · {s.keepSearch}</small>
                </footer>
            </section>

            <section className={styles.detail} data-testid="merchant-review-detail-panel">
                {!merchant?<div className={styles.empty}><Store size={30}/><p>{merchantItems.length?t.merchantSelectEmpty:t.empty}</p></div>:<>
                    <header className={styles.detailHeader} data-testid="admin-page-heading">
                        <div>
                            <h2>{merchant.name}</h2>
                            <p>{merchant.businessType} · {merchant.city} · {s.sent} {shortDate(merchant.createdAt)} · {s.owner} : <bdi>{merchant.ownerEmail}</bdi> · KLH-M-{merchant.id.slice(0,4).toUpperCase()}</p>
                        </div>
                        <div className={styles.detailStatus}>
                            {pill(merchantLabel(merchant.status),merchantTone(merchant.status))}
                            <span>{s.checks} · {checksDone}/4</span>
                            <progress max={4} value={checksDone}/>
                        </div>
                    </header>
                    {merchant.decisionReason&&<p className={styles.banner}><ClipboardList size={16}/><span><b>{s.lastDecision} :</b> {merchant.decisionReason}</span></p>}
                    <div className={styles.detailBody}>
                        <MerchantDocumentsReview key={merchant.id} merchantId={merchant.id} locale={locale} onRequiredDocumentsReady={onDocumentsReady} onItemsChange={onDocumentsChange}>
                            <section data-testid="merchant-review-read-mode">
                                <h3 className={styles.bandTitle}>{s.declared}</h3>
                                {declared.map((item,index)=><div key={item.title} className={styles.check} data-done={checks[index]}>
                                    <span className={styles.checkMark} aria-hidden="true">{checks[index]&&<Check size={14} strokeWidth={3}/>}</span>
                                    <span className={styles.checkCopy}><strong>{item.title}</strong>{item.lines.map((line,position)=><small key={position}><bdi>{line}</bdi></small>)}</span>
                                    <button type="button" className={checks[index]?styles.linkButton:styles.button} aria-pressed={checks[index]} aria-label={(checks[index]?s.undo:s.markChecked)+" · "+item.title} onClick={()=>setChecks(current=>current.map((value,position)=>position===index?!value:value))}>{checks[index]?s.undo:s.markChecked}</button>
                                </div>)}
                            </section>
                        </MerchantDocumentsReview>
                    </div>
                    <div className={styles.dock} data-testid="merchant-review-decision">
                        {merchantAction&&<div className={styles.dockForm}>
                            <label className={styles.field}><span>{actionTitle} · {t.reason}</span><textarea autoFocus rows={2} maxLength={500} value={reason} onChange={event=>setReason(event.target.value)}/></label>
                            <label className={styles.field}><span>{t.internalNote} · {t.optional}</span><textarea rows={2} value={internalNote} onChange={event=>setInternalNote(event.target.value)}/></label>
                        </div>}
                        <footer className={styles.dockBar} data-testid="merchant-review-footer">
                            <div><strong>{merchantAction?actionTitle:t.decision}</strong><p>{canApprove?s.allDone:s.remaining.replace("{n}",String(4-checksDone))} {s.logged}</p></div>
                            {merchantAction?<div className={styles.buttonRow}>
                                <button type="button" className={styles.button} onClick={()=>{setMerchantAction(null);setReason("");setInternalNote("");}}>{s.cancel}</button>
                                <button type="button" className={styles.button} data-variant={merchantAction==="reject"?"alert":"primary"} disabled={working||!reason.trim()||(merchantAction==="approve"&&!canApprove)} onClick={()=>void submitMerchant()}>{working?t.loading:s.confirm}</button>
                            </div>:<div className={styles.buttonRow}>
                                <button type="button" className={styles.button} data-variant="danger" disabled={working} onClick={()=>setMerchantAction("reject")}>{t.reject}</button>
                                <button type="button" className={styles.button} disabled={working} onClick={()=>setMerchantAction("request-information")}>{t.requestInfo}</button>
                                <button type="button" className={styles.button} data-variant="primary" disabled={working||!canApprove} onClick={()=>setMerchantAction("approve")}>{t.approve}</button>
                            </div>}
                        </footer>
                    </div>
                </>}
            </section>
        </div>;
    };

    /* --------------------------------------------------------------- Offers */
    const renderOffers=()=>{
        if(!offers)return null;
        const offer=selectedOffer;
        const filters=[["",t.all],["REPORTED",t.reportedFilter],["ALLERGENS_UNKNOWN",t.allergensUnknown],["SUSPENDED",t.hiddenFilter]];
        const suspended=offer?.status==="SUSPENDED";
        const actions:{value:OfferAction;label:string;hint:string;disabled?:boolean}[]=[
            {value:"suspend",label:suspended?t.keepHidden:t.hide,hint:suspended?s.keepHint:s.hideHint},
            {value:"request-edit",label:t.askEdit,hint:s.editHint},
            {value:"reinstate",label:t.putLive,hint:s.restoreHint,disabled:!suspended}
        ];
        return <div className={styles.workspace} data-testid="offer-workspace">
            <section className={styles.queue} aria-label={t.offersTitle} data-testid="offer-picker">
                <header className={styles.queueHeader}>
                    <h1>{s.offers}</h1>
                    {searchField("admin-queue-search")}
                    <div className={styles.chips} role="tablist" aria-label={t.filter}>
                        {filters.map(([value,label])=><button key={value||"all"} type="button" role="tab" className={styles.chip} aria-selected={offerStatus===value} onClick={()=>{setOfferStatus(value);const next=allOfferItems.filter(item=>offerFilter(item,value)).sort((a,b)=>offerWeight(b)-offerWeight(a))[0];if(next)chooseOffer(next);else setSelectedOffer(null);}}>{label}<b>{allOfferItems.filter(item=>offerFilter(item,value)).length}</b></button>)}
                    </div>
                </header>
                <div className={styles.queueList} data-testid="offer-queue">
                    {offerItems.map(item=><button type="button" key={item.id} className={styles.queueItem} aria-pressed={offer?.id===item.id} onClick={()=>chooseOffer(item)}>
                        <strong>{item.title}</strong>
                        <small>{item.shopName} · {amount(item.priceMinor,locale)} MAD</small>
                        <span className={styles.queueItemFoot}>
                            <span className={styles.pills}>
                                {item.status==="SUSPENDED"?pill(t.hiddenS,"muted"):item.reportedCount>0?pill(s.reportedTag+" ×"+item.reportedCount,"bad"):null}
                                {item.allergensStatus==="UNKNOWN"&&pill(t.allergensUnknown,"warn")}
                                {item.status!=="SUSPENDED"&&item.reportedCount===0&&item.allergensStatus!=="UNKNOWN"&&pill(offerLabel(item.status),offerTone(item.status))}
                            </span>
                            <span>{age(item.createdAt)}</span>
                        </span>
                    </button>)}
                    {!offerItems.length&&<div className={styles.empty}><Tag size={24}/><p>{t.empty}</p></div>}
                </div>
                <footer className={styles.queueFooter} data-testid="offer-pagination">
                    <AdminPagination page={offerPage} pageCount={pageCountOf(offers,OFFER_PAGE_SIZE)} total={offers.total} size={offers.size||OFFER_PAGE_SIZE} labels={pagerLabels} loading={loading} onChange={next=>{setLoading(true);setOfferPage(next);setSelectedOffer(null);}}/>
                    <small>{s.keys} · {s.loadedOnly}</small>
                </footer>
            </section>

            <section className={styles.detail} aria-label={t.selectedOffer} data-testid="offer-detail-panel">
                {!offer?<div className={styles.empty}><Tag size={30}/><p>{s.noRecord}</p></div>:<>
                    <header className={styles.detailHeader} data-testid="admin-page-heading">
                        <div>
                            <h2>{offer.title}</h2>
                            <p>{offer.shopName} · {offer.city}{offer.createdAt?" · "+s.published+" "+shortDate(offer.createdAt):""} · #{offer.id.slice(0,8).toUpperCase()}</p>
                        </div>
                        <div className={styles.detailStatus}>{pill(offerLabel(offer.status),offerTone(offer.status))}</div>
                    </header>
                    <div className={styles.detailBody}>
                        <div className={styles.split} data-testid="offer-preview-scroll">
                            <div className={styles.splitColumn}>
                                <section className={styles.block}>
                                    <h3 className={styles.label}>{t.offerFactsTitle}</h3>
                                    <div className={styles.photo} data-testid="offer-preview-image">
                                        {offer.imageUrl?<OfferImage src={offer.imageUrl} alt={offer.title}/>:<><ImageIcon size={24} aria-hidden="true"/><span>{t.offerImageMissing}</span></>}
                                    </div>
                                    <dl className={styles.facts}>
                                        <div><dt>{t.price}</dt><dd>{amount(offer.priceMinor,locale)} MAD{discount(offer)!==null&&<em>−{discount(offer)}%</em>}</dd></div>
                                        <div><dt>{t.originalPrice}</dt><dd>{offer.originalPriceMinor?amount(offer.originalPriceMinor,locale)+" MAD":"—"}</dd></div>
                                        <div><dt>{t.stock}</dt><dd>{offer.quantityTotal} · {offer.quantityReserved} {t.reserved}</dd></div>
                                        <div><dt>{t.pickup}</dt><dd>{offer.pickupStart&&offer.pickupEnd?shortDateTime(offer.pickupStart,locale)+" – "+clock(offer.pickupEnd):t.pickupUnavailable}</dd></div>
                                    </dl>
                                </section>
                                <section className={styles.block}>
                                    <h3 className={styles.label}>{t.offerFoodTitle}</h3>
                                    {offer.allergensStatus==="UNKNOWN"&&<div className={styles.warning} data-testid="offer-food-safety-alert"><strong>{t.foodSafetyTitle}</strong><span>{t.foodSafetyBody}</span></div>}
                                    <dl className={styles.facts}>
                                        <div><dt>{t.offerAllergensLabel}</dt><dd data-warn={offer.allergensStatus==="UNKNOWN"||undefined}>{offer.allergensStatus==="UNKNOWN"?t.hiddenAllergens:(offer.allergens||t.hiddenAllergens)}</dd></div>
                                        <div><dt>{t.offerNotesLabel}</dt><dd>{offer.foodNotes||"—"}</dd></div>
                                    </dl>
                                </section>
                            </div>
                            <div className={styles.splitColumn} data-testid="offer-write-pane">
                                <section className={styles.block} data-testid="offer-evidence">
                                    <h3 className={styles.label}>{t.reportsTitle} · {offer.reportedCount} {s.reportsReceived}</h3>
                                    {offer.reportedCount>0?<p className={styles.reportLine}><Flag size={15}/>{offer.reportedCount} {t.reportReceived}</p>:<p className={styles.hint}>{t.noReports}</p>}
                                </section>
                                <section className={styles.block}>
                                    <h3 className={styles.label}>{t.offerDecisionTitle}</h3>
                                    <div className={styles.options} role="radiogroup" aria-label={t.decision}>
                                        {actions.map(action=><label key={action.value} className={styles.option} data-action={action.value} data-selected={offerAction===action.value} data-disabled={action.disabled||undefined}>
                                            <input type="radio" name="offer-action" checked={offerAction===action.value} disabled={action.disabled} onChange={()=>setOfferAction(action.value)}/>
                                            <span><strong>{action.label}</strong><small>{action.hint}</small></span>
                                        </label>)}
                                    </div>
                                    <div data-testid="offer-decision-reason">
                                        <div className={styles.chips}>{[t.reasonMisleading,t.reasonAllergens,t.reasonPhoto,t.reasonOther].map(label=><button key={label} type="button" className={styles.tagChip} aria-pressed={reason.startsWith(label)} onClick={()=>setReason(label+": ")}>{label}</button>)}</div>
                                        <label className={styles.field}><span>{t.reason}</span><textarea rows={4} maxLength={500} value={reason} onChange={event=>setReason(event.target.value)} placeholder={t.offerReasonPlaceholder}/></label>
                                    </div>
                                </section>
                            </div>
                        </div>
                    </div>
                    <div className={styles.dock}>
                        <footer className={styles.dockBar} data-testid="offer-moderation-footer">
                            <div><strong>{t.decision}</strong><p>{reason.trim()?t.auditRecorded:t.saveReason+" "+t.auditRecorded}</p></div>
                            <button type="button" className={styles.button} data-variant="primary" disabled={working||!reason.trim()||(offerAction==="reinstate"&&!suspended)} onClick={()=>void submitOffer()}>{working?t.loading:t.offerRecordDecision}</button>
                        </footer>
                    </div>
                </>}
            </section>
        </div>;
    };

    /* -------------------------------------------------------------- Support */
    const renderSupport=()=>{
        if(!cases)return null;
        const detail=selectedCase;const summary=detail?.summary;
        const customer=disclosure&&summary&&disclosure.reference===summary.reference?disclosure.customer:null;
        const food=summary?isFoodSafetyCase(summary.category,summary.subject,summary.description):false;
        const description=summary?.description?.trim()??"";
        const timeline=detail?.timeline.filter(item=>!description||item.message.trim()!==description)??[];
        return <div className={styles.workspace} data-testid="support-workspace">
            <section className={styles.queue} aria-label={t.casesTitle} data-testid="support-case-queue">
                <header className={styles.queueHeader}>
                    <h1>{s.support}</h1>
                    {searchField("admin-queue-search")}
                    <div className={styles.chips} role="tablist" aria-label={t.casesTitle}>
                        {caseStatuses.map(value=><button key={value} type="button" role="tab" className={styles.chip} aria-selected={caseStatus===value} onClick={()=>{if(caseStatus===value)return;switchTab(()=>{setCaseStatus(value);setCasePage(0);setSelectedCase(null);});}}>{caseStatusLabel(value)}{typeof caseCounts[value]==="number"&&<b>{caseCounts[value]}</b>}</button>)}
                    </div>
                </header>
                <div className={styles.queueList} data-testid="support-case-list">
                    {caseItems.map(item=>{const isFood=isFoodSafetyCase(item.category,item.subject,item.description);return <button key={item.reference} type="button" data-testid="support-case-row" className={styles.queueItem} disabled={loading||working} data-urgent={isFood||undefined} aria-pressed={selectedReference===item.reference} onClick={()=>void handleLoadCase(item.reference)}>
                        <strong>{item.subject}</strong>
                        <small>{item.reference} · {item.merchantName||item.reservationReference||item.offerTitle||item.category}</small>
                        <span className={styles.queueItemFoot}>{isFood?pill(supportText.foodSafety,"bad"):item.priority==="HIGH"?pill(priorityLabel(item.priority),priorityTone(item.priority)):pill(caseStatusLabel(item.status),caseStatusTone(item.status))}<time dateTime={item.updatedAt}>{age(item.updatedAt)}</time></span>
                    </button>;})}
                    {!caseItems.length&&<div className={styles.empty}><Inbox size={24}/><p><b>{supportText.emptyQueue}</b><br/>{supportText.emptyQueueHint}</p></div>}
                </div>
                <footer className={styles.queueFooter}>
                    <AdminPagination page={casePage} pageCount={pageCountOf(cases,CASE_PAGE_SIZE)} total={cases.total} size={cases.size||CASE_PAGE_SIZE} labels={pagerLabels} loading={loading} onChange={next=>{setLoading(true);setCasePage(next);setSelectedCase(null);}}/>
                    <small>{s.keys} · {s.keepSearch}</small>
                </footer>
            </section>

            <section className={styles.caseDetail} data-testid="support-case-detail">
                {!detail||!summary?<div className={styles.empty}><LifeBuoy size={30}/><p><b>{supportText.selectTitle}</b><br/>{supportText.selectHint}</p></div>:<>
                    <div className={styles.conversation}>
                        <header className={styles.caseHeader} data-testid="admin-page-heading">
                            <div>
                                <span className={styles.label}>{summary.reference} · {summary.category} · {supportText.created} {shortDateTime(summary.createdAt,locale)}</span>
                                <h2>{summary.subject}</h2>
                            </div>
                            <div className={styles.pills}>
                                {food&&pill(supportText.foodSafetyFlag,"bad")}
                                {pill(caseStatusLabel(summary.status),caseStatusTone(summary.status))}
                                {pill(priorityLabel(summary.priority),priorityTone(summary.priority))}
                            </div>
                        </header>
                        <div className={styles.thread} data-testid="support-case-history">
                            {description&&<article className={styles.bubble} data-from="customer">
                                <span>{supportText.customerMessage} · <time dateTime={summary.createdAt}>{dateTime(summary.createdAt,locale)}</time></span>
                                <p>{summary.description}</p>
                            </article>}
                            <div className={styles.timeline} data-testid="support-case-timeline">
                                {timeline.map(item=>{const from=item.visibility==="INTERNAL"?"internal":item.authorType==="CUSTOMER"?"customer":"team";return <article key={item.id} className={styles.bubble} data-from={from}>
                                    <span>{from==="internal"?supportText.internalNote+" · "+item.authorLabel:from==="customer"?supportText.customerMessage:item.authorLabel||supportText.teamMessage} · <time dateTime={item.createdAt}>{dateTime(item.createdAt,locale)}</time></span>
                                    <p>{item.message}</p>
                                </article>;})}
                            </div>
                            {!timeline.length&&<p className={styles.hint}>{supportText.noMessages}</p>}
                        </div>
                        <form className={styles.composer} onSubmit={sendMessage} data-testid="support-message-composer" data-internal={!sendToCustomer}>
                            <div className={styles.chips} role="group" aria-label={t.replyNote}>
                                <button type="button" className={styles.chip} aria-pressed={sendToCustomer} onClick={()=>setSendToCustomer(true)}>{supportText.replyMode}</button>
                                <button type="button" className={styles.chip} aria-pressed={!sendToCustomer} onClick={()=>setSendToCustomer(false)}>{supportText.noteMode}</button>
                            </div>
                            <label className={styles.field}><span className="sr-only">{supportText.replyComposer}</span><textarea rows={2} required value={draftMessage} onChange={event=>setDraftMessage(event.target.value)} placeholder={sendToCustomer?supportText.replyPlaceholder:supportText.notePlaceholder}/></label>
                            <div className={styles.composerFoot}>
                                <p>{sendToCustomer?<><Eye size={14}/>{supportText.replyHint}</>:<><Lock size={14}/>{supportText.noteHint}</>}</p>
                                <button type="submit" className={styles.button} data-variant="primary" disabled={working||!draftMessage.trim()}>{sendToCustomer?supportText.sendReply:supportText.saveInternal}</button>
                            </div>
                        </form>
                    </div>
                    <aside className={styles.context} aria-label={supportText.context}>
                        <section className={styles.block}>
                            <h3 className={styles.label}>{supportText.linkedRecords}</h3>
                            <dl className={styles.stack}>
                                <div><dt>{t.caseReservation}</dt><dd>{summary.reservationReference||supportText.noReservation}</dd></div>
                                <div><dt>{t.caseOffer}</dt><dd>{summary.offerTitle||supportText.noOffer}</dd></div>
                                <div><dt>{t.caseShop}</dt><dd>{summary.merchantName||supportText.noShop}</dd></div>
                            </dl>
                        </section>
                        <section className={styles.block}>
                            <h3 className={styles.label}>{supportText.customerDetails}</h3>
                            <p className={styles.customer}><strong>{customer?customer.fullName:summary.customerLabel}</strong><span>{customer?<bdi>{customer.email} · {customer.phone||"—"}</bdi>:supportText.customerMaskedBody}</span></p>
                            {!customer&&canRevealSupportCustomerDetails(roles,actorId,summary.assignedTo)&&<>
                                <label className={styles.field}><span>{t.disclosureReason}</span><input value={disclosureReason} maxLength={SUPPORT_DISCLOSURE_REASON_MAX_LENGTH} onChange={event=>setDisclosureReason(event.target.value)} placeholder={supportText.reasonPlaceholder}/></label>
                                <button type="button" className={styles.button} disabled={working||!disclosureReason.trim()} onClick={()=>void revealCustomer()}><Eye size={14}/>{t.reveal}</button>
                                <p className={styles.hint}>{supportText.privacyAudit}</p>
                            </>}
                        </section>
                        <section className={styles.block}>
                            <h3 className={styles.label}>{supportText.management}{pill(summary.assigneeName||supportText.unassigned,summary.assigneeName?"ok":"muted")}</h3>
                            <button type="button" className={styles.button} data-variant="primary" data-block disabled={working||!actorId||summary.assignedTo===actorId||isSupportOnly&&!!summary.assignedTo&&summary.assignedTo!==actorId} onClick={()=>void assignToMe()}><UserCheck size={15}/>{t.assign}</button>
                            <label className={styles.field}><span>{t.actionReason}</span><input value={reason} onChange={event=>setReason(event.target.value)} placeholder={supportText.reasonPlaceholder}/></label>
                            <button type="button" className={styles.button} data-block disabled={working||!reason.trim()} onClick={()=>void caseAction("CONTACT_SHOP")}><PhoneCall size={15}/>{t.contactShop}</button>
                            <div className={styles.pair}>
                                <button type="button" className={styles.button} data-variant="danger" disabled={working||!reason.trim()} onClick={()=>void caseAction("ESCALATE")}>{t.escalate}</button>
                                <button type="button" className={styles.button} data-variant="confirm" disabled={working||!reason.trim()||summary.status==="RESOLVED"} onClick={()=>void caseAction("RESOLVE")}>{t.resolve}</button>
                            </div>
                            {!isSupportOnly&&summary.offerId&&<button type="button" className={styles.button} data-variant="danger" data-block disabled={working||!reason.trim()||summary.hiddenOffer} onClick={()=>void caseAction("KEEP_OFFER_HIDDEN")}><EyeOff size={15}/>{t.keepOffer}</button>}
                            <p className={styles.hint}>{supportText.caseReasonHint}</p>
                        </section>
                    </aside>
                </>}
            </section>
        </div>;
    };

    /* ---------------------------------------------------------------- Audit */
    const renderAudit=()=>{
        if(!audit)return null;
        const selected=auditItems.find(item=>item.id===selectedAuditId)??null;
        const hasFilters=Boolean(query||auditSearch||auditFrom||auditTo||auditAction||auditResult);
        const resultLabel=(result:string)=>result==="SUCCESS"?t.success:result==="DENIED"?t.denied:result==="FAILED"?auditUi.failed:result;
        const resultPill=(result:string)=>pill(resultLabel(result),result==="SUCCESS"?"ok":result==="DENIED"?"bad":result==="FAILED"?"warn":"muted");
        const choose=locale==="fr"?"Choisir":locale==="ar"?"اختر":"Choose";
        const ranges:["today"|"7"|"30",string][]=[["today",todayLabel],["7",locale==="fr"?"7 jours":locale==="ar"?"7 أيام":"7 days"],["30",locale==="fr"?"30 jours":locale==="ar"?"30 يوماً":"30 days"]];
        return <div className={styles.auditPage}>
            <header className={styles.topbar} data-testid="admin-console-topbar">{searchField("admin-console-search","admin-global-search")}</header>
            <header className={styles.pageHeading} data-testid="admin-page-heading">
                <div><h1>{t.auditTitle}</h1><p>{t.auditLead}</p></div>
                <button type="button" className={styles.button} disabled={working} onClick={exportAudit}><Download size={15} aria-hidden="true"/>{t.export}</button>
            </header>
            <section className={styles.auditFilters} aria-label={t.filter}>
                <div className={styles.chips} role="group" aria-label={t.filter}>
                    {ranges.map(([value,label])=><button key={value} type="button" className={styles.chip} aria-pressed={auditQuickRange===value} onClick={()=>applyAuditRange(value)}>{label}</button>)}
                </div>
                <AuditDatePicker label={t.from} value={auditFrom} onChange={value=>{setAuditFrom(value);setAuditQuickRange(null);setAuditPage(0);}} locale={locale} max={auditTo||undefined} placeholder={choose}/>
                <AuditDatePicker label={t.to} value={auditTo} onChange={value=>{setAuditTo(value);setAuditQuickRange(null);setAuditPage(0);}} locale={locale} min={auditFrom||undefined} placeholder={choose}/>
                <AuditSelect label={t.action} value={auditAction} options={[{value:"",label:locale==="fr"?"Toutes les actions":locale==="ar"?"كل الإجراءات":"All actions"},...Object.keys(auditActionNames[locale]).map(action=>({value:action,label:auditActionLabel(action,locale),description:action}))]} onChange={value=>{setAuditAction(value);setAuditPage(0);}}/>
                <AuditSelect label={t.result} value={auditResult} options={[{value:"",label:t.allResults},{value:"SUCCESS",label:t.success},{value:"DENIED",label:t.denied},{value:"FAILED",label:auditUi.failed}]} onChange={value=>{setAuditResult(value);setAuditPage(0);}}/>
                {hasFilters&&<button type="button" className={styles.linkButton} onClick={()=>{setQuery("");setAuditSearch("");setAuditFrom("");setAuditTo("");setAuditAction("");setAuditResult("");setAuditQuickRange(null);setAuditPage(0);}}><X size={14} aria-hidden="true"/>{locale==="fr"?"Effacer":locale==="ar"?"مسح":"Clear"}</button>}
            </section>
            <section className={styles.auditExplorer} aria-label={auditUi.history} data-testid="audit-explorer">
                <div className={styles.auditTableCard} data-testid="audit-table-card">
                    <div className={styles.auditTableScroll}>
                        <table className={styles.auditTable} aria-label={auditUi.history}>
                            <thead><tr><th>{auditUi.dateTime}</th><th>{t.person}</th><th>{t.action}</th><th>{t.record}</th><th>{t.result}</th></tr></thead>
                            <tbody>
                                {auditItems.map(item=><tr key={item.id} data-testid="audit-record-row" tabIndex={0} aria-selected={selectedAuditId===item.id} onClick={()=>setSelectedAuditId(item.id)} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();setSelectedAuditId(item.id);}}}>
                                    <td><time dateTime={item.createdAt}>{shortDateTime(item.createdAt,locale)}</time></td>
                                    <td>{item.actorName}</td>
                                    <td>{auditActionLabel(item.action,locale)}</td>
                                    <td><span className={styles.record}>{item.targetType}<small title={item.targetId}>{item.targetId}</small></span></td>
                                    <td>{resultPill(item.result)}</td>
                                </tr>)}
                            </tbody>
                        </table>
                        {!auditItems.length&&<div className={styles.empty}><p>{auditSearch?auditUi.noMatches:t.empty}</p></div>}
                    </div>
                    <footer className={styles.auditFooter}>
                        <AuditSelect label={auditUi.pageSize} value={String(auditPageSize)} className={styles.pageSize} menuPlacement="top" options={[{value:"10",label:"10"},{value:"20",label:"20"},{value:"50",label:"50"}]} onChange={value=>{setAuditPageSize(Number(value));setAuditPage(0);}}/>
                        <span>{auditUi.latest}</span>
                        <AdminPagination page={auditPage} pageCount={pageCountOf(audit,auditPageSize)} total={audit.total} size={audit.size||auditPageSize} labels={pagerLabels} loading={loading} onChange={next=>{setLoading(true);setAuditPage(next);setSelectedAuditId(null);}}/>
                    </footer>
                </div>
                <aside className={styles.auditRecord} aria-label={auditUi.eventDetails} data-testid="audit-record-detail">
                    {!selected?<div className={styles.empty}><ShieldCheck size={22} aria-hidden="true"/><p>{s.noRecord}</p></div>:<>
                        <header data-testid="audit-record-header"><h2 className={styles.label}>{auditUi.eventDetails}</h2>{resultPill(selected.result)}</header>
                        <dl className={styles.stack}>
                            <div><dt>{auditUi.adminAction}</dt><dd>{auditActionLabel(selected.action,locale)}</dd></div>
                            <div><dt>{auditUi.affected}</dt><dd>{selected.targetType}<code>{selected.targetId}</code></dd></div>
                            <div><dt>{t.person}</dt><dd>{selected.actorName}<code>{selected.actorUserId}</code></dd></div>
                            <div><dt>{auditUi.dateTime}</dt><dd>{dateTime(selected.createdAt,locale)}</dd></div>
                            <div><dt>{auditUi.category}</dt><dd>{auditCategoryLabel(selected.action,locale)}</dd></div>
                            <div><dt>{s.reason}</dt><dd>{selected.reason||"—"}</dd></div>
                            <div><dt>{auditUi.technicalAction}</dt><dd><code>{selected.action}</code></dd></div>
                            <div><dt>{auditUi.eventId}</dt><dd><code>{selected.id}</code></dd></div>
                            {selected.correlationId&&<div><dt>{auditUi.correlationId}</dt><dd><code>{selected.correlationId}</code></dd></div>}
                        </dl>
                        <p className={styles.hint}><Lock size={13} aria-hidden="true"/>{auditUi.immutableNotice}</p>
                    </>}
                </aside>
            </section>
        </div>;
    };

    return frame(page==="overview"?renderOverview():page==="merchant-review"?renderMerchants():page==="offer-moderation"?renderOffers():page==="support-cases"?renderSupport():renderAudit());
}
