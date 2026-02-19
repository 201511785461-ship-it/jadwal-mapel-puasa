
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Clock, 
  Calendar, 
  Users, 
  Search, 
  Moon, 
  UserCheck, 
  ChevronRight, 
  BrainCircuit, 
  MessageSquare, 
  Send,
  Loader2,
  Sparkles,
  Timer
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ViewMode, SearchResult, ScheduleItem } from './types';
import { TEACHERS, CLASS_LIST, SCHEDULE_DATA, DAY_CONFIGS } from './constants';

const App: React.FC = () => {
  const [selectedClass, setSelectedClass] = useState('7A');
  const [activeDay, setActiveDay] = useState('senin');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.KELAS);
  const [aiMessage, setAiMessage] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Utility to clean teacher labels
  const getCleanTeacher = (code: string) => {
    if (!code) return "---";
    const cleanCode = code.endsWith('c') || code.endsWith('d') ? code.slice(0, -1) : code;
    let label = TEACHERS[cleanCode] || TEACHERS[code] || "Guru Pengampu";
    if (code.endsWith('c')) label = label.split(' (')[0] + " (Kokurikuler)";
    return label;
  };

  // Check if a time slot is current
  const isCurrentTime = (start: string, end: string) => {
    const now = currentTime.getHours() * 60 + currentTime.getMinutes();
    const [sH, sM] = start.split(':').map(Number);
    const [eH, eM] = end.split(':').map(Number);
    return now >= (sH * 60 + sM) && now < (eH * 60 + eM);
  };

  // Get current period for a specific class
  const getCurrentStatus = (className: string) => {
    const config = DAY_CONFIGS[activeDay];
    const currentSlot = config.items.find(item => isCurrentTime(item.t, item.e));
    if (!currentSlot) return null;
    
    if (currentSlot.b) return { label: currentSlot.l, isBreak: true };
    
    const code = currentSlot.j ? (SCHEDULE_DATA[activeDay][className]?.[currentSlot.j - 1] || "---") : "---";
    return { 
      label: getCleanTeacher(code).split(' (')[1]?.replace(')', '') || 'Mapel',
      teacher: getCleanTeacher(code).split(' (')[0],
      isBreak: false,
      code
    };
  };

  // Teacher search logic
  const teacherResults = useMemo(() => {
    if (viewMode !== ViewMode.GURU || searchQuery.length < 2) return [];
    
    const results: SearchResult[] = [];
    Object.entries(SCHEDULE_DATA[activeDay]).forEach(([className, schedule]) => {
      schedule.forEach((code, index) => {
        const teacherName = getCleanTeacher(code);
        if (teacherName.toLowerCase().includes(searchQuery.toLowerCase()) || code.includes(searchQuery)) {
          results.push({
            class: className,
            jam: index + 1,
            code,
            name: teacherName,
            time: DAY_CONFIGS[activeDay].items.find(item => item.j === index + 1)?.t || ""
          });
        }
      });
    });
    return results.sort((a, b) => a.class.localeCompare(b.class));
  }, [searchQuery, activeDay, viewMode]);

  // AI Logic
  const handleAiAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiMessage.trim()) return;

    setIsAiLoading(true);
    setAiResponse(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const prompt = `
        Sistem: Kamu adalah asisten jadwal SMPN 1 Manonjaya (JadwalKu). 
        Data hari ini: ${activeDay.toUpperCase()}.
        List Guru: ${JSON.stringify(TEACHERS)}.
        Jadwal Kelas: ${JSON.stringify(SCHEDULE_DATA[activeDay])}.
        Konfigurasi Waktu: ${JSON.stringify(DAY_CONFIGS[activeDay])}.
        
        Tugas: Jawab pertanyaan pengguna tentang jadwal dengan ramah dan akurat. Gunakan data di atas.
        Pengguna bertanya: "${aiMessage}"
      `;

      const result = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      setAiResponse(result.text || "Maaf, saya tidak bisa menemukan informasi tersebut.");
    } catch (error) {
      console.error(error);
      setAiResponse("Terjadi kesalahan saat menghubungi asisten AI.");
    } finally {
      setIsAiLoading(false);
      setAiMessage('');
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-slate-900 pb-28 font-['Plus_Jakarta_Sans']">
      {/* Dynamic Background Ornament */}
      <div className="fixed top-0 left-0 w-full h-96 bg-gradient-to-br from-indigo-900 via-blue-900 to-emerald-900 -z-10 rounded-b-[60px] opacity-100 shadow-2xl"></div>
      
      {/* Header Premium */}
      <div className="px-6 pt-10 pb-12 text-white">
        <div className="max-w-2xl mx-auto flex justify-between items-start">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md">
                <Timer className="text-emerald-400" size={24} />
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight leading-none drop-shadow-md">
                JadwalKu
              </h1>
            </div>
            <p className="text-sm font-semibold text-blue-200/90 flex items-center gap-2 tracking-wide">
              <Moon size={14} className="text-amber-400 fill-amber-400 animate-pulse" /> 
              SMPN 1 MANONJAYA • RAMADHAN 1447H
            </p>
          </div>
          <div className="text-right">
            <div className="bg-white/10 backdrop-blur-xl px-4 py-2 rounded-2xl border border-white/20 shadow-xl">
              <p className="text-2xl font-mono font-black text-white">
                {currentTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
            </div>
            <p className="text-[11px] font-bold text-blue-200 mt-2 tracking-widest uppercase">
              {currentTime.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 -mt-10 space-y-6">
        
        {/* View Mode Switcher */}
        <div className="bg-white/80 backdrop-blur-2xl p-1.5 rounded-[32px] shadow-2xl flex gap-1 border border-white/50 sticky top-4 z-40">
          <button 
            onClick={() => setViewMode(ViewMode.KELAS)}
            className={`flex-1 py-3.5 px-4 rounded-[26px] text-[11px] font-extrabold transition-all duration-300 flex items-center justify-center gap-2 tracking-wider ${viewMode === ViewMode.KELAS ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-200' : 'text-slate-400 hover:bg-slate-50'}`}
          >
            <Users size={18} /> SISWA
          </button>
          <button 
            onClick={() => setViewMode(ViewMode.GURU)}
            className={`flex-1 py-3.5 px-4 rounded-[26px] text-[11px] font-extrabold transition-all duration-300 flex items-center justify-center gap-2 tracking-wider ${viewMode === ViewMode.GURU ? 'bg-emerald-600 text-white shadow-xl shadow-emerald-200' : 'text-slate-400 hover:bg-slate-50'}`}
          >
            <UserCheck size={18} /> GURU
          </button>
          <button 
            onClick={() => setViewMode(ViewMode.AI)}
            className={`flex-1 py-3.5 px-4 rounded-[26px] text-[11px] font-extrabold transition-all duration-300 flex items-center justify-center gap-2 tracking-wider ${viewMode === ViewMode.AI ? 'bg-amber-500 text-white shadow-xl shadow-amber-200' : 'text-slate-400 hover:bg-slate-50'}`}
          >
            <BrainCircuit size={18} /> AI ASISTEN
          </button>
        </div>

        {/* Dynamic Filters */}
        {viewMode !== ViewMode.AI && (
          <div className="bg-white p-6 rounded-[36px] shadow-xl border border-slate-100 flex flex-col sm:flex-row gap-4 items-end animate-in fade-in slide-in-from-bottom-4">
            <div className="flex-1 w-full">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-2 px-1">Pilih Hari</label>
              <div className="relative group">
                <select 
                  value={activeDay} 
                  onChange={(e) => setActiveDay(e.target.value)}
                  className="w-full font-bold bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-slate-800 appearance-none outline-none focus:border-indigo-500 transition-colors group-hover:border-slate-200"
                >
                  {Object.keys(DAY_CONFIGS).map(d => <option key={d} value={d}>{d.toUpperCase()}</option>)}
                </select>
                <ChevronRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-slate-400 pointer-events-none" />
              </div>
            </div>
            
            {viewMode === ViewMode.KELAS ? (
              <div className="flex-1 w-full">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-2 px-1">Pilih Kelas</label>
                <div className="relative group">
                  <select 
                    value={selectedClass} 
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="w-full font-bold bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-slate-800 appearance-none outline-none focus:border-indigo-500 transition-colors group-hover:border-slate-200"
                  >
                    {CLASS_LIST.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <ChevronRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-slate-400 pointer-events-none" />
                </div>
              </div>
            ) : (
              <div className="flex-[1.5] w-full">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-2 px-1">Cari Guru / Kode</label>
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="Misal: Dadi / 07"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full font-bold bg-slate-50 border-2 border-slate-100 rounded-2xl pl-12 pr-4 py-3 text-slate-800 outline-none focus:border-emerald-500 transition-colors"
                  />
                  <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Content List */}
        <div className="space-y-4 min-h-[400px]">
          {viewMode === ViewMode.KELAS ? (
            DAY_CONFIGS[activeDay].items.map((item, idx) => {
              const code = item.j ? (SCHEDULE_DATA[activeDay][selectedClass]?.[item.j - 1] || "---") : null;
              const teacherInfo = item.j ? getCleanTeacher(code!) : null;
              const active = isCurrentTime(item.t, item.e);
              
              return (
                <div 
                  key={idx} 
                  className={`group relative p-6 rounded-[32px] border transition-all duration-500 overflow-hidden ${
                    active ? 'bg-white border-indigo-400 ring-8 ring-indigo-50 scale-[1.03] shadow-2xl' : 
                    item.b ? 'bg-amber-50/50 border-amber-100' : 'bg-white border-slate-100 shadow-sm hover:shadow-md hover:translate-y-[-2px]'
                  }`}
                >
                  {active && (
                    <div className="absolute top-0 right-0 bg-indigo-600 text-white text-[10px] font-black px-6 py-1.5 rounded-bl-2xl shadow-lg flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></div>
                      SEDANG BERLANGSUNG
                    </div>
                  )}
                  
                  <div className="flex justify-between items-center">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Clock size={14} className={active ? 'text-indigo-500' : 'text-slate-300'} />
                        <span className={`text-xs font-mono font-black tracking-tight ${active ? 'text-indigo-600' : 'text-slate-400'}`}>
                          {item.t} — {item.e}
                        </span>
                      </div>
                      <h3 className={`font-extrabold text-xl uppercase tracking-tight ${active ? 'text-slate-900' : item.b ? 'text-amber-800' : 'text-slate-700'}`}>
                        {item.b ? item.l : (teacherInfo?.split(' (')[1]?.replace(')', '') || 'Mapel')}
                      </h3>
                      {!item.b && (
                        <div className="flex items-center gap-2">
                          <div className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-indigo-400' : 'bg-slate-200'}`}></div>
                          <p className={`text-sm font-bold tracking-wide ${active ? 'text-indigo-700' : 'text-slate-400'}`}>
                            {teacherInfo?.split(' (')[0]}
                          </p>
                        </div>
                      )}
                    </div>

                    {!item.b && (
                      <div className={`w-16 h-16 rounded-[22px] flex items-center justify-center font-black text-lg transition-all duration-500 ${active ? 'bg-indigo-600 text-white shadow-2xl shadow-indigo-300 rotate-3' : 'bg-slate-50 text-slate-300 group-hover:bg-slate-100'}`}>
                        {code}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : viewMode === ViewMode.GURU ? (
            searchQuery.length < 2 ? (
              <div className="py-24 text-center space-y-6">
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto text-slate-200 shadow-inner">
                  <Search size={48} />
                </div>
                <div className="space-y-1">
                  <p className="text-slate-500 font-extrabold text-sm uppercase tracking-[0.2em]">Siapa yang kamu cari?</p>
                  <p className="text-slate-400 text-xs font-medium">Ketik nama guru atau kode untuk melihat jadwal mereka hari ini.</p>
                </div>
              </div>
            ) : teacherResults.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-1">
                {teacherResults.map((res, idx) => (
                  <div key={idx} className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex justify-between items-center group active:scale-95 transition-all hover:border-emerald-200 hover:shadow-md">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                         <span className="text-[10px] font-black bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full uppercase tracking-widest">KELAS {res.class}</span>
                         <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Jam Ke-{res.jam}</span>
                      </div>
                      <h3 className="font-extrabold text-slate-800 text-lg">{res.name}</h3>
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Clock size={14} />
                        <span className="text-xs font-bold font-mono">{res.time} WIB</span>
                      </div>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-300 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300">
                      <ChevronRight size={24} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-24 text-center">
                <p className="text-slate-400 font-extrabold text-sm uppercase tracking-[0.2em]">Guru atau Kode tidak ditemukan</p>
              </div>
            )
          ) : (
            /* AI Assistant View */
            <div className="flex flex-col h-full space-y-4 animate-in fade-in zoom-in-95 duration-500">
              <div className="bg-amber-500/10 border border-amber-200 p-6 rounded-[36px] flex items-start gap-4 shadow-sm">
                <div className="bg-amber-500 p-3 rounded-2xl text-white shadow-lg shadow-amber-200">
                  <Sparkles size={24} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-amber-900">Halo! Saya JadwalKu AI.</h4>
                  <p className="text-xs font-medium text-amber-700 leading-relaxed">
                    Tanyakan apa saja tentang jadwal Manonjaya hari ini. <br/>
                    Contoh: "Guru 48 mengajar kelas apa saja hari ini?" atau "Jadwal 8A jam ke-3 siapa?"
                  </p>
                </div>
              </div>

              {aiResponse && (
                <div className="bg-white p-6 rounded-[36px] border border-slate-100 shadow-xl space-y-4 animate-in slide-in-from-top-4 duration-300">
                  <div className="flex items-center gap-2 mb-2">
                    <BrainCircuit size={18} className="text-amber-500" />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Analisis AI</span>
                  </div>
                  <div className="prose prose-sm text-slate-700 font-medium leading-relaxed">
                    {aiResponse}
                  </div>
                </div>
              )}

              <form onSubmit={handleAiAsk} className="relative mt-auto">
                <input 
                  type="text" 
                  value={aiMessage}
                  onChange={(e) => setAiMessage(e.target.value)}
                  placeholder="Tanya asisten AI..."
                  className="w-full bg-white border-2 border-slate-100 rounded-[28px] pl-6 pr-16 py-5 text-sm font-bold shadow-2xl focus:border-amber-500 outline-none transition-all"
                  disabled={isAiLoading}
                />
                <button 
                  type="submit"
                  disabled={isAiLoading || !aiMessage.trim()}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 bg-amber-500 text-white rounded-2xl flex items-center justify-center shadow-lg hover:bg-amber-600 disabled:opacity-50 disabled:bg-slate-300 transition-all"
                >
                  {isAiLoading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Modern Fixed Navigation */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-md z-50">
        <div className="bg-slate-900/95 backdrop-blur-2xl border border-white/10 p-4 rounded-[32px] shadow-2xl flex justify-between items-center text-white">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 to-emerald-500 flex items-center justify-center text-white font-black text-sm shadow-lg">
              M1
             </div>
             <div>
               <p className="text-xs font-black leading-none tracking-tight">SMPN 1 Manonjaya</p>
               <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Sistem Jadwal Digital</p>
             </div>
          </div>
          <button 
            onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
            className="bg-white/10 hover:bg-white/20 text-white text-[10px] font-black px-5 py-2.5 rounded-2xl transition-all border border-white/5 active:scale-95"
          >
            KEMBALI KE ATAS
          </button>
        </div>
      </div>
      
      <div ref={chatEndRef} />
    </div>
  );
};

export default App;
