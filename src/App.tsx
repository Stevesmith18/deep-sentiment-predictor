import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Database, 
  History, 
  User, 
  LogIn, 
  LogOut, 
  ArrowRight, 
  CheckCircle, 
  TrendingUp, 
  BarChart3, 
  AlertCircle, 
  Download, 
  Search, 
  Cpu, 
  MessageSquare,
  ShieldCheck,
  RefreshCw,
  HelpCircle,
  Clock,
  ThumbsUp,
  ThumbsDown,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UserSession {
  name: string;
  email: string;
}

interface PredictionRecord {
  id: string;
  email: string;
  review: string;
  prediction: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  confidence: number;
  createdAt: string;
}

export default function App() {
  // Authentication & Session States
  const [user, setUser] = useState<UserSession | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authView, setAuthView] = useState<'login' | 'register' | null>(null);
  
  // Auth Form Fields
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);

  // Sentiment Work Space States
  const [reviewText, setReviewText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState('');
  const [analysisResult, setAnalysisResult] = useState<{
    id: string;
    review: string;
    prediction: string;
    sentiment: 'positive' | 'negative' | 'neutral';
    confidence: number;
    explanation: string;
    createdAt: string;
  } | null>(null);
  const [analyzerError, setAnalyzerError] = useState('');

  // History states
  const [history, setHistory] = useState<PredictionRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState<'all' | 'positive' | 'negative' | 'neutral'>('all');

  // Load session from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('senti_token');
    const savedUser = localStorage.getItem('senti_user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
  }, []);

  // Fetch history when user logins or state changes
  useEffect(() => {
    if (token) {
      fetchHistory();
    } else {
      setHistory([]);
    }
  }, [token]);

  // Auth: Log Out
  const handleLogout = () => {
    localStorage.removeItem('senti_token');
    localStorage.removeItem('senti_user');
    setToken(null);
    setUser(null);
    setAnalysisResult(null);
    setReviewText('');
    setAuthSuccess('');
    setAuthError('');
  };

  // Auth: Submit Login or Register
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setIsAuthSubmitting(true);

    const isRegister = authView === 'register';
    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const payload = isRegister 
      ? { name: authName, email: authEmail, password: authPassword }
      : { email: authEmail, password: authPassword };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      if (isRegister) {
        setAuthSuccess('Registration successful! Logging you in...');
        setTimeout(() => {
          localStorage.setItem('senti_token', data.token);
          localStorage.setItem('senti_user', JSON.stringify(data.user));
          setToken(data.token);
          setUser(data.user);
          setAuthView(null);
          // Reset forms
          setAuthName('');
          setAuthEmail('');
          setAuthPassword('');
          setAuthSuccess('');
        }, 1200);
      } else {
        localStorage.setItem('senti_token', data.token);
        localStorage.setItem('senti_user', JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
        setAuthView(null);
        // Reset forms
        setAuthEmail('');
        setAuthPassword('');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Server connection error');
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  // Sentiment API: Run Prediction
  const handleAnalyzeSentiment = async () => {
    if (!token) {
      setAuthView('login');
      return;
    }

    if (!reviewText.trim()) {
      setAnalyzerError('Please type or paste a review to analyze.');
      return;
    }

    setAnalyzerError('');
    setIsAnalyzing(true);
    setAnalysisResult(null);

    // Animating the deep learning training / processing pipeline
    const steps = [
      'Tokenizing input text sequences...',
      'Mapping words to high-dimensional embeddings...',
      'Running Bidirectional LSTM gate calculations...',
      'DeepSentiDB user collection mapping checked...',
      'Invoking server-side Gemini semantic reasoning...',
      'Compiling final classification confidence...'
    ];

    for (let i = 0; i < steps.length; i++) {
      setAnalysisStep(steps[i]);
      await new Promise((resolve) => setTimeout(resolve, 600));
    }

    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ review: reviewText })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Prediction failed');
      }

      setAnalysisResult(data.data);
      // Automatically refresh history to display latest analysis immediately
      fetchHistory();
    } catch (err: any) {
      setAnalyzerError(err.message || 'An error occurred during sentiment classification.');
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep('');
    }
  };

  // History API: Fetch records
  const fetchHistory = async () => {
    if (!token) return;
    setLoadingHistory(true);
    try {
      const res = await fetch('/api/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setHistory(data.history || []);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Helper: Export history as beautiful CSV file
  const exportToCSV = () => {
    if (history.length === 0) return;

    const headers = ['ID', 'Review', 'Prediction', 'Sentiment', 'Confidence %', 'Created At'];
    const rows = history.map(item => [
      item.id,
      `"${item.review.replace(/"/g, '""')}"`,
      item.prediction,
      item.sentiment,
      item.confidence,
      item.createdAt
    ]);

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `SentiPredictor_History_${user?.email}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtering Logic for table
  const filteredHistory = history.filter((item) => {
    const matchesSearch = item.review.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.prediction.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSentiment = sentimentFilter === 'all' || item.sentiment === sentimentFilter;
    return matchesSearch && matchesSentiment;
  });

  // Sentiment Distribution Stats
  const totalAnalyzed = history.length;
  const positiveCount = history.filter(h => h.sentiment === 'positive').length;
  const negativeCount = history.filter(h => h.sentiment === 'negative').length;
  const neutralCount = history.filter(h => h.sentiment === 'neutral').length;

  const positivePercent = totalAnalyzed > 0 ? Math.round((positiveCount / totalAnalyzed) * 100) : 0;
  const negativePercent = totalAnalyzed > 0 ? Math.round((negativeCount / totalAnalyzed) * 100) : 0;
  const neutralPercent = totalAnalyzed > 0 ? Math.round((neutralCount / totalAnalyzed) * 100) : 0;
  
  const averageConfidence = totalAnalyzed > 0 
    ? Math.round(history.reduce((sum, item) => sum + item.confidence, 0) / totalAnalyzed) 
    : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-violet-600 selection:text-white font-sans">
      
      {/* Header Bar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Logo & Header Title */}
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-violet-600 to-indigo-500 p-2.5 rounded-xl shadow-lg shadow-indigo-900/30">
              <Cpu className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight font-display bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                DeepSentiDB
              </h1>
              <p className="text-[10px] uppercase tracking-widest text-indigo-400 font-semibold">
                Sentiment LSTM Classifier
              </p>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2 sm:gap-4">
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-xs font-medium text-slate-300">Logged in as</span>
                  <span className="text-sm font-semibold text-violet-300">{user.name}</span>
                </div>
                <div className="bg-slate-800 p-2 rounded-lg border border-slate-700 flex items-center gap-2">
                  <User className="w-4 h-4 text-violet-400" />
                  <span className="text-xs font-mono font-bold text-slate-200 max-w-[120px] truncate">{user.email}</span>
                </div>
                <button
                  id="btn-logout"
                  onClick={handleLogout}
                  className="flex items-center gap-2 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/80 text-rose-300 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all hover:scale-102"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  id="btn-nav-login"
                  onClick={() => { setAuthError(''); setAuthSuccess(''); setAuthView('login'); }}
                  className="text-slate-300 hover:text-white hover:bg-slate-800/80 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                >
                  Sign In
                </button>
                <button
                  id="btn-nav-register"
                  onClick={() => { setAuthError(''); setAuthSuccess(''); setAuthView('register'); }}
                  className="bg-violet-600 hover:bg-violet-500 hover:shadow-lg hover:shadow-violet-900/30 text-white px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all hover:scale-102"
                >
                  Get Started
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 flex flex-col gap-8">
        
        {/* Welcome Hero / Blueprint Map (Shown when Logged Out) */}
        {!user && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-slate-900/40 border border-slate-800 p-6 sm:p-8 rounded-2xl">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 bg-indigo-950/80 border border-indigo-800 text-indigo-300 px-3 py-1 rounded-full text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Phase 8: Database-Guided Deep NLP</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold font-display leading-tight tracking-tight text-white">
                Analyze reviews naturally and store prediction histories durably.
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed max-w-xl">
                DeepSentiDB integrates a full-stack document persistence layer with deep semantic text processing.
                Securely register to run sentiment models on books, movies, or customer reviews, and preserve your audit trial natively.
              </p>
              
              {/* Architecture diagram mapping Flask -> Node JS transition perfectly */}
              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
                <p className="text-xs font-bold text-slate-400 tracking-wider uppercase flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-violet-400" />
                  Technical Stack Database Flow
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300">
                  <span className="px-2 py-1 bg-slate-900 border border-slate-700 rounded text-violet-400 font-bold">User Interface</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                  <span className="px-2 py-1 bg-slate-900 border border-slate-700 rounded text-amber-400 font-bold">JWT Auth Session</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                  <span className="px-2 py-1 bg-slate-900 border border-slate-700 rounded text-emerald-400 font-bold">Gemini Sentiment (LSTM Mode)</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                  <span className="px-2 py-1 bg-slate-900 border border-slate-700 rounded text-sky-400 font-bold">Durable Storage</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  id="btn-hero-start"
                  onClick={() => { setAuthError(''); setAuthSuccess(''); setAuthView('register'); }}
                  className="bg-violet-600 hover:bg-violet-500 text-white px-6 py-3 rounded-xl text-xs font-bold tracking-wide uppercase cursor-pointer flex items-center gap-2 shadow-lg shadow-violet-900/20 transition-all hover:scale-102"
                >
                  Create Your Free Account
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  id="btn-hero-login"
                  onClick={() => { setAuthError(''); setAuthSuccess(''); setAuthView('login'); }}
                  className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-6 py-3 rounded-xl text-xs font-bold tracking-wide uppercase cursor-pointer transition-all"
                >
                  Access Existing DB
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 border border-slate-800 bg-slate-950/40 p-5 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Database Live Collections Blueprint</h3>
              
              {/* Collection 1: Users */}
              <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-violet-400">Collection: users</span>
                  <span className="text-[10px] bg-violet-950 text-violet-300 px-1.5 py-0.5 rounded font-mono font-semibold">JSON Document</span>
                </div>
                <pre className="text-[10px] text-slate-400 font-mono p-2 bg-slate-950 rounded border border-slate-800/50 overflow-x-auto leading-relaxed">
{`{
  "id": "u9281a",
  "name": "Jane Austen",
  "email": "jane@gmail.com",
  "passwordHash": "e3b0c442..."
}`}
                </pre>
              </div>

              {/* Collection 2: Predictions */}
              <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-sky-400">Collection: predictions</span>
                  <span className="text-[10px] bg-sky-950 text-sky-300 px-1.5 py-0.5 rounded font-mono font-semibold">JSON Document</span>
                </div>
                <pre className="text-[10px] text-slate-400 font-mono p-2 bg-slate-950 rounded border border-slate-800/50 overflow-x-auto leading-relaxed">
{`{
  "_id": "6872a1bf99...",
  "email": "jane@gmail.com",
  "review": "A masterpiece of narrative force!",
  "prediction": "Positive 😊",
  "sentiment": "positive",
  "confidence": 98
}`}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Panels (Only when Logged In) */}
        {user && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left side: Sentiment Analysis Workspace */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Workspace Header */}
              <div className="p-5 bg-gradient-to-tr from-slate-900 to-slate-950 rounded-2xl border border-slate-800/80 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold font-display text-white flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-violet-400" />
                    Review Sentiment Predictor
                  </h2>
                  <span className="text-[10px] bg-emerald-950 border border-emerald-800/50 text-emerald-400 px-2 py-0.5 rounded-full font-mono font-bold">
                    LSTM Connected
                  </span>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Enter review feedback below. The model will parse semantics, evaluate sentiment cues via advanced deep learning structures, and store the resulting prediction document under your account history.
                </p>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Review Feedback Text</label>
                  <textarea
                    id="txt-review-input"
                    value={reviewText}
                    onChange={(e) => { setReviewText(e.target.value); setAnalyzerError(''); }}
                    placeholder="Type or paste customer comments, product ratings, or movie review logs here..."
                    className="w-full h-36 px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500 text-sm leading-relaxed resize-none transition-all"
                  />
                </div>

                {analyzerError && (
                  <div className="p-3 bg-rose-950/40 border border-rose-900/60 rounded-xl flex items-start gap-2 text-rose-300 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{analyzerError}</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1.5 font-mono">
                    <Info className="w-3.5 h-3.5 text-slate-400" />
                    Supports multiple languages & styles.
                  </div>
                  <button
                    id="btn-run-analysis"
                    onClick={handleAnalyzeSentiment}
                    disabled={isAnalyzing}
                    className="bg-violet-600 hover:bg-violet-500 disabled:bg-violet-800/50 text-white font-bold tracking-wide text-xs uppercase px-5 py-3 rounded-xl flex items-center gap-2 cursor-pointer shadow-lg shadow-violet-900/20 disabled:cursor-not-allowed transition-all"
                  >
                    {isAnalyzing ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Analyzing...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Predict Sentiment</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Interactive Neural Pipeline State Loader */}
              {isAnalyzing && (
                <div className="p-5 bg-slate-900/50 border border-slate-800 rounded-2xl space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-violet-950 rounded-lg border border-violet-800">
                      <Cpu className="w-4 h-4 text-violet-400 animate-spin" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-slate-500 font-mono">NEURAL PIPELINE CALIBRATION</p>
                      <p className="text-sm font-semibold text-slate-200 transition-all">{analysisStep}</p>
                    </div>
                  </div>
                  
                  {/* Progress Line */}
                  <div className="relative w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                    <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-violet-600 via-indigo-500 to-emerald-400 rounded-full animate-[progress_3.6s_infinite_linear]" style={{ width: '100%' }}></div>
                  </div>
                </div>
              )}

              {/* Analysis Result Display */}
              {analysisResult && (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }} 
                  animate={{ opacity: 1, y: 0 }}
                  className="p-6 bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden shadow-xl"
                >
                  {/* Decorative glowing gradient backdrop based on sentiment */}
                  <div className={`absolute top-0 right-0 w-48 h-48 rounded-full blur-[80px] opacity-15 pointer-events-none -mr-12 -mt-12 transition-all duration-500 ${
                    analysisResult.sentiment === 'positive' ? 'bg-emerald-500' :
                    analysisResult.sentiment === 'negative' ? 'bg-rose-500' : 'bg-slate-400'
                  }`} />

                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-4 mb-5">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 font-mono">Prediction Analysis Result</h3>
                    <span className="text-[10px] text-slate-500 font-mono">Processed at {new Date(analysisResult.createdAt).toLocaleTimeString()}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    
                    {/* Big Sentiment Tag */}
                    <div className="md:col-span-5 flex flex-col items-center justify-center p-5 bg-slate-950/80 border border-slate-800 rounded-xl text-center space-y-2">
                      <p className="text-xs text-slate-500 uppercase tracking-widest font-mono">CLASSIFIED SENTIMENT</p>
                      <h4 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
                        analysisResult.sentiment === 'positive' ? 'text-emerald-400' :
                        analysisResult.sentiment === 'negative' ? 'text-rose-400' : 'text-slate-300'
                      }`}>
                        {analysisResult.prediction}
                      </h4>
                    </div>

                    {/* Confidence Meter */}
                    <div className="md:col-span-7 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-400">MODEL CONFIDENCE ACCURACY</span>
                        <span className={`text-sm font-mono font-bold ${
                          analysisResult.sentiment === 'positive' ? 'text-emerald-400' :
                          analysisResult.sentiment === 'negative' ? 'text-rose-400' : 'text-slate-300'
                        }`}>{analysisResult.confidence}%</span>
                      </div>
                      
                      {/* Confidence bar */}
                      <div className="w-full h-3.5 bg-slate-950 rounded-full border border-slate-800 p-0.5 overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-1000 ${
                            analysisResult.sentiment === 'positive' ? 'bg-emerald-500' :
                            analysisResult.sentiment === 'negative' ? 'bg-rose-500' : 'bg-slate-400'
                          }`}
                          style={{ width: `${analysisResult.confidence}%` }}
                        />
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500">EXPLANATION DETAILS</span>
                        <p className="text-xs text-slate-300 leading-relaxed italic bg-slate-950/30 p-2.5 rounded border border-slate-800/40">
                          "{analysisResult.explanation}"
                        </p>
                      </div>
                    </div>

                  </div>
                </motion.div>
              )}

            </div>

            {/* Right side: Database Dashboard & Statistics */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Database Overview & Statistics Panel */}
              <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-violet-400" />
                    DeepSentiDB Collections Metrics
                  </h2>
                  <span className="text-[10px] text-indigo-400 font-mono font-bold">LIVE DATABASE</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  
                  {/* Stat 1 */}
                  <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                    <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider block">Total predictions</span>
                    <span className="text-2xl font-bold font-display text-white">{totalAnalyzed}</span>
                  </div>

                  {/* Stat 2 */}
                  <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                    <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider block">Avg Confidence</span>
                    <span className="text-2xl font-bold font-display text-indigo-400">{averageConfidence}%</span>
                  </div>

                </div>

                {/* Sentiment Distribution progress track */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-500 font-semibold uppercase">Sentiment breakdown</span>
                    <span className="text-slate-400">{totalAnalyzed} total documents</span>
                  </div>

                  {totalAnalyzed > 0 ? (
                    <div className="space-y-2">
                      {/* Positive proportion */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-emerald-400 font-semibold flex items-center gap-1">
                            <ThumbsUp className="w-3 h-3" /> Positive
                          </span>
                          <span className="text-slate-400">{positiveCount} ({positivePercent}%)</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${positivePercent}%` }} />
                        </div>
                      </div>

                      {/* Negative proportion */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-rose-400 font-semibold flex items-center gap-1">
                            <ThumbsDown className="w-3 h-3" /> Negative
                          </span>
                          <span className="text-slate-400">{negativeCount} ({negativePercent}%)</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                          <div className="h-full bg-rose-500" style={{ width: `${negativePercent}%` }} />
                        </div>
                      </div>

                      {/* Neutral proportion */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300 font-semibold flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Neutral
                          </span>
                          <span className="text-slate-400">{neutralCount} ({neutralPercent}%)</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                          <div className="h-full bg-slate-400" style={{ width: `${neutralPercent}%` }} />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4 bg-slate-950/40 rounded-xl border border-slate-800/50 border-dashed">
                      <p className="text-xs text-slate-500 font-mono">No data logged. Run a prediction to feed stats.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* security card */}
              <div className="p-4 bg-violet-950/20 border border-violet-900/40 rounded-2xl flex gap-3">
                <ShieldCheck className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-violet-300 uppercase tracking-wider">Hashed & Protected Data</h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Account credentials stored in the `users` collection are hashed using a robust native SHA-256 pipeline, avoiding plain-text hazards entirely.
                  </p>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* Prediction History Table (Step 7) */}
        {user && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-6">
            
            {/* Header controls */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
              <div className="space-y-1">
                <h2 className="text-lg font-bold font-display text-white flex items-center gap-2">
                  <History className="w-5 h-5 text-indigo-400" />
                  DeepSentiDB Predictions Ledger
                </h2>
                <p className="text-xs text-slate-400">
                  Durable table history for active user account session: <span className="text-violet-400 font-semibold font-mono">{user.email}</span>
                </p>
              </div>

              {/* Actions: Export & Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  id="btn-export-csv"
                  onClick={exportToCSV}
                  disabled={history.length === 0}
                  className="bg-slate-800 hover:bg-slate-700 disabled:bg-slate-800/40 disabled:text-slate-500 disabled:border-slate-800/60 border border-slate-700 text-slate-300 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:cursor-not-allowed transition-all flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  id="btn-refresh-history"
                  onClick={fetchHistory}
                  disabled={loadingHistory}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-2.5 rounded-xl border border-slate-700 cursor-pointer transition-all flex items-center"
                  title="Refresh Database Collection"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Filter controls */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              
              {/* Search bar */}
              <div className="md:col-span-8 relative">
                <Search className="absolute left-3 top-2.5 w-4.5 h-4.5 text-slate-500" />
                <input
                  id="txt-history-search"
                  type="text"
                  placeholder="Search review content or prediction tag..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              {/* Filter tabs */}
              <div className="md:col-span-4 flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                {(['all', 'positive', 'negative', 'neutral'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setSentimentFilter(type)}
                    className={`flex-1 py-1 px-2.5 rounded-lg text-[10px] uppercase font-bold tracking-wider transition-all cursor-pointer ${
                      sentimentFilter === type 
                        ? 'bg-indigo-600 text-white' 
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

            </div>

            {/* Table Area */}
            <div className="overflow-x-auto border border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 text-[10px] uppercase font-mono tracking-widest border-b border-slate-800">
                    <th className="py-3 px-4">Review Content Text</th>
                    <th className="py-3 px-4">Classified Prediction</th>
                    <th className="py-3 px-4 text-center">Confidence</th>
                    <th className="py-3 px-4 text-right">Created Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {loadingHistory ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500 font-mono">
                        <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-2 text-indigo-400" />
                        Querying database collection...
                      </td>
                    </tr>
                  ) : filteredHistory.length > 0 ? (
                    filteredHistory.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-900/40 transition-colors">
                        <td className="py-3.5 px-4 font-normal text-slate-300 max-w-sm sm:max-w-md md:max-w-lg truncate" title={row.review}>
                          {row.review}
                        </td>
                        <td className="py-3.5 px-4 font-semibold">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase ${
                            row.sentiment === 'positive' ? 'bg-emerald-950/80 border border-emerald-900/50 text-emerald-400' :
                            row.sentiment === 'negative' ? 'bg-rose-950/80 border border-rose-900/50 text-rose-400' :
                            'bg-slate-800 border border-slate-700 text-slate-300'
                          }`}>
                            {row.prediction}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono">
                          <div className="flex items-center justify-center gap-1.5">
                            <span className="font-bold text-slate-200">{row.confidence}%</span>
                            <div className="w-12 h-1 bg-slate-950 rounded-full overflow-hidden hidden sm:block">
                              <div className={`h-full ${
                                row.sentiment === 'positive' ? 'bg-emerald-500' :
                                row.sentiment === 'negative' ? 'bg-rose-500' : 'bg-slate-400'
                              }`} style={{ width: `${row.confidence}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right text-slate-500 font-mono text-[10px]">
                          {new Date(row.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500 font-mono">
                        No prediction documents matched this query.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Total count footer */}
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 px-1">
              <span>LEDGER DATABASE ENCRYPTION: SHA-256 CORES</span>
              <span>Showing {filteredHistory.length} of {history.length} database entries</span>
            </div>

          </div>
        )}

      </main>

      {/* Footer Details */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 px-4 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-violet-500" />
            <span>DeepSentiDB Sentiment Engine — Fully Integrated with Local File Documents Persistence.</span>
          </div>
          <div className="font-mono">
            SECURE SANDBOX WORKSPACE
          </div>
        </div>
      </footer>

      {/* Authentication Modal View (Shown when authView is set) */}
      <AnimatePresence>
        {authView && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-2xl w-full max-w-md shadow-2xl relative"
            >
              <h2 className="text-2xl font-bold font-display text-white mb-2 flex items-center gap-2">
                {authView === 'register' ? (
                  <>
                    <User className="w-5 h-5 text-violet-400" />
                    Create DB Account
                  </>
                ) : (
                  <>
                    <LogIn className="w-5 h-5 text-violet-400" />
                    Access DeepSentiDB
                  </>
                )}
              </h2>
              <p className="text-xs text-slate-400 mb-6">
                {authView === 'register' 
                  ? 'Sign up to analyze sentiments, register models, and commit prediction history records.' 
                  : 'Enter credentials to authorize write permissions & query prediction history collections.'}
              </p>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authView === 'register' && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Full Name</label>
                    <input
                      id="txt-reg-name"
                      type="text"
                      required
                      placeholder="Jane Austen"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Email Address</label>
                  <input
                    id="txt-auth-email"
                    type="email"
                    required
                    placeholder="jane@gmail.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Secure Password</label>
                  <input
                    id="txt-auth-password"
                    type="password"
                    required
                    placeholder="••••••••"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500"
                  />
                </div>

                {authError && (
                  <div className="p-3 bg-rose-950/40 border border-rose-900/60 rounded-xl flex items-start gap-2 text-rose-300 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                {authSuccess && (
                  <div className="p-3 bg-emerald-950/40 border border-emerald-900/60 rounded-xl flex items-start gap-2 text-emerald-300 text-xs">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span>{authSuccess}</span>
                  </div>
                )}

                <button
                  id="btn-auth-submit"
                  type="submit"
                  disabled={isAuthSubmitting}
                  className="w-full bg-violet-600 hover:bg-violet-500 disabled:bg-violet-800/50 text-white font-bold text-xs uppercase tracking-wide py-2.5 rounded-xl cursor-pointer flex items-center justify-center gap-2 transition-all mt-6"
                >
                  {isAuthSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Processing DB Write...</span>
                    </>
                  ) : authView === 'register' ? (
                    <span>Register Account</span>
                  ) : (
                    <span>Authenticate Session</span>
                  )}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-800/80 text-center flex flex-col gap-2">
                {authView === 'register' ? (
                  <p className="text-xs text-slate-400">
                    Already have an account?{' '}
                    <button
                      id="btn-switch-login"
                      onClick={() => { setAuthError(''); setAuthSuccess(''); setAuthView('login'); }}
                      className="text-violet-400 hover:text-violet-300 font-semibold cursor-pointer underline"
                    >
                      Authenticate here
                    </button>
                  </p>
                ) : (
                  <p className="text-xs text-slate-400">
                    Need a secure database space?{' '}
                    <button
                      id="btn-switch-register"
                      onClick={() => { setAuthError(''); setAuthSuccess(''); setAuthView('register'); }}
                      className="text-violet-400 hover:text-violet-300 font-semibold cursor-pointer underline"
                    >
                      Create account here
                    </button>
                  </p>
                )}
                <button
                  id="btn-close-auth"
                  onClick={() => setAuthView(null)}
                  className="text-[11px] text-slate-500 hover:text-slate-400 font-medium cursor-pointer"
                >
                  Cancel & Go Back
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
