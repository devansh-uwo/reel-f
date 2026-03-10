import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, X, Film, Mic, Hash, Copy, Download, Check,
  Loader2, ChevronDown, Sparkles, Music, Image as ImageIcon,
  Instagram, Globe, Zap, RefreshCw, Video, Type, 
  Settings2, Languages, Palette, Clock, Wand2, Edit3, Trash2,
  Share2, RotateCcw, Monitor
} from 'lucide-react';
import axios from 'axios';
import { apis } from '../../types';
import toast from 'react-hot-toast';
import { getUserData } from '../../userStore/userData';

const STEPS = [
  { id: 'script', icon: <Type className="w-4 h-4" />, label: 'Writing Script' },
  { id: 'voice', icon: <Mic className="w-4 h-4" />, label: 'Generating Voice' },
  { id: 'visuals', icon: <ImageIcon className="w-4 h-4" />, label: 'Creating Visuals' },
  { id: 'video', icon: <Video className="w-4 h-4" />, label: 'Assembling Video' },
  { id: 'metadata', icon: <Hash className="w-4 h-4" />, label: 'Generating Caption & Hashtags' },
];

const SUGGESTIONS = [
  "Motivation", "Life Lessons", "Business Tips", "AI Facts"
];

const STYLES = [
  { id: 'Facts', label: 'Facts', icon: '🧠' },
  { id: 'Motivation', label: 'Motivation', icon: '🔥' },
  { id: 'Story', label: 'Story', icon: '📖' },
  { id: 'Cinematic', label: 'Cinematic', icon: '🎭' },
];

const LANGUAGES = [
  { id: 'English', label: 'English', icon: '🇬🇧' },
  { id: 'Hindi', label: 'Hindi', icon: '🇮🇳' },
];

const DURATIONS = [
  { id: '20', label: '20 sec', icon: '⚡' },
  { id: '30', label: '30 sec', icon: '🎬' },
  { id: '60', label: '60 sec', icon: '💎' },
];

