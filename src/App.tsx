import React, { useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { Navbar } from './components/Navbar';
import { ClinicWalkthrough3D } from './components/ClinicWalkthrough3D';
import { ToothAnatomy3D } from './components/ToothAnatomy3D';
import { ClinicVideoReel } from './components/ClinicVideoReel';
import { TreatmentsShowcase } from './components/TreatmentsShowcase';
import { DoctorAndPhilosophy } from './components/DoctorAndPhilosophy';
import { AppointmentScheduler } from './components/AppointmentScheduler';
import { Footer } from './components/Footer';
import { Toast } from './components/Toast';

export const App: React.FC = () => {
  const [selectedTreatmentId, setSelectedTreatmentId] = useState<string>('paquete-especial');
  const [videoModalOpen, setVideoModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Smooth inertia scroll via Lenis — disabled cleanly under prefers-reduced-motion
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  // Auto-dismiss toast after 5 seconds
  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 5200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const scrollToElement = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  }, []);

  const handleSelectTreatmentAndBook = useCallback(
    (treatmentId?: string) => {
      if (treatmentId) {
        setSelectedTreatmentId(treatmentId);
      }
      scrollToElement('agendar');
    },
    [scrollToElement]
  );

  return (
    <div className="min-h-screen w-full bg-[#FAF8F2] text-[#1E1914]">
      <Navbar onBookClick={() => handleSelectTreatmentAndBook()} />

      <main id="contenido-principal">
        {/* ACT I: Immersive First-Person 3D Walkthrough Entering Through the Doors */}
        <ClinicWalkthrough3D
          onSelectTreatmentAndBook={handleSelectTreatmentAndBook}
          onOpenVideoReel={() => setVideoModalOpen(true)}
          onJumpToTooth={() => scrollToElement('anatomia-dental')}
        />

        {/* ACT II: 3D Exploded-Layer Anatomical Tooth Explorer */}
        <ToothAnatomy3D onSelectTreatmentAndBook={handleSelectTreatmentAndBook} />

        {/* ACT III: Cinematic Multi-Chapter Clinic Video Experience */}
        <ClinicVideoReel
          onBookClick={() => handleSelectTreatmentAndBook()}
          externalModalOpen={videoModalOpen}
          onCloseExternalModal={() => setVideoModalOpen(false)}
        />

        {/* ACT IV: Official $650 Special Offer & Editorial Treatments Index */}
        <TreatmentsShowcase onSelectTreatmentAndBook={handleSelectTreatmentAndBook} />

        {/* ACT V: E.C.D. Jared E. Zenteno Zenteno & DentalZen Philosophy */}
        <DoctorAndPhilosophy />

        {/* ACT VI: Digital Reception Appointment Booking & Tuxtla Gutiérrez Arrival */}
        <AppointmentScheduler
          selectedTreatmentId={selectedTreatmentId}
          onChangeTreatmentId={setSelectedTreatmentId}
          onToast={(msg) => setToastMessage(msg)}
        />
      </main>

      <Footer />

      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </div>
  );
};

export default App;
