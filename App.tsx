
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { INITIAL_ROADMAP, MOCK_COMMANDS } from './constants';
import { StepStatus, RoadmapStep, PhoneIntent } from './types';
import RoadmapCard from './components/RoadmapCard';
import Assistant from './components/Assistant';
import CodeBlock from './components/CodeBlock';
import { generateUIConcept, parseIntent } from './services/geminiService';

const App: React.FC = () => {
  // Persistence Logic
  const [roadmap, setRoadmap] = useState<RoadmapStep[]>(() => {
    const saved = localStorage.getItem('droidvoice_roadmap_v4');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return INITIAL_ROADMAP;
      }
    }
    return INITIAL_ROADMAP;
  });
  
  const [activeStepId, setActiveStepId] = useState<number>(2);
  const [simulatorInput, setSimulatorInput] = useState('');
  const [simResult, setSimResult] = useState<{ phrase: string, action: string, category?: string, log?: string[] } | null>(null);
  const [isGeneratingUI, setIsGeneratingUI] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isWakeWordEnabled, setIsWakeWordEnabled] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasDetectedWakeWord, setHasDetectedWakeWord] = useState(false);
  const [isLaunchingApp, setIsLaunchingApp] = useState(false);
  
  const [phoneState, setPhoneState] = useState({
    wifi: false,
    bluetooth: false,
    flashlight: false,
    volume: 5,
    brightness: 128,
    isCalling: false,
    activeApp: 'Pixel Dashboard',
    lastToast: '',
  });

  const wakeWordRecognitionRef = useRef<any>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  // Auto-save progress
  useEffect(() => {
    localStorage.setItem('droidvoice_roadmap_v4', JSON.stringify(roadmap));
  }, [roadmap]);

  // Auto-scroll logs
  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [simResult]);

  const activeStep = roadmap.find(s => s.id === activeStepId) || roadmap[0];
  const progressPercent = Math.round((roadmap.filter(s => s.status === StepStatus.COMPLETED).length / roadmap.length) * 100);

  const handleNextStep = useCallback(() => {
    const currentIndex = roadmap.findIndex(s => s.id === activeStepId);
    if (currentIndex < roadmap.length - 1) {
      const nextId = roadmap[currentIndex + 1].id;
      setActiveStepId(nextId);
      setRoadmap(prev => prev.map(s => s.id === nextId ? { ...s, status: StepStatus.IN_PROGRESS } : s));
    }
  }, [activeStepId, roadmap]);

  const updateStatus = (id: number, status: StepStatus) => {
    setRoadmap(prev => prev.map(s => s.id === id ? { ...s, status } : s));
    if (status === StepStatus.COMPLETED) {
      handleNextStep();
    }
  };

  const completeAllSteps = () => {
    setRoadmap(prev => prev.map(s => ({ ...s, status: StepStatus.COMPLETED })));
    setPhoneState(prev => ({ ...prev, lastToast: "System Build 100% Verified" }));
  };

  const handleSimulate = useCallback(async (input: string) => {
    if (!input.trim()) return;
    setIsProcessing(true);
    const newLogs: string[] = [...(simResult?.log || []).slice(-12)];
    newLogs.push(`[${new Date().toLocaleTimeString()}] >> RECV: "${input}"`);
    
    const intent = await parseIntent(input);
    
    if (intent && intent.confidence > 0.6) {
      newLogs.push(`I/NLU_Core: Detected Intent -> ${intent.target}`);
      
      switch(intent.target) {
        case 'WIFI':
          const wifiOn = intent.action.includes('ON');
          setPhoneState(prev => ({ ...prev, wifi: wifiOn, lastToast: `Wi-Fi ${wifiOn ? 'ON' : 'OFF'}` }));
          break;
        case 'BLUETOOTH':
          const btOn = intent.action.includes('ON');
          setPhoneState(prev => ({ ...prev, bluetooth: btOn, lastToast: `Bluetooth ${btOn ? 'ON' : 'OFF'}` }));
          break;
        case 'BRIGHTNESS':
          const bVal = Math.min(255, Math.max(0, parseInt(intent.value as string) || 128));
          setPhoneState(prev => ({ ...prev, brightness: bVal, lastToast: `Brightness: ${Math.round(bVal/2.55)}%` }));
          break;
        case 'VOLUME':
          const vVal = Math.min(15, Math.max(0, parseInt(intent.value as string) || 7));
          setPhoneState(prev => ({ ...prev, volume: vVal, lastToast: `Volume: ${vVal}/15` }));
          break;
        case 'FLASHLIGHT':
          setPhoneState(prev => ({ ...prev, flashlight: !prev.flashlight, lastToast: "Hardware: Torch Toggle" }));
          break;
        case 'CALL':
          setPhoneState(prev => ({ ...prev, isCalling: true, lastToast: `Dialing: ${intent.value || 'Contact'}` }));
          setTimeout(() => setPhoneState(prev => ({ ...prev, isCalling: false })), 4000);
          break;
        case 'APP_LAUNCH':
          const appName = (intent.value as string) || 'Pixel Launcher';
          setIsLaunchingApp(true);
          newLogs.push(`I/PackageManager: Resolving intent for ${appName}...`);
          newLogs.push(`D/Launcher: Found Activity {com.android.apps/${appName}}`);
          setPhoneState(prev => ({ ...prev, lastToast: `Activity: Starting ${appName}` }));
          
          setTimeout(() => {
            setIsLaunchingApp(false);
            setPhoneState(prev => ({ ...prev, activeApp: appName.toUpperCase() }));
          }, 1500);
          break;
      }

      setSimResult({ phrase: input, action: `${intent.target}: ${intent.action}`, category: intent.target, log: newLogs });
    } else {
      newLogs.push(`W/NLU_Core: Ambiguous input. Falling back to local dictionary.`);
      const localMatch = MOCK_COMMANDS.find(c => input.toLowerCase().includes(c.phrase.toLowerCase()));
      if (localMatch) {
         setSimResult({ phrase: input, action: localMatch.action, category: localMatch.category, log: [...newLogs, `D/LocalProxy: Pattern match success.`] });
      } else {
         setSimResult({ phrase: input, action: "UNKNOWN_INTENT", log: [...newLogs, `E/VoiceEngine: Resolution failed.`] });
      }
    }
    setIsProcessing(false);
  }, [simResult]);

  const startVoiceInput = useCallback(() => {
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SpeechRecognition) return alert("Speech API unsupported.");
    
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    
    recognition.onstart = () => {
      setIsListening(true);
      setPhoneState(prev => ({ ...prev, lastToast: "Microphone Active" }));
    };
    
    recognition.onend = () => {
      setIsListening(false);
      setHasDetectedWakeWord(false);
    };
    
    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      setSimulatorInput(transcript);
      handleSimulate(transcript);
    };
    
    recognition.start();
  }, [handleSimulate]);

  // Wake Word Engine
  useEffect(() => {
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SpeechRecognition) return;

    if (isWakeWordEnabled && !isListening) {
      wakeWordRecognitionRef.current = new SpeechRecognition();
      const wr = wakeWordRecognitionRef.current;
      wr.lang = 'en-US';
      wr.continuous = true;
      wr.interimResults = true;

      wr.onresult = (e: any) => {
        const lastIndex = e.results.length - 1;
        const transcript = e.results[lastIndex][0].transcript.toLowerCase();
        
        if (transcript.includes('droidvoice') || transcript.includes('android voice')) {
          wr.stop();
          setHasDetectedWakeWord(true);
          setPhoneState(prev => ({ ...prev, lastToast: "Awakened: DroidVoice" }));
          setTimeout(startVoiceInput, 600);
        }
      };

      wr.onerror = () => isWakeWordEnabled && wr.start();
      wr.onend = () => isWakeWordEnabled && !isListening && !hasDetectedWakeWord && wr.start();
      wr.start();
    } else if (wakeWordRecognitionRef.current) {
      wakeWordRecognitionRef.current.stop();
    }

    return () => wakeWordRecognitionRef.current?.stop();
  }, [isWakeWordEnabled, isListening, startVoiceInput, hasDetectedWakeWord]);

  return (
    <div className="flex h-screen bg-[#020617] overflow-hidden text-slate-200 font-sans">
      {/* Dynamic Background */}
      <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden">
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 blur-[150px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/10 blur-[150px] rounded-full animate-pulse delay-700" />
      </div>

      {/* Sidebar Architecture Controller */}
      <aside className="w-80 border-r border-white/5 bg-slate-950/40 backdrop-blur-3xl flex flex-col h-full relative z-30 shadow-2xl">
        <div className="p-8">
          <div className="flex items-center gap-4 mb-10 group">
            <div className={`w-12 h-12 bg-gradient-to-tr from-indigo-500 to-emerald-500 rounded-[18px] flex items-center justify-center shadow-2xl transition-all duration-700 ${isListening ? 'scale-110 rotate-12' : 'group-hover:rotate-6'}`}>
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </div>
            <div>
              <h1 className="font-black text-xl tracking-tight text-white leading-none">DroidVoice</h1>
              <p className="text-[9px] text-emerald-400 font-black uppercase tracking-[0.4em] mt-1.5">Architect v2</p>
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase tracking-widest">
                <span>Infrastructure</span>
                <span className="text-white">{progressPercent}%</span>
              </div>
              <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-1000 shadow-[0_0_15px_rgba(99,102,241,0.5)]" 
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <button 
              onClick={() => setIsWakeWordEnabled(!isWakeWordEnabled)}
              className={`w-full p-4 rounded-2xl border transition-all duration-500 ${isWakeWordEnabled ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 shadow-lg shadow-indigo-500/5' : 'bg-white/5 border-white/10 text-slate-500 hover:border-white/20'}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-black uppercase tracking-widest">Passive Wake</span>
                <div className={`w-2 h-2 rounded-full ${isWakeWordEnabled ? 'bg-indigo-400 animate-pulse' : 'bg-slate-800'}`} />
              </div>
              <p className="text-[11px] text-left leading-tight">Listening for <span className="text-white font-bold">"DroidVoice"</span></p>
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 pb-10 space-y-2 custom-scrollbar">
          {roadmap.map(step => (
            <RoadmapCard 
              key={step.id} 
              step={step} 
              isActive={activeStepId === step.id} 
              onSelect={setActiveStepId} 
            />
          ))}
        </nav>
      </aside>

      {/* Main Orchestration Space */}
      <main className="flex-1 flex flex-col overflow-hidden relative z-20">
        <header className="h-20 border-b border-white/5 bg-slate-950/20 backdrop-blur-2xl px-12 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-xs font-black text-white/40 tracking-[0.2em] uppercase">
              Milestone 0{activeStepId}: <span className="text-white tracking-normal uppercase">{activeStep.title}</span>
            </h2>
          </div>
          <div className="flex gap-4">
             <button 
              onClick={completeAllSteps}
              className="px-4 py-2 text-[10px] font-black text-slate-400 hover:text-white transition-all uppercase tracking-widest bg-white/5 rounded-lg border border-white/5 hover:border-white/10"
            >
              Master Build
            </button>
            <button 
              onClick={() => updateStatus(activeStep.id, StepStatus.COMPLETED)}
              className="px-7 py-2.5 bg-white text-black text-[10px] font-black uppercase tracking-[0.2em] rounded-xl hover:bg-slate-200 transition-all shadow-2xl active:scale-95"
            >
              Verify Step
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-12 custom-scrollbar">
          <div className="max-w-6xl mx-auto space-y-20">
            {/* Context Section */}
            <section className="grid lg:grid-cols-5 gap-16 items-start animate-in fade-in slide-in-from-bottom-6 duration-700">
              <div className="lg:col-span-3 space-y-8">
                <div className="inline-block px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-md text-[10px] font-black text-indigo-400 uppercase tracking-widest">
                  Engineering Track
                </div>
                <h1 className="text-6xl font-black text-white tracking-tighter leading-[1.1] drop-shadow-2xl">
                  {activeStep.title}
                </h1>
                <p className="text-xl text-slate-400 font-medium leading-relaxed max-w-2xl border-l-2 border-indigo-500/30 pl-8">
                  {activeStep.description}
                </p>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                  {activeStep.details.map((detail, idx) => (
                    <div key={idx} className="p-5 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 hover:border-white/10 transition-all cursor-default group">
                      <div className="flex items-center gap-4">
                        <span className="text-[10px] font-black text-slate-700 group-hover:text-indigo-400 transition-colors">0{idx+1}</span>
                        <p className="text-sm font-semibold text-slate-300 group-hover:text-white transition-colors">{detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-2">
                <div 
                  onClick={async () => {
                    setIsGeneratingUI(true);
                    const url = await generateUIConcept(activeStep.title);
                    if (url) setRoadmap(prev => prev.map(s => s.id === activeStepId ? { ...s, imageUrl: url } : s));
                    setIsGeneratingUI(false);
                  }}
                  className="group aspect-[4/3] bg-slate-900 rounded-[3rem] border border-white/5 overflow-hidden flex items-center justify-center cursor-pointer hover:border-indigo-500/30 transition-all shadow-2xl relative"
                >
                  {isGeneratingUI ? (
                    <div className="flex flex-col items-center gap-4 animate-pulse">
                      <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                      <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Generating Blueprint</span>
                    </div>
                  ) : activeStep.imageUrl ? (
                    <img src={activeStep.imageUrl} alt="Interface Design" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  ) : (
                    <div className="text-center space-y-4">
                      <div className="w-16 h-16 bg-white/5 rounded-[20px] mx-auto flex items-center justify-center text-slate-600 group-hover:bg-indigo-500/10 group-hover:text-indigo-400 transition-all">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <span className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-600">Render Native Mockup</span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Implementation Logic */}
            {activeStep.codeSnippet && (
              <section className="space-y-6 animate-in fade-in slide-in-from-bottom-10 duration-1000">
                <div className="flex items-center gap-4">
                   <div className="h-px flex-1 bg-white/5" />
                   <h3 className="text-[10px] font-black text-slate-600 uppercase tracking-[0.5em]">Source Code Analysis</h3>
                   <div className="h-px flex-1 bg-white/5" />
                </div>
                <CodeBlock code={activeStep.codeSnippet} />
              </section>
            )}

            {/* Sandbox Simulator */}
            <section className="pb-32 pt-10">
              <div className="bg-[#0b0f1a] rounded-[4rem] p-16 border border-white/5 shadow-[0_0_120px_rgba(0,0,0,0.6)] relative overflow-hidden ring-1 ring-white/5">
                <div className="relative z-10 flex flex-col xl:flex-row gap-20">
                  <div className="flex-1 space-y-12">
                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className={`w-3 h-3 rounded-full animate-pulse shadow-2xl ${isListening ? 'bg-red-500 shadow-red-500' : 'bg-indigo-500 shadow-indigo-500'}`} />
                        <h3 className="text-3xl font-black text-white tracking-tight uppercase">Hardware Sandbox</h3>
                      </div>
                      <p className="text-xl text-slate-400 font-medium leading-relaxed max-w-lg">
                        Input any hardware command or application name. The Gemini NLU layer will resolve the intent and simulate the system response.
                      </p>
                    </div>

                    <div className="space-y-10">
                      <div className="relative group max-w-2xl">
                        <input 
                          type="text" 
                          value={simulatorInput}
                          onChange={(e) => setSimulatorInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSimulate(simulatorInput)}
                          placeholder="Try: 'Open ChatGPT', 'Set Brightness 100'..."
                          className="w-full bg-black/40 border-2 border-white/5 rounded-[2.5rem] px-12 py-10 text-2xl font-black text-white focus:outline-none focus:border-indigo-600 transition-all pr-56 shadow-2xl placeholder:text-slate-800"
                        />
                        <div className="absolute right-4 top-4 bottom-4 flex gap-4">
                          <button 
                            onClick={startVoiceInput}
                            className={`px-8 rounded-3xl transition-all duration-500 flex items-center justify-center ${isListening ? 'bg-red-500 shadow-2xl scale-105' : 'bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white'}`}
                          >
                            <svg className={`w-8 h-8 ${isListening ? 'animate-pulse' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => handleSimulate(simulatorInput)}
                            disabled={isProcessing}
                            className="px-10 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-[11px] font-black uppercase tracking-widest rounded-3xl shadow-xl transition-all active:scale-95"
                          >
                            {isProcessing ? 'Resolving' : 'Execute'}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4">
                        {['Open Spotify', 'Dark Mode', 'Call Mom', 'Toggle Flashlight'].map(q => (
                          <button 
                            key={q} 
                            onClick={() => { setSimulatorInput(q); handleSimulate(q); }}
                            className="px-6 py-3 bg-white/5 border border-white/5 rounded-2xl text-[10px] font-black text-slate-500 hover:text-white hover:border-white/20 transition-all uppercase tracking-widest"
                          >
                            "{q}"
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* High Fidelity Phone Simulator */}
                  <div className="shrink-0 mx-auto xl:mx-0">
                    <div className={`w-[360px] h-[750px] bg-black rounded-[4rem] border-[14px] shadow-[0_80px_160px_rgba(0,0,0,0.8)] relative flex flex-col overflow-hidden ring-1 ring-white/10 transition-all duration-1000 ${isListening ? 'border-red-900/40 ring-red-500/20' : hasDetectedWakeWord ? 'border-indigo-500' : 'border-[#1e293b]'}`}>
                      {/* Advanced Camera Island */}
                      <div className="absolute top-0 w-full h-14 flex justify-center items-center z-40">
                        <div className="w-32 h-7 bg-[#1e293b]/80 backdrop-blur-md rounded-b-[2rem] flex justify-center items-center">
                          <div className="w-12 h-1.5 bg-black/60 rounded-full" />
                          <div className="w-2.5 h-2.5 ml-3 bg-[#111] rounded-full border border-white/5" />
                        </div>
                      </div>

                      <div className="flex-1 flex flex-col bg-[#050810] z-10 relative">
                        {/* Status Bar */}
                        <div className="h-14 px-10 flex items-center justify-between text-[11px] font-black text-white/40 pt-6 z-30">
                          <span>12:45</span>
                          <div className="flex gap-4 items-center">
                            {isWakeWordEnabled && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                            <div className="flex items-center gap-1.5">
                               <svg className={`w-3.5 h-3.5 transition-colors duration-500 ${phoneState.wifi ? 'text-indigo-400' : 'text-slate-800'}`} fill="currentColor" viewBox="0 0 24 24"><path d="M12 21l-12-18h24z"/></svg>
                               <div className="w-5 h-3 border border-white/10 rounded-sm bg-slate-900 flex items-center p-0.5"><div className="h-full w-[80%] bg-emerald-500 rounded-px" /></div>
                            </div>
                          </div>
                        </div>

                        {/* Screen Content Viewport */}
                        <div className="flex-1 flex flex-col p-8 space-y-6 overflow-hidden">
                          {/* Logcat Output */}
                          <div className="flex-1 bg-black/60 backdrop-blur-3xl rounded-[2.5rem] border border-white/5 p-6 font-mono overflow-hidden shadow-inner flex flex-col">
                            <div className="flex items-center justify-between mb-4 pb-4 border-b border-white/5">
                              <span className="text-[9px] font-black text-slate-700 uppercase tracking-widest">Logcat Engine</span>
                              <div className={`w-2 h-2 rounded-full ${isListening ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]'}`} />
                            </div>
                            <div className="flex-1 overflow-y-auto space-y-3 scrollbar-hide text-[9px] text-slate-500 leading-relaxed">
                              <div className="italic opacity-30">I/System: Environment Ready...</div>
                              {simResult?.log?.map((l, i) => (
                                <div key={i} className={`animate-in fade-in slide-in-from-left-2 duration-500 ${l.includes('RECV') ? 'text-white font-black' : l.includes('I/') ? 'text-indigo-400' : 'text-emerald-400'}`}>
                                  {l}
                                </div>
                              ))}
                              <div ref={logEndRef} />
                            </div>
                          </div>

                          {/* Dynamic Feedback Display */}
                          <div className="h-56 flex flex-col items-center justify-center gap-8 relative">
                            {phoneState.lastToast && (
                                <div key={phoneState.lastToast} className="absolute top-0 left-0 right-0 animate-in slide-in-from-top-4 fade-in duration-500 z-50">
                                    <div className="mx-auto max-w-[85%] bg-indigo-600/90 backdrop-blur-xl border border-indigo-400/30 rounded-full px-7 py-3 text-[10px] font-black text-center text-white shadow-2xl">
                                        {phoneState.lastToast}
                                    </div>
                                </div>
                            )}

                            {isLaunchingApp ? (
                                <div className="text-center animate-pulse">
                                    <div className="w-24 h-24 bg-white/5 rounded-[32px] flex items-center justify-center mx-auto mb-5 border border-white/10 shadow-2xl">
                                        <div className="w-10 h-10 border-[5px] border-indigo-500 border-t-transparent rounded-full animate-spin" />
                                    </div>
                                    <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.4em]">Resolving Intent</p>
                                </div>
                            ) : phoneState.isCalling ? (
                                <div className="text-center animate-in zoom-in-95 duration-300">
                                    <div className="w-32 h-32 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-3xl shadow-emerald-500/30 border-4 border-white/20">
                                        <svg className="w-16 h-16 text-white animate-pulse" fill="currentColor" viewBox="0 0 24 24"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>
                                    </div>
                                    <p className="text-white font-black uppercase text-[10px] tracking-[0.4em]">Active Channel</p>
                                </div>
                            ) : (
                                <div className="text-center space-y-8 w-full relative">
                                    {isListening && (
                                      <div className="absolute inset-0 flex items-center justify-center -translate-y-8 pointer-events-none">
                                        <div className="w-48 h-48 rounded-full border-[6px] border-red-500/10 animate-ping" />
                                        <div className="w-36 h-36 rounded-full border-[6px] border-red-500/20 animate-pulse" />
                                      </div>
                                    )}
                                    <div className="text-[10px] font-black text-slate-800 uppercase tracking-[0.5em]">Native Framework</div>
                                    <div className={`px-10 py-7 bg-white/5 border rounded-[2.5rem] text-white font-black text-3xl tracking-tighter transition-all duration-700 ${isListening ? 'border-red-500/40 text-red-500 scale-105 shadow-[0_0_40px_rgba(239,68,68,0.1)]' : 'border-white/5'}`}>
                                        {isListening ? "Listening..." : phoneState.activeApp}
                                    </div>
                                    <div className="space-y-3 px-6">
                                        <div className="flex justify-between text-[9px] font-black text-slate-700 uppercase tracking-widest">
                                            <span>Hardware Load</span>
                                            <span className="text-indigo-500">{Math.round((phoneState.brightness/255)*100)}%</span>
                                        </div>
                                        <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden shadow-inner">
                                            <div className="h-full bg-gradient-to-r from-indigo-500 via-emerald-500 to-indigo-500 transition-all duration-1000" style={{ width: `${(phoneState.brightness / 255) * 100}%` }} />
                                        </div>
                                    </div>
                                </div>
                            )}
                          </div>
                        </div>

                        {/* Navigation Home Bar */}
                        <div className="h-20 flex items-center justify-center pb-6">
                           <div className={`h-1.5 rounded-full transition-all duration-700 ${isListening ? 'w-48 bg-red-500 shadow-[0_0_25px_rgba(239,68,68,0.6)]' : 'w-28 bg-slate-900'}`} />
                        </div>
                        
                        {/* Flashlight Overlay Simulation */}
                        {phoneState.flashlight && <div className="absolute inset-0 bg-white/10 pointer-events-none z-50 animate-pulse" />}
                        
                        {/* Brightness Physical Overlay */}
                        <div className="absolute inset-0 bg-black pointer-events-none z-0 transition-opacity duration-1000" style={{ opacity: 1 - (phoneState.brightness / 255) }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Sidekick Architect Assistant */}
      <div className="w-96 shrink-0 relative z-40 bg-slate-950/20 backdrop-blur-3xl border-l border-white/5 shadow-[-20px_0_40px_rgba(0,0,0,0.5)]">
        <Assistant currentStep={activeStep.title} />
      </div>
    </div>
  );
};

export default App;
