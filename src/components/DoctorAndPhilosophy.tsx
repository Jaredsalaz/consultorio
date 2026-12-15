import React from 'react';
import { ShieldCheck, Sparkles, Clock } from 'lucide-react';
import { CLINIC_INFO } from '../data/clinicData';

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Diagnóstico claro antes de intervenir',
    body: 'Explicamos el estado de cada pieza en lenguaje comprensible y con presupuesto definido antes de empezar cualquier tratamiento.',
  },
  {
    icon: Sparkles,
    title: 'Odontología conservadora y gentil',
    body: 'Priorizamos preservar tu estructura dental natural con protocolos suaves, ultrasonido de baja vibración y enfoque indoloro.',
  },
  {
    icon: Clock,
    title: 'Atención puntual sin salas saturadas',
    body: 'Cada cita reserva tu tiempo exclusivo en consultorio para escucharte con calma y cuidar cada detalle clínico.',
  },
];

export const DoctorAndPhilosophy: React.FC = () => {
  return (
    <section
      id="especialista"
      aria-labelledby="heading-doctor"
      className="w-full bg-[#F1ECE0] py-20 text-[#1E1914] sm:py-28"
    >
      <div className="dz-wrap">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          {/* Left: Architectural Clinic Composition */}
          <div className="grid gap-4 sm:grid-cols-12 lg:col-span-6">
            <div className="dz-photo-zoom overflow-hidden rounded-[16px] sm:col-span-7">
              <img
                src="./media/clinic-reception.jpg"
                alt="Recepción del consultorio DentalZen con acabados en piedra travertino y roble"
                className="aspect-[4/5] h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col gap-4 sm:col-span-5">
              <div className="dz-photo-zoom flex-1 overflow-hidden rounded-[16px]">
                <img
                  src="./media/clinic-entrance.jpg"
                  alt="Puertas arqueadas de vidrio y latón en el acceso de DentalZen"
                  className="aspect-[4/3] h-full w-full object-cover sm:aspect-auto"
                />
              </div>
              <div className="rounded-[16px] border border-[#A8873E]/30 bg-[#FAF8F2] p-5">
                <p className="font-display text-2xl font-medium leading-tight text-[#1E1914]">
                  {CLINIC_INFO.doctor}
                </p>
                <p className="mt-1 text-sm text-[#765B1C]">
                  {CLINIC_INFO.specialty} · {CLINIC_INFO.brand}
                </p>
                <p className="mt-2 text-xs text-[#584D3F]">{CLINIC_INFO.city}</p>
              </div>
            </div>
          </div>

          {/* Right: Philosophy & Care Pillars */}
          <div className="lg:col-span-6">
            <h2
              id="heading-doctor"
              className="font-display text-[clamp(2.2rem,4.2vw,3.65rem)] font-semibold leading-[1.05] tracking-[-0.025em] text-[#1E1914]"
            >
              Cuidado dental con{' '}
              <span className="text-[#765B1C]">rigor clínico y trato humano.</span>
            </h2>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#584D3F]">
              En DentalZen combinamos precisión estomatológica con un ambiente arquitectónico
              tranquilo para transformar la consulta dental en una experiencia clara, cómoda y
              preventiva en {CLINIC_INFO.city}.
            </p>

            <div className="mt-8 space-y-6 border-t border-[#1E1914]/12 pt-8">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#A8873E]/35 bg-[#FAF8F2] text-[#765B1C]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-[#1E1914]">
                        {pillar.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#584D3F]">
                        {pillar.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
