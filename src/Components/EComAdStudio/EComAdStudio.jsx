import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, X, ShoppingBag, Tag, Hash, Copy, Download, Check,
  Loader2, ChevronDown, Sparkles, Image as ImageIcon,
  Upload, Globe, Zap, RefreshCw, Layers, Plus, Trash2,
  Package, Palette, Monitor, Wand2, Star, RotateCcw, Smartphone
} from 'lucide-react';
import axios from 'axios';
import { apis } from '../../types';
import toast from 'react-hot-toast';
import { getUserData } from '../../userStore/userData';

const AD_STEPS = [
  { id: 'upload', icon: <Package className="w-4 h-4" />, label: 'Processing product photos' },
  { id: 'bg', icon: <ImageIcon className="w-4 h-4" />, label: 'Generating AI background' },
  { id: 'merge', icon: <Layers className="w-4 h-4" />, label: 'Merging products with scene' },
  { id: 'copy', icon: <Star className="w-4 h-4" />, label: 'Crafting marketing copy' },
];

const STYLES = [
  { id: 'Neon Studio', label: 'Neon Studio', icon: '🌈' },
  { id: 'Luxury Gold', label: 'Luxury Gold', icon: '👑' },
  { id: 'Snowy Mountain', label: 'Snowy Mountain', icon: '🏔️' },
  { id: 'Minimal White', label: 'Minimal White', icon: '⚪' },
  { id: 'Dark Premium', label: 'Dark Premium', icon: '🖤' },
];

const FORMATS = [
  { id: 'insta_post', label: 'Instagram Post', desc: '1:1 ratio', icon: <ImageIcon className="w-4 h-4" /> },
  { id: 'insta_reel', label: 'Instagram Reel', desc: '9:16 vertical', icon: <Smartphone className="w-4 h-4" /> },
  { id: 'yt_ad', label: 'YouTube Ad', desc: '16:9 widescreen', icon: <Monitor className="w-4 h-4" /> },
  { id: 'yt_shorts', label: 'YouTube Shorts', desc: '9:16 vertical', icon: <Smartphone className="w-4 h-4" /> },
  { id: 'fb_ad', label: 'Facebook Ad', desc: '4:5 ratio', icon: <ImageIcon className="w-4 h-4" /> },
];

