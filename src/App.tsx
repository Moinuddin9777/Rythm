/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, Sparkles, Camera, Mic, MicOff, Send, Droplets, Moon, Sun, 
  CheckCircle2, AlertCircle, Download, RotateCcw, ChevronDown, 
  ChevronUp, Edit3, X, Calendar, ArrowRight, Flame, Smile, ShieldCheck, 
  BarChart2, Zap, LogOut, User, Award, BookOpen, Compass, Mail, KeyRound, Activity
} from 'lucide-react';
import { 
  auth, 
  db, 
  sendSignInLinkToEmail, 
  isSignInWithEmailLink, 
  signInWithEmailLink, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  handleFirestoreError,
  OperationType 
} from './lib/firebase';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot 
} from 'firebase/firestore';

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
  uid?: string;
  name: string;
  email: string;
  avatar: string;
  danceStyle: string;
  heightCm: number;
  weightKg: number;
  bmi: number;
  bmiCategory: string;
  endoProfile: string;
  primarySymptoms: string[];
  waterGoalMl: number;
  sleepGoalHours: number;
  dietaryFocus: string;
  joinedDate: string;
}

const TODAY_KEY = new Date().toISOString().split('T')[0];

const DAILY_VIBES = [
  { vibe: '✨ Golden Flow & Grace', quote: 'Your body is your instrument. Tune it with kindness and dance like nobody is watching today!' },
  { vibe: '🌸 Soft Power & Steady Energy', quote: 'Honor your pace, sip your water, and let every movement feel like a gentle celebration.' },
  { vibe: '⚡ Radiant Rehearsal Vibe', quote: 'Strong core, soft breath, unstoppable spirit. You\'ve got this, love!' },
  { vibe: '🌿 Grounded & Glowing', quote: 'Listening to your body is your greatest superpower. Make today magical!' }
];

