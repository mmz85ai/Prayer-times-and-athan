import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Home,
  Compass,
  Settings as SettingsIcon,
  MessageCircle,
  MapPin,
  ChevronRight,
  Clock,
  Bell,
  BellOff,
  AlertCircle,
  Volume2,
  Square,
  Loader2
} from 'lucide-react';
import { PrayerService } from './services/prayerService';
import { AudioService } from './services/audioService';
import { getDailyInsight, askGuide } from './services/geminiService';
import { LocationData, UserSettings, PrayerTimes, CalculationMethod, Madhab } from './types';
import { DEFAULT_SETTINGS, PRAYER_NAMES, ADHAN_SOUNDS } from './constants';

// --- Error Boundary ---
interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center bg-slate-50">
          <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 max-w-sm w-full">
            <div className="bg-red-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="text-red-500" size={32} />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Something went wrong</h2>
            <p className="text-sm text-slate-500 mb-6">We encountered an unexpected error while loading the application.</p>
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- Sub-Components ---

const BottomNav = ({ active, onChange }: { active: string, onChange: (v: string) => void }) => (
  <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around items-center h-16 safe-bottom z-50">
    <button onClick={() => onChange('home')} className={`flex flex-col items-center justify-center space-y-1 w-16 ${active === 'home' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'}`}>
      <Home size={22} strokeWidth={active === 'home' ? 2.5 : 2} />
      <span className={`text-[10px] font-medium ${active === 'home' ? 'font-bold' : ''}`}>Home</span>
    </button>
    <button onClick={() => onChange('qibla')} className={`flex flex-col items-center justify-center space-y-1 w-16 ${active === 'qibla' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'}`}>
      <Compass size={22} strokeWidth={active === 'qibla' ? 2.5 : 2} />
      <span className={`text-[10px] font-medium ${active === 'qibla' ? 'font-bold' : ''}`}>Qibla</span>
    </button>
    <button onClick={() => onChange('guide')} className={`flex flex-col items-center justify-center space-y-1 w-16 ${active === 'guide' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'}`}>
      <MessageCircle size={22} strokeWidth={active === 'guide' ? 2.5 : 2} />
      <span className={`text-[10px] font-medium ${active === 'guide' ? 'font-bold' : ''}`}>Guide</span>
    </button>
    <button onClick={() => onChange('settings')} className={`flex flex-col items-center justify-center space-y-1 w-16 ${active === 'settings' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'}`}>
      <SettingsIcon size={22} strokeWidth={active === 'settings' ? 2.5 : 2} />
      <span className={`text-[10px] font-medium ${active === 'settings' ? 'font-bold' : ''}`}>Settings</span>
    </button>
  </nav>
);

const DailyInsightCard = ({ insight }: { insight: any }) => {
  if (!insight) return null;
  return (
    <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-5 rounded-3xl text-white shadow-lg shadow-emerald-200/50 mb-6 transition-all hover:scale-[1.01]">
      <div className="flex items-center space-x-2 mb-3">
        <div className="bg-white/20 p-1.5 rounded-full backdrop-blur-sm">
          <Clock size={14} className="text-white" />
        </div>
        <span className="text-xs font-bold tracking-wide uppercase opacity-90">Spiritual Insight</span>
      </div>
      <p className="text-lg font-serif italic mb-3 leading-relaxed">"{insight.verse}"</p>
      <p className="text-sm opacity-90 mb-4 font-medium">— {insight.translation}</p>
      <div className="pt-3 border-t border-white/20">
        <p className="text-xs font-medium opacity-80 leading-relaxed">{insight.reflection}</p>
      </div>
    </div>
  );
};

const PrayerRow = ({ id, label, time, icon, isActive, notificationEnabled, onToggleNotification }: any) => (
  <div className={`flex items-center justify-between p-4 rounded-2xl transition-all duration-200 ${isActive ? 'bg-emerald-50 border border-emerald-100 shadow-sm transform scale-[1.02]' : 'bg-white border border-slate-100 hover:border-emerald-100'}`}>
    <div className="flex items-center space-x-3">
      <span className="text-xl filter drop-shadow-sm">{icon}</span>
      <span className={`font-medium ${isActive ? 'text-emerald-900 font-bold' : 'text-slate-700'}`}>{label}</span>
    </div>
    <div className="flex items-center space-x-3">
      <span className={`text-lg font-bold font-mono ${isActive ? 'text-emerald-600' : 'text-slate-900'}`}>{time || '--:--'}</span>
      <button
        onClick={() => onToggleNotification(id)}
        className={`p-2 rounded-xl transition-colors ${notificationEnabled ? 'text-emerald-600 bg-emerald-100/50 hover:bg-emerald-100' : 'text-slate-300 bg-slate-50 hover:bg-slate-100'}`}
      >
        {notificationEnabled ? <Bell size={18} fill="currentColor" /> : <BellOff size={18} />}
      </button>
    </div>
  </div>
);

