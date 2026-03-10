import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Video, X, Link as LinkIcon, Youtube, Clock, Mic, 
  Sparkles, Loader2, Play, Download, Copy, Check, 
  ChevronDown, RefreshCw, Layout, FileText, Share2,
  Wand2, Monitor, Globe, Palette, MonitorPlay, Edit3
} from 'lucide-react';
import axios from 'axios';
import { apis } from '../../types';
import toast from 'react-hot-toast';
import { getUserData } from '../../userStore/userData';

const VIDEO_STEPS = [
  { id: 'fetch', icon: <Globe className="w-4 h-4" />, label: 'Fetching article content' },
  { id: 'script', icon: <FileText className="w-4 h-4" />, label: 'Generating viral script' },
  { id: 'visuals', icon: <Palette className="w-4 h-4" />, label: 'Creating scene visuals' },
  { id: 'voice', icon: <Mic className="w-4 h-4" />, label: 'Generating AI narration' },
  { id: 'render', icon: <MonitorPlay className="w-4 h-4" />, label: 'Assembling final video' },
];

const STYLES = [
  { id: 'Documentary', label: 'Documentary', icon: '📽️' },
  { id: 'Educational', label: 'Educational', icon: '📚' },
  { id: 'News Style', label: 'News Style', icon: '📰' },
  { id: 'Storytelling', label: 'Storytelling', icon: '🗣️' },
];

const DURATIONS = [
  { id: '30 seconds', value: '30', label: '30 Sec Shorts', icon: '⚡' },
  { id: '60 seconds', value: '60', label: '60 Sec Standard', icon: '⏱️' },
  { id: '90 seconds', value: '90', label: '90 Sec Deep Dive', icon: '🎬' },
];

const VOICES = [
  { id: 'Male News Anchor', label: 'Male News Anchor', icon: '👨💼' },
  { id: 'Female Narrator', label: 'Female Narrator', icon: '👩💼' },
  { id: 'Story Voice', label: 'Story Voice', icon: '🧙' },
];

