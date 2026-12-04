import type { ReactNode } from "react";

function Svg({ size, strokeWidth = 2, children }: { size: number; strokeWidth?: number; children: ReactNode }) {
    return (
        <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
    );
}

export const CheckIcon = ({ size = 16 }: { size?: number }) => <Svg size={size} strokeWidth={3}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>;
export const CameraIcon = ({ size = 18 }: { size?: number }) => <Svg size={size}><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13" r="3.4" /></Svg>;
export const UploadIcon = ({ size = 18 }: { size?: number }) => <Svg size={size}><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></Svg>;
export const ChatIcon = ({ size = 18 }: { size?: number }) => <Svg size={size}><path d="M4 20l1.3-4.2A8 8 0 1 1 8.4 18.8L4 20Z" /></Svg>;
export const HelpIcon = ({ size = 18 }: { size?: number }) => <Svg size={size}><circle cx="12" cy="12" r="9" /><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.6-2.4 2.1-2.4 3.5M12 17h.01" /></Svg>;
export const ArrowIcon = ({ size = 16 }: { size?: number }) => <Svg size={size} strokeWidth={2.4}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>;
export const CloseIcon = ({ size = 18 }: { size?: number }) => <Svg size={size} strokeWidth={2.4}><path d="M6 6l12 12M18 6 6 18" /></Svg>;
export const MailIcon = ({ size = 18 }: { size?: number }) => <Svg size={size}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7.5 8 6 8-6" /></Svg>;