const HomeScreen = ({ location, times, settings, onToggleNotification }: any) => {
  const [insight, setInsight] = useState<any>(null);
  const nextPrayer = useMemo(() => times ? PrayerService.getNextPrayer(times) : null, [times]);

  useEffect(() => {
    let mounted = true;
    getDailyInsight().then(res => {
      if (mounted && res) setInsight(res);
    }).catch(e => console.log('Insight fetch failed', e));
    return () => { mounted = false; };
  }, []);

  return (
    <div className="p-6 pb-24 space-y-6 animate-in fade-in duration-500">
      <header className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Assalamu Alaikum</h1>
          <div className="flex items-center space-x-2 mt-1">
            <div className="flex items-center space-x-1.5 text-slate-500 bg-white/50 px-2 py-1 rounded-full border border-slate-100/50 backdrop-blur-sm">
              <MapPin size={14} className="text-emerald-500" />
              <span className="text-xs font-semibold uppercase tracking-wide">{location?.city || 'Locating...'}</span>
            </div>
            <div className="bg-white/50 px-2 py-1 rounded-full border border-slate-100/50 backdrop-blur-sm">
              <span className="text-xs font-mono font-bold text-slate-600">
                {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        </div>
        <div className="bg-white p-2.5 rounded-full shadow-sm border border-slate-100 text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer">
          <Bell size={20} />
        </div>
      </header>

      {nextPrayer && (
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl shadow-slate-200/40 text-center relative overflow-hidden group hover:shadow-2xl hover:shadow-slate-200/50 transition-all duration-300">
          <div className="absolute -top-6 -right-6 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
            <Clock size={140} />
          </div>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">Next Prayer</p>
          <div className="mb-2">
            <span className="text-3xl font-bold text-emerald-600 block mb-1">{nextPrayer.name}</span>
            <span className="text-5xl font-black text-slate-900 tracking-tighter">{nextPrayer.time}</span>
          </div>
          <div className="inline-flex items-center bg-emerald-50 text-emerald-700 px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wide mt-2 border border-emerald-100">
            {location?.city} Time
          </div>
        </div>
      )}

      <DailyInsightCard insight={insight} />

      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-lg font-bold text-slate-900">Prayer Schedule</h3>
          <span className="text-xs font-medium text-slate-400">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>
        {times ? PRAYER_NAMES.map((p) => (
          <PrayerRow
            key={p.id}
            id={p.id}
            label={p.label}
            time={times[p.id as keyof PrayerTimes]}
            icon={p.icon}
            isActive={nextPrayer?.name === p.label}
            notificationEnabled={settings.notifications[p.id]}
            onToggleNotification={onToggleNotification}
          />
        )) : (
          <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-100 border-dashed">
            <Loader2 className="animate-spin mx-auto mb-2 opacity-50" />
            <span className="text-sm">Calculating times...</span>
          </div>
        )}
      </section>
    </div>
  );
};

const QiblaScreen = ({ location }: any) => {
  const qiblaAngle = useMemo(() => location ? PrayerService.calculateQibla(location.latitude, location.longitude) : 0, [location]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] p-6 space-y-12 animate-in fade-in zoom-in duration-500">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">Qibla Finder</h1>
        <p className="text-slate-500 text-sm max-w-xs mx-auto">Rotate your phone until the arrow aligns with the top indicator.</p>
      </div>

      <div className="relative w-80 h-80">
        {/* Compass Bezel */}
        <div className="absolute inset-0 rounded-full border-[6px] border-slate-100 shadow-inner bg-white" />
        <div className="absolute inset-4 rounded-full border border-slate-100" />

        {/* Cardinal Points */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-400">N</div>
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-400">S</div>
        <div className="absolute right-6 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">E</div>
        <div className="absolute left-6 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">W</div>

        {/* Rotating Dial */}
        <div
          className="absolute inset-0 flex items-center justify-center transition-transform duration-700 ease-out will-change-transform"
          style={{ transform: `rotate(${qiblaAngle}deg)` }}
        >
          {/* Needle */}
          <div className="w-1.5 h-36 bg-gradient-to-t from-slate-200 to-emerald-500 rounded-full relative -top-10 shadow-lg">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-emerald-500 rotate-45 rounded-sm shadow-md" />
          </div>
          <div className="absolute top-12 text-4xl filter drop-shadow-md transform -rotate-180" style={{ transform: `rotate(${-qiblaAngle}deg)` }}>🕋</div>
        </div>

        {/* Center Point */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-3 h-3 bg-slate-800 rounded-full border-2 border-white shadow-sm z-10" />
        </div>
      </div>

      <div className="bg-slate-900 text-white px-6 py-3 rounded-full font-mono text-xl font-bold shadow-lg shadow-slate-200">
        {Math.round(qiblaAngle)}°
      </div>
    </div>
  );
};

const GuideScreen = () => {
  const [messages, setMessages] = useState<any[]>([
    { role: 'assistant', content: "Assalamu Alaikum! I am Nur Guide. I can help you with questions about prayer times, fasting, or general Islamic knowledge. How can I assist you today?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);
    try {
      const response = await askGuide(userMsg);
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I'm having trouble thinking right now. Please check your internet connection." }]);
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-slate-50">
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
            <div className={`max-w-[85%] p-4 rounded-2xl shadow-sm ${m.role === 'user'
              ? 'bg-emerald-600 text-white rounded-br-none'
              : 'bg-white border border-slate-100 text-slate-700 rounded-bl-none'
              }`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.content}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start animate-in fade-in">
            <div className="bg-white border border-slate-100 p-4 rounded-2xl rounded-bl-none shadow-sm flex items-center space-x-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="p-4 bg-white border-t border-slate-100">
        <div className="flex space-x-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100 transition-all">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question..."
            className="flex-1 bg-transparent px-4 py-2 text-sm focus:outline-none text-slate-800 placeholder-slate-400"
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            className="bg-emerald-600 text-white p-2.5 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:bg-emerald-700 transition-colors shadow-sm"
          >
            <ChevronRight size={18} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
};

const SettingsScreen = ({ settings, setSettings }: any) => (
  <div className="p-6 space-y-8 animate-in fade-in duration-500">
    <header>
      <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
      <p className="text-slate-500 text-sm">Customize your prayer calculation methods.</p>
    </header>

    <div className="space-y-4">
      <div className="space-y-3">
        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Calculation Method</label>
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden divide-y divide-slate-100 shadow-sm">
          {Object.values(CalculationMethod).map((m) => (
            <button
              key={m}
              onClick={() => setSettings({ ...settings, method: m })}
              className="w-full text-left p-4 text-sm hover:bg-slate-50 flex items-center justify-between transition-colors"
            >
              <span className={settings.method === m ? 'text-emerald-600 font-bold' : 'text-slate-700 font-medium'}>{m}</span>
              {settings.method === m && (
                <div className="w-5 h-5 bg-emerald-600 rounded-full flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full" />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Madhab (Asr Time)</label>
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden divide-y divide-slate-100 shadow-sm">
          {Object.values(Madhab).map((m) => (
            <button
              key={m}
              onClick={() => setSettings({ ...settings, madhab: m })}
              className="w-full text-left p-4 text-sm hover:bg-slate-50 flex items-center justify-between transition-colors"
            >
              <span className={settings.madhab === m ? 'text-emerald-600 font-bold' : 'text-slate-700 font-medium'}>{m}</span>
              {settings.madhab === m && (
                <div className="w-5 h-5 bg-emerald-600 rounded-full flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full" />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>


      <div className="space-y-3">
        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Adhan Sound</label>
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden divide-y divide-slate-100 shadow-sm">
          {ADHAN_SOUNDS.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setSettings({ ...settings, adhanSound: s.id });
                AudioService.preview(s.src);
              }}
              className="w-full text-left p-4 text-sm hover:bg-slate-50 flex items-center justify-between transition-colors"
            >
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-full ${settings.adhanSound === s.id ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                  <Volume2 size={16} />
                </div>
                <span className={settings.adhanSound === s.id ? 'text-emerald-600 font-bold' : 'text-slate-700 font-medium'}>{s.label}</span>
              </div>
              {settings.adhanSound === s.id && (
                <div className="w-5 h-5 bg-emerald-600 rounded-full flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full" />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>

    <div className="text-center text-xs text-slate-400 pt-8 pb-4">
      <p>Nur Prayer Times v1.0.0</p>
    </div>
  </div >
);

function AppContent() {
  const [view, setView] = useState('home');
  const [location, setLocation] = useState<LocationData | null>(null);
  const [settings, setSettings] = useState<UserSettings>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('userSettings');
      if (saved) {
        try {
          return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
        } catch (e) {
          console.error("Failed to parse settings", e);
        }
      }
    }
    return DEFAULT_SETTINGS;
  });
  const [times, setTimes] = useState<PrayerTimes | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [isAdhanPlaying, setIsAdhanPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Clock Update
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Settings Persistence
  useEffect(() => {
    localStorage.setItem('userSettings', JSON.stringify(settings));
  }, [settings]);

  // Audio State Listener
  useEffect(() => {
    return AudioService.subscribe(setIsAdhanPlaying);
  }, []);

  useEffect(() => {
    const fetchLocation = () => {
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, city: 'Local Area' });
            setInitializing(false);
          },
          (err) => {
            console.warn("Geolocation denied or error:", err);
            // Default to Makkah
            setLocation({ latitude: 21.4225, longitude: 39.8262, city: 'Makkah' });
            setInitializing(false);
          },
          { timeout: 8000, enableHighAccuracy: false }
        );
      } else {
        setLocation({ latitude: 21.4225, longitude: 39.8262, city: 'Makkah' });
        setInitializing(false);
      }
    };
    fetchLocation();
  }, []);

  useEffect(() => {
    if (location) {
      try {
        const t = PrayerService.getTimes(location.latitude, location.longitude, new Date(), settings);
        setTimes(t);
      } catch (e) {
        console.error("Prayer calculation error:", e);
      }
    }
  }, [location, settings.method, settings.madhab]);

  // Audio Notification Logic
  useEffect(() => {
    if (!times) return;

    const checkTime = () => {
      const now = new Date();
      const currentTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

      PRAYER_NAMES.forEach(p => {
        const prayerTime = times[p.id as keyof PrayerTimes];
        if (prayerTime === currentTime && settings.notifications[p.id]) {
          // Check if we haven't already played for this minute (rudimentary check)
          // Ideally we'd store "lastPlayed" timestamp
          const lastPlayed = localStorage.getItem('lastAdhanPlayed');
          const key = `${p.id}-${currentTime}`;

          if (lastPlayed !== key) {
            console.log(`Triggering Adhan for ${p.label}`);
            const sound = ADHAN_SOUNDS.find(s => s.id === settings.adhanSound) || ADHAN_SOUNDS[0];
            AudioService.play(sound.src);
            localStorage.setItem('lastAdhanPlayed', key);
          }
        }
      });
    };

    const interval = setInterval(checkTime, 1000);
    return () => clearInterval(interval);
  }, [times, settings.notifications, settings.adhanSound]);

  const toggleNotification = (id: string) => {
    setSettings(prev => ({
      ...prev,
      notifications: { ...prev.notifications, [id]: !prev.notifications[id] }
    }));
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 space-y-6">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <MapPin size={20} className="text-emerald-500" />
          </div>
        </div>
        <p className="text-slate-500 font-medium animate-pulse">Locating...</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 relative flex flex-col shadow-2xl overflow-hidden font-sans">
      <main className="flex-1 overflow-y-auto pb-20 scrollbar-hide">
        {view === 'home' && <HomeScreen location={location} times={times} settings={settings} onToggleNotification={toggleNotification} />}
        {view === 'qibla' && <QiblaScreen location={location} />}
        {view === 'guide' && <GuideScreen />}
        {view === 'settings' && <SettingsScreen settings={settings} setSettings={setSettings} />}
      </main>

      {/* Stop Adhan Button */}
      {isAdhanPlaying && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-5 fade-in duration-300">
          <button
            onClick={() => AudioService.stop()}
            className="flex items-center space-x-2 bg-red-500 text-white px-6 py-3 rounded-full shadow-lg shadow-red-200 hover:bg-red-600 transition-colors font-bold"
          >
            <Square size={18} fill="currentColor" />
            <span>Stop Adhan</span>
          </button>
        </div>
      )}

      <BottomNav active={view} onChange={setView} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}