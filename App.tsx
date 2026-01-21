
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { INITIAL_PHRASES, DIALOGUES } from './constants';
import { PhraseCard } from './components/PhraseCard';
import { QuizQuestion, Phrase } from './types';

type View = 'list' | 'dialogue' | 'quiz' | 'intro';

interface UserProfile {
  name: string;
  email: string;
  picture: string;
}

interface DailyStats {
  correct: number;
  errors: number;
  date: string;
}

const playFeedbackSound = (type: 'correct' | 'incorrect') => {
  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextClass) return;
  const ctx = new AudioContextClass();
  const now = ctx.currentTime;

  if (type === 'correct') {
    const notes = [523.25, 659.25, 783.99]; 
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      const startTime = now + (i * 0.08);
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.02);
      gain.gain.linearRampToValueAtTime(0, startTime + 0.3);
      osc.start(startTime);
      osc.stop(startTime + 0.3);
    });
  } else {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.05);
    gain.gain.linearRampToValueAtTime(0, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.2);
  }
};

const AppLogo = ({ size = 'small' }: { size?: 'small' | 'large' }) => (
  <div className={`flex items-center ${size === 'large' ? 'flex-col gap-6' : 'gap-3'}`}>
    <div className={`relative ${size === 'large' ? 'w-32 h-32' : 'w-12 h-12'}`}>
      {size === 'large' && <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-3xl animate-pulse"></div>}
      <div className={`absolute inset-0 bg-slate-800 rounded-[28%] rotate-6 shadow-lg transition-transform ${size === 'large' ? 'group-hover:rotate-12 duration-500' : ''}`}></div>
      <div className={`absolute inset-0 bg-vibrant-gradient rounded-[28%] flex items-center justify-center shadow-indigo-900/40 shadow-2xl z-10`}>
        <svg className={`${size === 'large' ? 'w-20 h-20' : 'w-7 h-7'} text-white`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      </div>
    </div>
    <div className={`flex flex-col ${size === 'large' ? 'items-center text-center' : ''}`}>
      <h1 className={`${size === 'large' ? 'text-5xl mt-4' : 'text-2xl'} font-black tracking-tighter leading-none`}>
        <span className="text-white">SpeakLike</span>
        <span className="bg-vibrant-gradient bg-clip-text text-transparent ml-0.5">Pro</span>
      </h1>
      <span className={`${size === 'large' ? 'text-sm mt-3 opacity-80' : 'text-[10px]'} font-black uppercase tracking-[0.3em] text-indigo-400`}>
        Casual Native Engine
      </span>
    </div>
  </div>
);

function App() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('speakLikePro_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeView, setActiveView] = useState<View>(() => localStorage.getItem('speakLikePro_introSeen') ? 'list' : 'intro');
  const [quizzes, setQuizzes] = useState<QuizQuestion[]>([]);
  const [showStats, setShowStats] = useState(false);
  const [loadingAudioId, setLoadingAudioId] = useState<number | string | null>(null);
  
  const [dailyStats, setDailyStats] = useState<DailyStats>(() => {
    const today = new Date().toISOString().split('T')[0];
    const saved = localStorage.getItem('speakLikePro_dailyStats');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.date === today) return parsed;
    }
    return { correct: 0, errors: 0, date: today };
  });

  const [savedPhraseId, setSavedPhraseId] = useState<number | null>(() => {
    const saved = localStorage.getItem('speakLikePro_marker');
    return saved ? parseInt(saved, 10) : null;
  });

  const motivationalIntervalRef = useRef<number | null>(null);

  /**
   * Optimzed Casual Speech Engine
   * Uses the browser's native API but specifically targets the REDUCED version
   * of the text to achieve that "swallowed" casual sound.
   */
  const playCasualSpeech = (text: string, id: string | number) => {
    if (!('speechSynthesis' in window)) return;
    
    // Immediate feedback for UI
    setLoadingAudioId(id);
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Heuristic for finding the "best" sounding casual voice
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = 
      voices.find(v => v.name.toLowerCase().includes('google uk english male')) || 
      voices.find(v => v.name.toLowerCase().includes('premium')) ||
      voices.find(v => v.name.toLowerCase().includes('samantha')) ||
      voices.find(v => v.lang === 'en-GB') ||
      voices.find(v => v.lang === 'en-US');

    if (preferredVoice) utterance.voice = preferredVoice;

    // Conversational settings for "swallowed" effect
    utterance.rate = 1.05; // Slightly faster for casual flow
    utterance.pitch = 0.95; // Slightly deeper/relaxed
    utterance.volume = 1.0;
    
    utterance.onend = () => setLoadingAudioId(null);
    utterance.onerror = () => setLoadingAudioId(null);
    
    window.speechSynthesis.speak(utterance);
  };

  const speakMotivation = () => {
    const phrases = ["Great job!", "Keep goin'!", "Killin' it!", "You're a natural!", "Keep it up!", "Nice work!", "Boom!", "Professional!"];
    const index = Math.floor(Math.random() * phrases.length);
    playCasualSpeech(phrases[index], `m_${index}`);
  };

  useEffect(() => {
    // Warm up the voices
    window.speechSynthesis.getVoices();
    
    if (activeView === 'quiz') {
      const initialDelay = setTimeout(speakMotivation, 5000);
      motivationalIntervalRef.current = window.setInterval(speakMotivation, 10000);
      return () => {
        clearTimeout(initialDelay);
        if (motivationalIntervalRef.current) clearInterval(motivationalIntervalRef.current);
      };
    }
  }, [activeView]);

  const handleSimulatedGoogleLogin = () => {
    setIsLoggingIn(true);
    setTimeout(() => {
      const mockProfile: UserProfile = {
        name: "زائر مميز",
        email: "guest@speaklikepro.com",
        picture: "https://ui-avatars.com/api/?name=Guest&background=6366f1&color=fff&bold=true"
      };
      setUser(mockProfile);
      localStorage.setItem('speakLikePro_user', JSON.stringify(mockProfile));
      setIsLoggingIn(false);
    }, 1200);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('speakLikePro_user');
    setShowStats(false);
  };

  const startApp = () => {
    localStorage.setItem('speakLikePro_introSeen', 'true');
    setActiveView('list');
  };

  useEffect(() => {
    if (activeView === 'quiz' && quizzes.length === 0) {
      const shuffled = [...INITIAL_PHRASES].sort(() => 0.5 - Math.random());
      const newQuizzes = shuffled.slice(0, 50).map((phrase, index) => {
        const otherOptions = INITIAL_PHRASES.filter(p => p.id !== phrase.id).map(p => p.egyptian).sort(() => 0.5 - Math.random()).slice(0, 2);
        const options = [...otherOptions, phrase.egyptian].sort(() => 0.5 - Math.random());
        return { id: index, phrase, options, correctIndex: options.indexOf(phrase.egyptian) };
      });
      setQuizzes(newQuizzes);
    }
  }, [activeView, quizzes.length]);

  const handleAnswer = (quizId: number, answerIndex: number) => {
    setQuizzes(prev => prev.map(q => {
      if (q.id === quizId && q.userAnswer === undefined) {
        const isCorrect = answerIndex === q.correctIndex;
        playFeedbackSound(isCorrect ? 'correct' : 'incorrect');
        setDailyStats(prevStats => ({...prevStats, correct: isCorrect ? prevStats.correct + 1 : prevStats.correct, errors: !isCorrect ? prevStats.errors + 1 : prevStats.errors}));
        return { ...q, userAnswer: answerIndex };
      }
      return q;
    }));
  };

  const filteredPhrases = useMemo(() => {
    if (!searchTerm) return INITIAL_PHRASES;
    return INITIAL_PHRASES.filter(p => p.english.toLowerCase().includes(searchTerm.toLowerCase()) || p.egyptian.includes(searchTerm));
  }, [searchTerm]);

  if (!user) {
    return (
      <div className="fixed inset-0 z-[2000] flex flex-col bg-slate-950 text-white overflow-hidden">
        <div className="absolute top-[-10%] right-[-20%] w-[80%] h-[40%] bg-indigo-600/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] left-[-20%] w-[80%] h-[40%] bg-fuchsia-600/20 rounded-full blur-[120px]"></div>
        <div className="flex-1 flex flex-col items-center justify-center px-10 relative z-10">
          <AppLogo size="large" />
          <div className="mt-12 text-center space-y-4">
            <h2 className="arabic text-2xl font-black text-white">سجل دخولك عشان تبدأ</h2>
            <p className="arabic text-slate-400 text-sm opacity-80 leading-relaxed">استمتع بتعلم الإنجليزية بلكنة الشارع الطبيعية وبسرعة فائقة وبدون أي حدود</p>
          </div>
          <div className="mt-12 w-full max-w-[280px]">
             <button onClick={handleSimulatedGoogleLogin} disabled={isLoggingIn} className={`w-full bg-white text-slate-900 h-14 rounded-full font-bold flex items-center justify-center gap-3 shadow-xl transition-all active:scale-95 ${isLoggingIn ? 'opacity-70 cursor-wait' : 'hover:bg-slate-50'}`}>
               {isLoggingIn ? <div className="flex items-center gap-3"><div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div><span className="arabic">جاري التحقق...</span></div> : <>
                 <svg className="w-6 h-6" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                 <span className="arabic font-black">الدخول عبر جوجل</span>
               </>}
             </button>
          </div>
        </div>
      </div>
    );
  }

  if (activeView === 'intro') {
    return (
      <div className="fixed inset-0 z-[1000] flex flex-col bg-slate-950 text-white overflow-hidden">
        <div className="absolute top-[-10%] right-[-20%] w-[80%] h-[40%] bg-indigo-600/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] left-[-20%] w-[80%] h-[40%] bg-fuchsia-600/10 rounded-full blur-[120px]"></div>
        <div className="flex-1 flex flex-col items-center justify-center px-10 relative z-10">
          <div className="animate-in fade-in zoom-in-75 duration-1000"><AppLogo size="large" /></div>
          <div className="mt-16 space-y-10 w-full animate-in slide-in-from-bottom-12 fade-in duration-1000 delay-300 fill-mode-both">
            <div className="text-center space-y-3">
              <h2 className="arabic text-3xl font-black leading-tight text-white">تكلّم بلكنة كاجوال..<span className="text-vibrant block mt-1">بسرعة صاروخية وبدون توقف!</span></h2>
              <p className="arabic text-slate-400 text-sm font-medium opacity-80">أهلاً بك يا <span className="text-indigo-400">{user.name.split(' ')[0]}</span> - تعلم النطق الحقيقي المبتلع</p>
            </div>
          </div>
        </div>
        <div className="p-10 relative z-10 animate-in fade-in duration-1000 delay-700 fill-mode-both">
          <button onClick={startApp} className="w-full bg-vibrant-gradient text-white py-6 rounded-[2.5rem] font-black text-xl shadow-[0_15px_40px_rgba(99,102,241,0.4)] transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3 group">
            <span className="arabic">ابدأ رحلتك</span>
            <svg className="w-6 h-6 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-slate-950 text-slate-50">
      <header className="bg-slate-900/90 backdrop-blur-2xl pt-8 pb-4 px-6 sticky top-0 z-50 border-b border-slate-800 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <AppLogo />
          <button onClick={() => setShowStats(!showStats)} className="relative group">
             <img src={user.picture} alt="Profile" className="w-10 h-10 rounded-full border-2 border-indigo-500 shadow-lg" />
             <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-slate-900 rounded-full"></div>
          </button>
        </div>
        {showStats && (
          <div className="absolute top-24 right-6 w-64 bg-slate-900 rounded-3xl shadow-2xl border border-slate-800 z-[200] p-6 overflow-hidden">
            <div className="relative z-10 text-center">
              <img src={user.picture} className="w-16 h-16 rounded-full border-2 border-indigo-500 mb-2 mx-auto" />
              <h3 className="text-sm font-black text-white">{user.name}</h3>
              <div className="space-y-3 my-6">
                <div className="flex items-center justify-between p-3 bg-emerald-950/20 rounded-2xl border border-emerald-900/40 text-emerald-400">
                  <span className="arabic font-bold text-xs">صح</span><span className="text-xl font-black">{dailyStats.correct}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-rose-950/20 rounded-2xl border border-rose-900/40 text-rose-400">
                  <span className="arabic font-bold text-xs">خطأ</span><span className="text-xl font-black">{dailyStats.errors}</span>
                </div>
              </div>
              <button onClick={handleLogout} className="w-full py-3 bg-rose-600/10 rounded-xl text-[11px] font-black text-rose-500 border border-rose-600/20">تسجيل الخروج</button>
            </div>
          </div>
        )}
        {activeView === 'list' && (
          <div className="relative group">
            <input type="text" placeholder="دور على كلمة أو جملة..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-slate-800/80 border-2 border-slate-700/50 focus:border-indigo-500 rounded-2xl py-3.5 px-12 text-right arabic font-black placeholder:text-slate-400 outline-none text-white" />
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-indigo-500 transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></div>
          </div>
        )}
      </header>

      <main className="flex-1 overflow-y-auto no-scrollbar pb-40 px-4 pt-4 bg-slate-950">
        {activeView === 'list' ? (
          <div className="bg-slate-900/30 rounded-[2.5rem] border border-slate-800/50 overflow-hidden shadow-2xl">
            {filteredPhrases.length > 0 ? filteredPhrases.map((phrase, idx) => (
              <PhraseCard 
                key={phrase.id} 
                phrase={phrase} 
                index={idx} 
                isMarked={savedPhraseId === phrase.id} 
                onSetMarker={(id) => { setSavedPhraseId(id === savedPhraseId ? null : id); localStorage.setItem('speakLikePro_marker', id.toString()); }} 
                onSpeak={() => playCasualSpeech(phrase.reduced, phrase.id)} 
                isSpeaking={loadingAudioId === phrase.id} 
                theme="dark" 
              />
            )) : <div className="flex flex-col items-center justify-center py-32 opacity-30 text-white"><p className="arabic text-xl font-black">ما لقتش اللي بتدور عليه...</p></div>}
          </div>
        ) : activeView === 'dialogue' ? (
          <div className="space-y-10 pb-20">
            {DIALOGUES.map((dialogue) => (
              <div key={dialogue.id} className="bg-slate-900 rounded-[2.5rem] p-8 shadow-xl border border-slate-800">
                <div className="mb-8 pb-4 border-b border-slate-800 text-center"><h2 className="text-xl font-black text-white mb-1">{dialogue.title}</h2><span className="arabic text-indigo-400 font-black text-[13px]">{dialogue.titleArabic}</span></div>
                <div className="space-y-6">
                  {dialogue.turns.map((turn, tIdx) => (
                    <div key={tIdx} className={`flex flex-col ${turn.speaker === 'A' ? 'items-start' : 'items-end'}`}>
                      <div className={`max-w-[85%] p-5 rounded-[1.75rem] shadow-md relative ${turn.speaker === 'A' ? 'bg-slate-800/80 text-slate-100 rounded-tl-none border border-slate-700/50' : 'bg-indigo-600 text-white rounded-tr-none'}`}>
                        <button onClick={() => playCasualSpeech(turn.phrase.reduced, turn.phrase.id)} className={`absolute ${turn.speaker === 'A' ? '-right-3' : '-left-3'} -top-3 w-8 h-8 rounded-full flex items-center justify-center shadow-xl ${loadingAudioId === turn.phrase.id ? 'bg-fuchsia-500 text-white animate-pulse' : 'bg-slate-700 text-fuchsia-400 border border-slate-600'}`}>
                           {loadingAudioId === turn.phrase.id ? <div className="flex gap-0.5 scale-75"><div className="w-1 h-3 bg-white animate-bounce"></div><div className="w-1 h-3 bg-white animate-bounce" style={{ animationDelay: '100ms' }}></div></div> : <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217z" clipRule="evenodd" /></svg>}
                        </button>
                        <div className="flex flex-col gap-2"><p className="font-black text-[17px] leading-tight text-white">{turn.phrase.english}</p><p className={`text-[12px] italic font-bold ${turn.speaker === 'A' ? 'text-fuchsia-400' : 'text-indigo-100 opacity-90'}`}>"{turn.phrase.reduced}"</p><div className={`h-px w-full my-1 ${turn.speaker === 'A' ? 'bg-slate-700' : 'bg-white/20'}`}></div><span className="arabic text-[15px] font-black leading-snug">{turn.phrase.egyptian}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-6 pb-20">
            <div className="mb-4 bg-indigo-500/10 p-4 rounded-3xl border border-indigo-500/20 text-center"><p className="arabic text-sm text-indigo-400 font-bold italic animate-pulse">محرك الصوت المحلي يعمل بنطق كاجوال مبتلع - مجاناً تماماً وبدون أي قيود!</p></div>
            {quizzes.map((quiz, qIdx) => (
              <div key={quiz.id} className="bg-slate-900 rounded-[2.5rem] p-8 shadow-xl border border-slate-800 relative">
                <div className="flex items-center gap-4 mb-6"><span className="bg-vibrant-gradient text-white font-black w-10 h-10 flex items-center justify-center rounded-2xl shadow-lg">{qIdx + 1}</span><h3 className="text-lg font-black text-white tracking-tight">{quiz.phrase.english}</h3></div>
                <div className="space-y-3">
                  {quiz.options.map((option, oIdx) => {
                    const isSelected = quiz.userAnswer === oIdx;
                    const isCorrect = oIdx === quiz.correctIndex;
                    const hasAnswered = quiz.userAnswer !== undefined;
                    let btnClass = "w-full p-5 rounded-2xl text-right arabic font-black transition-all border-2 flex items-center justify-between ";
                    if (!hasAnswered) btnClass += "bg-slate-800/50 border-slate-700/50 hover:border-indigo-500 text-slate-200";
                    else if (isCorrect) btnClass += "bg-green-600 border-green-600 text-white scale-[1.03]";
                    else if (isSelected && !isCorrect) btnClass += "bg-rose-600 border-rose-600 text-white animate-shake";
                    else btnClass += "bg-slate-800/30 border-transparent text-slate-500 opacity-60";
                    return (<button key={oIdx} disabled={hasAnswered} onClick={() => handleAnswer(quiz.id, oIdx)} className={btnClass}><span className="flex-1 text-right">{option}</span></button>);
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[90%] max-w-[380px] z-[100]">
        <nav className="bg-slate-950/98 backdrop-blur-3xl border border-white/20 px-8 py-5 flex items-center justify-between rounded-[2.5rem] shadow-2xl">
          {[ { view: 'list', label: 'الرئيسية', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /> }, { view: 'dialogue', label: 'حوار', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /> }, { view: 'quiz', label: 'اختبارات', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5H7a2 2 0 002 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /> } ].map((item) => (
            <button key={item.view} onClick={() => { setActiveView(item.view as View); setShowStats(false); }} className={`flex flex-col items-center transition-all ${activeView === item.view ? 'text-indigo-400 scale-110' : 'text-slate-400'}`}><div className={`p-2.5 rounded-2xl mb-1 transition-colors ${activeView === item.view ? 'bg-indigo-500/20 shadow-lg' : ''}`}><svg className="w-6 h-6" fill={activeView === item.view ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">{item.icon}</svg></div><span className="text-[9px] font-black uppercase tracking-widest arabic">{item.label}</span></button>
          ))}
        </nav>
      </div>

      <style>{`
        @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }
        .animate-shake { animation: shake 0.15s ease-in-out 0s 2; }
        .animate-in { animation-duration: 0.6s; animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1); }
        .fade-in { animation-name: fadeIn; }
        .zoom-in-75 { animation-name: zoomIn; }
        .slide-in-from-bottom-12 { animation-name: slideInBottom; }
        .fill-mode-both { animation-fill-mode: both; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes zoomIn { from { transform: scale(0.75); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes slideInBottom { from { transform: translateY(3rem); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}</style>
    </div>
  );
}

export default App;