const EComAdStudio = ({ onClose }) => {
  const [productName, setProductName] = useState('');
  const [adStyle, setAdStyle] = useState('Neon Studio');
  const [adFormat, setAdFormat] = useState('insta_reel');
  const [productPhotos, setProductPhotos] = useState([]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [result, setResult] = useState(null);

  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedHashtags, setCopiedHashtags] = useState(false);

  const fileInputRef = useRef(null);
  const stepTimerRef = useRef(null);

  const startStepAnimation = () => {
    let step = 0;
    setCurrentStep(0);
    const advance = () => {
      step++;
      if (step < AD_STEPS.length) {
        setCurrentStep(step);
        stepTimerRef.current = setTimeout(advance, 5000);
      }
    };
    stepTimerRef.current = setTimeout(advance, 4000);
  };

  const stopStepAnimation = () => {
    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    const remaining = 5 - productPhotos.length;
    const toAdd = files.slice(0, remaining);

    toAdd.forEach(file => {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is too large (max 5MB)`);
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setProductPhotos(prev => [...prev, { dataUrl: reader.result, name: file.name }]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removePhoto = (index) => {
    setProductPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const handleGenerate = async () => {
    if (!productName.trim()) {
      toast.error('Please enter product name');
      return;
    }
    if (productPhotos.length === 0) {
      toast.error('Please upload at least one product photo');
      return;
    }

    setIsGenerating(true);
    setResult(null);
    startStepAnimation();

    try {
      const token = getUserData()?.token;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const response = await axios.post(
        apis.generateAd,
        {
          productName: productName.trim(),
          adStyle,
          adFormat, // Added ad format
          productPhoto: productPhotos[0].dataUrl,
          extraPhotos: productPhotos.slice(1).map(p => p.dataUrl),
        },
        { headers, timeout: 180000 }
      );

      stopStepAnimation();

      if (response.data?.success) {
        setResult(response.data.data);
        setCurrentStep(AD_STEPS.length - 1);
        toast.success('🚀 Your E-Commerce Ad is ready!');
      } else {
        throw new Error(response.data?.message || 'Generation failed');
      }
    } catch (err) {
      stopStepAnimation();
      toast.error(err.response?.data?.message || err.message || 'Ad generation failed');
    } finally {
      setIsGenerating(false);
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
      {/* Background Gradients */}
      <div className="absolute inset-0 z-[-1] overflow-hidden pointer-events-none">
        <motion.div
          animate={{ scale: [1, 1.1, 1], rotate: [0, 90, 0] }}
          transition={{ duration: 15, repeat: Infinity }}
          className="absolute -top-[10%] -right-[10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-[100px]"
        />
        <motion.div
          animate={{ scale: [1.1, 1, 1.1], rotate: [0, -90, 0] }}
          transition={{ duration: 18, repeat: Infinity }}
          className="absolute -bottom-[10%] -left-[10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[100px]"
        />
      </div>

      <motion.div
        initial={{ scale: 0.95, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: 30, opacity: 0 }}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white dark:bg-zinc-900 rounded-[32px] shadow-[0_32px_128px_-16px_rgba(0,0,0,0.3)] border border-zinc-200 dark:border-white/10 flex flex-col no-scrollbar relative"
      >
        {/* Header */}
        <div className="sticky top-0 z-30 p-8 pb-6 bg-white dark:bg-zinc-900 border-b border-zinc-100 dark:border-white/5">
          <button
            onClick={onClose}
            className="absolute top-6 right-6 w-10 h-10 rounded-full bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center text-maintext transition-all z-20 group"
          >
            <X className="w-5 h-5 group-hover:rotate-90 transition-transform" />
          </button>

          <div className="flex items-start gap-5">
            <div className="w-16 h-16 rounded-[22px] bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-xl shadow-blue-500/20 ring-4 ring-white/50 dark:ring-white/5">
              <ShoppingBag className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-black text-maintext tracking-tight mb-1">E-Com Ad Studio</h2>
              <p className="text-subtext text-sm font-medium opacity-80">
                Transform product photos into professional ads
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-6">
            {['AI Scene', 'Product Fit', 'Copywriting', 'Viral Hooks'].map((p, i) => (
              <span key={p} className="px-3 py-1 bg-blue-500/5 dark:bg-white/5 rounded-full text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest border border-blue-500/10 dark:border-white/10">
                {p}
              </span>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-8 space-y-8">

          <div className="space-y-6">
            {/* Ad Format Selector */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-black text-subtext uppercase tracking-widest opacity-60">1. Ad Format</label>
                <Monitor className="w-4 h-4 text-blue-500" />
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                {FORMATS.map(f => (
                  <button
                    key={f.id}
                    onClick={() => setAdFormat(f.id)}
                    className={`flex flex-col items-center justify-center p-3 gap-2 rounded-2xl border-2 transition-all ${adFormat === f.id
                      ? 'bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-500/20 scale-[1.02] z-10'
                      : 'bg-surface/50 border-border text-subtext hover:border-blue-500/30'
                      }`}
                    disabled={isGenerating}
                  >
                    <span>{f.icon}</span>
                    <span className="text-[10px] font-black uppercase tracking-wider text-center">{f.label}</span>
                    <span className="text-[9px] opacity-70">{f.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Product Name */}
            <div className="space-y-3">
              <label className="text-[10px] font-black text-subtext uppercase tracking-widest opacity-60">2. Product Name</label>
              <input
                type="text"
                value={productName}
                onChange={e => setProductName(e.target.value)}
                placeholder="e.g. Nike Air Max, Apple Watch Series 9"
                className="w-full px-6 py-4 rounded-2xl bg-surface/50 border border-border focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 outline-none text-maintext font-bold transition-all placeholder:text-subtext/30 disabled:opacity-50"
                disabled={isGenerating}
              />
            </div>

            {/* Ad Style */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-black text-subtext uppercase tracking-widest opacity-60">3. Ad Style & Mood</label>
                <Palette className="w-4 h-4 text-blue-500" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {STYLES.map(style => (
                  <button
                    key={style.id}
                    onClick={() => setAdStyle(style.id)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-2xl border-2 transition-all ${adStyle === style.id
                      ? 'bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-500/20 scale-[1.02]'
                      : 'bg-surface/50 border-border text-subtext hover:border-blue-500/30'
                      }`}
                    disabled={isGenerating}
                  >
                    <span className="text-lg">{style.icon}</span>
                    <span className="text-xs font-black uppercase tracking-wider">{style.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Photo Upload Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-black text-subtext uppercase tracking-widest opacity-60">
                  4. Product Photos ({productPhotos.length}/5)
                </label>
                {productPhotos.length < 5 && !isGenerating && (
                  <button onClick={() => fileInputRef.current?.click()} className="text-[10px] font-black text-blue-600 hover:opacity-80 transition-opacity uppercase tracking-widest flex items-center gap-1">
                    <Plus className="w-3 h-3" /> Add More
                  </button>
                )}
              </div>

              {productPhotos.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {productPhotos.map((photo, i) => (
                    <motion.div
                      layout
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      key={i}
                      className="group relative aspect-square rounded-2xl overflow-hidden shadow-lg border-2 border-border"
                    >
                      <img src={photo.dataUrl} alt="Product" className="w-full h-full object-cover" />
                      {i === 0 && <div className="absolute top-2 left-2 px-1.5 py-0.5 bg-blue-600 text-white text-[8px] font-black rounded-md uppercase">Hero</div>}
                      <button
                        onClick={() => removePhoto(i)}
                        className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-lg hover:scale-110"
                        disabled={isGenerating}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                  {productPhotos.length < 5 && !isGenerating && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="aspect-square rounded-2xl border-2 border-dashed border-border hover:border-blue-500/50 bg-surface/50 flex flex-col items-center justify-center text-subtext hover:text-blue-600 transition-all group"
                    >
                      <Plus className="w-6 h-6 group-hover:scale-125 transition-transform" />
                    </button>
                  )}
                </div>
              ) : (
                <div
                  onClick={() => !isGenerating && fileInputRef.current?.click()}
                  className="border-3 border-dashed border-border hover:border-blue-500/30 bg-surface/30 rounded-[24px] p-12 flex flex-col items-center justify-center cursor-pointer transition-all group"
                >
                  <div className="w-16 h-16 rounded-full bg-blue-500/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Upload className="w-8 h-8 text-blue-500" />
                  </div>
                  <p className="text-lg font-black text-maintext">Upload Product Photos</p>
                  <p className="text-xs text-subtext font-medium mt-2 opacity-60">PNG or JPG up to 5MB each · Up to 5 photos</p>
                </div>
              )}

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/*"
                multiple
                disabled={isGenerating}
              />
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !productName.trim() || productPhotos.length === 0}
            className={`w-full py-5 rounded-[22px] font-black text-lg flex items-center justify-center gap-3 transition-all shadow-xl ${isGenerating || !productName.trim() || productPhotos.length === 0
              ? 'bg-zinc-200 dark:bg-zinc-800/80 cursor-not-allowed text-blue-500 opacity-80'
              : 'bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 text-white hover:scale-[1.01] active:scale-[0.98] shadow-blue-500/20'
              }`}
          >
            {isGenerating ? (
              <><Loader2 className="w-6 h-6 animate-spin" /><span>Generating Your Ad...</span></>
            ) : (
              <><Wand2 className="w-6 h-6" /><span>Generate Product Ad</span></>
            )}
          </button>

          {/* Progress Workflow */}
          <AnimatePresence>
            {isGenerating && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="bg-blue-500/5 dark:bg-white/5 border border-blue-500/10 dark:border-white/10 rounded-[28px] p-8"
              >
                <div className="space-y-6">
                  {AD_STEPS.map((step, i) => (
                    <div key={i} className="flex items-center gap-5">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${i === currentStep
                        ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-600/30 scale-110'
                        : i < currentStep ? 'bg-green-500 border-green-500 text-white' : 'bg-surface border-border text-subtext/20'
                        }`}>
                        {i < currentStep ? <Check className="w-5 h-5" /> : i === currentStep ? <Loader2 className="w-5 h-5 animate-spin" /> : step.icon}
                      </div>
                      <div className="flex-1">
                        <p className={`text-sm font-black uppercase tracking-widest ${i === currentStep ? 'text-maintext' : i < currentStep ? 'text-subtext' : 'text-subtext/30'}`}>
                          {step.label}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Results Panel */}
          <AnimatePresence>
            {result && Array.isArray(result) && !isGenerating && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-10"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black flex items-center gap-2"><Sparkles className="text-blue-500 w-5 h-5" /> 5 Ad Variations Ready!</h3>
                  <div className="flex gap-4">
                    <button
                      onClick={() => {
                        result.forEach((res, i) => {
                          setTimeout(() => downloadFile(res.videoUrl, `variation_${i + 1}_ad.mp4`), i * 500);
                        });
                      }}
                      className="py-2.5 px-5 rounded-[12px] bg-gradient-to-r from-blue-700 to-indigo-600 text-white font-black text-xs transition-all shadow-lg hover:scale-[1.05] flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" /> Download All
                    </button>
                    <button
                      onClick={() => { setResult(null); setProductName(''); setProductPhotos([]); }}
                      className="py-2.5 px-5 rounded-[12px] bg-surface/50 border border-border text-subtext hover:text-blue-600 font-black text-xs transition-all flex items-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" /> New Run
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {result.map((variation, idx) => (
                    <div key={idx} className="bg-surface/50 dark:bg-zinc-800/50 backdrop-blur-md rounded-[28px] border border-border p-4 space-y-4 hover:border-blue-500/30 transition-all flex flex-col">
                      <div className="flex justify-between items-center mb-2 px-2">
                        <span className="text-[10px] font-black uppercase text-blue-600 bg-blue-500/10 px-2 py-1 rounded border border-blue-500/20">Variation {idx + 1}</span>
                        <span className="text-[10px] font-black text-subtext truncate max-w-[120px]">{variation.style}</span>
                      </div>

                      <div className="relative group rounded-[20px] overflow-hidden bg-black border border-border flex items-center justify-center">
                        <video
                          id={`video-${idx}`}
                          src={variation.videoUrl}
                          className="w-full aspect-square object-contain max-h-[400px]"
                          loop
                          muted
                          controls
                          onPlay={() => {
                            const o = document.getElementById(`overlay-${idx}`);
                            if (o) o.style.display = 'none';
                          }}
                          onPause={() => {
                            const o = document.getElementById(`overlay-${idx}`);
                            if (o) o.style.display = 'flex';
                          }}
                          onError={(e) => {
                            console.error("Video play error:", e);
                            toast.error(`Variation ${idx + 1} failed to load`);
                          }}
                        />

                        {/* Play Icon Overlay */}
                        <div
                          className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-100 group-hover:bg-black/60 transition-all cursor-pointer z-20"
                          id={`overlay-${idx}`}
                          onClick={(e) => {
                            const v = document.getElementById(`video-${idx}`);
                            if (v) {
                              v.muted = false;
                              v.play();
                            }
                          }}
                        >
                          <motion.div
                            whileHover={{ scale: 1.15 }}
                            whileTap={{ scale: 0.9 }}
                            className="w-20 h-20 rounded-full bg-blue-600/90 text-white flex items-center justify-center shadow-[0_0_50px_rgba(59,130,246,0.5)] border-2 border-white/20"
                          >
                            <Play className="w-10 h-10 fill-current" />
                          </motion.div>
                          <p className="absolute bottom-10 text-white text-[10px] font-black uppercase tracking-widest opacity-80">Click to Play with Sound</p>
                        </div>

                        <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                          <button
                            onClick={() => downloadFile(variation.videoUrl, `variation_${idx + 1}_ad.mp4`)}
                            className="w-10 h-10 bg-white text-blue-600 rounded-full flex items-center justify-center hover:scale-110 active:scale-90 transition-all shadow-xl"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3 px-2 flex-grow">
                        <div>
                          <p className="text-[10px] text-subtext uppercase font-black mb-1 opacity-70">Viral Hook</p>
                          <p className="text-sm text-maintext font-bold text-blue-500">{variation.hook}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-subtext uppercase font-black mb-1 opacity-70">Headline</p>
                          <p className="text-sm text-maintext font-bold">{variation.headline}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-subtext uppercase font-black mb-1 opacity-70">Caption</p>
                          <div className="flex gap-2">
                            <p className="text-xs text-subtext leading-relaxed line-clamp-3 flex-grow">{variation.caption}</p>
                            <button onClick={() => copyToClipboard(variation.caption, 'cap')} className="p-1.5 h-fit bg-surface border border-border rounded text-blue-500 flex-shrink-0">
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default EComAdStudio;
