import { MessageCircle } from "lucide-react";
import { RECARGUINHA_AVATAR_URL, RECARGUINHA_NAME } from "@/lib/mascot";

interface RecarguinhaHintProps {
  message: string;
  compact?: boolean;
  className?: string;
}

export default function RecarguinhaHint({ message, compact = false, className = "" }: RecarguinhaHintProps) {
  const openAssistant = () => window.dispatchEvent(new Event("md:open-assistant"));

  return (
    <div className={`flex items-center gap-3 border border-black/12 bg-[#fffefb] p-3 shadow-[4px_4px_0_rgba(23,23,23,.08)] ${compact ? "max-w-md" : "max-w-2xl"} ${className}`}>
      <img src={RECARGUINHA_AVATAR_URL} alt="Recarguinha" className={`${compact ? "h-11 w-11" : "h-14 w-14"} shrink-0 rounded-full border-2 border-[#f5b721] object-cover`} loading="lazy" />
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-black uppercase tracking-[.14em] text-[#ee3c2d]">{RECARGUINHA_NAME}</p>
        <p className="mt-1 text-xs leading-5 text-black/65">{message}</p>
      </div>
      <button type="button" onClick={openAssistant} className="shrink-0 border border-black/15 p-2 text-[#171717] transition-colors hover:border-[#ee3c2d] hover:text-[#ee3c2d]" aria-label={`Falar com ${RECARGUINHA_NAME}`} title={`Falar com ${RECARGUINHA_NAME}`}><MessageCircle className="h-4 w-4" /></button>
    </div>
  );
}
