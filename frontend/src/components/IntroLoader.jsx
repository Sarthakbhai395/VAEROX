import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogoEmblem } from './Logo';

const MARVEL_PAGES = [
  {
    src: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=640&q=75',
    caption: 'BESPOKE TAILORING',
  },
  {
    src: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=640&q=75',
    caption: 'HAUTE COUTURE',
  },
  {
    src: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=640&q=75',
    caption: 'ITALIAN WOOLS',
  },
  {
    src: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=640&q=75',
    caption: 'EXECUTIVE SILHOUETTE',
  },
  {
    src: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=640&q=75',
    caption: 'ATELIER PRECISION',
  },
  {
    src: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=640&q=75',
    caption: 'SIGNATURE EDITION',
  },
];

const INTRO_DURATION_MS = 5000;
const FLIP_INTERVAL_MS = 420;

const IntroLoader = ({ onComplete }) => {
  // Always show on every page load / refresh
  const [isVisible, setIsVisible] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    // Preload all montage images immediately so flips never stall on network
    MARVEL_PAGES.forEach((page) => {
      const img = new Image();
      img.src = page.src;
    });
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const flipTimer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % MARVEL_PAGES.length);
    }, FLIP_INTERVAL_MS);

    const completeTimer = setTimeout(() => {
      setIsVisible(false);
      if (onComplete) onComplete();
    }, INTRO_DURATION_MS);

    return () => {
      clearInterval(flipTimer);
      clearTimeout(completeTimer);
    };
  }, [isVisible, onComplete]);

  const handleSkip = () => {
    setIsVisible(false);
    if (onComplete) onComplete();
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="vaerox-marvel-intro"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.04,
            transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
          }}
          style={{ willChange: 'opacity, transform' }}
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-black overflow-hidden select-none"
        >
          {/* Skip Intro Button */}
          <button
            type="button"
            onClick={handleSkip}
            className="absolute top-6 right-6 z-[100000] px-4 py-1.5 rounded-full border border-[#C9A84C]/50 text-[#E8E0CC] hover:text-white hover:border-[#C9A84C] bg-black/75 text-[10px] tracking-[0.25em] uppercase transition-colors duration-200 cursor-pointer"
          >
            Skip Intro ✕
          </button>

          {/* Ambient Luxury Spotlight */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(201,168,76,0.22)_0%,_rgba(15,12,8,0.92)_55%,_#000000_100%)] pointer-events-none" />

          {/* 3D Marvel-Style Paper Flip Deck */}
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
            style={{ perspective: '1400px' }}
          >
            <div className="relative w-[88vw] max-w-3xl h-[58vh] sm:h-[64vh]" style={{ transformStyle: 'preserve-3d' }}>
              {MARVEL_PAGES.map((page, idx) => {
                const offset = (idx - activeIndex + MARVEL_PAGES.length) % MARVEL_PAGES.length;
                const isCurrent = offset === 0;
                const isJustFlipped = offset === MARVEL_PAGES.length - 1;
                const isNext = offset === 1;

                // Only animate the front-most 3 cards for 60fps performance
                if (!isCurrent && !isJustFlipped && !isNext) return null;

                return (
                  <motion.div
                    key={page.src}
                    initial={false}
                    animate={{
                      rotateY: isJustFlipped ? -115 : isCurrent ? 0 : 12,
                      scale: isCurrent ? 1 : isJustFlipped ? 1.06 : 0.94,
                      opacity: isCurrent ? 0.42 : isJustFlipped ? 0 : 0.18,
                      x: isJustFlipped ? '-18%' : isCurrent ? '0%' : '4%',
                      zIndex: isCurrent ? 30 : isJustFlipped ? 40 : 10,
                    }}
                    transition={{
                      duration: 0.42,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{
                      transformOrigin: 'left center',
                      backfaceVisibility: 'hidden',
                      willChange: 'transform, opacity',
                    }}
                    className="absolute inset-0 rounded-3xl overflow-hidden border border-[#C9A84C]/45 shadow-[0_25px_70px_rgba(0,0,0,0.9)] bg-[#0A0A0A]"
                  >
                    <img
                      src={page.src}
                      alt={page.caption}
                      className="w-full h-full object-cover object-center contrast-125 brightness-75"
                    />
                    {/* Paper Page Highlight & Vignette */}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-transparent to-black/75" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/70" />
                    <span className="absolute bottom-5 left-6 text-[10px] font-bold tracking-[0.35em] text-[#C9A84C]/80 uppercase font-sans">
                      {page.caption}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Cinematic Horizontal Vignette */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-black/20 to-black/90 pointer-events-none" />

          {/* Center Brand Reveal */}
          <div className="relative z-50 flex flex-col items-center text-center px-4 max-w-4xl">
            <motion.div
              initial={{ scale: 0.65, opacity: 0, rotate: -12 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              style={{ willChange: 'transform, opacity' }}
              className="relative mb-4"
            >
              <LogoEmblem className="w-24 h-24 md:w-32 md:h-32 drop-shadow-[0_0_32px_rgba(201,168,76,0.75)] relative z-10" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.95, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
              style={{ willChange: 'transform, opacity' }}
              className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-extrabold font-serif text-transparent bg-clip-text bg-gradient-to-r from-[#FFF5D6] via-[#C9A84C] to-[#E8E0CC] tracking-[0.3em] uppercase drop-shadow-[0_8px_30px_rgba(0,0,0,0.9)]"
            >
              VAEROX
            </motion.div>

            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.85, delay: 1.0, ease: [0.22, 1, 0.36, 1] }}
              style={{ willChange: 'transform, opacity' }}
              className="w-56 sm:w-80 h-[2px] bg-gradient-to-r from-transparent via-[#C9A84C] to-transparent my-4 origin-center"
            />

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.3, ease: [0.22, 1, 0.36, 1] }}
              style={{ willChange: 'transform, opacity' }}
              className="flex flex-col items-center gap-2"
            >
              <span className="text-xs sm:text-sm md:text-base font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[#C9A84C] via-[#FFF5D6] to-[#C9A84C] tracking-[0.26em] uppercase leading-relaxed text-center font-sans">
                WHERE UNTAMED ELEGANCE MEETS FEARLESS AMBITION
              </span>
              <span className="text-[10px] sm:text-xs text-[#E8E0CC]/85 tracking-[0.38em] uppercase font-serif font-light mt-1">
                HAUTE COUTURE • BESPOKE ATELIER
              </span>
            </motion.div>

            {/* Smooth 5s Progress Bar */}
            <div className="mt-7 w-44 sm:w-56 h-[2px] bg-[#26241E] rounded-full overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: INTRO_DURATION_MS / 1000, ease: 'linear' }}
                style={{ transformOrigin: 'left center', willChange: 'transform' }}
                className="h-full bg-gradient-to-r from-[#9B782B] via-[#FFF5D6] to-[#C9A84C]"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default IntroLoader;