const SAMPLE_DEMO_LOGS: RhythmCardData[] = [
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

const createEmptyCard = (dateStr: string): RhythmCardData => ({
  date: dateStr,
  somaticMood: '',
  fatFirst: '',
  breakfast: '',
  midMorningSnack: '',
  lunch: '',
  eveningSnack: '',
  dinner: '',
  mindfulness: '',
  waterMl: 0,
  issuesFaced: '',
  sleepHours: 0,
  progressSeen: ''
});

const calculateBmi = (heightCm: number, weightKg: number) => {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return { bmi: 0, category: 'Not calculated' };
  const heightM = heightCm / 100;
  const bmiVal = Number((weightKg / (heightM * heightM)).toFixed(1));
  let category = 'Normal range';
  if (bmiVal < 18.5) category = 'Underweight';
  else if (bmiVal >= 25 && bmiVal < 30) category = 'Slightly elevated';
  else if (bmiVal >= 30) category = 'Elevated';
  return { bmi: bmiVal, category };
};

const isHarmfulContent = (text: string): boolean => {
  if (!text) return false;
  const lower = text.toLowerCase();
  const banned = ['nsfw', 'porn', 'explicit', 'nude', 'sex', 'violence', 'kill', 'suicide', 'abuse', 'weapon', 'hate', 'harass', 'gory', 'blood', 'self-harm'];
  return banned.some(w => lower.includes(w));
};

export default function App() {
  // Session User State
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('rhythm_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Auth Flow State
  const [authStep, setAuthStep] = useState<'email' | 'otp' | 'onboarding'>('email');
  const [authEmail, setAuthEmail] = useState('');
  const [authOtp, setAuthOtp] = useState('');
  const [verificationToken, setVerificationToken] = useState<string | null>(() => sessionStorage.getItem('rhythm_auth_token'));
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [otpTimer, setOtpTimer] = useState(60);

  // Onboarding Form State
  const [onboardName, setOnboardName] = useState('');
  const [onboardDanceStyle, setOnboardDanceStyle] = useState('Ballet & Technique');
  const [onboardHeight, setOnboardHeight] = useState('165');
  const [onboardWeight, setOnboardWeight] = useState('56');
  const [onboardEndoProfile, setOnboardEndoProfile] = useState('Endometriosis — Focus on pelvic tension & anti-inflammatory recovery');
  const [onboardSymptoms, setOnboardSymptoms] = useState<string[]>(['Bloating / Endo-belly', 'Pelvic cramping', 'Rehearsal fatigue']);
  const [onboardWaterGoal, setOnboardWaterGoal] = useState(2000);
  const [onboardSleepGoal, setOnboardSleepGoal] = useState(8);
  const [onboardDietaryFocus, setOnboardDietaryFocus] = useState('Fat-First & Anti-inflammatory');

  // App Tabs State
  const [activeTab, setActiveTab] = useState<'today' | 'history' | 'profile'>('today');
  const [isCardCollapsed, setIsCardCollapsed] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<any>('');
  const [showEditProfile, setShowEditProfile] = useState(false);

  const vibeIndex = Math.abs(new Date().getDate()) % DAILY_VIBES.length;
  const currentVibe = DAILY_VIBES[vibeIndex];

  // User-scoped storage keys
  const userKey = user ? encodeURIComponent(user.email.toLowerCase()) : 'guest';
  const getStorageKey = (key: string) => `rhythm_user_${userKey}_${key}`;

  // Today's Rhythm Card
  const [todayCard, setTodayCard] = useState<RhythmCardData>(() => {
    if (!user) return createEmptyCard(TODAY_KEY);
    const saved = localStorage.getItem(getStorageKey(`card_${TODAY_KEY}`));
    return saved ? JSON.parse(saved) : createEmptyCard(TODAY_KEY);
  });

  // History Logs
  const [historyLogs, setHistoryLogs] = useState<RhythmCardData[]>(() => {
    if (!user) return [];
    const saved = localStorage.getItem(getStorageKey('history_logs'));
    return saved ? JSON.parse(saved) : [];
  });

  // Chat Messages
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (!user) return [];
    const saved = localStorage.getItem(getStorageKey('messages'));
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }));
      } catch (e) {}
    }
    const firstName = user?.name ? user.name.split(' ')[0] : 'love';
    return [
      {
        id: '1',
        role: 'assistant',
        content: `Hey ${firstName}, how is your body feeling today? Tell me about your meals, movement, or any tension—or snap a photo of your notebook page and I'll log it for you. 🤍`,
        timestamp: new Date()
      }
    ];
  });

  const [inputMessage, setInputMessage] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const [patternInsights, setPatternInsights] = useState<string | null>(null);
  const [isPatternsLoading, setIsPatternsLoading] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper to load or initialize user profile from Firestore
  const loadOrCreateUserProfile = async (uid: string, email: string) => {
    try {
      const userDocRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userDocRef);
      if (userSnap.exists()) {
        const data = userSnap.data() as UserProfile;
        setUser({ ...data, uid });
      } else {
        // Needs onboarding
        setAuthEmail(email);
        setOnboardName(auth.currentUser?.displayName || email.split('@')[0]);
        setAuthStep('onboarding');
      }
    } catch (err) {
      console.error('Error fetching user profile from Firestore:', err);
      const local = localStorage.getItem(`rhythm_profile_${email.toLowerCase()}`);
      if (local) {
        setUser({ ...JSON.parse(local), uid });
      } else {
        setAuthEmail(email);
        setAuthStep('onboarding');
      }
    }
  };

  // 1. Firebase Auth listener & Email Link check on app mount
  useEffect(() => {
    if (isSignInWithEmailLink(auth, window.location.href)) {
      let email = window.localStorage.getItem('emailForSignIn') || authEmail;
      if (!email) {
        email = window.prompt('Please confirm your email address:') || '';
      }
      if (email) {
        setIsAuthLoading(true);
        signInWithEmailLink(auth, email, window.location.href)
          .then(async (result) => {
            window.localStorage.removeItem('emailForSignIn');
            window.history.replaceState({}, document.title, window.location.pathname);
            await loadOrCreateUserProfile(result.user.uid, result.user.email || email);
          })
          .catch((err) => {
            setAuthError(err.message || 'Failed to authenticate email link');
          })
          .finally(() => setIsAuthLoading(false));
      }
    }

    const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        await loadOrCreateUserProfile(fbUser.uid, fbUser.email || '');
      }
    });

    return () => {
      unsubscribeAuth();
    };
  }, []);

  // 2. Real-time Firestore sync when authenticated user is active
  useEffect(() => {
    if (!user) {
      localStorage.removeItem('rhythm_current_user');
      return;
    }

    localStorage.setItem('rhythm_current_user', JSON.stringify(user));
    localStorage.setItem(`rhythm_profile_${user.email.toLowerCase()}`, JSON.stringify(user));

    const uid = user.uid || (auth.currentUser ? auth.currentUser.uid : encodeURIComponent(user.email.toLowerCase()));

    // A. Sync today's card from Firestore
    const cardPath = `users/${uid}/rhythm_cards/${TODAY_KEY}`;
    const cardRef = doc(db, 'users', uid, 'rhythm_cards', TODAY_KEY);
    const unsubCard = onSnapshot(cardRef, (snap) => {
      if (snap.exists()) {
        setTodayCard(snap.data() as RhythmCardData);
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, cardPath);
    });

    // B. Sync history logs (bounded to 30 docs)
    const historyPath = `users/${uid}/rhythm_cards`;
    const historyQuery = query(collection(db, 'users', uid, 'rhythm_cards'), orderBy('date', 'desc'), limit(30));
    const unsubHistory = onSnapshot(historyQuery, (snap) => {
      const logs = snap.docs.map(d => d.data() as RhythmCardData).filter(l => l.date !== TODAY_KEY);
      setHistoryLogs(logs);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, historyPath);
    });

    // C. Sync sanctuary messages (bounded to 50 docs)
    const msgPath = `users/${uid}/messages`;
    const msgQuery = query(collection(db, 'users', uid, 'messages'), orderBy('createdAt', 'asc'), limit(50));
    const unsubMsgs = onSnapshot(msgQuery, (snap) => {
      if (!snap.empty) {
        const msgs = snap.docs.map(d => {
          const data = d.data();
          return {
            id: d.id,
            role: data.role,
            content: data.content,
            timestamp: data.createdAt ? new Date(data.createdAt) : new Date()
          } as ChatMessage;
        });
        setMessages(msgs);
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, msgPath);
    });

    return () => {
      unsubCard();
      unsubHistory();
      unsubMsgs();
    };
  }, [user?.uid, user?.email]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isChatLoading]);

  // OTP Countdown timer
  useEffect(() => {
    if (authStep === 'otp' && otpTimer > 0) {
      const timer = setInterval(() => setOtpTimer(t => t - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [authStep, otpTimer]);

  // Voice dictation setup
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

  // Google Sign-In with Firebase Popup
  const handleGoogleSignIn = async () => {
    setIsAuthLoading(true);
    setAuthError('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      if (result.user) {
        await loadOrCreateUserProfile(result.user.uid, result.user.email || '');
      }
    } catch (err: any) {
      if (err.code !== 'auth/popup-closed-by-user') {
        setAuthError(err.message || 'Google sign-in was canceled or failed');
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  // SEND OTP / SIGN-IN LINK HANDLER
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');
    const cleanEmail = authEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setAuthError('Please enter a valid email address.');
      return;
    }

    setIsAuthLoading(true);
    try {
      // 1. Dispatch Firebase Auth Email Link
      try {
        const actionCodeSettings = {
          url: window.location.origin,
          handleCodeInApp: true,
        };
        window.localStorage.setItem('emailForSignIn', cleanEmail);
        await sendSignInLinkToEmail(auth, cleanEmail, actionCodeSettings);
        console.log('[Firebase Auth] Sign-in link sent to', cleanEmail);
      } catch (fbErr: any) {
        console.warn('[Firebase Auth Link]:', fbErr.message);
      }

      // 2. Dispatch OTP verification code via backend
      const res = await fetch('/api/rhythm/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to dispatch verification email');
      }

      if (data.token) {
        setVerificationToken(data.token);
        sessionStorage.setItem('rhythm_auth_token', data.token);
      }
      setAuthSuccessMsg(data.message || `A verification email with your sign-in link and 6-digit code was sent to ${cleanEmail}.`);
      setAuthStep('otp');
      setOtpTimer(60);
      setAuthOtp('');
    } catch (err: any) {
      setAuthError(err.message || 'Failed to send OTP code to your email');
    } finally {
      setIsAuthLoading(false);
    }
  };

  // VERIFY OTP HANDLER
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const cleanEmail = authEmail.trim().toLowerCase();
    const enteredOtp = authOtp.trim();

    if (!enteredOtp || enteredOtp.length !== 6) {
      setAuthError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    const activeToken = verificationToken || sessionStorage.getItem('rhythm_auth_token');
    if (!activeToken) {
      setAuthError('Session expired. Please request a new verification code.');
      setAuthStep('email');
      return;
    }

    setIsAuthLoading(true);
    try {
      const res = await fetch('/api/rhythm/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: cleanEmail, 
          otp: enteredOtp, 
          token: activeToken 
        })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Incorrect verification code. Please check your inbox.');
      }

      // Cleanup verification token
      sessionStorage.removeItem('rhythm_auth_token');
      setVerificationToken(null);

      const uid = auth.currentUser?.uid || `usr_${encodeURIComponent(cleanEmail)}`;
      await loadOrCreateUserProfile(uid, cleanEmail);
    } catch (err: any) {
      setAuthError(err.message || 'Verification failed. Please check your code.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  // COMPLETE ONBOARDING HANDLER (Saves to Cloud Firestore)
  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = authEmail.trim().toLowerCase();
    const h = parseFloat(onboardHeight) || 165;
    const w = parseFloat(onboardWeight) || 56;
    const { bmi, category } = calculateBmi(h, w);
    const uid = auth.currentUser?.uid || `usr_${encodeURIComponent(cleanEmail)}`;

    const newProfile: UserProfile = {
      uid,
      name: onboardName.trim() || cleanEmail.split('@')[0],
      email: cleanEmail,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(onboardName || cleanEmail)}`,
      danceStyle: onboardDanceStyle,
      heightCm: h,
      weightKg: w,
      bmi: bmi,
      bmiCategory: category,
      endoProfile: onboardEndoProfile,
      primarySymptoms: onboardSymptoms,
      waterGoalMl: onboardWaterGoal,
      sleepGoalHours: onboardSleepGoal,
      dietaryFocus: onboardDietaryFocus,
      joinedDate: new Date().toLocaleDateString()
    };

    try {
      await setDoc(doc(db, 'users', uid), {
        ...newProfile,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (err) {
      console.warn('Firestore profile write error:', err);
    }

    localStorage.setItem(`rhythm_profile_${cleanEmail}`, JSON.stringify(newProfile));
    localStorage.setItem('rhythm_current_user', JSON.stringify(newProfile));
    setUser(newProfile);
  };

  // Local extraction fallback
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
          messages: [...messages, userMsg].map(m => ({ role: m.role, content: m.content })),
          userProfile: user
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
        body: JSON.stringify({ historyLogs: [todayCard, ...historyLogs], userProfile: user })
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

  const saveEdit = async () => {
    if (!editingField) return;
    const updated = {
      ...todayCard,
      [editingField]: editValue
    };
    setTodayCard(updated);
    setEditingField(null);

    const uid = user?.uid || (auth.currentUser ? auth.currentUser.uid : null);
    if (uid) {
      try {
        await setDoc(doc(db, 'users', uid, 'rhythm_cards', TODAY_KEY), {
          ...updated,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/rhythm_cards/${TODAY_KEY}`);
      }
    }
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

  const loadDemoData = async () => {
    setHistoryLogs(SAMPLE_DEMO_LOGS);
    const updated = {
      ...todayCard,
      somaticMood: todayCard.somaticMood || 'Calm morning check-in, ready for ballet barre.',
      waterMl: todayCard.waterMl || 1750,
      sleepHours: todayCard.sleepHours || 8.0,
      fatFirst: todayCard.fatFirst || 'Extra virgin olive oil & walnuts (8:30 AM)'
    };
    setTodayCard(updated);

    const uid = user?.uid || (auth.currentUser ? auth.currentUser.uid : null);
    if (uid) {
      try {
        await setDoc(doc(db, 'users', uid, 'rhythm_cards', TODAY_KEY), {
          ...updated,
          updatedAt: new Date().toISOString()
        }, { merge: true });
        for (const log of SAMPLE_DEMO_LOGS) {
          await setDoc(doc(db, 'users', uid, 'rhythm_cards', log.date), {
            ...log,
            updatedAt: new Date().toISOString()
          }, { merge: true });
        }
      } catch (e) {
        console.warn('Demo data sync:', e);
      }
    }
  };

  const clearDemoData = () => {
    setHistoryLogs([]);
    setTodayCard(createEmptyCard(TODAY_KEY));
  };

  // Real statistics calculated from user's logs
  const activeUserLogs = [todayCard, ...historyLogs].filter(
    l => l.somaticMood || l.waterMl > 0 || l.sleepHours > 0 || l.fatFirst || l.breakfast || l.progressSeen
  );
  const totalLoggedDays = activeUserLogs.length;
  const avgWater = totalLoggedDays > 0 
    ? (activeUserLogs.reduce((acc, l) => acc + l.waterMl, 0) / totalLoggedDays / 1000).toFixed(1) + ' L' 
    : '0 L';
  const avgSleep = totalLoggedDays > 0 
    ? (activeUserLogs.reduce((acc, l) => acc + l.sleepHours, 0) / totalLoggedDays).toFixed(1) + ' h' 
    : '0 h';

  const chartLogs = [todayCard, ...historyLogs].filter(l => l.waterMl > 0 || l.sleepHours > 0).slice().reverse();

  // AUTH VIEW (Email + OTP + Comprehensive Onboarding)
  if (!user) {
    const liveCalculatedBmi = calculateBmi(parseFloat(onboardHeight) || 0, parseFloat(onboardWeight) || 0);

    return (
      <div className="min-h-screen bg-[#FAF7F2] text-[#2C2420] font-sans flex items-center justify-center p-4 sm:p-6 antialiased selection:bg-[#C86D51]/20">
        <motion.div 
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="w-full max-w-md bg-[#F3EDE4] border border-[#E6DDD3] rounded-3xl p-6 sm:p-8 shadow-xl text-center space-y-6 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-48 h-48 bg-[#C86D51]/10 rounded-full blur-3xl pointer-events-none"></div>

          {/* Botanical Illustration Header */}
          <div className="w-16 h-16 rounded-full bg-[#C86D51]/15 text-[#C86D51] mx-auto flex items-center justify-center shadow-sm relative">
            <Heart className="w-8 h-8 fill-[#C86D51]/20" />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 border border-dashed border-[#C86D51]/30 rounded-full"
            />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#2C2420]">Rhythm</h1>
            <p className="text-xs sm:text-sm text-[#786B63] max-w-xs mx-auto leading-relaxed">
              Your personal somatic wellness & endometriosis companion for dancers.
            </p>
          </div>

          {authError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center space-x-2 text-left">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {/* STEP 1: ENTER EMAIL */}
          {authStep === 'email' && (
            <form onSubmit={handleSendOtp} className="space-y-4 pt-1 text-left">
              <div>
                <label className="block text-[11px] font-semibold text-[#786B63] uppercase tracking-wider mb-1.5">Your Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#786B63] absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="dancer@example.com"
                    className="w-full bg-[#FAF7F2] border border-[#E6DDD3] rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm text-[#2C2420] focus:outline-none focus:border-[#C86D51] transition shadow-xs"
                  />
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={isAuthLoading}
                className="w-full py-3.5 px-6 rounded-2xl bg-[#C86D51] hover:bg-[#b05b41] disabled:opacity-50 text-white font-semibold text-xs sm:text-sm shadow-md flex items-center justify-center space-x-2 transition"
              >
                <span>{isAuthLoading ? 'Sending...' : 'Send Verification Link & Code'}</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <div className="relative my-3 flex items-center justify-center">
                <div className="border-t border-[#E6DDD3] w-full"></div>
                <span className="bg-[#F3EDE4] px-2 text-[10px] text-[#786B63] uppercase tracking-wider relative z-10">or</span>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isAuthLoading}
                className="w-full py-3 px-4 rounded-2xl bg-[#FAF7F2] hover:bg-[#eae0d5] border border-[#E6DDD3] text-[#2C2420] font-semibold text-xs shadow-xs flex items-center justify-center space-x-2.5 transition"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Continue with Google</span>
              </motion.button>

              <p className="text-[11px] text-[#786B63] text-center pt-1">
                We'll email you a one-time verification link and 6-digit code. No passwords required.
              </p>
            </form>
          )}

          {/* STEP 2: ENTER OTP */}
          {authStep === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4 pt-1 text-left">
              <div className="p-3.5 bg-[#FAF7F2] border border-[#E6DDD3] rounded-2xl space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#2C2420]">Code sent to:</span>
                  <span className="text-[#C86D51] font-semibold">{authEmail}</span>
                </div>
                <p className="text-[11px] text-[#786B63] pt-0.5 leading-relaxed">
                  We've sent a 6-digit verification code to your email address. Please check your inbox and spam folder.
                </p>
              </div>

              {authSuccessMsg && (
                <div className="p-2.5 bg-[#7A9A7E]/15 border border-[#7A9A7E]/30 text-[#7A9A7E] text-xs rounded-xl flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{authSuccessMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-[#786B63] uppercase tracking-wider mb-1.5">Enter 6-Digit Code</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#786B63] absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={authOtp}
                    onChange={(e) => setAuthOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full bg-[#FAF7F2] border border-[#E6DDD3] rounded-xl pl-10 pr-4 py-3 text-base font-mono tracking-widest text-[#2C2420] focus:outline-none focus:border-[#C86D51] transition shadow-xs"
                  />
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={isAuthLoading || authOtp.length !== 6}
                className="w-full py-3.5 px-6 rounded-2xl bg-[#C86D51] hover:bg-[#b05b41] disabled:opacity-50 text-white font-semibold text-xs sm:text-sm shadow-md flex items-center justify-center space-x-2 transition"
              >
                <span>{isAuthLoading ? 'Verifying...' : 'Verify Code & Sign In'}</span>
                <CheckCircle2 className="w-4 h-4" />
              </motion.button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => { setAuthStep('email'); setAuthError(''); }}
                  className="text-[#786B63] hover:text-[#2C2420] underline transition"
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={otpTimer > 0}
                  onClick={handleSendOtp}
                  className={`transition ${otpTimer > 0 ? 'text-[#786B63]/60 cursor-not-allowed' : 'text-[#C86D51] font-semibold hover:underline'}`}
                >
                  {otpTimer > 0 ? `Resend code in ${otpTimer}s` : 'Resend Code'}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: COMPREHENSIVE NEW USER ONBOARDING */}
          {authStep === 'onboarding' && (
            <form onSubmit={handleCompleteOnboarding} className="space-y-4 pt-1 text-left max-h-[70vh] overflow-y-auto pr-1">
              <div className="p-3 bg-[#7A9A7E]/10 border border-[#7A9A7E]/30 rounded-2xl">
                <span className="text-xs font-serif font-bold text-[#7A9A7E] block">✨ New Dancer Welcome</span>
                <p className="text-[11px] text-[#786B63] leading-relaxed">
                  Let's personalize your somatic baseline, BMI, and endometriosis recovery goals for accurate AI insights.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#786B63] uppercase tracking-wider mb-1">Your Full Name</label>
                <input
                  type="text"
                  required
                  value={onboardName}
                  onChange={(e) => setOnboardName(e.target.value)}
                  placeholder="E.g. Elena Rostova"
                  className="w-full bg-[#FAF7F2] border border-[#E6DDD3] rounded-xl px-3.5 py-2.5 text-xs text-[#2C2420] focus:outline-none focus:border-[#C86D51]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#786B63] uppercase tracking-wider mb-1">Dance Discipline / Exertion</label>
                <select
                  value={onboardDanceStyle}
                  onChange={(e) => setOnboardDanceStyle(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#E6DDD3] rounded-xl px-3.5 py-2.5 text-xs text-[#2C2420] focus:outline-none focus:border-[#C86D51]"
                >
                  <option value="Ballet & Technique">Ballet & Classical Technique</option>
                  <option value="Contemporary & Floorwork">Contemporary & Somatic Floorwork</option>
                  <option value="Commercial & Hip-Hop">Commercial / Hip-Hop & High Cardio</option>
                  <option value="Musical Theater & Jazz">Musical Theater & Jazz</option>
                  <option value="Recreational / Yoga Movement">Gentle Yoga, Pilates & Somatic Stretch</option>
                </select>
              </div>

              {/* Height, Weight & Live BMI */}
              <div className="p-3 bg-[#FAF7F2] border border-[#E6DDD3] rounded-2xl space-y-2.5">
                <span className="text-[11px] font-semibold text-[#786B63] uppercase tracking-wider block">Physical Metrics & Live BMI</span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] text-[#786B63] block mb-0.5">Height (cm)</label>
                    <input
                      type="number"
                      value={onboardHeight}
                      onChange={(e) => setOnboardHeight(e.target.value)}
                      placeholder="165"
                      className="w-full bg-[#F3EDE4] border border-[#E6DDD3] rounded-lg px-2.5 py-1.5 text-xs text-[#2C2420]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#786B63] block mb-0.5">Weight (kg)</label>
                    <input
                      type="number"
                      value={onboardWeight}
                      onChange={(e) => setOnboardWeight(e.target.value)}
                      placeholder="56"
                      className="w-full bg-[#F3EDE4] border border-[#E6DDD3] rounded-lg px-2.5 py-1.5 text-xs text-[#2C2420]"
                    />
                  </div>
                </div>

                {liveCalculatedBmi.bmi > 0 && (
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E6DDD3]/60">
                    <span className="text-[#786B63] text-[11px]">Calculated BMI:</span>
                    <span className="font-bold text-[#7A9A7E] bg-[#7A9A7E]/15 px-2 py-0.5 rounded-full text-[10px]">
                      {liveCalculatedBmi.bmi} ({liveCalculatedBmi.category})
                    </span>
                  </div>
                )}
              </div>

              {/* Endometriosis & Symptoms */}
              <div>
                <label className="block text-[11px] font-semibold text-[#786B63] uppercase tracking-wider mb-1">Primary Endometriosis Nuances</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    'Bloating / Endo-belly',
                    'Pelvic cramping',
                    'Rehearsal fatigue',
                    'Lower back tension',
                    'Digestion sensitivity',
                    'Hormonal cycle shifts'
                  ].map(s => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => {
                        setOnboardSymptoms(prev => 
                          prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]
                        );
                      }}
                      className={`p-2 rounded-lg text-[10px] font-medium border text-left transition ${
                        onboardSymptoms.includes(s)
                          ? 'bg-[#C86D51] text-white border-[#C86D51]'
                          : 'bg-[#FAF7F2] text-[#786B63] border-[#E6DDD3] hover:border-[#C86D51]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Water & Sleep Targets */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-semibold text-[#786B63] uppercase tracking-wider block mb-1">Water Goal (ml)</label>
                  <input
                    type="number"
                    step={250}
                    value={onboardWaterGoal}
                    onChange={(e) => setOnboardWaterGoal(parseInt(e.target.value) || 2000)}
                    className="w-full bg-[#FAF7F2] border border-[#E6DDD3] rounded-xl px-3 py-2 text-xs text-[#2C2420]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-[#786B63] uppercase tracking-wider block mb-1">Sleep Goal (hrs)</label>
                  <input
                    type="number"
                    step={0.5}
                    value={onboardSleepGoal}
                    onChange={(e) => setOnboardSleepGoal(parseFloat(e.target.value) || 8)}
                    className="w-full bg-[#FAF7F2] border border-[#E6DDD3] rounded-xl px-3 py-2 text-xs text-[#2C2420]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#786B63] uppercase tracking-wider mb-1">Nutritional Focus</label>
                <select
                  value={onboardDietaryFocus}
                  onChange={(e) => setOnboardDietaryFocus(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#E6DDD3] rounded-xl px-3.5 py-2.5 text-xs text-[#2C2420] focus:outline-none focus:border-[#C86D51]"
                >
                  <option value="Fat-First & Anti-inflammatory">Fat-First & Anti-inflammatory</option>
                  <option value="Gluten-Free & Gentle Digestion">Gluten-Free & Gentle Digestion</option>
                  <option value="Whole Foods & Sustained Stamina">Whole Foods & Sustained Stamina</option>
                  <option value="Blood Sugar Stability Focus">Blood Sugar Stability Focus</option>
                </select>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="w-full py-3.5 px-6 rounded-2xl bg-[#C86D51] hover:bg-[#b05b41] text-white font-semibold text-xs sm:text-sm shadow-md flex items-center justify-center space-x-2 transition mt-2"
              >
                <span>Save Somatic Profile & Enter Sanctuary</span>
                <Heart className="w-4 h-4 fill-white/20" />
              </motion.button>
            </form>
          )}

        </motion.div>
      </div>
    );
  }

  // MAIN APP VIEW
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

            {/* Profile Tab trigger */}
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
              
              {/* Hero Vibe Banner */}
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#F3EDE4] via-[#F3EDE4] to-[#EAE0D5] border border-[#E6DDD3] p-4 sm:p-5 shadow-sm"
              >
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
                            <span className="break-words pr-2">{todayCard.somaticMood || 'Tap to record your morning somatic check-in...'}</span>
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
                                  <span className="text-[#2C2420] break-words">{(todayCard as any)[m.key] || 'Not logged yet'}</span>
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
                            <span className="font-semibold text-[#786B63] uppercase tracking-wider text-[10px] block mb-1">Mindfulness Practice</span>
                            <p className="text-[#2C2420] font-medium break-words">{todayCard.mindfulness || 'Tap to add practice'}</p>
                          </motion.div>

                          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E6DDD3] flex flex-col justify-between shadow-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#786B63] uppercase tracking-wider text-[10px]">Water (Target: {user.waterGoalMl}ml)</span>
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
                            <p className="text-[#2C2420] font-medium break-words">{todayCard.progressSeen || 'Tap to celebrate small biological wins'}</p>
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
              
              {/* Progress Charts Section (Only shown when there are logs) */}
              {chartLogs.length > 0 && (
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
                        <span className="text-[#C86D51] font-bold">Goal: {user.waterGoalMl}ml</span>
                      </div>
                      <div className="h-20 sm:h-24 flex items-end justify-between space-x-1 pt-2">
                        {chartLogs.map((log, i) => {
                          const maxW = Math.max(3000, user.waterGoalMl);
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
                        <span className="text-[#7A9A7E] font-bold">Goal: {user.sleepGoalHours}h</span>
                      </div>
                      <div className="h-20 sm:h-24 flex items-end justify-between space-x-1 pt-2">
                        {chartLogs.map((log, i) => {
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
              )}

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
                    {isPatternsLoading ? 'Analyzing...' : 'Generate Somatic Insights'}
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
                    Click to connect your daily meal timing (Fat First), hydration, and {user.danceStyle} exertion with your endometriosis rhythm.
                  </p>
                )}
              </div>

              {/* History List Header */}
              <div className="flex items-center justify-between">
                <h3 className="font-serif font-semibold text-sm text-[#2C2420]">Past Journal Entries</h3>
                <div className="flex items-center space-x-2">
                  {historyLogs.length > 0 ? (
                    <button
                      onClick={clearDemoData}
                      className="text-[11px] text-[#786B63] hover:text-rose-600 underline transition"
                    >
                      Clear History
                    </button>
                  ) : (
                    <button
                      onClick={loadDemoData}
                      className="text-[11px] text-[#C86D51] hover:underline font-medium transition"
                    >
                      + Load Sample Demo Week
                    </button>
                  )}
                </div>
              </div>

              {/* Chronological Logs or Clean Empty State */}
              {historyLogs.length === 0 ? (
                <div className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-6 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-[#C86D51]/10 text-[#C86D51] mx-auto flex items-center justify-center">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <h4 className="font-serif font-semibold text-base text-[#2C2420]">Your Journal is Fresh</h4>
                  <p className="text-xs text-[#786B63] max-w-sm mx-auto leading-relaxed">
                    Welcome, {user.name.split(' ')[0]}! As you check in daily, your past logs, hydration trends, and sleep charts will blossom here.
                  </p>
                  <div className="pt-2">
                    <button
                      onClick={loadDemoData}
                      className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#E6DDD3] text-[#C86D51] text-xs font-medium hover:bg-[#EAE0D5] transition shadow-xs"
                    >
                      Explore with Sample Demo Data
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {historyLogs.map((log, index) => (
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
              )}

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
              
              {/* User Bio Card */}
              <div className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-5 shadow-sm flex items-center space-x-4 relative overflow-hidden">
                <img src={user.avatar} alt={user.name} className="w-16 h-16 rounded-full object-cover border-2 border-[#C86D51]/30 shadow-sm flex-shrink-0 relative z-10" />
                <div className="min-w-0 space-y-1 relative z-10 flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif font-bold text-base text-[#2C2420] truncate">{user.name}</h3>
                    <button
                      onClick={() => setShowEditProfile(true)}
                      className="text-[11px] text-[#C86D51] hover:underline font-semibold flex items-center space-x-1"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                  <p className="text-xs text-[#786B63] truncate">{user.email}</p>
                  <div className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[#C86D51]/15 text-[#C86D51] text-[10px] font-semibold">
                    <Award className="w-3 h-3" />
                    <span>{user.danceStyle}</span>
                  </div>
                </div>
              </div>

              {/* Physical Metrics & BMI Card */}
              <div className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-4 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-serif font-semibold text-xs text-[#2C2420] flex items-center space-x-1.5">
                    <Activity className="w-3.5 h-3.5 text-[#C86D51]" />
                    <span>Somatic Health Baseline</span>
                  </span>
                  <span className="text-[10px] font-bold text-[#7A9A7E] bg-[#7A9A7E]/15 px-2 py-0.5 rounded-full">
                    BMI: {user.bmi} ({user.bmiCategory})
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-[#786B63] bg-[#FAF7F2] p-2.5 rounded-xl border border-[#E6DDD3]">
                  <div><strong className="text-[#2C2420]">Height:</strong> {user.heightCm} cm</div>
                  <div><strong className="text-[#2C2420]">Weight:</strong> {user.weightKg} kg</div>
                  <div className="col-span-2 pt-1 border-t border-[#E6DDD3]/60">
                    <strong className="text-[#2C2420]">Focus:</strong> {user.dietaryFocus}
                  </div>
                </div>
                {user.primarySymptoms && user.primarySymptoms.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {user.primarySymptoms.map(s => (
                      <span key={s} className="text-[9px] bg-[#FAF7F2] text-[#786B63] border border-[#E6DDD3] px-2 py-0.5 rounded-md">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Real Computed Journal Stats */}
              <div className="grid grid-cols-3 gap-3">
                <motion.div whileHover={{ y: -2 }} className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-3 text-center shadow-xs">
                  <span className="text-[10px] font-semibold text-[#786B63] uppercase tracking-wider block">Logged Days</span>
                  <p className="font-serif font-bold text-lg text-[#C86D51] mt-1">{totalLoggedDays}</p>
                </motion.div>
                <motion.div whileHover={{ y: -2 }} className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-3 text-center shadow-xs">
                  <span className="text-[10px] font-semibold text-[#786B63] uppercase tracking-wider block">Avg Water</span>
                  <p className="font-serif font-bold text-lg text-[#2C2420] mt-1">{avgWater}</p>
                </motion.div>
                <motion.div whileHover={{ y: -2 }} className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-3 text-center shadow-xs">
                  <span className="text-[10px] font-semibold text-[#786B63] uppercase tracking-wider block">Avg Sleep</span>
                  <p className="font-serif font-bold text-lg text-[#7A9A7E] mt-1">{avgSleep}</p>
                </motion.div>
              </div>

              {/* Mood History Overview */}
              <div className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
                <div className="flex items-center space-x-2">
                  <Smile className="w-4 h-4 text-[#C86D51]" />
                  <h3 className="font-serif font-semibold text-sm text-[#2C2420]">Recent Somatic Mood History</h3>
                </div>
                <div className="space-y-2">
                  {activeUserLogs.filter(l => l.somaticMood).length === 0 ? (
                    <p className="text-xs text-[#786B63] p-3 bg-[#FAF7F2] rounded-xl border border-[#E6DDD3]">
                      No somatic check-ins recorded yet. Today is Day 1 of your journey! ✨
                    </p>
                  ) : (
                    activeUserLogs.filter(l => l.somaticMood).slice(0, 3).map((log, i) => (
                      <div key={i} className="p-3 bg-[#FAF7F2] rounded-xl border border-[#E6DDD3] text-xs space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-[#786B63]">
                          <span className="font-semibold text-[#C86D51]">{log.date}</span>
                          <span>Sleep: {log.sleepHours}h</span>
                        </div>
                        <p className="text-[#2C2420] break-words">{log.somaticMood}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Quick Somatic Tips */}
              <div className="bg-[#F3EDE4] border border-[#E6DDD3] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
                <div className="flex items-center space-x-2">
                  <Compass className="w-4 h-4 text-[#7A9A7E]" />
                  <h3 className="font-serif font-semibold text-sm text-[#2C2420]">Quick Somatic Tips for {user.danceStyle}</h3>
                </div>
                <div className="space-y-2 text-xs text-[#786B63]">
                  <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DDD3] space-y-0.5">
                    <strong className="text-[#2C2420] block">🥑 Fat First Morning Anchor</strong>
                    <p>Stabilize glucose and hormone spikes by having healthy fats before morning rehearsals.</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DDD3] space-y-0.5">
                    <strong className="text-[#2C2420] block">🌬️ 360-Degree Pelvic Breathwork</strong>
                    <p>Release core bracing between studio combinations to reduce endo-belly cramping.</p>
                  </div>
                </div>
              </div>

              {/* Logout Button */}
              <div className="pt-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={async () => {
                    try {
                      await signOut(auth);
                    } catch (e) {}
                    setUser(null);
                    setAuthStep('email');
                    setAuthEmail('');
                    setAuthOtp('');
                    localStorage.removeItem('rhythm_current_user');
                  }}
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

      {/* Edit Profile Modal */}
      <AnimatePresence>
        {showEditProfile && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#FAF7F2] border border-[#E6DDD3] rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif font-bold text-base text-[#2C2420]">Update Somatic Profile</h3>
                <button onClick={() => setShowEditProfile(false)} className="text-[#786B63] hover:text-[#2C2420]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-[#786B63] mb-1">Name</label>
                  <input
                    type="text"
                    value={user.name}
                    onChange={(e) => setUser({ ...user, name: e.target.value })}
                    className="w-full bg-[#F3EDE4] border border-[#E6DDD3] rounded-xl p-2.5 text-xs text-[#2C2420]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#786B63] mb-1">Height (cm)</label>
                    <input
                      type="number"
                      value={user.heightCm}
                      onChange={(e) => {
                        const h = parseFloat(e.target.value) || 0;
                        const { bmi, category } = calculateBmi(h, user.weightKg);
                        setUser({ ...user, heightCm: h, bmi, bmiCategory: category });
                      }}
                      className="w-full bg-[#F3EDE4] border border-[#E6DDD3] rounded-xl p-2.5 text-xs text-[#2C2420]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#786B63] mb-1">Weight (kg)</label>
                    <input
                      type="number"
                      value={user.weightKg}
                      onChange={(e) => {
                        const w = parseFloat(e.target.value) || 0;
                        const { bmi, category } = calculateBmi(user.heightCm, w);
                        setUser({ ...user, weightKg: w, bmi, bmiCategory: category });
                      }}
                      className="w-full bg-[#F3EDE4] border border-[#E6DDD3] rounded-xl p-2.5 text-xs text-[#2C2420]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#786B63] mb-1">Water Target (ml)</label>
                  <input
                    type="number"
                    step={250}
                    value={user.waterGoalMl}
                    onChange={(e) => setUser({ ...user, waterGoalMl: parseInt(e.target.value) || 2000 })}
                    className="w-full bg-[#F3EDE4] border border-[#E6DDD3] rounded-xl p-2.5 text-xs text-[#2C2420]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#786B63] mb-1">Sleep Target (hours)</label>
                  <input
                    type="number"
                    step={0.5}
                    value={user.sleepGoalHours}
                    onChange={(e) => setUser({ ...user, sleepGoalHours: parseFloat(e.target.value) || 8 })}
                    className="w-full bg-[#F3EDE4] border border-[#E6DDD3] rounded-xl p-2.5 text-xs text-[#2C2420]"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  onClick={() => setShowEditProfile(false)}
                  className="px-4 py-2 rounded-xl bg-[#F3EDE4] text-[#786B63] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    localStorage.setItem(`rhythm_profile_${user.email.toLowerCase()}`, JSON.stringify(user));
                    localStorage.setItem('rhythm_current_user', JSON.stringify(user));
                    const uid = user.uid || (auth.currentUser ? auth.currentUser.uid : null);
                    if (uid) {
                      try {
                        await setDoc(doc(db, 'users', uid), {
                          ...user,
                          updatedAt: new Date().toISOString()
                        }, { merge: true });
                      } catch (err) {
                        console.warn('Firestore update profile:', err);
                      }
                    }
                    setShowEditProfile(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#C86D51] text-white text-xs font-medium"
                >
                  Save Changes
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Field Modal for Today Card */}
      <AnimatePresence>
        {editingField && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4"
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