const FacelessVideoExplainer = ({ onClose }) => {
  const [articleUrl, setArticleUrl] = useState('');
  const [videoStyle, setVideoStyle] = useState('Educational');
  const [videoDuration, setVideoDuration] = useState('60 seconds');
  const [voiceStyle, setVoiceStyle] = useState('Female Narrator');

  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [result, setResult] = useState(null);
  const [copiedScript, setCopiedScript] = useState(false);

  const stepTimerRef = useRef(null);

  const startStepAnimation = () => {
    let step = 0;
    setCurrentStep(0);
    const advance = () => {
      step++;
      if (step < VIDEO_STEPS.length) {
        setCurrentStep(step);
        stepTimerRef.current = setTimeout(advance, 8000); // 8 sec per step
      }
    };
    stepTimerRef.current = setTimeout(advance, 6000);
  };

  const stopStepAnimation = () => {
    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
  };

  const handleGenerate = async () => {
    if (!articleUrl.trim()) {
      toast.error('Please paste an article URL');
      return;
    }

    setIsGenerating(true);
    setResult(null);
    startStepAnimation();

    try {
      const token = getUserData()?.token;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const durationValue = DURATIONS.find(d => d.id === videoDuration)?.value || '60';

      const response = await axios.post(
        apis.generateFacelessVideo,
        { 
          articleUrl: articleUrl.trim(), 
          videoStyle, 
          videoDuration: durationValue, 
          voiceStyle 
        },
        { headers, timeout: 180000 }
      );

      stopStepAnimation();

      if (response.data?.success) {
        setResult(response.data.data);
        setCurrentStep(VIDEO_STEPS.length - 1);
        toast.success('🎬 Your YouTube Video is ready!');
      } else {
        throw new Error(response.data?.message || 'Generation failed');
      }
    } catch (err) {
      stopStepAnimation();
      toast.error(err.response?.data?.message || err.message || 'Video generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyScript = async () => {
    if (!result?.script) return;
    const fullText = result.script.scenes.map(s => s.text).join('\n\n');
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
      toast.success('Script copied entirely!');
    } catch {
      toast.error('Failed to copy');
    }
  };

  const downloadVideo = (url, prefix) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prefix}_faceless.mp4`;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xl overflow-hidden"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Animated Background Gradients */}
      <div className="absolute inset-0 z-[-1] overflow-hidden pointer-events-none">
        <motion.div 
          animate={{
            scale: [1, 1.2, 1],
            x: [0, -100, 0],
            y: [0, 50, 0],
          }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-[20%] -right-[10%] w-[60%] h-[60%] bg-blue-500/10 rounded-full blur-[120px]" 
        />
        <motion.div 
          animate={{
            scale: [1.2, 1, 1.2],
            x: [0, 100, 0],
            y: [0, -100, 0],
          }}
          transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-[20%] -left-[10%] w-[60%] h-[60%] bg-purple-500/10 rounded-full blur-[120px]" 
        />
      </div>

      <motion.div
        initial={{ scale: 0.95, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: 30, opacity: 0 }}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white dark:bg-zinc-900 rounded-[32px] shadow-[0_32px_128px_-16px_rgba(0,0,0,0.3)] border border-zinc-200 dark:border-white/10 flex flex-col no-scrollbar relative"
      >
        {/* ── Header ── */}
        <div className="sticky top-0 z-30 p-8 pb-6 bg-white dark:bg-zinc-900 border-b border-zinc-100 dark:border-white/5">
          <button
            onClick={onClose}
            className="absolute top-6 right-6 w-10 h-10 rounded-full bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center text-maintext transition-all z-20 group"
          >
            <X className="w-5 h-5 group-hover:rotate-90 transition-transform" />
          </button>

          <div className="flex items-start gap-5">
            <motion.div 
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 6, repeat: Infinity }}
              className="w-16 h-16 rounded-[22px] bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-xl shadow-blue-500/20 ring-4 ring-white/50 dark:ring-white/5"
            >
              <Youtube className="w-8 h-8 text-white" />
            </motion.div>
            <div>
              <h2 className="text-3xl font-black text-maintext tracking-tight mb-1">Faceless Video AI</h2>
              <p className="text-subtext text-sm font-medium opacity-80">
                Turn any article or blog into a viral YouTube Short
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-6">
            {['URL to Video', 'Auto-Scripting', 'AI Voiceover', 'Scene Generation', 'Cinematic'].map((p, i) => (
              <motion.span 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                key={p} 
                className="px-3 py-1 bg-blue-500/5 dark:bg-white/5 rounded-full text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest border border-blue-500/10 dark:border-white/10"
              >
                {p}
              </motion.span>
            ))}
          </div>
        </div>

        {/* ── Body ── */}
        <div className="p-8 space-y-8">
          
          {/* URL Input Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black text-subtext uppercase tracking-widest opacity-60">Source Link</label>
              <LinkIcon className="w-4 h-4 text-blue-500" />
            </div>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                <Globe className="w-5 h-5 text-subtext/40 group-focus-within:text-blue-500 transition-colors" />
              </div>
              <input
                type="text"
                value={articleUrl}
                onChange={e => setArticleUrl(e.target.value)}
                placeholder="Paste Wikipedia, Medium, or Blog URL here..."
                disabled={isGenerating}
                className="w-full pl-14 pr-6 py-5 rounded-[20px] bg-surface/50 border border-border focus:border-blue-500/50 focus:ring-[6px] focus:ring-blue-500/5 outline-none text-maintext font-medium transition-all placeholder:text-subtext/30 disabled:opacity-50"
              />
            </div>
          </div>

          {/* Settings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-black text-subtext uppercase tracking-widest opacity-60">
                <Palette className="w-3.5 h-3.5" /> Video Style
              </div>
              <div className="relative group">
                <select
                  value={videoStyle}
                  onChange={e => setVideoStyle(e.target.value)}
                  disabled={isGenerating}
                  className="w-full appearance-none px-4 py-3 rounded-xl bg-surface border border-border focus:border-blue-500/50 outline-none text-sm font-bold text-maintext cursor-pointer hover:bg-secondary/50 transition-all pr-10"
                >
                  {STYLES.map(s => (
                    <option key={s.id} value={s.id}>{s.icon} {s.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-subtext pointer-events-none group-hover:text-blue-500 transition-colors" />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-black text-subtext uppercase tracking-widest opacity-60">
                <Mic className="w-3.5 h-3.5" /> AI Voice
              </div>
              <div className="relative group">
                <select
                  value={voiceStyle}
                  onChange={e => setVoiceStyle(e.target.value)}
                  disabled={isGenerating}
                  className="w-full appearance-none px-4 py-3 rounded-xl bg-surface border border-border focus:border-blue-500/50 outline-none text-sm font-bold text-maintext cursor-pointer hover:bg-secondary/50 transition-all pr-10"
                >
                  {VOICES.map(v => (
                    <option key={v.id} value={v.id}>{v.icon} {v.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-subtext pointer-events-none group-hover:text-blue-500 transition-colors" />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-black text-subtext uppercase tracking-widest opacity-60">
                <Clock className="w-3.5 h-3.5" /> Duration
              </div>
              <div className="relative group">
                <select
                  value={videoDuration}
                  onChange={e => setVideoDuration(e.target.value)}
                  disabled={isGenerating}
                  className="w-full appearance-none px-4 py-3 rounded-xl bg-surface border border-border focus:border-blue-500/50 outline-none text-sm font-bold text-maintext cursor-pointer hover:bg-secondary/50 transition-all pr-10"
                >
                  {DURATIONS.map(d => (
                    <option key={d.id} value={d.id}>{d.icon} {d.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-subtext pointer-events-none group-hover:text-blue-500 transition-colors" />
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !articleUrl.trim()}
            className={`w-full relative group overflow-hidden py-5 px-6 rounded-[20px] font-black text-lg flex items-center justify-center gap-3 transition-all shadow-[0_20px_40px_-12px_rgba(59,130,246,0.3)] ${
              isGenerating || !articleUrl.trim()
                ? 'bg-zinc-200 dark:bg-zinc-800/80 cursor-not-allowed text-blue-500 opacity-80'
                : 'bg-gradient-to-r from-blue-700 via-blue-600 to-purple-600 text-white hover:scale-[1.01] active:scale-[0.98]'
            }`}
          >
            <AnimatePresence mode="wait">
              {isGenerating ? (
                <motion.div 
                  key="loading"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-3"
                >
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span>Producing Video...</span>
                </motion.div>
              ) : (
                <motion.div 
                  key="idle"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-3"
                >
                  <Wand2 className="w-6 h-6" />
                  <span>Generate Explainer Video</span>
                </motion.div>
              )}
            </AnimatePresence>
            {!isGenerating && <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />}
          </button>

          {/* ── Progress Workflow ── */}
          <AnimatePresence>
            {isGenerating && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-blue-500/5 dark:bg-white/5 border border-blue-500/10 dark:border-white/10 rounded-[24px] p-8 overflow-hidden relative"
              >
                <div className="absolute top-0 left-0 w-1 h-full bg-blue-500/20" />
                
                <h3 className="text-sm font-black text-blue-600 dark:text-blue-400 uppercase tracking-[0.2em] mb-8 flex items-center gap-3">
                  <Monitor className="w-4 h-4" /> AI Rendering Engine
                </h3>

                <div className="space-y-6 relative">
                  {VIDEO_STEPS.map((step, i) => (
                    <div key={step.id} className="relative flex items-center gap-6 group">
                      {/* Connector Line */}
                      {i < VIDEO_STEPS.length - 1 && (
                        <div className={`absolute top-10 left-5 w-[2px] h-6 bg-border transition-colors ${i < currentStep ? 'bg-blue-500' : ''}`} />
                      )}

                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500 shrink-0 ${
                        i === currentStep 
                          ? 'bg-blue-500 border-blue-500 text-white shadow-lg shadow-blue-500/40 scale-110 z-10' 
                          : i < currentStep 
                            ? 'bg-green-500 border-green-500 text-white z-10' 
                            : 'bg-surface border-border text-subtext/40'
                      }`}>
                        {i < currentStep ? <Check className="w-5 h-5" /> : i === currentStep ? <Loader2 className="w-5 h-5 animate-spin" /> : step.icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-bold transition-colors ${i === currentStep ? 'text-maintext' : i < currentStep ? 'text-subtext' : 'text-subtext/40'}`}>
                          {step.label}
                        </p>
                        {i === currentStep && (
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: '100%' }}
                            transition={{ duration: 6 }}
                            className="h-[2px] bg-blue-500 mt-2 rounded-full opacity-30" 
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Results Panel ── */}
          <AnimatePresence>
            {result && !isGenerating && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-10"
              >
                {/* Scene Preview Grid */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-black text-maintext tracking-tight flex items-center gap-3">
                      <Layout className="w-5 h-5 text-blue-500" /> Production Scenes
                    </h3>
                    <div className="px-3 py-1 bg-blue-500/10 text-blue-600 rounded-lg text-[10px] font-black uppercase tracking-wider">
                      {result.imageUrls?.filter(Boolean).length || 0} Scenes Generated
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {result.imageUrls?.filter(Boolean).map((url, i) => (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.1 }}
                        key={i} 
                        className="group relative aspect-video rounded-2xl overflow-hidden bg-surface border border-border cursor-pointer shadow-md hover:shadow-xl transition-all"
                      >
                        <img src={url} alt={`Scene ${i + 1}`} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute top-2 left-2 px-2 py-1 bg-white/10 backdrop-blur-md rounded-md border border-white/20 text-[8px] font-black text-white uppercase tracking-widest">
                          S{i + 1}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Final Video Player */}
                <div className="space-y-6">
                  <h3 className="text-lg font-black text-maintext tracking-tight flex items-center gap-3">
                    <MonitorPlay className="w-5 h-5 text-indigo-500" /> Master Render
                  </h3>
                  
                  <div className="relative group rounded-[28px] overflow-hidden bg-zinc-950 border border-border shadow-2xl">
                    <video
                      src={result.videoUrl}
                      controls
                      className="w-full max-h-[500px] object-contain mx-auto"
                      playsInline
                    />
                    
                    <div className="absolute top-6 left-6 flex flex-col gap-2 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
                      <div className="px-3 py-1.5 bg-black/40 backdrop-blur-xl rounded-full border border-white/10 text-[10px] font-black text-white uppercase tracking-[0.15em] flex items-center gap-2 w-fit">
                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" /> 16:9 Cinema
                      </div>
                      <div className="px-3 py-1.5 bg-black/40 backdrop-blur-xl rounded-full border border-white/10 text-[10px] font-black text-white/70 uppercase tracking-[0.15em] flex items-center gap-2 w-fit">
                        {videoStyle} · {voiceStyle}
                      </div>
                    </div>

                    <div className="absolute top-6 right-6 flex flex-col gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
                      <button 
                        onClick={() => downloadVideo(result.videoUrl, 'AISA')}
                        className="w-12 h-12 rounded-full bg-white text-blue-600 flex items-center justify-center shadow-2xl hover:scale-110 active:scale-90 transition-all pointer-events-auto"
                      >
                        <Download className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => { setResult(null); setArticleUrl(''); }}
                      className="flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-surface border border-border text-subtext hover:text-blue-600 font-bold text-xs transition-all hover:bg-blue-500/5"
                    >
                      <RefreshCw className="w-4 h-4" /> Start Over
                    </button>
                    <button 
                      onClick={() => downloadVideo(result.videoUrl, 'AISA')}
                      className="flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-600 text-white font-black text-xs transition-all shadow-xl shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98]"
                    >
                      <Download className="w-4 h-4" /> Download 4K
                    </button>
                  </div>
                </div>

                {/* Script Display */}
                {result.script?.scenes && (
                  <div className="bg-surface/50 dark:bg-zinc-800/50 backdrop-blur-md rounded-[24px] border border-border p-8 space-y-6">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black text-subtext uppercase tracking-[0.2em] flex items-center gap-3">
                        <FileText className="w-4 h-4 text-blue-500" /> Auto-Generated Script
                      </h4>
                      <button
                        onClick={copyScript}
                        className="p-2 rounded-lg text-blue-600 hover:bg-blue-500/10 transition-colors"
                      >
                        {copiedScript ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                    
                    <div className="space-y-4 max-h-[300px] overflow-y-auto pr-4 no-scrollbar">
                       {result.script.scenes.map((scene, i) => (
                         <div key={i} className="flex gap-4 p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-border">
                           <div className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-600 flex items-center justify-center text-xs font-black shrink-0">
                             {i + 1}
                           </div>
                           <p className="text-sm font-medium text-maintext leading-relaxed">
                             {scene.text}
                           </p>
                         </div>
                       ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default FacelessVideoExplainer;
