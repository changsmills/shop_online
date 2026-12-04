// src/components/ProductGallery.jsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom'; // 🔥 ONGEZA HII
import { createPortal } from 'react-dom';
import { Maximize2, X, ChevronLeft, ChevronRight, Play, Pause, Volume2, VolumeX, Maximize, Home } from 'lucide-react';

// 1. Tunatumia React.memo ili isirender upya kama 'product' haijabadilika
const ProductGallery = React.memo(({ product }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [bgPos, setBgPos] = useState('0% 0%');
  const [isZooming, setIsZooming] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // ========== STATE ZA VIDEO PLAYER ==========
  const [mediaType, setMediaType] = useState('photos');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const videoRef = useRef(null);
  const thumbsContainerRef = useRef(null);
  
  // ========== PREPARE MEDIA LIST (Tumia useMemo) ==========
  const mediaList = useMemo(() => {
    if (!product?.media_list) return [];
    return [...product.media_list]
      .filter(item => item?.url)
      .sort((a, b) => {
        if (a.type === 'video') return 1;
        if (b.type === 'video') return -1;
        return (a.display_order || 0) - (b.display_order || 0);
      });
  }, [product?.media_list]);
  
  const videoItem = mediaList.find(item => item.type === 'video');
  const photoItems = mediaList.filter(item => item.type !== 'video');
  
  // ========== RESET MEDIA TYPE ==========
  useEffect(() => {
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      if (videoItem) {
        setMediaType('video');
      } else {
        setMediaType('photos');
      }
    }
    setPhotoIndex(0);
  }, [product?.id, videoItem]);

  const nextImage = (e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % mediaList.length);
    if (mediaType === 'photos' && photoItems.length > 0) {
      setPhotoIndex((prev) => (prev + 1) % photoItems.length);
    }
  };

  const prevImage = (e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + mediaList.length) % mediaList.length);
    if (mediaType === 'photos' && photoItems.length > 0) {
      setPhotoIndex((prev) => (prev - 1 + photoItems.length) % photoItems.length);
    }
  };

  // ========== VIDEO PLAYER HANDLERS ==========
  const handlePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleFullscreen = () => {
    if (videoRef.current) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      }
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeek = (e) => {
    const newTime = (e.target.value / 100) * duration;
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const formatTime = (seconds) => {
    if (isNaN(seconds)) return "00:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (isModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; }; // Clean up
  }, [isModalOpen]);

  // ========== MOUSE ZOOM HANDLERS ==========
  const handleMouseMove = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    const clampedX = Math.max(0, Math.min(100, x));
    const clampedY = Math.max(0, Math.min(100, y));
    setBgPos(`${clampedX}% ${clampedY}%`);
  };

  const handleTouchMove = (e) => {
    const touch = e.touches[0];
    if (!touch) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((touch.clientX - left) / width) * 100;
    const y = ((touch.clientY - top) / height) * 100;
    const clampedX = Math.max(0, Math.min(100, x));
    const clampedY = Math.max(0, Math.min(100, y));
    setBgPos(`${clampedX}% ${clampedY}%`);
    setIsZooming(true);
  };

  const handleTouchEnd = () => {
    setIsZooming(false);
  };

  if (!product || mediaList.length === 0) {
    return <div className="p-10 text-center text-gray-500">Inapakia...</div>;
  }

  const currentPhoto = photoItems[photoIndex];
  const currentMedia = mediaList[currentIndex];
  const progressPercent = duration ? (currentTime / duration) * 100 : 0;

  return (
    <>
      {/* ===== DESKTOP VIEW ===== */}
      <div className="hidden md:block max-w-[1000px] mx-auto p-5 bg-white dark:bg-black font-sans">

        {/* 🔥 BREADCRUMBS LINE */}
        <div className="flex items-center flex-wrap gap-2 text-xs md:text-sm text-gray-500 dark:text-gray-400 mb-6 px-2">
          <Link to="/" className="flex items-center gap-1 hover:text-brand-orange transition-colors">
            <Home size={14} /> Home
          </Link>
          <span>/</span>
          {/* Tunatumia sub_category_name kama Categories, na leaf_category_name kama Leaf */}
          <Link to={`/category/${product?.sub_category_id}`} className="hover:text-brand-orange transition-colors">
            {product?.sub_category_name || "Categories"}
          </Link>
          <span>/</span>
          <Link to={`/category/${product?.leaf_category_id}`} className="hover:text-brand-orange transition-colors">
            {product?.leaf_category_name || "Sub-category"}
          </Link>
          <span>/</span>
          <span className="text-gray-800 dark:text-gray-200 font-medium truncate max-w-[200px]">
            {product?.name || "Product Name"}
          </span>
        </div>

        <div className="flex gap-5 mb-10 items-start">
          
          {/* Thumbnails Wrapper */}
          <div className="w-[100px] shrink-0 h-[380px] flex flex-col relative group">  
            {/* Up Arrow */}
            {mediaList.length > 4 && (
              <button 
                onClick={() => thumbsContainerRef.current?.scrollBy({ top: -150, behavior: 'smooth' })}
                className="absolute top-0 left-1/2 -translate-x-1/2 z-20 bg-white/90 dark:bg-black/90 shadow-md border border-gray-200 dark:border-gray-700 rounded-full p-1 hover:bg-brand-orange hover:text-white transition-all opacity-0 group-hover:opacity-100"
              >
                <ChevronLeft size={16} className="rotate-90" />
              </button>
            )}

            <div 
              ref={thumbsContainerRef}
              className="flex flex-col items-center gap-3 overflow-y-auto custom-scrollbar-hide h-full py-8 px-0 w-full"
            >
              {mediaList.map((item, i) => (
                <div 
                  key={i} 
                  className={`w-[70px] h-[70px] shrink-0 rounded-lg overflow-hidden cursor-pointer transition-all duration-200 border-2 relative flex items-center justify-center ${currentIndex === i ? 'border-brand-orange scale-105 shadow-md' : 'border-gray-200 hover:border-brand-orange'}`}
                  onMouseEnter={() => setCurrentIndex(i)}
                >
                  {item.type === 'video' && (
                    <div className="absolute z-20 bg-black/50 text-white p-1 rounded">▶️</div>
                  )}
                  <img 
                    src={item.type === 'video' ? `${item.url}#t=0.5` : item.url} 
                    alt={`Thumb ${i}`} 
                    className="w-full h-full object-cover" 
                  />
                  <div className="absolute inset-0 bg-black opacity-5 pointer-events-none"></div>
                </div>
              ))}
            </div>

            {/* Down Arrow */}
            {mediaList.length > 4 && (
              <button 
                onClick={() => thumbsContainerRef.current?.scrollBy({ top: 150, behavior: 'smooth' })}
                className="absolute bottom-0 left-1/2 -translate-x-1/2 z-20 bg-white/90 dark:bg-black/90 shadow-md border border-gray-200 dark:border-gray-700 rounded-full p-1 hover:bg-brand-orange hover:text-white transition-all opacity-0 group-hover:opacity-100"
              >
                <ChevronLeft size={16} className="-rotate-90" />
              </button>
            )}
          </div>

          {/* Main Stage */}
          <div className="flex-1 flex items-center gap-8">
            {/* 🔥 AOS IMEWEKWA HAPA KWENYE PICHA KUU YA DESKTOP */}
            <div 
              data-aos="fade-up"
              className="relative w-[380px] h-[380px] bg-white dark:bg-[#0a0a0a] rounded-xl border border-gray-100 dark:border-gray-800 overflow-hidden flex items-center justify-center"
            >
              <div className="w-full h-full flex items-center justify-center relative cursor-zoom-in">
                {currentMedia?.type === 'video' ? (
                  <video key={currentMedia.url} src={currentMedia.url} controls autoPlay muted className="max-w-full max-h-full object-contain" />
                ) : (
                  <div 
                    className="w-full h-full relative"
                    onMouseMove={handleMouseMove}
                    onMouseEnter={() => setIsZooming(true)}
                    onMouseLeave={() => setIsZooming(false)}
                    onClick={() => setIsModalOpen(true)}
                  >
                    <img src={currentMedia?.url} alt={product.name} className="w-full h-full object-contain" />
                    {isZooming && (
                      <div 
                        className="absolute inset-0 bg-no-repeat bg-[length:250%] pointer-events-none z-10"
                        style={{ backgroundImage: `url(${currentMedia?.url})`, backgroundPosition: bgPos }}
                      />
                    )}
                  </div>
                )}
              </div>
              <button className="absolute top-4 right-4 bg-white dark:bg-black p-2 rounded-full shadow-md hover:bg-brand-orange hover:text-white transition-colors" onClick={() => setIsModalOpen(true)}>
                <Maximize2 size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* Full List View */}
        {/* 🔥 AOS IMEWEKWA HAPA KWENYE CONTAINER YA PICHA ZOTE ZA CHINI */}
        <div 
          data-aos="fade-up"
          data-aos-delay="200"
          className="flex flex-wrap justify-center w-full bg-white dark:bg-black mt-5 px-4 md:px-8 custom-scrollbar-hide"
        >
          {mediaList.map((item, idx) => (
            <div 
              key={idx} 
              className="w-[400px] h-[400px] flex items-center justify-center overflow-hidden rounded-lg border border-gray-100 dark:border-gray-800 -ml-[1px] -mt-[1px]"
            >
              {item.type === 'video' ? (
                <video 
                  src={item.url} 
                  controls 
                  className="w-full h-full object-cover" 
                  muted 
                />
              ) : (
                <img 
                  src={item.url} 
                  alt={`Detail ${idx}`} 
                  className="w-full h-full object-cover" 
                />
              )}
            </div>
          ))}
        </div>

        {/* Lightbox Modal */}
        {isModalOpen && createPortal(
          <div className="fixed inset-0 bg-black/95 z-[10000] flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}>
            
            {/* Close Button */}
            <button className="absolute top-5 right-5 bg-white/20 text-white p-2 rounded-full hover:bg-brand-orange transition-colors z-50" onClick={() => setIsModalOpen(false)}>
              <X size={35} />
            </button>
            
            {/* Prev Button */}
            <button className="absolute left-5 top-1/2 -translate-y-1/2 bg-white/20 text-white p-3 rounded-full hover:bg-brand-orange transition-colors z-50" onClick={prevImage}>
              <ChevronLeft size={30} />
            </button>
            
            {/* Next Button */}
            <button className="absolute right-5 top-1/2 -translate-y-1/2 bg-white/20 text-white p-3 rounded-full hover:bg-brand-orange transition-colors z-50" onClick={nextImage}>
              <ChevronRight size={30} />
            </button>

            {/* Kisanduku Kikuu */}
            <div 
              className="w-full max-w-[1200px] h-[85vh] bg-black rounded-xl overflow-hidden relative flex items-center justify-center" 
              onClick={(e) => e.stopPropagation()}
            >
              {currentMedia?.type === 'video' ? (
                <video 
                  key={currentMedia.url} 
                  src={currentMedia.url} 
                  controls 
                  autoPlay 
                  className="w-full h-full object-contain" 
                />
              ) : (
                <div 
                  className="w-full h-full flex items-center justify-center relative cursor-crosshair overflow-hidden" 
                  onMouseMove={handleMouseMove} 
                  onMouseEnter={() => setIsZooming(true)} 
                  onMouseLeave={() => setIsZooming(false)}
                  onTouchMove={handleTouchMove} 
                  onTouchStart={handleTouchMove} 
                  onTouchEnd={handleTouchEnd}
                >
                  {/* Picha ya Msingi - Imepewa max-w na max-h ili isijaze kila kitu */}
                  <img 
                    key={currentMedia?.url} 
                    src={currentMedia?.url} 
                    alt="View" 
                    className="max-w-full max-h-full object-contain p-2" 
                  />
                  
                  {/* Zoom Effect - Tumia 150% badala ya 250% kwa zoom ya wastani */}
                  {isZooming && (
                    <div 
                      className="absolute inset-0 bg-no-repeat bg-[length:150%] pointer-events-none" 
                      style={{ backgroundImage: `url(${currentMedia?.url})`, backgroundPosition: bgPos }} 
                    />
                  )}
                </div>
              )}
            </div>

            {/* Counter */}
            <div className="absolute bottom-5 bg-black/50 text-white px-4 py-1.5 rounded-full text-sm z-50 pointer-events-none">
              {currentIndex + 1} / {mediaList.length}
            </div>
          </div>,
          document.body
        )}

      </div>

      {/* ===== MOBILE VIEW ===== */}
      <div className="block md:hidden w-full bg-white dark:bg-black rounded-none overflow-hidden font-sans px-3 pb-4">  
        
        {/* 🔥 BREADCRUMBS (MOBILE) */}
        <div className="flex flex-nowrap items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400 px-4 py-3 bg-white dark:bg-black border-b border-gray-100 dark:border-gray-800 overflow-x-auto whitespace-nowrap custom-scrollbar-hide">
          <Link to="/" className="flex items-center gap-1 hover:text-brand-orange transition-colors">
            <Home size={12} /> Home
          </Link>
          <span>/</span>
          {product?.category_name && (
            <>
              <Link to={`/category/${product?.category_id}`} className="hover:text-brand-orange transition-colors">
                {product.category_name}
              </Link>
              <span>/</span>
            </>
          )}
          <Link to={`/category/${product?.sub_category_id}`} className="hover:text-brand-orange transition-colors">
            {product?.sub_category_name || "Sub-category"}
          </Link>
          <span>/</span>
          <span className="text-gray-800 dark:text-gray-200 font-medium truncate max-w-[120px]">
            {product?.name || "Product"}
          </span>
        </div>

        {/* 🔥 AOS IMEWEKWA HAPA KWENYE PICHA KUU YA MOBILE */}
        <div 
          data-aos="fade-in"
          className="relative w-full bg-black flex items-center justify-center h-[350px] rounded-xl overflow-hidden mt-2"
        > 

          {/* ... code yako ya video na picha ... */}
          {mediaType === 'video' && videoItem && (
            <div className="relative w-full h-full flex items-center justify-center">
              <video 
                ref={videoRef} 
                src={videoItem.url} 
                className="w-full h-full object-cover" // 🔥 object-cover hapa
                onTimeUpdate={handleTimeUpdate} 
                onLoadedMetadata={handleTimeUpdate} 
                onPlay={() => setIsPlaying(true)} 
                onPause={() => setIsPlaying(false)} 
                playsInline 
              />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-white text-xs">{formatTime(currentTime)}</span>
                  <input type="range" min="0" max="100" value={progressPercent} onChange={handleSeek} className="flex-1 h-1 rounded bg-gray-500 accent-brand-orange" />
                  <span className="text-white text-xs">{formatTime(duration)}</span>
                </div>
                <div className="flex items-center gap-4">
                  <button onClick={handlePlayPause} className="text-white">{isPlaying ? <Pause size={20} /> : <Play size={20} />}</button>
                  <button onClick={handleMute} className="text-white">{isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
                  <button onClick={handleFullscreen} className="text-white ml-auto"><Maximize size={18} /></button>
                </div>
              </div>
            </div>
          )}

          {mediaType === 'photos' && currentPhoto && (
            <>
              <img 
                src={currentPhoto.url} 
                alt={product.name} 
                // 🔥 HAPA NIMEONDOA h-auto na object-contain, NIMEWEKA h-full na object-cover
                className="w-full h-full object-cover block" 
                onClick={() => setIsModalOpen(true)} 
                onContextMenu={(e) => e.preventDefault()} 
              />
              
              {/* 🔥 HAPA NDIPO ICON YA [ ] ILIPOONGezwa */}
              <button 
                onClick={(e) => { e.stopPropagation(); setIsModalOpen(true); }}
                className="absolute top-3 right-3 bg-black/50 text-white p-2 rounded-full backdrop-blur-sm z-10"
              >
                <Maximize2 size={18} />
              </button>

              {photoItems.length > 1 && (
                <>
                  <button className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/60 text-white p-2 rounded-full" onClick={prevImage}><ChevronLeft size={20} /></button>
                  <button className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/60 text-white p-2 rounded-full" onClick={nextImage}><ChevronRight size={20} /></button>
                </>
              )}
              <div className="absolute bottom-3 right-3 bg-black/60 text-white px-3 py-1 rounded-full text-xs">
                {photoIndex + 1} / {photoItems.length}
              </div>
            </>
          )}
        </div>

        {/* VITUFE VYA KUBADILISHA VIDEO/PHOTOS */}
        {videoItem && (
          <div className="flex gap-3 mt-3 justify-center">
            <button onClick={() => setMediaType('video')} className={`px-5 py-2 rounded-full border-none font-bold text-sm cursor-pointer transition-all ${mediaType === 'video' ? 'bg-brand-orange text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'}`}>🎬 Video</button>
            <button onClick={() => setMediaType('photos')} className={`px-5 py-2 rounded-full border-none font-bold text-sm cursor-pointer transition-all ${mediaType === 'photos' ? 'bg-brand-orange text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'}`}>📷 Photos ({photoItems.length})</button>
          </div>
        )}

        {/* 🔥 AOS IMEWEKWA HAPA KWENYE ORODHA YA PICHA ZA CHINI (MOBILE) */}
        <div 
          data-aos="fade-up"
          data-aos-delay="200"
          className="mt-5 flex flex-col gap-0 w-full p-0"
        >
          {mediaList.map((item, idx) => (
            <div key={idx} className="w-full bg-black relative overflow-hidden m-0 p-0 flex items-center justify-center">
              {item.type === 'video' ? (
                <video 
                  src={item.url} 
                  controls 
                  className="w-full h-[350px] md:h-[400px] object-cover block" 
                />
              ) : (
                <img 
                  src={item.url} 
                  alt={`Detail ${idx}`} 
                  className="w-full h-[350px] md:h-[400px] object-cover block" 
                />
              )}
            </div>
          ))}
        </div>

      </div>
    </>
  );
});

// Hii ni muhimu ili React.memo ifanye kazi vizuri
ProductGallery.displayName = 'ProductGallery';

export default ProductGallery;