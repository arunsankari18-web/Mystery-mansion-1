import { BookOpen, FlaskConical, KeyRound, ScrollText, Shield, Watch, X } from 'lucide-react';
import { ActiveInspection, InventoryItem } from '../game/types';

interface InspectModalProps {
  inspection: ActiveInspection;
  onClose: () => void;
}

export function ItemGlyph({
  icon,
  className = 'w-5 h-5',
}: {
  icon: InventoryItem['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'key':
      return <KeyRound className={className} aria-hidden="true" />;
    case 'note':
      return <ScrollText className={className} aria-hidden="true" />;
    case 'watch':
      return <Watch className={className} aria-hidden="true" />;
    case 'elixir':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'seal':
      return <Shield className={className} aria-hidden="true" />;
    default:
      return <BookOpen className={className} aria-hidden="true" />;
  }
}

export function InspectModal({ inspection, onClose }: InspectModalProps) {
  const isTeal = inspection.tone === 'teal';
  const isWarning = inspection.tone === 'warning';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07040e]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md bg-[#170f28] text-[#f4efe6] rounded-2xl border shadow-[0_24px_70px_rgba(0,0,0,0.8)] overflow-hidden ${
          isTeal
            ? 'border-teal-400/50'
            : isWarning
              ? 'border-amber-400/50'
              : 'border-[#e8b84b]/50'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-gradient-to-r from-[#24163b] to-[#1a112d] border-b border-white/10 flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-[#fde68a] pr-2">
            {inspection.title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspection"
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center hover:bg-white/10 text-purple-200 hover:text-white transition-colors shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4 text-sm leading-relaxed">
          <p className="text-purple-50/95">{inspection.text}</p>

          {inspection.flavorNote && (
            <p className="text-xs italic text-[#fde68a]/90 bg-[#0e091b] border border-[#e8b84b]/25 rounded-lg px-3.5 py-2.5">
              {inspection.flavorNote}
            </p>
          )}

          {inspection.itemGained && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#24183b] border border-[#e8b84b]/40">
              <span
                className="h-10 w-10 rounded-lg inline-flex items-center justify-center text-[#120b21] shrink-0"
                style={{ backgroundColor: inspection.itemGained.color }}
              >
                <ItemGlyph icon={inspection.itemGained.icon} className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-emerald-300">Added to Inventory</div>
                <div className="font-display font-bold text-sm text-white">
                  {inspection.itemGained.name}
                </div>
              </div>
            </div>
          )}

          {inspection.clueGained && (
            <div className="p-3 rounded-xl bg-teal-950/45 border border-teal-400/35 text-xs">
              <div className="font-semibold text-teal-300 mb-0.5">Clue Recorded in Notebook</div>
              <div className="text-purple-100">{inspection.clueGained.title}</div>
            </div>
          )}

          {inspection.pointsGained && inspection.pointsGained > 0 && (
            <div className="text-center font-mono text-xs font-bold text-[#fde68a]">
              +{inspection.pointsGained} Mystery Points
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-[#100a1c] border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-xl bg-gradient-to-b from-[#f5c85b] to-[#c9962d] hover:brightness-110 text-[#120b21] font-display font-bold text-sm transition-all"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
