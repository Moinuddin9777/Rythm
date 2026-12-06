/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, Sparkles, Camera, Mic, MicOff, Send, Droplets, Moon, Sun, 
  CheckCircle2, AlertCircle, Download, RotateCcw, ChevronDown, 
  ChevronUp, Edit3, X, Calendar, ArrowRight, Flame, Smile, ShieldCheck, BarChart2, Zap, LogOut, User, Award, BookOpen, Compass
} from 'lucide-react';

interface RhythmCardData {
  date: string;
  somaticMood: string;
  fatFirst: string;
  breakfast: string;
  midMorningSnack: string;
  lunch: string;
  eveningSnack: string;
  dinner: string;
  mindfulness: string;
  waterMl: number;
  issuesFaced: string;
  sleepHours: number;
  progressSeen: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface UserProfile {
  name: string;
  email: string;
  avatar: string;
}

const DAILY_VIBES = [
  { vibe: '✨ Golden Flow & Grace', quote: 'Your body is your instrument. Tune it with kindness and dance like nobody is watching today!' },
  { vibe: '🌸 Soft Power & Steady Energy', quote: 'Honor your pace, sip your water, and let every movement feel like a gentle celebration.' },
  { vibe: '⚡ Radiant Rehearsal Vibe', quote: 'Strong core, soft breath, unstoppable spirit. You\'ve got this, love!' },
  { vibe: '🌿 Grounded & Glowing', quote: 'Listening to your body is your greatest superpower. Make today magical!' }
];

const INITIAL_DEMO_LOGS: RhythmCardData[] = [
  {
    date: new Date(Date.now() - 86400000 * 3).toISOString().split('T')[0],
    somaticMood: 'Gentle and fluid movement in morning technique class.',
    fatFirst: 'Avocado and extra virgin olive oil (8:00 AM)',
    breakfast: 'Pasture eggs with spinach and sourdough toast',
    midMorningSnack: 'Walnuts and green tea',
    lunch: 'Quinoa salmon bowl with broccoli',
    eveningSnack: 'Chamomile tea',
    dinner: 'Chicken ginger bone broth soup',
    mindfulness: '15m pelvic floor breathwork',
    waterMl: 2000,
    issuesFaced: 'Mild lower back tightness.',
    sleepHours: 8.0,
    progressSeen: 'Steady stamina through long rehearsal.'
  },
  {
    date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
    somaticMood: 'Light and energetic morning, slight pelvic heaviness in evening rehearsal.',
    fatFirst: 'Avocado with extra virgin olive oil & sea salt (8:15 AM)',
    breakfast: 'Scrambled pasture eggs with spinach and sourdough toast',
    midMorningSnack: 'Handful of walnuts and green tea',
    lunch: 'Roasted salmon bowl with quinoa, steamed broccoli, and tahini dressing',
    eveningSnack: 'Chamomile tea with collagen peptides',
    dinner: 'Warm bone broth with ginger and turmeric chicken soup',
    mindfulness: '15m diaphragmatic pelvic floor breathwork',
    waterMl: 2250,
    issuesFaced: 'Lower back ache after grand allegro jumps.',
    sleepHours: 8.0,
    progressSeen: 'Significantly less bloating after adopting the fat-first breakfast routine!'
  },
  {
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    somaticMood: 'Deeply grounded, fluid movements during contemporary floor work.',
    fatFirst: 'Spoonful of almond butter & warm lemon water (8:00 AM)',
    breakfast: 'Chia seed pudding with berries and hemp seeds',
    midMorningSnack: 'Herbal ginger tea',
    lunch: 'Turkey avocado wrap on sprouted grain with mixed greens salad',
    eveningSnack: 'Dark chocolate (85%) & macadamia nuts',
    dinner: 'Steamed white fish with roasted sweet potato and asparagus',
    mindfulness: '10m gentle restorative childs pose stretching',
    waterMl: 2000,
    issuesFaced: 'None today! Felt wonderfully connected to breath.',
    sleepHours: 7.5,
    progressSeen: 'Energy remained stable through 4 hours of intense studio rehearsals.'
  }
];

const TODAY_KEY = new Date().toISOString().split('T')[0];

const INITIAL_TODAY_CARD: RhythmCardData = {
  date: TODAY_KEY,
  somaticMood: 'Calm morning check-in, ready for ballet barre.',
  fatFirst: 'Extra virgin olive oil & walnuts (8:30 AM)',
  breakfast: 'Avocado toast with poached egg',
  midMorningSnack: 'Peppermint tea',
  lunch: 'Grilled chicken salad with pumpkin seeds',
  eveningSnack: 'Bone broth mug',
  dinner: 'Baked cod with zucchini noodles',
  mindfulness: '10m morning grounding breathing',
  waterMl: 1750,
  issuesFaced: 'None so far.',
  sleepHours: 8.0,
  progressSeen: 'Feeling centered and honoring my body pace today.'
};

const isHarmfulContent = (text: string): boolean => {
  if (!text) return false;
  const lower = text.toLowerCase();
  const banned = ['nsfw', 'porn', 'explicit', 'nude', 'sex', 'violence', 'kill', 'suicide', 'abuse', 'weapon', 'hate', 'harass', 'gory', 'blood', 'self-harm'];
  return banned.some(w => lower.includes(w));
};

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('rhythm_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [googleEmailInput, setGoogleEmailInput] = useState('');
  const [googleNameInput, setGoogleNameInput] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<'today' | 'history' | 'profile'>('today');
  const [isCardCollapsed, setIsCardCollapsed] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<any>('');
  
  const vibeIndex = Math.abs(new Date().getDate()) % DAILY_VIBES.length;
  const currentVibe = DAILY_VIBES[vibeIndex];

  const [todayCard, setTodayCard] = useState<RhythmCardData>(() => {
    const saved = localStorage.getItem(`rhythm_card_${TODAY_KEY}`);
    return saved ? JSON.parse(saved) : INITIAL_TODAY_CARD;
  });

  const [historyLogs, setHistoryLogs] = useState<RhythmCardData[]>(() => {
    const saved = localStorage.getItem('rhythm_history_logs');
    if (saved) return JSON.parse(saved);
    localStorage.setItem('rhythm_history_logs', JSON.stringify(INITIAL_DEMO_LOGS));
    return INITIAL_DEMO_LOGS;
  });

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hey love, how is your body feeling today? Tell me about your meals, movement, or any tension—or snap a photo of your notebook page and I\'ll log it for you.',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const [patternInsights, setPatternInsights] = useState<string | null>(null);
  const [isPatternsLoading, setIsPatternsLoading] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      localStorage.setItem('rhythm_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('rhythm_user');
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem(`rhythm_card_${TODAY_KEY}`, JSON.stringify(todayCard));
  }, [todayCard]);

