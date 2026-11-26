import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { translations } from '../../i18n/translations';
import { Info, ChevronDown, ChevronUp } from 'lucide-react';

export const PfdLegend: React.FC = () => {
  const { language } = useSimulation();
  const t = translations[language];
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded text-xs text-slate-300">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3 py-2 text-slate-300 hover:text-white transition-colors"
      >
        <div className="flex items-center gap-2 font-mono font-semibold text-[11px] text-amber-400">
          <Info className="w-3.5 h-3.5" />
          <span>{t.pfd.legendTitle}</span>
        </div>
        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {isOpen && (
        <div className="px-3 pb-3 pt-1 border-t border-slate-800 space-y-2 text-[11px]">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
            {/* Streams */}
            <div className="space-y-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Tuyauteries & Fluides</span>
              <div className="flex items-center gap-2">
                <span className="w-4 h-1.5 bg-amber-600 rounded-xs inline-block"></span>
                <span>{t.pfd.streamSolids}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-1.5 bg-cyan-400 rounded-xs inline-block"></span>
                <span>{t.pfd.streamLiquid}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-1.5 bg-emerald-400 rounded-xs inline-block"></span>
                <span>{t.pfd.streamPls}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-1.5 bg-blue-300 rounded-xs inline-block"></span>
                <span>{t.pfd.streamWash}</span>
              </div>
            </div>

            {/* Equipment symbols */}
            <div className="space-y-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Équipements & Sections</span>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-emerald-500 bg-emerald-500/20 inline-block"></span>
                <span>Pompe en service (Marche)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-rose-500 bg-rose-500/20 inline-block"></span>
                <span>Pompe déclenchée / Arrêt</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border border-slate-500 bg-amber-500/20 inline-block"></span>
                <span>Lit de boue épaissie (Interface)</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-amber-300">
                <span>TK-101: Bâche Alimentation • TK-201: Neutralisation</span>
              </div>
            </div>

            {/* Transmitters */}
            <div className="space-y-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Instrumentation SCADA</span>
              <div className="font-mono text-[10px] space-y-0.5">
                <p><strong className="text-amber-300">FT:</strong> Transmetteur Débit (Flow)</p>
                <p><strong className="text-amber-300">LT:</strong> Transmetteur Niveau de Lit (Bed Level)</p>
                <p><strong className="text-amber-300">TT:</strong> Transmetteur Couple Râteau (Torque)</p>
                <p><strong className="text-amber-300">DT:</strong> Transmetteur Densité Solides (Density)</p>
              </div>
            </div>

            {/* Alarms ISA */}
            <div className="space-y-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Sévérité ISA-18.2</span>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse inline-block"></span>
                <span>Critique (Intervention immédiate)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
                <span>Avertissement (Surveillance requise)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span>
                <span>Information / Système</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
