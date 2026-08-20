import { MessageCircle } from "lucide-react";
import { RECARGUINHA_AVATAR_URL, RECARGUINHA_NAME, RECARGUINHA_POSES } from "@/lib/mascot";

interface RecarguinhaHintProps {
  message: string;
  compact?: boolean;
  className?: string;
  pose?: keyof typeof RECARGUINHA_POSES;
  actionLabel?: string;
}

export default function RecarguinhaHint({ message, compact = false, className = "", pose, actionLabel = `Falar com ${RECARGUINHA_NAME}` }: RecarguinhaHintProps) {
  const openAssistant = () => window.dispatchEvent(new Event("md:open-assistant"));
  const imageUrl = pose ? RECARGUINHA_POSES[pose] : RECARGUINHA_AVATAR_URL;

  if (pose) {
    return (
      <section className={`flex w-full flex-col items-center text-center ${compact ? "max-w-sm" : "max-w-md"} ${className}`} aria-label={`Orientação da ${RECARGUINHA_NAME}`}>
        <div className="md-float h-44 w-32 sm:h-52 sm:w-40"><img src={imageUrl} alt={`${RECARGUINHA_NAME} em pose ${pose}`} className="md-mascot-interactive h-full w-full object-contain drop-shadow-[0_14px_18px_rgba(23,23,23,.12)]" loading="lazy" /></div>
        <p className="mt-3 text-[10px] font-black uppercase tracking-[.16em] text-[#ee3c2d]">{RECARGUINHA_NAME}</p>
        <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-black/60">{message}</p>
        <button type="button" onClick={openAssistant} className="mt-4 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.13em] text-[#171717] transition-colors hover:text-[#ee3c2d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b721]" aria-label={actionLabel}>
          <MessageCircle className="h-4 w-4" />
          {actionLabel}
        </button>
      </section>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${compact ? "max-w-md" : "max-w-2xl"} ${className}`}>
      <img src={imageUrl} alt={RECARGUINHA_NAME} className={`${compact ? "h-11 w-11" : "h-14 w-14"} shrink-0 rounded-full border-2 border-[#f5b721] object-cover`} loading="lazy" />
      <div className="min-w-0 flex-1 text-left">
        <p className="text-[9px] font-black uppercase tracking-[.14em] text-[#ee3c2d]">{RECARGUINHA_NAME}</p>
        <p className="mt-1 text-xs leading-5 text-black/65">{message}</p>
      </div>
      <button type="button" onClick={openAssistant} className="shrink-0 p-2 text-[#171717] transition-colors hover:text-[#ee3c2d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b721]" aria-label={`Falar com ${RECARGUINHA_NAME}`} title={`Falar com ${RECARGUINHA_NAME}`}><MessageCircle className="h-4 w-4" /></button>
    </div>
  );
}
