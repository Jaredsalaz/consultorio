import React, { useState } from 'react';
import { ArrowRight, Calendar, Check, Clock, Eye, X } from 'lucide-react';
import { CLINIC_INFO, TREATMENTS } from '../data/clinicData';

interface TreatmentsShowcaseProps {
  onSelectTreatmentAndBook: (treatmentId: string) => void;
}

export const TreatmentsShowcase: React.FC<TreatmentsShowcaseProps> = ({
  onSelectTreatmentAndBook,
}) => {
  const [activeId, setActiveId] = useState<string>(TREATMENTS[0].id);
  const [flyerModalOpen, setFlyerModalOpen] = useState(false);

  const selected = TREATMENTS.find((t) => t.id === activeId) ?? TREATMENTS[0];

  return (
    <section
      id="tratamientos"
      aria-labelledby="heading-tratamientos"
      className="w-full border-t border-[#1E1914]/10 bg-[#FAF8F2] py-20 text-[#1E1914] sm:py-28"
    >
      <div className="dz-wrap">
        {/* ============================================================
            FEATURED PROMO BANNER (Faithful to Official DentalZen Flyer)
            ============================================================ */}
        <div className="grid gap-8 overflow-hidden rounded-[18px] border border-[#A8873E]/35 bg-[#F1ECE0] p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <h2
              id="heading-tratamientos"
              className="font-display text-[clamp(2.35rem,4.8vw,4.2rem)] font-semibold leading-[1.02] tracking-[-0.025em] text-[#1E1914]"
            >
              Tu sonrisa al{' '}
              <span className="text-[#765B1C]">mejor precio.</span>
            </h2>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#584D3F]">
              Promoción especial de prevención en Consultorio Dental DentalZen con{' '}
              <strong className="font-semibold text-[#1E1914]">{CLINIC_INFO.doctor}</strong>.
              Ideal para iniciar o renovar tu cuidado dental en {CLINIC_INFO.city}.
            </p>

            {/* Transparent Price & Inclusions Strip */}
            <div className="mt-6 flex flex-wrap items-center gap-4 border-y border-[#1E1914]/12 py-5">
              <div>
                <span className="font-display block text-5xl font-semibold leading-none tracking-[-0.02em] text-[#765B1C] tabular-nums">
                  $650
                </span>
                <span className="font-mono-spec mt-1 block text-[11px] uppercase tracking-[0.12em] text-[#584D3F]">
                  MXN · Precio especial
                </span>
              </div>

              <div className="h-10 w-px bg-[#1E1914]/14 hidden sm:block" aria-hidden="true" />

              <div className="flex-1 min-w-[210px]">
                <p className="text-base font-semibold text-[#1E1914]">
                  {CLINIC_INFO.promo.includes}
                </p>
                <p className="mt-1 text-sm text-[#584D3F]">
                  Vigencia: {CLINIC_INFO.promo.validity} · Tel. {CLINIC_INFO.phoneDisplay}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectTreatmentAndBook('paquete-especial')}
                className="dz-btn dz-btn-primary"
              >
                <Calendar className="h-4 w-4" />
                <span>Agendar paquete de $650</span>
              </button>
              <button
                type="button"
                onClick={() => setFlyerModalOpen(true)}
                className="dz-btn dz-btn-outline-light"
              >
                <Eye className="h-4 w-4 text-[#765B1C]" />
                <span>Ver cartel oficial</span>
              </button>
            </div>
          </div>

          {/* Arched Portrait Frame echoing the official flyer */}
          <div className="lg:col-span-5">
            <div className="dz-arch-soft dz-photo-zoom mx-auto max-w-md border border-[#A8873E]/35 bg-[#E7DFD0]">
              <img
                src="./media/smile-portrait.jpg"
                alt="Paciente con sonrisa natural y saludable cuidada en DentalZen"
                className="aspect-[4/3] h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* ============================================================
            ASYMMETRIC EDITORIAL TREATMENTS INDEX (No repetitive icon card grid)
            ============================================================ */}
        <div className="mt-20">
          <div className="max-w-[58ch]">
            <h3 className="font-display text-[clamp(2rem,4vw,3.3rem)] font-medium leading-[1.06] tracking-[-0.02em] text-[#1E1914]">
              Tratamientos diseñados con criterio conservador.
            </h3>
            <p className="mt-3 text-base leading-relaxed text-[#584D3F]">
              Selecciona cada servicio para conocer su protocolo clínico, duración estimada y
              reservar directamente tu horario.
            </p>
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-start">
            {/* Left: Interactive Editorial Directory */}
            <div
              role="tablist"
              aria-label="Catálogo de tratamientos DentalZen"
              className="divide-y divide-[#1E1914]/12 border-y border-[#1E1914]/12 lg:col-span-6"
            >
              {TREATMENTS.map((item, idx) => {
                const isSelected = item.id === activeId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveId(item.id)}
                    className={`flex min-h-[72px] w-full items-center justify-between gap-4 px-3 py-5 text-left transition-[background-color,color,transform] duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.99] sm:px-4 ${
                      isSelected
                        ? 'bg-[#F1ECE0] text-[#1E1914]'
                        : 'bg-transparent text-[#3D342A] hover:bg-[#F1ECE0]/60'
                    }`}
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="font-mono-spec text-xs text-[#765B1C]">
                        0{idx + 1}
                      </span>
                      <div>
                        <span className="font-display block text-2xl font-medium leading-tight text-[#1E1914]">
                          {item.name}
                        </span>
                        <span className="mt-1 block text-xs text-[#584D3F]">
                          {item.duration} · {item.priceLabel}
                        </span>
                      </div>
                    </div>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 transition-transform duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                        isSelected ? 'translate-x-1 text-[#765B1C]' : 'text-[#8C7E6B]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Right: Selected Treatment Detail Panel */}
            <div
              key={selected.id}
              role="tabpanel"
              aria-label={selected.name}
              className="dz-popover overflow-hidden rounded-[16px] border border-[#1E1914]/12 bg-[#FFFFFF] lg:sticky lg:top-24 lg:col-span-6"
              style={{ ['--transform-origin' as string]: 'center top' }}
            >
              <div className="dz-photo-zoom aspect-[16/10] w-full overflow-hidden bg-[#E7DFD0]">
                <img
                  src={selected.image}
                  alt={selected.imageAlt}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-spec inline-flex items-center gap-1.5 text-xs font-medium text-[#765B1C]">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{selected.duration}</span>
                  </span>
                  <span className="font-mono-spec text-sm font-semibold text-[#1E1914]">
                    {selected.priceLabel}
                  </span>
                </div>

                <h4 className="font-display mt-3 text-3xl font-medium leading-tight text-[#1E1914]">
                  {selected.name}
                </h4>

                <p className="mt-3 text-sm leading-relaxed text-[#584D3F]">
                  {selected.summary}
                </p>

                <ul className="mt-5 space-y-2.5 border-t border-[#1E1914]/10 pt-5">
                  {selected.includes.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm text-[#2E2720]">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#765B1C]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => onSelectTreatmentAndBook(selected.id)}
                    className="dz-btn dz-btn-dark w-full"
                  >
                    <Calendar className="h-4 w-4 text-[#E2C47D]" />
                    <span>Seleccionar y agendar este servicio</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Official Promo Flyer Lightbox Modal */}
      {flyerModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cartel oficial de promoción DentalZen"
          className="dz-modal-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-[#16120E]/86 p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFlyerModalOpen(false);
          }}
        >
          <div className="dz-modal-panel relative max-h-[90dvh] w-full max-w-md overflow-hidden rounded-[16px] border border-[#DFC078]/35 bg-[#FAF8F2] p-3">
            <button
              type="button"
              onClick={() => setFlyerModalOpen(false)}
              aria-label="Cerrar cartel promocional"
              className="absolute top-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-[#16120E]/80 text-[#FAF8F2] active:scale-[0.97]"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src="./media/promo-flyer.jpg"
              alt="Promoción oficial Consultorio Dental DentalZen: $650 Consulta más Limpieza dental más Aplicación de flúor"
              className="max-h-[76dvh] w-full rounded-[12px] object-contain"
            />
            <div className="mt-3">
              <button
                type="button"
                onClick={() => {
                  setFlyerModalOpen(false);
                  onSelectTreatmentAndBook('paquete-especial');
                }}
                className="dz-btn dz-btn-primary w-full"
              >
                <Calendar className="h-4 w-4" />
                <span>Agendar promoción de $650</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
