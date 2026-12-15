import React from 'react';
import { CLINIC_INFO } from '../data/clinicData';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-[#F7F3EA]/10 bg-[#16120E] py-12 text-[#CFC4B1]">
      <div className="dz-wrap flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-display text-3xl font-medium tracking-[0.04em] text-[#E2C47D]">
            DENTALZEN
          </p>
          <p className="mt-1 text-sm text-[#E5DDCE]">
            {CLINIC_INFO.fullTitle} · {CLINIC_INFO.doctor}
          </p>
          <p className="mt-1 text-xs text-[#B3A794]">
            {CLINIC_INFO.city} · Tel. {CLINIC_INFO.phoneDisplay} · {CLINIC_INFO.instagramHandle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <a href="#recorrido" className="text-[#D8CEBC] no-underline hover:text-[#E2C47D]">
            Recorrido 3D
          </a>
          <a href="#anatomia-dental" className="text-[#D8CEBC] no-underline hover:text-[#E2C47D]">
            Anatomía en capas
          </a>
          <a href="#tratamientos" className="text-[#D8CEBC] no-underline hover:text-[#E2C47D]">
            Tratamientos
          </a>
          <a href="#agendar" className="text-[#D8CEBC] no-underline hover:text-[#E2C47D]">
            Agendar cita
          </a>
        </div>
      </div>
    </footer>
  );
};
