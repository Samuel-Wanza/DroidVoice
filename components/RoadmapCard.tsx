
import React from 'react';
import { RoadmapStep, StepStatus } from '../types';

interface RoadmapCardProps {
  step: RoadmapStep;
  isActive: boolean;
  onSelect: (id: number) => void;
}

const RoadmapCard: React.FC<RoadmapCardProps> = ({ step, isActive, onSelect }) => {
  const getStatusClasses = (status: StepStatus) => {
    switch (status) {
      case StepStatus.COMPLETED: return 'border-emerald-500/20 bg-emerald-500/5 text-emerald-400';
      case StepStatus.IN_PROGRESS: return 'border-amber-500/30 bg-amber-500/5 text-amber-400';
      default: return 'border-slate-800/50 bg-slate-900/20 text-slate-500';
    }
  };

  return (
    <button 
      onClick={() => onSelect(step.id)}
      className={`w-full group p-5 rounded-[1.5rem] border text-left transition-all duration-300 relative overflow-hidden ${isActive ? 'bg-indigo-600 border-indigo-400 shadow-2xl shadow-indigo-600/20 scale-[1.02] z-10' : getStatusClasses(step.status) + ' hover:border-slate-700'}`}
    >
      {isActive && <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 blur-2xl rounded-full -translate-y-1/2 translate-x-1/2" />}
      
      <div className="flex items-center justify-between mb-3 relative z-10">
        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'}`}>
          {step.category}
        </span>
        {step.status === StepStatus.COMPLETED ? (
            <div className="w-5 h-5 rounded-full bg-emerald-500 text-black flex items-center justify-center">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"/></svg>
            </div>
        ) : (
          <span className="text-[10px] font-black opacity-30">0{step.id}</span>
        )}
      </div>
      
      <h3 className={`font-black text-sm tracking-tight mb-1 ${isActive ? 'text-white' : 'text-slate-200'}`}>{step.title}</h3>
      <p className={`text-[11px] leading-relaxed ${isActive ? 'text-white/70' : 'text-slate-500'} line-clamp-1`}>{step.description}</p>
    </button>
  );
};

export default RoadmapCard;
