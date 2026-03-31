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
  const [productUrl, setProductUrl] = useState('');
  const [productName, setProductName] = useState('');
  const [adStyle, setAdStyle] = useState('Neon Studio');
  const [adFormat, setAdFormat] = useState('insta_reel');
  const [productPhotos, setProductPhotos] = useState([]);

  const [isFetching, setIsFetching] = useState(false);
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

  const handleFetchProduct = async () => {
    if (!productUrl.trim()) {
      toast.error('Please enter a product URL');
      return;
    }

    setIsFetching(true);
    try {
      const token = getUserData()?.token;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const response = await axios.post(
        apis.generateAd,
        { action: 'fetch', productUrl: productUrl.trim() },
        { headers }
      );

      if (response.data?.success) {
        const { productName: fetchedName, imageUrls } = response.data.data;
        if (fetchedName) setProductName(fetchedName);
        if (imageUrls && imageUrls.length > 0) {
          // Convert fetched URLs to objects for consistent mapping
          const newPhotos = imageUrls.map(url => ({ dataUrl: url, name: 'Extracted' }));
          setProductPhotos(prev => [...prev, ...newPhotos].slice(0, 5));
        }
        toast.success('Product details fetched!');
      } else {
        throw new Error(response.data?.message || 'Fetch failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to fetch product details');
    } finally {
      setIsFetching(false);
    }
  };

  const handleGenerate = async () => {
    if (!productName.trim() && !productUrl.trim()) {
      toast.error('Please enter a product name or URL');
      return;
    }
    
    setIsGenerating(true);
    setResult(null);
    startStepAnimation();

    try {
      let currentPhotos = [...productPhotos];
      let currentName = productName.trim();

      // Auto-fetch if photos are missing but URL is present
      if (currentPhotos.length === 0 && productUrl.trim()) {
        toast.loading('Extracting product details...', { id: 'auto-fetch' });
        const token = getUserData()?.token;
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        const fetchResponse = await axios.post(
          apis.generateAd,
          { action: 'fetch', productUrl: productUrl.trim() },
          { headers }
        );

        toast.dismiss('auto-fetch');
        if (fetchResponse.data?.success) {
          const { productName: fetchedName, imageUrls } = fetchResponse.data.data;
          
          if (fetchedName && !currentName) {
            currentName = fetchedName;
            setProductName(currentName);
          }
          
          if (imageUrls && imageUrls.length > 0) {
            currentPhotos = imageUrls.map(url => ({ dataUrl: url, name: 'Extracted' }));
            setProductPhotos(currentPhotos);
          } else if (currentPhotos.length === 0) {
            throw new Error('No photos found on this page. Please upload one manually.');
          }
        } else {
          throw new Error('Could not read product details. Please enter name and photos manually.');
        }
      }

      if (!currentName) {
        throw new Error('Missing product name. Please enter it manually.');
      }
      if (currentPhotos.length === 0) {
        throw new Error('Missing product photo. Please upload one or provide a valid URL.');
      }
      const token = getUserData()?.token;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const response = await axios.post(
        apis.generateAd,
        {
          productName: currentName,
          adStyle,
          adFormat,
          productPhoto: currentPhotos[0].dataUrl,
          extraPhotos: currentPhotos.slice(1).map(p => p.dataUrl),
        },
        { headers, timeout: 600000 }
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
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white/80 dark:bg-zinc-900/80 backdrop-blur-2xl rounded-[40px] shadow-[0_32px_128px_-16px_rgba(0,0,0,0.5)] border border-white/20 dark:border-white/10 flex flex-col no-scrollbar relative"
      >
        {/* Header */}
        <div className="sticky top-0 z-30 p-10 pb-8 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl border-b border-black/5 dark:border-white/5">
          <button
            onClick={onClose}
            className="absolute top-8 right-8 w-12 h-12 rounded-full bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 backdrop-blur-md flex items-center justify-center text-maintext transition-all z-20 group"
          >
            <X className="w-6 h-6 group-hover:rotate-90 transition-transform" />
          </button>

          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-[28px] bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 flex items-center justify-center shadow-2xl shadow-blue-500/30 ring-8 ring-blue-500/10">
              <ShoppingBag className="w-10 h-10 text-white" />
            </div>
            <div>
              <h2 className="text-4xl font-black text-maintext tracking-tighter mb-2 italic">E-Com Studio</h2>
              <p className="text-subtext text-base font-bold opacity-70 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-500" /> Professional AI Ad Creation
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mt-8">
            {['Cinema Ready', 'Product First', 'Multi-Format', 'Veo 3 Engine'].map((p, i) => (
              <span key={p} className="px-4 py-1.5 bg-blue-500/5 dark:bg-white/5 rounded-xl text-blue-600 dark:text-blue-400 text-[11px] font-black uppercase tracking-[0.2em] border border-blue-500/10 dark:border-white/10 transition-all hover:bg-blue-500/10">
                {p}
              </span>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-8 space-y-8">
          {!result && (
            <div className="space-y-8">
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

                {/* Product Source */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black text-subtext uppercase tracking-widest opacity-60">2. Product Source</label>
                    <div className="flex gap-2">
                       <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest bg-blue-500/5 px-2 py-0.5 rounded">URL AUTO-FILL</span>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="relative group flex-1">
                      <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                        <Globe className="w-5 h-5 text-subtext/40 group-focus-within:text-blue-500 transition-colors" />
                      </div>
                      <input
                        type="text"
                        value={productUrl}
                        onChange={e => setProductUrl(e.target.value)}
                        placeholder="Paste Amazon, Wikipedia, or Store URL..."
                        className="w-full pl-14 pr-6 py-4 rounded-2xl bg-surface/50 border border-border focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 outline-none text-maintext font-bold transition-all placeholder:text-subtext/30"
                        disabled={isGenerating || isFetching}
                      />
                    </div>
                    <button
                      onClick={handleFetchProduct}
                      disabled={isFetching || isGenerating || !productUrl.trim()}
                      className="px-6 rounded-2xl bg-secondary hover:bg-secondary/80 text-maintext font-black text-xs transition-all flex items-center gap-2 group border border-border"
                    >
                      {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4 text-orange-500 group-hover:scale-125 transition-transform" />}
                      {isFetching ? 'Fetching...' : 'Fetch'}
                    </button>
                  </div>

                  <div className="relative group">
                    <input
                      type="text"
                      value={productName}
                      onChange={e => setProductName(e.target.value)}
                      placeholder="Product Name (e.g. Nike Air Max)"
                      className="w-full px-6 py-4 rounded-2xl bg-surface/50 border border-border focus:border-blue-500/50 outline-none text-maintext font-bold transition-all placeholder:text-subtext/30"
                      disabled={isGenerating || isFetching}
                    />
                  </div>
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
                disabled={isGenerating || (!productUrl.trim() && (!productName.trim() || productPhotos.length === 0))}
                className={`w-full py-5 rounded-[22px] font-black text-lg flex items-center justify-center gap-3 transition-all shadow-xl ${isGenerating || (!productUrl.trim() && (!productName.trim() || productPhotos.length === 0))
                  ? 'bg-zinc-200 dark:bg-zinc-800/80 cursor-not-allowed text-blue-500 opacity-80'
                  : 'bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 text-white hover:scale-[1.01] active:scale-[0.98] shadow-blue-500/20 shadow-blue-500/10'
                  }`}
              >
                {isGenerating ? (
                  <><Loader2 className="w-6 h-6 animate-spin" /><span>Generating Your Ad...</span></>
                ) : (
                  <><Wand2 className="w-6 h-6" /><span>Generate Product Ad</span></>
                )}
              </button>
            </div>
          )}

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
                  <h3 className="text-2xl font-black flex items-center gap-3"><Sparkles className="text-blue-500 w-6 h-6" /> Your Promo is Ready!</h3>
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        result.forEach((res, i) => {
                          setTimeout(() => downloadFile(res.videoUrl, `variation_${i + 1}_ad.mp4`), i * 500);
                        });
                      }}
                      className="py-3 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-sm transition-all shadow-xl shadow-blue-500/30 hover:scale-[1.05] flex items-center gap-2 active:scale-95"
                    >
                      <Download className="w-5 h-5" /> Download Ad
                    </button>
                    <button
                      onClick={() => { setResult(null); setProductName(''); setProductPhotos([]); }}
                      className="py-3 px-6 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 text-subtext hover:text-blue-600 font-black text-sm transition-all flex items-center gap-2 active:scale-95"
                    >
                      <RotateCcw className="w-5 h-5" /> New Run
                    </button>
                  </div>
                </div>

                <div className="max-w-xl mx-auto space-y-8">
                  {result.map((variation, idx) => (
                    <div key={idx} className="bg-white/50 dark:bg-zinc-800/50 backdrop-blur-xl rounded-[40px] border border-black/5 dark:border-white/10 p-8 space-y-8 hover:border-blue-500/30 transition-all flex flex-col shadow-2xl">
                      <div className="flex justify-between items-center px-2">
                        <span className="text-[11px] font-black uppercase text-blue-600 bg-blue-500/10 px-4 py-1.5 rounded-xl border border-blue-500/20 tracking-widest">VE-3 PRO GENERATION</span>
                        <div className="flex items-center gap-2 text-[11px] font-black text-subtext uppercase tracking-widest bg-black/5 dark:bg-white/5 px-4 py-1.5 rounded-xl">
                          <Palette className="w-3.5 h-3.5" /> {variation.style}
                        </div>
                      </div>

                      <div className="relative group rounded-[32px] overflow-hidden bg-black shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 flex items-center justify-center">
                        <video
                          id={`video-${idx}`}
                          src={variation.videoUrl}
                          className="w-full aspect-[4/5] object-cover"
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
                            className="w-24 h-24 rounded-full bg-blue-600/90 text-white flex items-center justify-center shadow-[0_0_60px_rgba(59,130,246,0.6)] border-4 border-white/20 backdrop-blur-sm"
                          >
                            <Play className="w-12 h-12 fill-current" />
                          </motion.div>
                          <p className="absolute bottom-12 text-white text-xs font-black uppercase tracking-[0.3em] opacity-80 bg-black/20 backdrop-blur-md px-4 py-2 rounded-full">Reveal Sound</p>
                        </div>

                        <div className="absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                          <button
                            onClick={() => downloadFile(variation.videoUrl, `aisa_ad.mp4`)}
                            className="w-12 h-12 bg-white text-blue-600 rounded-full flex items-center justify-center hover:scale-110 active:scale-90 transition-all shadow-[0_10px_30px_rgba(0,0,0,0.3)]"
                          >
                            <Download className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-6 px-2">
                        <div className="p-6 rounded-3xl bg-blue-500/5 dark:bg-white/5 border border-blue-500/10 dark:border-white/10">
                          <p className="text-[11px] text-blue-500 uppercase font-black mb-2 tracking-[0.2em] opacity-80">🔥 AI Viral Hook</p>
                          <p className="text-xl text-maintext font-black leading-tight tracking-tight">{variation.hook}</p>
                        </div>

                        <div className="space-y-4">
                           <div className="flex items-center gap-4">
                             <div className="flex-1">
                               <p className="text-[11px] text-subtext uppercase font-black mb-1.5 tracking-widest opacity-60">Headline</p>
                               <p className="text-lg text-maintext font-black tracking-tight">{variation.headline}</p>
                             </div>
                             <div className="px-5 py-2.5 bg-secondary/80 dark:bg-white/10 rounded-2xl border border-black/5 dark:border-white/10">
                               <p className="text-[10px] text-subtext uppercase font-black mb-0.5 opacity-60">CTA</p>
                               <span className="text-xs font-black text-blue-600 dark:text-blue-400">{variation.cta || 'SHOP NOW'}</span>
                             </div>
                           </div>

                           <div>
                              <p className="text-[11px] text-subtext uppercase font-black mb-2 tracking-widest opacity-60">Social Caption</p>
                              <div className="group relative p-5 rounded-3xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 hover:border-blue-500/30 transition-all">
                                <p className="text-sm text-subtext font-bold leading-relaxed line-clamp-4 pr-10 italic">
                                  {variation.caption}
                                  <br/>
                                  <span className="text-blue-500 not-italic block mt-2">{variation.hashtags}</span>
                                </p>
                                <button
                                  onClick={() => copyToClipboard(`${variation.caption}\n\n${variation.hashtags}`, 'cap')}
                                  className="absolute top-4 right-4 p-2.5 bg-white dark:bg-zinc-800 border border-black/10 dark:border-white/10 rounded-xl text-blue-600 shadow-sm hover:scale-110 transition-transform active:scale-95"
                                >
                                  <Copy className="w-4 h-4" />
                                </button>
                              </div>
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
