
import React from 'react';
import { PhraseCardProps } from '../types';

export const PhraseCard: React.FC<PhraseCardProps> = ({ phrase, index, isMarked, onSetMarker, onSpeak, isSpeaking, theme }) => {
  return (
    <div 
      id={`phrase-${phrase.id}`}
      className={`grid grid-cols-[auto_auto_1fr_1fr_1fr] gap-2 items-center py-6 px-4 border-b transition-all duration-500 ${
        theme === 'dark'
          ? isMarked 
            ? 'bg-indigo-950/40 border-slate-800 border-l-4 border-l-indigo-500 shadow-2xl' 
            : 'bg-transparent border-slate-800/50 hover:bg-slate-800/60'
          : isMarked 
            ? 'bg-indigo-50/80 border-indigo-100 border-l-4 border-l-indigo-600 shadow-sm' 
            : 'bg-white border-slate-100 hover:bg-slate-50'
      }`}
    >
      <button 
        onClick={() => onSetMarker?.(phrase.id)}
        className={`flex items-center justify-center w-10 h-10 rounded-2xl transition-all shadow-sm ${
          isMarked 
            ? 'text-white bg-vibrant-gradient shadow-lg shadow-indigo-500/30 dark:shadow-none scale-110' 
            : 'text-slate-400 dark:text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20'
        }`}
      >
        <svg className="w-5 h-5" fill={isMarked ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
      </button>

      <button 
        onClick={onSpeak}
        disabled={isSpeaking}
        className={`flex items-center justify-center w-10 h-10 rounded-2xl transition-all ${
          isSpeaking 
            ? 'bg-fuchsia-500 text-white animate-pulse' 
            : 'bg-slate-800 text-fuchsia-400 hover:bg-fuchsia-500 hover:text-white'
        }`}
      >
        {isSpeaking ? (
          <div className="flex gap-0.5">
            <div className="w-1 h-3 bg-white animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-1 h-3 bg-white animate-bounce" style={{ animationDelay: '150ms' }}></div>
          </div>
        ) : (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        )}
      </button>

      <div className={`flex flex-col pr-2 border-r h-full justify-center transition-colors border-slate-800`}>
        <span className={`text-[10px] font-black mb-1 tracking-tighter text-indigo-400`}>
          #{String(index + 1).padStart(3, '0')}
        </span>
        <span className={`text-[15px] font-extrabold leading-tight tracking-tight text-white`}>
          {phrase.english}
        </span>
      </div>

      <div className={`flex flex-col px-2 border-r h-full justify-center transition-colors border-slate-800`}>
        <span className={`text-[9px] font-black uppercase tracking-[0.2em] mb-1 text-slate-500`}>Natural Audio</span>
        <span className={`text-[13px] font-bold italic leading-tight text-fuchsia-400`}>
          {phrase.reduced}
        </span>
      </div>

      <div className="flex flex-col pl-2 h-full justify-center text-right overflow-hidden">
        <span className={`text-[9px] font-black uppercase tracking-widest mb-1 text-slate-500`}>المصري</span>
        <span className="arabic text-[15px] font-black leading-snug text-slate-200">
          {phrase.egyptian}
        </span>
      </div>
    </div>
  );
};