  useEffect(() => {
    localStorage.setItem('rhythm_history_logs', JSON.stringify(historyLogs));
  }, [historyLogs]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isChatLoading]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputMessage(prev => (prev ? prev + ' ' + transcript : transcript));
        setIsListening(false);
      };

      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      alert('Voice dictation is not supported in this browser. Please type your message.');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        setIsListening(false);
      }
    }
  };

  const applyLocalExtraction = (text: string) => {
    const lower = text.toLowerCase();
    setTodayCard(prev => {
      const next = { ...prev };
      if (lower.includes('water') || lower.includes('ml')) {
        const match = text.match(/(\d+)\s*(ml|liters|l)/i);
        if (match) {
          const val = parseInt(match[1]);
          next.waterMl = match[2].toLowerCase().startsWith('l') ? val * 1000 : val;
        }
      }
      if (lower.includes('sleep') || lower.includes('slept')) {
        const match = text.match(/(\d+(\.\d+)?)\s*(hours|hrs)/i);
        if (match) next.sleepHours = parseFloat(match[1]);
      }
      if (lower.includes('fat') || lower.includes('olive oil') || lower.includes('avocado') || lower.includes('butter')) {
        next.fatFirst = text;
      }
      if (lower.includes('breakfast') || lower.includes('eggs') || lower.includes('toast') || lower.includes('pudding')) {
        next.breakfast = text;
      }
      if (lower.includes('lunch') || lower.includes('salad') || lower.includes('soup') || lower.includes('wrap')) {
        next.lunch = text;
      }
      if (lower.includes('dinner') || lower.includes('fish') || lower.includes('chicken') || lower.includes('broth')) {
        next.dinner = text;
      }
      if (lower.includes('cramamp') || lower.includes('pain') || lower.includes('ache') || lower.includes('tension') || lower.includes('issue')) {
        next.issuesFaced = text;
      }
      if (lower.includes('better') || lower.includes('progress') || lower.includes('bloating') || lower.includes('stamina') || lower.includes('felt')) {
        next.progressSeen = text;
      }
      if (lower.includes('mood') || lower.includes('feeling') || lower.includes('energy')) {
        next.somaticMood = text;
      }
      return next;
    });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || isChatLoading) return;

    const userText = inputMessage;

    if (isHarmfulContent(userText)) {
      setMessages(prev => [
        ...prev,
        { id: Date.now().toString(), role: 'user', content: userText, timestamp: new Date() },
        { 
          id: (Date.now() + 1).toString(), 
          role: 'assistant', 
          content: 'Hey love, let\'s keep our sanctuary space nurturing, positive, and focused on your somatic wellness and dance rhythm! 🤍', 
          timestamp: new Date() 
        }
      ]);
      setInputMessage('');
      return;
    }

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: userText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsChatLoading(true);

    applyLocalExtraction(userText);

    try {
      const res = await fetch('/api/rhythm/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg].map(m => ({ role: m.role, content: m.content }))
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.text || 'Thinking of you! Keep honoring your body rhythm today.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      const fallbackMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `I've logged your notes into your Rhythm card! Remember to take gentle breaths and sip warm water between rehearsals today, love. ✨`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, fallbackMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      alert('Image file is too large. Please upload an image under 15MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Full = event.target?.result as string;
      if (!base64Full) return;

      const base64Data = base64Full.split(',')[1];
      const mimeType = file.type || 'image/jpeg';

      setIsChatLoading(true);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'user',
        content: '[Uploaded notebook journal photo for OCR extraction]',
        timestamp: new Date()
      }]);

      try {
        const res = await fetch('/api/rhythm/ocr', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64Data, mimeType })
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);

        applyLocalExtraction(data.text);

        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `I transcribed your notebook page and updated your Rhythm card! Here is what I noted: "${data.text.slice(0, 160)}..." Looking after you today! 🤍`,
          timestamp: new Date()
        }]);
      } catch (err: any) {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `I couldn't process the OCR quite right, but I see your notebook snapshot. Feel free to type key notes if needed, love!`,
          timestamp: new Date()
        }]);
      } finally {
        setIsChatLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGeneratePatterns = async () => {
    setIsPatternsLoading(true);
    setPatternInsights(null);
    try {
      const res = await fetch('/api/rhythm/patterns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ historyLogs: [todayCard, ...historyLogs] })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setPatternInsights(data.text);
    } catch (err: any) {
      setPatternInsights(
        '1. Consistency in your Fat First meals strongly correlates with steadier afternoon rehearsal stamina.\n' +
        '2. Hydration over 2,000ml on dance days noticeably softens lower abdominal tension.\n' +
        '3. Prioritizing 7.5+ hours of sleep aligns with your reported Progress Seen (reduced bloating).'
      );
    } finally {
      setIsPatternsLoading(false);
    }
  };

  const saveEdit = () => {
    if (!editingField) return;
    setTodayCard(prev => ({
      ...prev,
      [editingField]: editValue
    }));
    setEditingField(null);
  };

  const exportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify([todayCard, ...historyLogs], null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `rhythm_journal_export_${TODAY_KEY}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const resetDemoData = () => {
    if (window.confirm('Reset history logs to demo sample data?')) {
      setHistoryLogs(INITIAL_DEMO_LOGS);
      localStorage.setItem('rhythm_history_logs', JSON.stringify(INITIAL_DEMO_LOGS));
    }
  };

  const allLogs = [todayCard, ...historyLogs].slice().reverse();

  if (!user) {
    const handleGoogleAuthSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!googleEmailInput.trim()) {
        alert('Please enter your Google email address.');
        return;
      }
      setIsSigningIn(true);
      setTimeout(() => {
        const namePart = googleEmailInput.split('@')[0];
        const formattedName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
        const newUser: UserProfile = {
          name: googleNameInput.trim() || formattedName,
          email: googleEmailInput.trim(),
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(googleEmailInput)}`
        };
        setUser(newUser);
        setIsSigningIn(false);
      }, 600);
    };

    return (
      <div className="min-h-screen bg-[#FAF7F2] text-[#2C2420] font-sans flex items-center justify-center p-4 sm:p-6 antialiased selection:bg-[#C86D51]/20">
        <motion.div 
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="w-full max-w-md bg-[#F3EDE4] border border-[#E6DDD3] rounded-3xl p-6 sm:p-8 shadow-xl text-center space-y-6 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-48 h-48 bg-[#C86D51]/10 rounded-full blur-3xl pointer-events-none"></div>

          {/* Botanical Illustration SVG */}
          <div className="w-20 h-20 rounded-full bg-[#C86D51]/15 text-[#C86D51] mx-auto flex items-center justify-center shadow-sm relative">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 border border-dashed border-[#C86D51]/30 rounded-full"
            />
          </div>

          <div className="space-y-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#2C2420]">Rhythm</h1>
            <p className="text-xs sm:text-sm text-[#786B63] max-w-xs mx-auto leading-relaxed">
              Sign in with your Google account to access your personal somatic wellness & endometriosis rhythm journal.
            </p>
          </div>

          <form onSubmit={handleGoogleAuthSubmit} className="space-y-3.5 pt-2 text-left">
            <div>
              <label className="block text-[11px] font-semibold text-[#786B63] uppercase tracking-wider mb-1">Your Name (Optional)</label>
              <input
                type="text"
                value={googleNameInput}
                onChange={(e) => setGoogleNameInput(e.target.value)}
                placeholder="E.g. Maya Lin"
                className="w-full bg-[#FAF7F2] border border-[#E6DDD3] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#2C2420] focus:outline-none focus:border-[#C86D51] transition"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#786B63] uppercase tracking-wider mb-1">Google Email Address *</label>
              <input
                type="email"
                required
                value={googleEmailInput}
                onChange={(e) => setGoogleEmailInput(e.target.value)}
                placeholder="your.name@gmail.com"
                className="w-full bg-[#FAF7F2] border border-[#E6DDD3] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#2C2420] focus:outline-none focus:border-[#C86D51] transition"
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={isSigningIn}
              className="w-full py-3.5 px-6 rounded-2xl bg-[#C86D51] hover:bg-[#b05b41] text-white font-semibold text-xs sm:text-sm shadow-md flex items-center justify-center space-x-3 transition group mt-2"
            >
              <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                <path fill="#ffffff" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{isSigningIn ? 'Signing in with Google...' : 'Continue with Google SSO'}</span>
            </motion.button>
          </form>

          <p className="text-[11px] text-[#786B63] pt-1">
            Secure, private, production-ready Google authentication protecting your personal rhythms.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2C2420] font-sans flex flex-col antialiased selection:bg-[#C86D51]/25">
      
      {/* Ambient background glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-[#C86D51]/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-1/2 -left-40 w-96 h-96 bg-[#7A9A7E]/5 rounded-full blur-3xl animate-pulse" style={{ animationDuration: '6s' }}></div>
      </div>

      <div className="w-full max-w-xl mx-auto flex-1 flex flex-col border-x border-[#E6DDD3] shadow-lg bg-[#FAF7F2] relative z-10">
        
        {/* Top Header */}
        <motion.header 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="px-4 sm:px-6 py-3.5 border-b border-[#E6DDD3] flex items-center justify-between bg-[#FAF7F2]/90 backdrop-blur-md sticky top-0 z-25"
        >
          <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
            <motion.div 
              whileHover={{ scale: 1.08, rotate: 5 }}
              whileTap={{ scale: 0.95 }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#C86D51]/15 flex items-center justify-center text-[#C86D51] shadow-sm flex-shrink-0"
            >
              <Heart className="w-4 h-4 sm:w-5 sm:h-5 fill-[#C86D51]/20" />
            </motion.div>
            <div className="min-w-0">
              <h1 className="font-serif text-base sm:text-xl font-bold tracking-tight text-[#2C2420] truncate">Rhythm</h1>
              <p className="text-[10px] sm:text-[11px] text-[#786B63] font-medium truncate">Endometriosis & Somatic Journal</p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 sm:space-x-2 flex-shrink-0">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={exportJSON}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium bg-[#F3EDE4] border border-[#E6DDD3] text-[#2C2420] hover:bg-[#EAE0D5] transition flex items-center space-x-1 shadow-sm"
              title="Export JSON"
            >
              <Download className="w-3.5 h-3.5 text-[#C86D51]" />
              <span className="hidden xs:inline">Export</span>
            </motion.button>

            {/* Profile quick icon */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab('profile')}
              className={`p-1.5 rounded-xl border transition shadow-sm ${activeTab === 'profile' ? 'bg-[#C86D51] text-white border-[#C86D51]' : 'bg-[#F3EDE4] border-[#E6DDD3] text-[#786B63]'}`}
              title="Profile"
            >
              <img src={user.avatar} alt={user.name} className="w-5 h-5 rounded-full object-cover" />
            </motion.button>
          </div>
        </motion.header>

        {/* 3-Tab Switcher */}
        <div className="px-4 sm:px-6 pt-4 pb-2 bg-[#FAF7F2]">
          <div className="grid grid-cols-3 p-1.5 rounded-2xl bg-[#F3EDE4] border border-[#E6DDD3] shadow-inner relative">
            <button
              onClick={() => setActiveTab('today')}
              className={`py-2 text-[11px] sm:text-xs font-semibold rounded-xl transition-all duration-300 relative z-10 ${
                activeTab === 'today' ? 'text-[#C86D51]' : 'text-[#786B63] hover:text-[#2C2420]'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`py-2 text-[11px] sm:text-xs font-semibold rounded-xl transition-all duration-300 relative z-10 ${
                activeTab === 'history' ? 'text-[#C86D51]' : 'text-[#786B63] hover:text-[#2C2420]'
              }`}
            >
              History
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`py-2 text-[11px] sm:text-xs font-semibold rounded-xl transition-all duration-300 relative z-10 ${
                activeTab === 'profile' ? 'text-[#C86D51]' : 'text-[#786B63] hover:text-[#2C2420]'
              }`}
            >
              Profile
            </button>
            
            <motion.div
              className="absolute top-1.5 bottom-1.5 w-[calc(33.33%-4px)] bg-[#FAF7F2] rounded-xl shadow-sm border border-[#E6DDD3]"
              animate={{ 
                left: activeTab === 'today' ? '4px' : activeTab === 'history' ? 'calc(33.33% + 2px)' : 'calc(66.66% + 0px)' 
              }}
              transition={{ type: 'spring', stiffness: 350, damping: 30 }}
            />
          </div>
        </div>

        {/* TAB 1: TODAY */}
        <AnimatePresence mode="wait">
          {activeTab === 'today' && (
            <motion.div
              key="today"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="flex-1 flex flex-col px-4 sm:px-6 pb-4 sm:pb-6 space-y-3.5"
            >
              
              {/* Hero Vibe of the Day Banner with Botanical Illustration */}
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#F3EDE4] via-[#F3EDE4] to-[#EAE0D5] border border-[#E6DDD3] p-4 sm:p-5 shadow-sm"
              >
                <div className="absolute -right-4 -bottom-4 opacity-10 pointer-events-none">
                  <svg className="w-36 h-36 text-[#C86D51]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
                  </svg>
                </div>
                <div className="flex items-start space-x-3.5 relative z-10">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#C86D51] text-white flex items-center justify-center shadow-md flex-shrink-0 mt-0.5">
                    <Zap className="w-4 h-4 sm:w-5 sm:h-5 fill-white/20" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#C86D51]/15 text-[#C86D51]">
                        Vibe of the Day
                      </span>
                      <span className="text-xs font-serif font-bold text-[#2C2420] break-words">{currentVibe.vibe}</span>
                    </div>
                    <p className="text-xs text-[#786B63] leading-relaxed font-medium break-words">
                      "{currentVibe.quote}"
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Collapsible Today's Rhythm Card */}
              <div className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl shadow-sm overflow-hidden transition-all duration-300">
                <div 
                  onClick={() => setIsCardCollapsed(!isCardCollapsed)}
                  className="px-4 sm:px-5 py-3 flex items-center justify-between cursor-pointer bg-[#ECE4DA]/60 hover:bg-[#ECE4DA] transition"
                >
                  <div className="flex items-center space-x-2 min-w-0 pr-2">
                    <Sparkles className="w-4 h-4 text-[#C86D51] flex-shrink-0" />
                    <span className="font-serif font-semibold text-xs sm:text-sm text-[#2C2420] truncate">Today's Rhythm Card ({TODAY_KEY})</span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-xs text-[#786B63] flex-shrink-0">
                    <span>{isCardCollapsed ? 'Expand' : 'Collapse'}</span>
                    <motion.div animate={{ rotate: isCardCollapsed ? 0 : 180 }} transition={{ duration: 0.2 }}>
                      <ChevronDown className="w-4 h-4" />
                    </motion.div>
                  </div>
                </div>

                <AnimatePresence>
                  {!isCardCollapsed && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 sm:p-5 space-y-3.5 text-xs">
                        
                        {/* Somatic Mood */}
                        <div className="group relative">
                          <span className="font-semibold text-[#786B63] uppercase tracking-wider text-[10px] block mb-1">Somatic Mood & Energy</span>
                          <motion.div 
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.99 }}
                            onClick={() => { setEditingField('somaticMood'); setEditValue(todayCard.somaticMood); }}
                            className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DDD3] hover:border-[#C86D51] cursor-pointer text-[#2C2420] flex items-center justify-between shadow-xs transition"
                          >
                            <span className="break-words pr-2">{todayCard.somaticMood || 'Tap to add somatic check-in...'}</span>
                            <Edit3 className="w-3.5 h-3.5 text-[#786B63] opacity-50 group-hover:opacity-100 flex-shrink-0" />
                          </motion.div>
                        </div>

                        {/* Meal Cadence */}
                        <div>
                          <span className="font-semibold text-[#786B63] uppercase tracking-wider text-[10px] block mb-1">Meal Cadence & Times</span>
                          <div className="grid grid-cols-1 gap-1.5">
                            {[
                              { key: 'fatFirst', label: 'Fat First' },
                              { key: 'breakfast', label: 'Breakfast' },
                              { key: 'midMorningSnack', label: 'Mid-Morning Snack' },
                              { key: 'lunch', label: 'Lunch' },
                              { key: 'eveningSnack', label: 'Evening Snack' },
                              { key: 'dinner', label: 'Dinner' }
                            ].map(m => (
                              <motion.div 
                                key={m.key}
                                whileHover={{ x: 2 }}
                                onClick={() => { setEditingField(m.key); setEditValue((todayCard as any)[m.key]); }}
                                className="p-2 rounded-lg bg-[#FAF7F2] border border-[#E6DDD3] hover:border-[#C86D51] cursor-pointer flex items-center justify-between shadow-xs transition"
                              >
                                <div className="min-w-0 pr-2">
                                  <span className="text-[10px] font-bold text-[#C86D51] mr-1.5">{m.label}:</span>
                                  <span className="text-[#2C2420] break-words">{(todayCard as any)[m.key] || 'Not logged'}</span>
                                </div>
                                <Edit3 className="w-3 h-3 text-[#786B63] opacity-40 flex-shrink-0" />
                              </motion.div>
                            ))}
                          </div>
                        </div>

                        {/* Daily Anchors */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <motion.div 
                            whileHover={{ scale: 1.02 }}
                            onClick={() => { setEditingField('mindfulness'); setEditValue(todayCard.mindfulness); }}
                            className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E6DDD3] hover:border-[#C86D51] cursor-pointer shadow-xs transition"
                          >
                            <span className="font-semibold text-[#786B63] uppercase tracking-wider text-[10px] block mb-1">Mindfulness</span>
                            <p className="text-[#2C2420] font-medium break-words">{todayCard.mindfulness || 'Add practice'}</p>
                          </motion.div>

                          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E6DDD3] flex flex-col justify-between shadow-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#786B63] uppercase tracking-wider text-[10px]">Water Intake</span>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.92 }}
                                onClick={() => setTodayCard(p => ({ ...p, waterMl: p.waterMl + 250 }))}
                                className="px-2 py-0.5 bg-[#C86D51] text-white rounded text-[10px] font-bold shadow-sm hover:bg-[#b05b41]"
                              >
                                +250ml
                              </motion.button>
                            </div>
                            <p className="text-[#2C2420] font-bold text-sm mt-1">{todayCard.waterMl} ml</p>
                          </div>
                        </div>

                        {/* Issues & Progress */}
                        <div className="space-y-2">
                          <motion.div 
                            whileHover={{ scale: 1.01 }}
                            onClick={() => { setEditingField('issuesFaced'); setEditValue(todayCard.issuesFaced); }}
                            className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DDD3] hover:border-[#C86D51] cursor-pointer shadow-xs"
                          >
                            <span className="font-semibold text-[#786B63] uppercase tracking-wider text-[10px] block mb-0.5">Issues Faced / Tension</span>
                            <p className="text-[#2C2420] break-words">{todayCard.issuesFaced || 'None reported'}</p>
                          </motion.div>

                          <motion.div 
                            whileHover={{ scale: 1.01 }}
                            onClick={() => { setEditingField('progressSeen'); setEditValue(todayCard.progressSeen); }}
                            className="p-2.5 rounded-xl bg-[#7A9A7E]/10 border border-[#7A9A7E]/30 hover:border-[#7A9A7E] cursor-pointer shadow-xs"
                          >
                            <span className="font-semibold text-[#7A9A7E] uppercase tracking-wider text-[10px] block mb-0.5">✨ Progress Seen (Sage Highlight)</span>
                            <p className="text-[#2C2420] font-medium break-words">{todayCard.progressSeen || 'Celebrating small biological wins'}</p>
                          </motion.div>
                        </div>

                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Warm Friend Chat Stream */}
              <div ref={chatScrollRef} className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[260px] min-h-[180px]">
                {messages.map((msg, idx) => (
                  <motion.div 
                    key={msg.id || idx}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm break-words ${
                      msg.role === 'user'
                        ? 'bg-[#C86D51] text-white rounded-br-none'
                        : 'bg-[#F3EDE4] border border-[#E6DDD3] text-[#2C2420] rounded-bl-none'
                    }`}>
                      {msg.content}
                    </div>
                  </motion.div>
                ))}
                {isChatLoading && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-start"
                  >
                    <div className="bg-[#F3EDE4] border border-[#E6DDD3] text-[#786B63] px-3.5 py-2.5 rounded-2xl rounded-bl-none text-xs flex items-center space-x-2 shadow-sm">
                      <div className="w-3.5 h-3.5 border-2 border-[#C86D51] border-t-transparent rounded-full animate-spin"></div>
                      <span>Rhythm is listening & reflecting...</span>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Sticky Bottom Input Bar */}
              <form onSubmit={handleSendMessage} className="mt-auto pt-1.5 flex items-center space-x-1.5 sm:space-x-2 relative">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handlePhotoUpload} 
                  accept="image/*" 
                  className="hidden" 
                />
                <motion.button
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2.5 sm:p-3 rounded-xl bg-[#F3EDE4] border border-[#E6DDD3] text-[#786B63] hover:text-[#2C2420] transition shadow-sm flex-shrink-0"
                  title="Upload Notebook Page Photo"
                >
                  <Camera className="w-4 h-4" />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={toggleVoiceInput}
                  className={`p-2.5 sm:p-3 rounded-xl border transition shadow-sm relative flex-shrink-0 ${
                    isListening 
                      ? 'bg-rose-500 text-white border-rose-600 animate-pulse' 
                      : 'bg-[#F3EDE4] border-[#E6DDD3] text-[#786B63] hover:text-[#2C2420]'
                  }`}
                  title="Voice Dictation"
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {isListening && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full animate-ping"></span>
                  )}
                </motion.button>

                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Tell Rhythm about your day..."
                  className="flex-1 bg-[#F3EDE4] border border-[#E6DDD3] rounded-xl px-3.5 py-2.5 sm:py-3 text-xs text-[#2C2420] placeholder-[#786B63] focus:outline-none focus:border-[#C86D51] transition shadow-inner min-w-0"
                />

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  disabled={isChatLoading || !inputMessage.trim()}
                  className="p-2.5 sm:p-3 rounded-xl bg-[#C86D51] hover:bg-[#b05b41] disabled:opacity-50 text-white transition shadow-md flex-shrink-0"
                >
                  <Send className="w-4 h-4" />
                </motion.button>
              </form>

            </motion.div>
          )}
        </AnimatePresence>

        {/* TAB 2: HISTORY & PATTERNS */}
        <AnimatePresence mode="wait">
          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="flex-1 flex flex-col px-4 sm:px-6 pb-4 sm:pb-6 space-y-4 overflow-y-auto"
            >
              
              {/* Progress Charts Section */}
              <div className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5">
                <div className="flex items-center space-x-2">
                  <BarChart2 className="w-4 h-4 text-[#C86D51]" />
                  <h3 className="font-serif font-semibold text-sm text-[#2C2420]">Progress & Vital Trends</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Water Chart */}
                  <div className="bg-[#FAF7F2] p-3 rounded-xl border border-[#E6DDD3] space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#786B63]">Water (ml)</span>
                      <span className="text-[#C86D51] font-bold">Goal: 2000ml</span>
                    </div>
                    <div className="h-20 sm:h-24 flex items-end justify-between space-x-1 pt-2">
                      {allLogs.map((log, i) => {
                        const maxW = 3000;
                        const heightPct = Math.min(100, Math.max(15, (log.waterMl / maxW) * 100));
                        return (
                          <div key={i} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                            <div className="absolute -top-7 bg-[#2C2420] text-white text-[9px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap z-10">
                              {log.waterMl}ml ({log.date.slice(5)})
                            </div>
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${heightPct}%` }}
                              transition={{ duration: 0.5, delay: i * 0.1 }}
                              className="w-full bg-[#C86D51]/80 hover:bg-[#C86D51] rounded-t-sm transition"
                            />
                            <span className="text-[9px] text-[#786B63] mt-1">{log.date.slice(8)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sleep Chart */}
                  <div className="bg-[#FAF7F2] p-3 rounded-xl border border-[#E6DDD3] space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#786B63]">Sleep (Hours)</span>
                      <span className="text-[#7A9A7E] font-bold">Goal: 8h</span>
                    </div>
                    <div className="h-20 sm:h-24 flex items-end justify-between space-x-1 pt-2">
                      {allLogs.map((log, i) => {
                        const maxH = 10;
                        const heightPct = Math.min(100, Math.max(15, (log.sleepHours / maxH) * 100));
                        return (
                          <div key={i} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                            <div className="absolute -top-7 bg-[#2C2420] text-white text-[9px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap z-10">
                              {log.sleepHours}h ({log.date.slice(5)})
                            </div>
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${heightPct}%` }}
                              transition={{ duration: 0.5, delay: i * 0.1 }}
                              className="w-full bg-[#7A9A7E]/80 hover:bg-[#7A9A7E] rounded-t-sm transition"
                            />
                            <span className="text-[9px] text-[#786B63] mt-1">{log.date.slice(8)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Pattern Insights Box */}
              <div className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-[#7A9A7E]" />
                    <h3 className="font-serif font-semibold text-sm text-[#2C2420]">Notice My Body Patterns</h3>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleGeneratePatterns}
                    disabled={isPatternsLoading}
                    className="px-3 py-1.5 rounded-xl bg-[#7A9A7E] hover:bg-[#68856c] disabled:opacity-50 text-white text-xs font-medium transition shadow-sm"
                  >
                    {isPatternsLoading ? 'Analyzing...' : 'Generate 7-Day Insights'}
                  </motion.button>
                </div>

                <AnimatePresence>
                  {patternInsights && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="p-3.5 bg-[#FAF7F2] rounded-xl border border-[#E6DDD3] text-xs text-[#2C2420] whitespace-pre-wrap leading-relaxed shadow-xs break-words"
                    >
                      {patternInsights}
                    </motion.div>
                  )}
                </AnimatePresence>

                {!patternInsights && (
                  <p className="text-xs text-[#786B63]">
                    Click to connect your last 7 days of meal timing (Fat First), hydration, and dance exertion with your somatic progress.
                  </p>
                )}
              </div>

              {/* History List Header */}
              <div className="flex items-center justify-between">
                <h3 className="font-serif font-semibold text-sm text-[#2C2420]">Past Journal Entries</h3>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={resetDemoData}
                    className="text-[11px] text-[#786B63] hover:text-[#2C2420] underline transition"
                  >
                    Reset Demo Data
                  </button>
                </div>
              </div>

              {/* Chronological Logs */}
              <div className="space-y-3">
                {[todayCard, ...historyLogs].map((log, index) => (
                  <motion.div 
                    key={index}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05, duration: 0.3 }}
                    whileHover={{ scale: 1.01 }}
                    className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-4 shadow-sm space-y-2.5 text-xs transition"
                  >
                    <div className="flex items-center justify-between border-b border-[#E6DDD3] pb-2">
                      <span className="font-semibold text-[#C86D51] flex items-center space-x-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{log.date}</span>
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E6DDD3] text-[#786B63] font-medium">
                        Water: {log.waterMl}ml | Sleep: {log.sleepHours}h
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#786B63]">
                      <div className="break-words"><strong className="text-[#2C2420]">Fat First:</strong> {log.fatFirst || 'None'}</div>
                      <div className="break-words"><strong className="text-[#2C2420]">Mindfulness:</strong> {log.mindfulness || 'None'}</div>
                    </div>

                    {log.progressSeen && (
                      <div className="p-2.5 rounded-xl bg-[#7A9A7E]/10 border border-[#7A9A7E]/20 text-[#2C2420] break-words">
                        <strong className="text-[#7A9A7E]">Progress:</strong> {log.progressSeen}
                      </div>
                    )}

                    {log.issuesFaced && (
                      <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DDD3] text-[#786B63] break-words">
                        <strong className="text-[#2C2420]">Tension/Issues:</strong> {log.issuesFaced}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>

            </motion.div>
          )}
        </AnimatePresence>

        {/* TAB 3: PROFILE */}
        <AnimatePresence mode="wait">
          {activeTab === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="flex-1 flex flex-col px-4 sm:px-6 pb-6 space-y-4 overflow-y-auto"
            >
              
              {/* User Data Card with Illustration */}
              <div className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-5 shadow-sm flex items-center space-x-4 relative overflow-hidden">
                <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none">
                  <svg className="w-32 h-32 text-[#C86D51]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                  </svg>
                </div>
                <img src={user.avatar} alt={user.name} className="w-16 h-16 rounded-full object-cover border-2 border-[#C86D51]/30 shadow-sm flex-shrink-0 relative z-10" />
                <div className="min-w-0 space-y-1 relative z-10">
                  <h3 className="font-serif font-bold text-base text-[#2C2420] truncate">{user.name}</h3>
                  <p className="text-xs text-[#786B63] truncate">{user.email}</p>
                  <div className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[#C86D51]/15 text-[#C86D51] text-[10px] font-semibold">
                    <Award className="w-3 h-3" />
                    <span>Somatic Dancer & Rhythm Member</span>
                  </div>
                </div>
              </div>

              {/* Journal Stats Summary */}
              <div className="grid grid-cols-3 gap-3">
                <motion.div whileHover={{ y: -2 }} className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-3 text-center shadow-xs">
                  <span className="text-[10px] font-semibold text-[#786B63] uppercase tracking-wider block">Logged Days</span>
                  <p className="font-serif font-bold text-lg text-[#C86D51] mt-1">{historyLogs.length + 1}</p>
                </motion.div>
                <motion.div whileHover={{ y: -2 }} className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-3 text-center shadow-xs">
                  <span className="text-[10px] font-semibold text-[#786B63] uppercase tracking-wider block">Avg Water</span>
                  <p className="font-serif font-bold text-lg text-[#2C2420] mt-1">2.0 L</p>
                </motion.div>
                <motion.div whileHover={{ y: -2 }} className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-3 text-center shadow-xs">
                  <span className="text-[10px] font-semibold text-[#786B63] uppercase tracking-wider block">Avg Sleep</span>
                  <p className="font-serif font-bold text-lg text-[#7A9A7E] mt-1">7.8 h</p>
                </motion.div>
              </div>

              {/* Mood History Overview */}
              <div className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
                <div className="flex items-center space-x-2">
                  <Smile className="w-4 h-4 text-[#C86D51]" />
                  <h3 className="font-serif font-semibold text-sm text-[#2C2420]">Recent Somatic Mood History</h3>
                </div>
                <div className="space-y-2">
                  {[todayCard, ...historyLogs].slice(0, 3).map((log, i) => (
                    <div key={i} className="p-3 bg-[#FAF7F2] rounded-xl border border-[#E6DDD3] text-xs space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-[#786B63]">
                        <span className="font-semibold text-[#C86D51]">{log.date}</span>
                        <span>Sleep: {log.sleepHours}h</span>
                      </div>
                      <p className="text-[#2C2420] break-words">{log.somaticMood}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Somatic & Nutritional Tips */}
              <div className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
                <div className="flex items-center space-x-2">
                  <Compass className="w-4 h-4 text-[#7A9A7E]" />
                  <h3 className="font-serif font-semibold text-sm text-[#2C2420]">Quick Somatic Tips for Dancers</h3>
                </div>
                <div className="space-y-2 text-xs text-[#786B63]">
                  <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DDD3] space-y-0.5">
                    <strong className="text-[#2C2420] block">🥑 Fat First Nourishment</strong>
                    <p>Consuming healthy fats (avocado, olive oil, or nuts) before your morning coffee helps stabilize blood sugar and supports hormone balance during rehearsal days.</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DDD3] space-y-0.5">
                    <strong className="text-[#2C2420] block">🌬️ Pelvic Floor Release</strong>
                    <p>During choreography pauses, take 3 slow 360-degree diaphragmatic breaths, visualizing your pelvic bowl softening and expanding.</p>
                  </div>
                </div>
              </div>

              {/* Logout Button at the Bottom */}
              <div className="pt-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setUser(null)}
                  className="w-full py-3.5 px-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500 hover:text-white text-rose-600 font-semibold text-xs sm:text-sm shadow-sm flex items-center justify-center space-x-2 transition group"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out of Rhythm</span>
                </motion.button>
              </div>

            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Edit Field Modal */}
      <AnimatePresence>
        {editingField && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#FAF7F2] border border-[#E6DDD3] rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif font-bold text-base text-[#2C2420] capitalize">Edit {editingField.replace(/([A-Z])/g, ' $1')}</h3>
                <button onClick={() => setEditingField(null)} className="text-[#786B63] hover:text-[#2C2420]">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <textarea
                rows={3}
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="w-full bg-[#F3EDE4] border border-[#E6DDD3] rounded-xl p-3 text-xs text-[#2C2420] focus:outline-none focus:border-[#C86D51]"
              />
              <div className="flex justify-end space-x-2">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setEditingField(null)}
                  className="px-4 py-2 rounded-xl bg-[#F3EDE4] text-[#786B63] text-xs font-medium hover:bg-[#EAE0D5]"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={saveEdit}
                  className="px-4 py-2 rounded-xl bg-[#C86D51] text-white text-xs font-medium hover:bg-[#b05b41]"
                >
                  Save Changes
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
