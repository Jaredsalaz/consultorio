import React, { useEffect, useState } from 'react';
import { Calendar, Menu, Phone, X } from 'lucide-react';
import { CLINIC_INFO } from '../data/clinicData';

interface NavbarProps {
  onBookClick: () => void;
}

const NAV_LINKS = [
  { href: '#recorrido', label: 'Recorrido 3D' },
  { href: '#anatomia-dental', label: 'Anatomía en capas' },
  { href: '#video-consultorio', label: 'Video' },
  { href: '#tratamientos', label: 'Tratamientos' },
  { href: '#ubicacion', label: 'Tuxtla Gutiérrez' },
];

export const Navbar: React.FC<NavbarProps> = ({ onBookClick }) => {
  const [scrolledPastDark, setScrolledPastDark] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const checkSurface = () => {
      const videoEl = document.getElementById('video-consultorio');
      if (!videoEl) return;
      const top = videoEl.getBoundingClientRect().top;
      setScrolledPastDark(top <= 80);
    };
    checkSurface();
    window.addEventListener('scroll', checkSurface, { passive: true });
    return () => window.removeEventListener('scroll', checkSurface);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          scrolledPastDark
            ? 'border-b border-[#1E1914]/10 bg-[#FAF8F2]/94 text-[#1E1914] backdrop-blur-lg'
            : 'border-b border-[#F7F3EA]/10 bg-[#16120E]/68 text-[#FAF8F2] backdrop-blur-md'
        }`}
      >
        <div className="dz-wrap flex h-[68px] items-center justify-between gap-4">
          {/* Brand Seal (Custom Geometric SVG Mark — zero emoji) */}
          <a
            href="#recorrido"
            className={`flex min-h-[44px] items-center gap-2.5 text-left no-underline ${
              scrolledPastDark ? 'text-[#1E1914]' : 'text-[#FAF8F2]'
            }`}
            aria-label="Consultorio Dental DentalZen — Inicio"
          >
            <svg
              viewBox="0 0 36 36"
              className="h-8 w-8 shrink-0"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="1"
                y="1"
                width="34"
                height="34"
                rx="10"
                stroke={scrolledPastDark ? '#A8873E' : '#DFC078'}
                strokeWidth="1.4"
              />
              <path
                d="M12.5 10.5c-2.6 0-4.7 2.6-4.7 6.3 0 3.7 1.6 8.4 3.2 11.4.6 1.2 2.2 1 2.6-.4l1.5-5.2c.5-1.7 5.3-1.7 5.8 0l1.5 5.2c.4 1.4 2 1.6 2.6.4 1.6-3 3.2-7.7 3.2-11.4 0-3.7-2.1-6.3-4.7-6.3-2.1 0-3.6 1.2-5.5 1.2s-3.4-1.2-5.5-1.2z"
                stroke={scrolledPastDark ? '#765B1C' : '#E2C47D'}
                strokeWidth="1.65"
                strokeLinejoin="round"
              />
            </svg>
            <span className="leading-tight">
              <span
                className={`font-display block text-xl font-semibold tracking-[0.04em] ${
                  scrolledPastDark ? 'text-[#1E1914]' : 'text-[#FAF8F2]'
                }`}
              >
                DENTALZEN
              </span>
              <span
                className={`block text-[11px] tracking-[0.02em] ${
                  scrolledPastDark ? 'text-[#584D3F]' : 'text-[#CFC4B1]'
                }`}
              >
                E.C.D. Jared E. Zenteno
              </span>
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav aria-label="Navegación principal" className="hidden items-center gap-6 lg:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`dz-link-underline py-2 text-sm font-medium no-underline transition-colors duration-150 ${
                  scrolledPastDark
                    ? 'text-[#3A3127] hover:text-[#1E1914]'
                    : 'text-[#DFD5C3] hover:text-[#FAF8F2]'
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2.5">
            <a
              href={`tel:+${CLINIC_INFO.phoneRaw}`}
              className={`hidden min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-medium no-underline transition-colors duration-150 xl:inline-flex ${
                scrolledPastDark
                  ? 'text-[#584D3F] hover:text-[#1E1914]'
                  : 'text-[#DFC078] hover:text-[#FAF8F2]'
              }`}
            >
              <Phone className="h-3.5 w-3.5" />
              <span className="tabular-nums">{CLINIC_INFO.phoneDisplay}</span>
            </a>

            <button
              type="button"
              onClick={onBookClick}
              className="dz-btn dz-btn-primary hidden min-h-[42px] px-4 py-2 text-xs sm:inline-flex sm:text-sm"
            >
              <Calendar className="h-4 w-4" />
              <span>Agendar cita</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              className={`flex h-11 w-11 items-center justify-center rounded-full border transition-[transform,background-color] duration-150 active:scale-[0.97] lg:hidden ${
                scrolledPastDark
                  ? 'border-[#1E1914]/15 text-[#1E1914]'
                  : 'border-[#F7F3EA]/20 text-[#FAF8F2]'
              }`}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Mobile Drawer (Emil Kowalski --ease-drawer) */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Menú principal"
          className="dz-modal-backdrop fixed inset-0 z-[60] flex flex-col justify-between bg-[#16120E] px-6 pt-5 pb-8 text-[#FAF8F2] lg:hidden"
        >
          <div className="flex items-center justify-between">
            <span className="font-display text-2xl font-semibold tracking-[0.04em] text-[#E2C47D]">
              DENTALZEN
            </span>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Cerrar menú"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#F7F3EA]/20 text-[#FAF8F2] active:scale-[0.97]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav aria-label="Navegación móvil" className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="font-display flex min-h-[54px] items-center border-b border-[#F7F3EA]/10 text-3xl font-medium text-[#FAF8F2] no-underline"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onBookClick();
              }}
              className="dz-btn dz-btn-primary w-full"
            >
              <Calendar className="h-4 w-4" />
              <span>Agendar cita ahora</span>
            </button>
            <p className="text-center text-xs text-[#C7BCA9]">
              {CLINIC_INFO.doctor} · {CLINIC_INFO.city} · {CLINIC_INFO.phoneDisplay}
            </p>
          </div>
        </div>
      )}
    </>
  );
};
