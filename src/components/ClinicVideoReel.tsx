import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Pause, Play, RotateCcw, Film, Maximize2, X } from 'lucide-react';
import { FILM_CHAPTERS } from '../data/clinicData';

interface ClinicVideoReelProps {
  onBookClick: () => void;
  externalModalOpen?: boolean;
  onCloseExternalModal?: () => void;
}

export const ClinicVideoReel: React.FC<ClinicVideoReelProps> = ({
  onBookClick,
  externalModalOpen = false,
  onCloseExternalModal,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [chapterElapsed, setChapterElapsed] = useState(0);
  const [theaterMode, setTheaterMode] = useState(false);

  const reducedMotionRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    if (mq.matches) setIsPlaying(false);
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
      if (e.matches) setIsPlaying(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (externalModalOpen) {
      setTheaterMode(true);
    }
  }, [externalModalOpen]);

  useEffect(() => {
    if (!isPlaying) return;
    const chapter = FILM_CHAPTERS[activeIdx];
    const durationMs = chapter.durationSec * 1000;
    const stepMs = 100;

    const timer = window.setInterval(() => {
      setChapterElapsed((prev) => {
        if (prev + stepMs >= durationMs) {
          setActiveIdx((idx) => (idx + 1) % FILM_CHAPTERS.length);
          return 0;
        }
        return prev + stepMs;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [activeIdx, isPlaying]);

  const closeTheater = () => {
    setTheaterMode(false);
    onCloseExternalModal?.();
  };

  useEffect(() => {
    if (!theaterMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTheater();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [theaterMode]);

  const currentChapter = FILM_CHAPTERS[activeIdx];
  const progressPct = Math.min(
    100,
    (chapterElapsed / (currentChapter.durationSec * 1000)) * 100
  );

  const renderViewport = (expanded: boolean) => (
    <div
      className={`relative overflow-hidden bg-[#16120E] text-[#FAF8F2] ${
        expanded ? 'aspect-[16/9] w-full rounded-[16px]' : 'aspect-[16/9] w-full rounded-[16px]'
      }`}
    >
      {/* Multi-chapter crossfading cinema frames with Ken Burns motion */}
      {FILM_CHAPTERS.map((ch, idx) => {
        const isCurrent = idx === activeIdx;
        const t = isCurrent && isPlaying && !reducedMotionRef.current ? ch.panTo : ch.panFrom;
        return (
          <img
            key={ch.id}
            src={ch.image}
            alt={ch.imageAlt}
            loading={idx === 0 ? 'eager' : 'lazy'}
            className="dz-film-frame absolute inset-0 h-full w-full object-cover"
            style={{
              opacity: isCurrent ? 1 : 0,
              transform: `translate3d(${t.x}%, ${t.y}%, 0) scale(${t.scale})`,
              pointerEvents: 'none',
            }}
          />
        );
      })}

      {/* Editorial Cinema Gradient for readable controls */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,13,9,0.52) 0%, rgba(16,13,9,0.06) 36%, rgba(16,13,9,0.78) 68%, rgba(16,13,9,0.96) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Top Film Telemetry Bar */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 p-4 sm:p-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#F7F3EA]/18 bg-[#16120E]/72 px-3.5 py-1.5 text-xs font-medium text-[#FAF8F2] backdrop-blur-md">
          <Film className="h-3.5 w-3.5 text-[#E2C47D]" />
          <span>{currentChapter.environmentNote}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pausar película del consultorio' : 'Reproducir película del consultorio'}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#F7F3EA]/22 bg-[#16120E]/76 text-[#FAF8F2] backdrop-blur-md transition-[transform,background-color] duration-150 active:scale-[0.97] hover:bg-[#A8873E]"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>

          {!expanded ? (
            <button
              type="button"
              onClick={() => setTheaterMode(true)}
              aria-label="Abrir recorrido en vista amplia"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#F7F3EA]/22 bg-[#16120E]/76 text-[#FAF8F2] backdrop-blur-md transition-[transform,background-color] duration-150 active:scale-[0.97] hover:border-[#E2C47D]"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={closeTheater}
              aria-label="Cerrar vista amplia"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#F7F3EA]/22 bg-[#16120E]/76 text-[#FAF8F2] backdrop-blur-md active:scale-[0.97]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Bottom Chapter Narrative & Progress Scrub Bar */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="font-mono-spec text-xs font-medium text-[#F5DFA4]">{currentChapter.title}</p>
            <p className="font-display mt-1 text-xl font-medium leading-snug text-[#FAF8F2] sm:text-2xl">
              {currentChapter.caption}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveIdx(0);
              setChapterElapsed(0);
              setIsPlaying(true);
            }}
            aria-label="Reiniciar recorrido en video"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 self-start rounded-full border border-[#F7F3EA]/20 bg-[#16120E]/70 px-3.5 text-xs font-medium text-[#E5DDCE] backdrop-blur-md transition-[transform,border-color] duration-150 active:scale-[0.97] hover:border-[#E2C47D] sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reiniciar</span>
          </button>
        </div>

        {/* 4-Segment Timeline Scrubber */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {FILM_CHAPTERS.map((ch, idx) => {
            const fill =
              idx < activeIdx ? 100 : idx === activeIdx ? progressPct : 0;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  setChapterElapsed(0);
                }}
                aria-label={`Ir al capítulo ${ch.title}`}
                className="group flex flex-col gap-1.5 py-2 text-left"
              >
                <span className="relative h-1 w-full overflow-hidden rounded-full bg-[#F7F3EA]/22">
                  <span
                    className="block h-full bg-[#E2C47D]"
                    style={{
                      width: `${fill}%`,
                      transition: idx === activeIdx ? 'width 100ms linear' : 'none',
                    }}
                  />
                </span>
                <span
                  className={`hidden text-[11px] font-medium transition-colors sm:block ${
                    idx === activeIdx ? 'text-[#FAF8F2]' : 'text-[#C7BCA9] group-hover:text-[#FAF8F2]'
                  }`}
                >
                  {ch.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <section
      id="video-consultorio"
      aria-labelledby="heading-video"
      className="w-full bg-[#FAF8F2] py-20 text-[#1E1914] sm:py-28"
    >
      <div className="dz-wrap">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h2
              id="heading-video"
              className="font-display text-[clamp(2.2rem,4.5vw,4rem)] font-semibold leading-[1.04] tracking-[-0.025em] text-[#1E1914]"
            >
              Un espacio pensado para{' '}
              <span className="text-[#765B1C]">sentirte en calma.</span>
            </h2>
          </div>
          <div className="flex flex-col items-start gap-4 lg:col-span-5 lg:items-end">
            <p className="text-base leading-relaxed text-[#584D3F] lg:text-right">
              Recorre en secuencia visual cada ambiente real de DentalZen: desde la entrada
              luminosa hasta la cabina clínica de atención personalizada.
            </p>
            <button type="button" onClick={onBookClick} className="dz-btn dz-btn-dark">
              <Calendar className="h-4 w-4 text-[#E2C47D]" />
              <span>Reservar visita presencial</span>
            </button>
          </div>
        </div>

        <div className="mt-10">{renderViewport(false)}</div>
      </div>

      {/* Centered Cinema Modal when expanded or triggered from 3D Suite Hotspot */}
      {theaterMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Recorrido cinematográfico DentalZen"
          className="dz-modal-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-[#16120E]/92 p-4 backdrop-blur-md sm:p-8"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeTheater();
          }}
        >
          <div className="dz-modal-panel w-full max-w-5xl">{renderViewport(true)}</div>
        </div>
      )}
    </section>
  );
};