const InstaReelMaker = ({ onClose }) => {
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState('English');
  const [style, setStyle] = useState('Facts');
  const [duration, setDuration] = useState('8');

  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [result, setResult] = useState(null);

  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedHashtags, setCopiedHashtags] = useState(false);
  const [isReplacing, setIsReplacing] = useState(null);
  const [editingScene, setEditingScene] = useState(null); // { index, prompt }

  const containerRef = useRef(null);
  const stepTimerRef = useRef(null);

  const startStepAnimation = () => {
    let step = 0;
    setCurrentStep(0);
    const advance = () => {
      step++;
      if (step < STEPS.length) {
        setCurrentStep(step);
        stepTimerRef.current = setTimeout(advance, 8000);
      }
    };
    stepTimerRef.current = setTimeout(advance, 6000);
  };

  const stopStepAnimation = () => {
    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      toast.error('Please enter a topic for your reel');
      return;
    }

    setIsGenerating(true);
    setResult(null);
    startStepAnimation();

    try {
      const token = getUserData()?.token;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const response = await axios.post(
        apis.generateReel,
        { topic: topic.trim(), language, style, duration },
        { headers, timeout: 240000 }
      );

      stopStepAnimation();

      if (response.data?.success) {
        setResult(response.data.data);
        setCurrentStep(STEPS.length - 1);
        toast.success('🎬 Your Instagram Reel is ready!');
      } else {
        throw new Error(response.data?.message || 'Generation failed');
      }
    } catch (err) {
      stopStepAnimation();
      toast.error(err.response?.data?.message || err.message || 'Reel generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const extractPid = (url) => {
    if (!url || !url.includes('upload/')) return null;
    try {
      // Cloudinary URL: .../upload/(transformations)/v12345/public_id.jpg
      const parts = url.split('upload/')[1].split('/');
      // Skip the version part (starts with 'v') if it exists
      const startIndex = parts[0].startsWith('v') ? 0 : 1; 
      // If there are transformations, parts[0] might be 'w_1080...'
      // Usually, the URL is .../upload/v123456789/aisa/reels/xyz.jpg
      // Let's find the part that starts with 'v' and take the rest
      const vIndex = parts.findIndex(p => p.startsWith('v') && /v\d+/.test(p));
      const pidWithExt = parts.slice(vIndex + 1).join('/');
      return pidWithExt.split('.')[0];
    } catch (e) { return null; }
  };

  const handleReplaceScene = async (index, customPrompt = null) => {
    if (isReplacing !== null) return;
    
    setIsReplacing(index);
    const scene = result.script?.scenes?.[index];
    if (!scene) {
      toast.error('Scene data not found');
      setIsReplacing(null);
      return;
    }
    const promptToUse = customPrompt || scene.imagePrompt || `Scene ${index + 1} cinematic visual`;

    const toastId = `replace-${index}`;
    toast.loading('Regenerating scene image...', { id: toastId });

    try {
      const userData = getUserData();
      const token = userData?.token;
      
      if (!token) {
        toast.error('Please log in to replace scenes.', { id: toastId });
        setIsReplacing(null);
        return;
      }

      let newImageUrl = null;

      // Try backend first  
      try {
        const genRes = await axios.post(
          apis.imageGenerate,
          { prompt: promptToUse, aspectRatio: '9:16' },
          { 
            headers: { Authorization: `Bearer ${token}` },
            timeout: 60000 
          }
        );

        if (genRes.data?.success) {
          newImageUrl = genRes.data.data || genRes.data.imageUrl;
        }
      } catch (backendErr) {
        console.warn('[REPLACE] Backend image gen failed:', backendErr.response?.status, backendErr.message);
        // Fallback: generate directly via Pollinations from frontend
        try {
          toast.loading('Trying alternative image source...', { id: toastId });
          const safePrompt = encodeURIComponent((promptToUse + ', vertical 9:16, cinematic, no text').substring(0, 300));
          newImageUrl = `https://image.pollinations.ai/prompt/${safePrompt}?width=1080&height=1920&nologo=true&model=flux&seed=${Date.now() + index}`;
          // Verify the image loads (short test)
          await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = resolve;
            img.onerror = reject;
            img.src = newImageUrl;
            setTimeout(reject, 10000, new Error('Image load timeout'));
          });
        } catch (fallbackErr) {
          console.error('[REPLACE] Fallback also failed:', fallbackErr.message);
          toast.error('Could not generate new image. Try again later.', { id: toastId });
          setIsReplacing(null);
          return;
        }
      }

      if (!newImageUrl) {
        toast.error('No image returned. Try again.', { id: toastId });
        setIsReplacing(null);
        return;
      }

      // Update state with new image
      const newImageUrls = [...(result.imageUrls || [])];
      const newImagePids = [...(result.imagePids || [])];
      newImageUrls[index] = newImageUrl;
      
      // Try to extract PID for video URL rebuild
      const newPid = extractPid(newImageUrl);
      if (newPid) newImagePids[index] = newPid;

      // Re-construct video URL if we have all PIDs
      let newVideoUrl = result.videoUrl;
      if (newImagePids.length > 0 && newImagePids.every(Boolean)) {
        const cloudName = 'dcypjayli';
        const totalDur = parseInt(result.duration || duration) || 20;
        const slideDur = Math.max(1, Math.floor(totalDur / newImagePids.length));
        const baseTrans = 'w_1080,h_1920,b_black';
        const layers = newImagePids.map((pid, i) => {
          const encPid = pid.replace(/\//g, ':');
          const offset = i * slideDur;
          let layerStr = `l_image:${encPid},w_1080,h_1920,c_fill,e_zoompan/fl_layer_apply,so_${offset},du_${slideDur}`;
          if (result.script?.scenes?.[i]?.text) {
            const textOverlay = encodeURIComponent(result.script.scenes[i].text);
            layerStr += `/l_text:arial_65_bold_center:${textOverlay},co_white,w_880,c_fit/bo_4px_solid_black/fl_layer_apply,g_north,y_300,so_${offset},du_${slideDur}`;
          }
          return layerStr;
        });
        const chain = [baseTrans, ...layers].join('/');
        const finalBase = result.audioPid || newImagePids[0];
        newVideoUrl = `https://res.cloudinary.com/${cloudName}/video/upload/${chain}/${finalBase}.mp4?t=${Date.now()}`;
      }

      setResult(prev => ({
        ...prev,
        imageUrls: newImageUrls,
        imagePids: newImagePids,
        videoUrl: newVideoUrl
      }));

      toast.success('Scene replaced! ✅', { id: toastId });
    } catch (err) {
      console.error('[REPLACE] Unexpected error:', err);
      toast.error('Failed to replace image. Check console.', { id: toastId });
    } finally {
      setIsReplacing(null);
    }
  };

  const copyToClipboard = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'caption') {
        setCopiedCaption(true);
        setTimeout(() => setCopiedCaption(false), 2000);
      } else {
        setCopiedHashtags(true);
        setTimeout(() => setCopiedHashtags(false), 2000);
      }
      toast.success('Copied to clipboard!');
    } catch {
      toast.error('Failed to copy');
    }
  };

  const downloadFile = (url, filename) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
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
            x: [0, 100, 0],
            y: [0, -50, 0],
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] bg-blue-500/10 rounded-full blur-[120px]" 
        />
        <motion.div 
          animate={{
            scale: [1.2, 1, 1.2],
            x: [0, -100, 0],
            y: [0, 100, 0],
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute -bottom-[20%] -right-[10%] w-[60%] h-[60%] bg-indigo-500/10 rounded-full blur-[120px]" 
        />
      </div>

      <motion.div
        ref={containerRef}
        initial={{ scale: 0.95, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: 30, opacity: 0 }}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white dark:bg-zinc-900 rounded-[24px] shadow-[0_32px_128px_-16px_rgba(0,0,0,0.3)] border border-zinc-200 dark:border-white/10 flex flex-col no-scrollbar relative"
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
              transition={{ duration: 4, repeat: Infinity }}
              className="w-16 h-16 rounded-[20px] bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-xl shadow-blue-500/20 ring-4 ring-white/50 dark:ring-white/5"
            >
              <Video className="w-8 h-8 text-white" />
            </motion.div>
            <div>
              <h2 className="text-3xl font-black text-maintext tracking-tight mb-1">Insta Reel Maker</h2>
              <p className="text-subtext text-sm font-medium opacity-80">
                Generate a full Instagram Reel from a single idea
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-6">
            {['AI Voice', 'Visuals', 'Video', 'Hashtags', 'Caption'].map((p, i) => (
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
          
          {/* Topic Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-black text-maintext uppercase tracking-widest opacity-60">Reel Idea</label>
              <Sparkles className="w-4 h-4 text-blue-500" />
            </div>
            <div className="relative group">
              <textarea
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="Enter your reel idea (example: 5 facts about friendship)"
                disabled={isGenerating}
                className="w-full px-6 py-5 rounded-[20px] bg-surface/50 border border-border focus:border-blue-500/50 focus:ring-[6px] focus:ring-blue-500/5 outline-none text-maintext text-lg font-medium transition-all placeholder:text-subtext/30 disabled:opacity-50 min-h-[120px] resize-none pb-12"
              />
              <div className="absolute bottom-4 right-4 text-[10px] font-bold text-subtext/40 pointer-events-none">
                {topic.length} characters
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  onClick={() => !isGenerating && setTopic(s)}
                  className="px-4 py-2 rounded-xl bg-surface/80 border border-border text-xs font-bold text-subtext hover:border-blue-500/30 hover:text-blue-600 dark:hover:text-blue-400 transition-all hover:scale-105 active:scale-95"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Settings Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-black text-subtext uppercase tracking-widest opacity-60">
                <Languages className="w-3.5 h-3.5" /> Language
              </div>
              <div className="relative group">
                <select
                  value={language}
                  onChange={e => setLanguage(e.target.value)}
                  disabled={isGenerating}
                  className="w-full appearance-none px-4 py-3 rounded-xl bg-surface border border-border focus:border-blue-500/50 outline-none text-sm font-bold text-maintext cursor-pointer hover:bg-secondary/50 transition-all pr-10"
                >
                  {LANGUAGES.map(l => (
                    <option key={l.id} value={l.id}>{l.icon} {l.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-subtext pointer-events-none group-hover:text-blue-500 transition-colors" />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-black text-subtext uppercase tracking-widest opacity-60">
                <Palette className="w-3.5 h-3.5" /> Visual Style
              </div>
              <div className="relative group">
                <select
                  value={style}
                  onChange={e => setStyle(e.target.value)}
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
                <Clock className="w-3.5 h-3.5" /> Duration
              </div>
              <div className="relative group">
                <select
                  value={duration}
                  onChange={e => setDuration(e.target.value)}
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
            disabled={isGenerating || !topic.trim()}
            className={`w-full relative group overflow-hidden py-5 px-6 rounded-[20px] font-black text-lg flex items-center justify-center gap-3 transition-all shadow-[0_20px_40px_-12px_rgba(59,130,246,0.3)] ${
              isGenerating || !topic.trim()
                ? 'bg-zinc-200 dark:bg-zinc-800/80 cursor-not-allowed text-blue-500 opacity-80'
                : 'bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 text-white hover:scale-[1.01] active:scale-[0.98]'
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
                  <span>Creating Your Reel...</span>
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
                  <span>Generate Reel</span>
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
                  <Monitor className="w-4 h-4" /> AI Production Pipeline
                </h3>

                <div className="space-y-6 relative">
                  {STEPS.map((step, i) => (
                    <div key={step.id} className="relative flex items-center gap-6 group">
                      {/* Connector Line */}
                      {i < STEPS.length - 1 && (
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
                      <ImageIcon className="w-5 h-5 text-blue-500" /> Production Scenes
                    </h3>
                    <div className="px-3 py-1 bg-blue-500/10 text-blue-600 rounded-lg text-[10px] font-black uppercase tracking-wider">
                      {result.imageUrls?.filter(Boolean).length || 0} Scenes Generated
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {result.imageUrls?.filter(Boolean).map((url, i) => (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.1 }}
                        key={i} 
                        className="group relative aspect-[9/16] rounded-2xl overflow-hidden bg-surface border border-border cursor-pointer shadow-md hover:shadow-xl transition-all"
                      >
                        <img src={url} alt={`Scene ${i + 1}`} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                        
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-100 transition-opacity" />
                        
                        <div className="absolute top-3 left-3 px-2 py-1 bg-white/10 backdrop-blur-md rounded-md border border-white/20 text-[9px] font-black text-white uppercase tracking-widest">
                          Scene {i + 1}
                        </div>

                        <div className="absolute bottom-3 left-3 text-[10px] font-bold text-white/80 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                          <Clock className="w-3 h-3" /> 5.0s
                        </div>

                        {/* Hover Overlay Actions */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity translate-y-4 group-hover:translate-y-0 duration-300 px-3">
                          {editingScene?.index === i ? (
                            // Inline edit prompt input
                            <div className="w-full flex flex-col gap-2" onClick={e => e.stopPropagation()}>
                              <textarea
                                autoFocus
                                rows={3}
                                value={editingScene.prompt}
                                onChange={e => setEditingScene(prev => ({ ...prev, prompt: e.target.value }))}
                                className="w-full px-3 py-2 rounded-xl text-[10px] font-medium bg-black/80 backdrop-blur-xl text-white border border-white/30 resize-none focus:outline-none focus:border-blue-400"
                                placeholder="Describe the new image..."
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => {
                                    if (editingScene.prompt.trim()) {
                                      handleReplaceScene(i, editingScene.prompt.trim());
                                    }
                                    setEditingScene(null);
                                  }}
                                  className="flex-1 py-1.5 bg-blue-500 text-white rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1"
                                >
                                  {isReplacing === i ? <Loader2 className="w-3 h-3 animate-spin"/> : <Wand2 className="w-3 h-3" />} Generate
                                </button>
                                <button
                                  onClick={() => setEditingScene(null)}
                                  className="py-1.5 px-3 bg-black/40 text-white/60 rounded-lg text-[10px] font-black uppercase"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            // Default action buttons
                            <>
                              <button 
                                disabled={isReplacing !== null}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingScene({ index: i, prompt: result.script?.scenes?.[i]?.imagePrompt || '' });
                                }}
                                className="px-4 py-2 bg-white text-blue-600 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> Edit
                              </button>
                              <button 
                                disabled={isReplacing !== null}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleReplaceScene(i);
                                }}
                                className="px-4 py-2 bg-black/40 backdrop-blur-md text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 border border-white/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                              >
                                {isReplacing === i ? <Loader2 className="w-3 h-3 animate-spin"/> : <RefreshCw className="w-3.5 h-3.5" />} Replace
                              </button>
                            </>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Final Reel Player */}
                <div className="space-y-6">
                  <h3 className="text-lg font-black text-maintext tracking-tight flex items-center gap-3">
                    <Film className="w-5 h-5 text-indigo-500" /> Master Render
                  </h3>
                  
                  <div className="relative group rounded-[28px] overflow-hidden bg-zinc-950 border border-border shadow-2xl">
                    <video
                      src={result.videoUrl}
                      controls
                      className="w-full max-h-[600px] object-contain mx-auto"
                      playsInline
                    />
                    
                    {/* Premium Player Overlay Information */}
                    <div className="absolute top-6 left-6 flex flex-col gap-2 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="px-3 py-1.5 bg-black/40 backdrop-blur-xl rounded-full border border-white/10 text-[10px] font-black text-white uppercase tracking-[0.15em] flex items-center gap-2 w-fit">
                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" /> Final Render
                      </div>
                      <div className="px-3 py-1.5 bg-black/40 backdrop-blur-xl rounded-full border border-white/10 text-[10px] font-black text-white/70 uppercase tracking-[0.15em] flex items-center gap-2 w-fit">
                        {language} · {style} · {duration}s
                      </div>
                    </div>

                    <div className="absolute top-6 right-6 flex flex-col gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <button 
                        onClick={() => downloadFile(result.videoUrl, 'aisa_reel.mp4')}
                        className="w-12 h-12 rounded-full bg-white text-blue-600 flex items-center justify-center shadow-2xl hover:scale-110 active:scale-90 transition-all pointer-events-auto"
                      >
                        <Download className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Player Actions */}
                  <div className="grid grid-cols-3 gap-3">
                    <button 
                      onClick={handleGenerate}
                      className="flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-surface border border-border text-subtext hover:text-blue-600 font-bold text-xs transition-all hover:bg-blue-500/5"
                    >
                      <RotateCcw className="w-4 h-4" /> Regenerate
                    </button>
                    <button className="flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-surface border border-border text-subtext hover:text-indigo-600 font-bold text-xs transition-all hover:bg-indigo-500/5">
                      <Edit3 className="w-4 h-4" /> Edit Reel
                    </button>
                    <button 
                      onClick={() => downloadFile(result.videoUrl, 'aisa_reel.mp4')}
                      className="flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-600 text-white font-black text-xs transition-all shadow-xl shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98]"
                    >
                      <Download className="w-4 h-4" /> Download 4K
                    </button>
                  </div>
                </div>

                {/* Caption & Metadata Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Caption */}
                  <div className="bg-surface/50 dark:bg-zinc-800/50 backdrop-blur-md rounded-[24px] border border-border p-8 space-y-6">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black text-subtext uppercase tracking-[0.2em] flex items-center gap-3">
                        <Type className="w-4 h-4 text-blue-500" /> AI Meta Caption
                      </h4>
                      <button
                        onClick={() => copyToClipboard(result.caption, 'caption')}
                        className="p-2 rounded-lg text-blue-600 hover:bg-blue-500/10 transition-colors"
                      >
                        {copiedCaption ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-sm text-maintext leading-[1.8] font-medium opacity-90 first-letter:text-2xl first-letter:font-black first-letter:text-blue-600">
                      {result.caption}
                    </p>
                  </div>

                  {/* Hashtags */}
                  <div className="bg-surface/50 dark:bg-zinc-800/50 backdrop-blur-md rounded-[24px] border border-border p-8 space-y-6">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black text-subtext uppercase tracking-[0.2em] flex items-center gap-3">
                        <Hash className="w-4 h-4 text-indigo-500" /> Viral Hashtags
                      </h4>
                      <button
                        onClick={() => copyToClipboard(result.hashtags, 'hashtags')}
                        className="p-2 rounded-lg text-indigo-600 hover:bg-indigo-500/10 transition-colors"
                      >
                        {copiedHashtags ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {result.hashtags?.split(/\s+/).filter(h => h.startsWith('#')).map((tag, i) => (
                        <span key={i} className="px-3 py-1.5 bg-white dark:bg-zinc-900 rounded-xl text-xs font-bold text-maintext border border-border hover:border-blue-500/30 cursor-default transition-all">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer Action */}
                <button
                  onClick={() => { setResult(null); setTopic(''); }}
                  className="w-full py-5 rounded-[20px] bg-surface/50 border border-border border-dashed text-sm font-black text-subtext hover:bg-secondary hover:text-blue-600 transition-all flex items-center justify-center gap-3"
                >
                  <RotateCcw className="w-4 h-4" /> Start Over with New Concept
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default InstaReelMaker;
