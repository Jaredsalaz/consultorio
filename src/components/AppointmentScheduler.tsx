import React, { useMemo, useState, useEffect } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
} from 'lucide-react';
import { AVAILABLE_TIME_SLOTS, CLINIC_INFO, TREATMENTS } from '../data/clinicData';

interface AppointmentSchedulerProps {
  selectedTreatmentId: string;
  onChangeTreatmentId: (id: string) => void;
  onToast: (message: string) => void;
}

interface DayOption {
  iso: string;
  weekdayShort: string;
  dayNum: string;
  monthShort: string;
  fullLabel: string;
}

interface ConfirmedBooking {
  folio: string;
  treatmentName: string;
  priceLabel: string;
  dateIso: string;
  dateLabel: string;
  time: string;
  patientName: string;
  phone: string;
  notes: string;
}

const WEEKDAYS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function getUpcomingClinicDays(count = 9): DayOption[] {
  const days: DayOption[] = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);

  while (days.length < count) {
    // Skip Sundays for standard walk-in slots (Sundays by special arrangement)
    if (cursor.getDay() !== 0) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      const weekdayShort = WEEKDAYS_ES[cursor.getDay()];
      const monthShort = MONTHS_ES[cursor.getMonth()];
      days.push({
        iso: `${y}-${m}-${d}`,
        weekdayShort,
        dayNum: String(cursor.getDate()),
        monthShort,
        fullLabel: `${weekdayShort} ${cursor.getDate()} de ${monthShort} ${y}`,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function downloadIcsFile(booking: ConfirmedBooking) {
  const [y, m, d] = booking.dateIso.split('-');
  const [hh, mm] = booking.time.split(':');
  const startStamp = `${y}${m}${d}T${hh}${mm}00`;
  const endHour = String(Number(hh) + 1).padStart(2, '0');
  const endStamp = `${y}${m}${d}T${endHour}${mm}00`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DentalZen//Consultorio Dental Tuxtla Gutierrez//ES',
    'BEGIN:VEVENT',
    `UID:${booking.folio}@dentalzen`,
    `DTSTART:${startStamp}`,
    `DTEND:${endStamp}`,
    `SUMMARY:Cita DentalZen — ${booking.treatmentName}`,
    `DESCRIPTION:Paciente: ${booking.patientName}\\nDoctor: ${CLINIC_INFO.doctor}\\nFolio: ${booking.folio}\\nTeléfono clínica: ${CLINIC_INFO.phoneDisplay}`,
    `LOCATION:Consultorio Dental DentalZen, ${CLINIC_INFO.city}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Cita-DentalZen-${booking.folio}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const AppointmentScheduler: React.FC<AppointmentSchedulerProps> = ({
  selectedTreatmentId,
  onChangeTreatmentId,
  onToast,
}) => {
  const upcomingDays = useMemo(() => getUpcomingClinicDays(9), []);

  const [selectedDateIso, setSelectedDateIso] = useState<string>(upcomingDays[0]?.iso ?? '');
  const [selectedTime, setSelectedTime] = useState<string>('10:00');
  const [patientName, setPatientName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);

  // Restore last booking from localStorage if user returns during session
  useEffect(() => {
    try {
      const saved = localStorage.getItem('dentalzen_last_booking');
      if (saved) {
        const parsed = JSON.parse(saved) as ConfirmedBooking;
        if (parsed?.folio && parsed?.patientName) {
          // Keep form fresh unless user submits; no auto-locking
        }
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const activeTreatment =
    TREATMENTS.find((t) => t.id === selectedTreatmentId) ?? TREATMENTS[0];
  const activeDay =
    upcomingDays.find((d) => d.iso === selectedDateIso) ?? upcomingDays[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; phone?: string } = {};
    const trimmedName = patientName.trim();
    const digits = phone.replace(/\D/g, '');

    if (trimmedName.length < 3) {
      nextErrors.name = 'Escribe tu nombre completo (mínimo 3 caracteres).';
    }
    if (digits.length < 10) {
      nextErrors.phone = 'Ingresa un teléfono o WhatsApp válido de 10 dígitos.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const folio = `DZ-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const booking: ConfirmedBooking = {
      folio,
      treatmentName: activeTreatment.name,
      priceLabel: activeTreatment.priceLabel,
      dateIso: activeDay.iso,
      dateLabel: activeDay.fullLabel,
      time: selectedTime,
      patientName: trimmedName,
      phone: phone.trim(),
      notes: notes.trim(),
    };

    try {
      localStorage.setItem('dentalzen_last_booking', JSON.stringify(booking));
    } catch {
      // Ignore storage errors
    }

    setConfirmed(booking);
    onToast(`Cita pre-agendada (${folio}). Confírmala por WhatsApp o descárgala a tu calendario.`);
  };

  const buildWhatsAppUrl = (b: ConfirmedBooking) => {
    const text = [
      `Hola DentalZen, deseo confirmar mi cita con ${CLINIC_INFO.doctor}:`,
      `• Folio: ${b.folio}`,
      `• Paciente: ${b.patientName}`,
      `• Servicio: ${b.treatmentName} (${b.priceLabel})`,
      `• Fecha y hora: ${b.dateLabel} a las ${b.time} hrs`,
      b.notes ? `• Notas: ${b.notes}` : null,
    ]
      .filter(Boolean)
      .join('\n');
    return `https://wa.me/${CLINIC_INFO.phoneRaw}?text=${encodeURIComponent(text)}`;
  };

  return (
    <section
      id="agendar"
      aria-labelledby="heading-agendar"
      className="w-full bg-[#FAF8F2] py-20 text-[#1E1914] sm:py-28"
    >
      <div className="dz-wrap">
        {/* Heading */}
        <div className="max-w-[58ch]">
          <h2
            id="heading-agendar"
            className="font-display text-[clamp(2.35rem,4.8vw,4.2rem)] font-semibold leading-[1.03] tracking-[-0.025em] text-[#1E1914]"
          >
            Agenda tu cita en{' '}
            <span className="text-[#765B1C]">DentalZen.</span>
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#584D3F]">
            Selecciona tu tratamiento, elige el día y horario que mejor se adapte a tu rutina y
            confirma en segundos con el equipo del {CLINIC_INFO.doctor} en {CLINIC_INFO.city}.
          </p>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* ============================================================
              LEFT COLUMN: INTERACTIVE APPOINTMENT FORM OR CONFIRMED PASS
              ============================================================ */}
          <div className="lg:col-span-7">
            {confirmed ? (
              <div
                role="status"
                aria-live="polite"
                className="dz-popover rounded-[18px] border border-[#2A654A]/35 bg-[#FFFFFF] p-6 sm:p-8"
                style={{ ['--transform-origin' as string]: 'center top' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E1914]/10 pb-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF4EF] text-[#2A654A]">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-display text-3xl font-medium text-[#1E1914]">
                        Pase de cita listo
                      </h3>
                      <p className="font-mono-spec text-xs text-[#2A654A]">
                        Folio {confirmed.folio}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmed(null)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#1E1914]/15 px-4 text-xs font-medium text-[#584D3F] transition-transform duration-150 active:scale-[0.97] hover:border-[#A8873E] hover:text-[#1E1914]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Modificar cita</span>
                  </button>
                </div>

                <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-[12px] bg-[#FAF8F2] p-4">
                    <dt className="text-xs text-[#584D3F]">Paciente</dt>
                    <dd className="mt-1 text-base font-semibold text-[#1E1914]">
                      {confirmed.patientName}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-[#FAF8F2] p-4">
                    <dt className="text-xs text-[#584D3F]">Fecha y horario</dt>
                    <dd className="font-mono-spec mt-1 text-sm font-semibold text-[#1E1914]">
                      {confirmed.dateLabel} · {confirmed.time} hrs
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-[#FAF8F2] p-4 sm:col-span-2">
                    <dt className="text-xs text-[#584D3F]">Servicio seleccionado</dt>
                    <dd className="mt-1 flex flex-wrap items-center justify-between gap-2 text-base font-semibold text-[#1E1914]">
                      <span>{confirmed.treatmentName}</span>
                      <span className="font-mono-spec text-sm text-[#765B1C]">
                        {confirmed.priceLabel}
                      </span>
                    </dd>
                  </div>
                </dl>

                <p className="mt-5 text-sm leading-relaxed text-[#584D3F]">
                  Para bloquear tu espacio de forma inmediata en la agenda del consultorio, envía
                  tu pase por WhatsApp al <strong className="text-[#1E1914]">{CLINIC_INFO.phoneDisplay}</strong> y
                  guárdalo en tu calendario.
                </p>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <a
                    href={buildWhatsAppUrl(confirmed)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dz-btn dz-btn-primary flex-1"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Enviar confirmación por WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      downloadIcsFile(confirmed);
                      onToast('Archivo de calendario (.ics) descargado.');
                    }}
                    className="dz-btn dz-btn-outline-light"
                  >
                    <Download className="h-4 w-4 text-[#765B1C]" />
                    <span>Guardar en calendario</span>
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-[18px] border border-[#1E1914]/12 bg-[#FFFFFF] p-6 sm:p-8"
              >
                {/* Step 1: Treatment */}
                <fieldset className="border-0 p-0">
                  <legend className="text-sm font-semibold text-[#1E1914]">
                    1. Motivo de tu consulta
                  </legend>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {TREATMENTS.map((item) => {
                      const isSel = item.id === selectedTreatmentId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onChangeTreatmentId(item.id)}
                          aria-pressed={isSel}
                          className={`flex min-h-[60px] flex-col justify-between rounded-[12px] border px-3.5 py-3 text-left transition-[transform,background-color,border-color] duration-160 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] ${
                            isSel
                              ? 'border-[#A8873E] bg-[#FAF4E6] text-[#1E1914]'
                              : 'border-[#1E1914]/12 bg-[#FAF8F2] text-[#3A3127] hover:border-[#A8873E]/55'
                          }`}
                        >
                          <span className="text-sm font-semibold leading-snug">
                            {item.featured ? 'Paquete Especial ($650 MXN)' : item.name}
                          </span>
                          <span className="mt-1 flex items-center justify-between gap-2 text-xs text-[#584D3F]">
                            <span className="truncate">
                              {item.featured
                                ? 'Consulta + Limpieza + Flúor'
                                : item.duration}
                            </span>
                            <span className="font-mono-spec shrink-0 font-medium text-[#765B1C]">
                              {item.priceLabel}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Step 2: Date & Time */}
                <div className="mt-8 border-t border-[#1E1914]/10 pt-7">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1E1914]">
                      2. Elige fecha y horario
                    </span>
                    <span className="text-xs text-[#584D3F]">Hora local Tuxtla Gutiérrez</span>
                  </div>

                  {/* Date Horizontal Grid */}
                  <div
                    role="radiogroup"
                    aria-label="Fecha de cita"
                    className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5"
                  >
                    {upcomingDays.map((day) => {
                      const isSel = day.iso === selectedDateIso;
                      return (
                        <button
                          key={day.iso}
                          type="button"
                          role="radio"
                          aria-checked={isSel}
                          onClick={() => setSelectedDateIso(day.iso)}
                          className={`flex min-h-[64px] flex-col items-center justify-center rounded-[12px] border px-2 py-2 text-center transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] ${
                            isSel
                              ? 'border-[#1E1914] bg-[#1E1914] text-[#FAF8F2]'
                              : 'border-[#1E1914]/12 bg-[#FAF8F2] text-[#1E1914] hover:border-[#A8873E]'
                          }`}
                        >
                          <span
                            className={`text-[11px] uppercase ${
                              isSel ? 'text-[#E2C47D]' : 'text-[#584D3F]'
                            }`}
                          >
                            {day.weekdayShort}
                          </span>
                          <span className="font-mono-spec text-lg font-semibold leading-tight">
                            {day.dayNum}
                          </span>
                          <span
                            className={`text-[11px] ${
                              isSel ? 'text-[#E5DDCE]' : 'text-[#584D3F]'
                            }`}
                          >
                            {day.monthShort}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Time Slots */}
                  <div
                    role="radiogroup"
                    aria-label="Horario de cita"
                    className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5"
                  >
                    {AVAILABLE_TIME_SLOTS.map((slot) => {
                      const isSel = slot.time === selectedTime;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          role="radio"
                          aria-checked={isSel}
                          onClick={() => setSelectedTime(slot.time)}
                          className={`font-mono-spec flex min-h-[44px] items-center justify-center rounded-[10px] border text-sm font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] ${
                            isSel
                              ? 'border-[#1E1914] bg-[#E2C47D] text-[#16120E]'
                              : 'border-[#1E1914]/14 bg-white text-[#1E1914] hover:border-[#A8873E]'
                          }`}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 3: Patient Details */}
                <div className="mt-8 border-t border-[#1E1914]/10 pt-7">
                  <span className="text-sm font-semibold text-[#1E1914]">
                    3. Tus datos para confirmar
                  </span>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="booking-name"
                        className="block text-xs font-semibold text-[#2E2720]"
                      >
                        Nombre completo *
                      </label>
                      <input
                        id="booking-name"
                        type="text"
                        autoComplete="name"
                        required
                        value={patientName}
                        onChange={(e) => {
                          setPatientName(e.target.value);
                          if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                        }}
                        placeholder="Ej. Valeria Morales"
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? 'booking-name-error' : undefined}
                        className={`mt-1.5 min-h-[46px] w-full rounded-[12px] border bg-[#FAF8F2] px-3.5 text-sm text-[#1E1914] placeholder:text-[#786D5E] transition-colors duration-150 focus:bg-white ${
                          errors.name ? 'border-[#A13428]' : 'border-[#1E1914]/18'
                        }`}
                      />
                      {errors.name && (
                        <p
                          id="booking-name-error"
                          role="alert"
                          className="mt-1.5 text-xs font-medium text-[#A13428]"
                        >
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="booking-phone"
                        className="block text-xs font-semibold text-[#2E2720]"
                      >
                        Teléfono / WhatsApp (10 dígitos) *
                      </label>
                      <input
                        id="booking-phone"
                        type="tel"
                        autoComplete="tel"
                        required
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                        }}
                        placeholder="Ej. 961 000 0000"
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? 'booking-phone-error' : undefined}
                        className={`font-mono-spec mt-1.5 min-h-[46px] w-full rounded-[12px] border bg-[#FAF8F2] px-3.5 text-sm text-[#1E1914] placeholder:font-sans placeholder:text-[#786D5E] transition-colors duration-150 focus:bg-white ${
                          errors.phone ? 'border-[#A13428]' : 'border-[#1E1914]/18'
                        }`}
                      />
                      {errors.phone && (
                        <p
                          id="booking-phone-error"
                          role="alert"
                          className="mt-1.5 text-xs font-medium text-[#A13428]"
                        >
                          {errors.phone}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="booking-notes"
                        className="block text-xs font-semibold text-[#2E2720]"
                      >
                        Motivo o sensibilidad especial (opcional)
                      </label>
                      <textarea
                        id="booking-notes"
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Cuéntanos si presentas sensibilidad, dolor o si es tu primera visita..."
                        className="mt-1.5 w-full rounded-[12px] border border-[#1E1914]/18 bg-[#FAF8F2] px-3.5 py-2.5 text-sm text-[#1E1914] placeholder:text-[#786D5E] transition-colors duration-150 focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Summary & Submit */}
                <div className="mt-6 flex flex-col gap-4 rounded-[12px] bg-[#F1ECE0] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-[#584D3F]">
                    <span className="block font-semibold text-[#1E1914]">
                      {activeTreatment.name}
                    </span>
                    <span className="font-mono-spec mt-0.5 block">
                      {activeDay?.fullLabel} · {selectedTime} hrs · {activeTreatment.priceLabel}
                    </span>
                  </div>
                  <button type="submit" className="dz-btn dz-btn-primary shrink-0">
                    <Calendar className="h-4 w-4" />
                    <span>Confirmar cita</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* ============================================================
              RIGHT COLUMN: TUXTLA GUTIÉRREZ LOCATION & DIRECT CONTACT CARD
              ============================================================ */}
          <aside
            id="ubicacion"
            aria-labelledby="heading-ubicacion"
            className="flex flex-col gap-6 rounded-[18px] bg-[#16120E] p-6 text-[#FAF8F2] sm:p-8 lg:col-span-5"
          >
            <div>
              <h3
                id="heading-ubicacion"
                className="font-display text-3xl font-semibold leading-tight text-[#FAF8F2]"
              >
                Visítanos en{' '}
                <span className="text-[#E8CC86]">Tuxtla Gutiérrez.</span>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#CFC4B1]">
                {CLINIC_INFO.fullTitle} · {CLINIC_INFO.doctor}. Atención con cita previa para
                brindarte un espacio tranquilo y puntual.
              </p>
            </div>

            {/* Interactive Map Preview (Tuxtla Gutiérrez, Chiapas — clean OpenStreetMap embed) */}
            <div className="overflow-hidden rounded-[14px] border border-[#F7F3EA]/14 bg-[#211B15]">
              <iframe
                title="Mapa de ubicación en Tuxtla Gutiérrez, Chiapas — DentalZen"
                src="https://www.openstreetmap.org/export/embed.html?bbox=-93.1780%2C16.7250%2C-93.0650%2C16.7850&layer=mapnik&marker=16.7528%2C-93.1167"
                className="h-[220px] w-full border-0 grayscale-[35%] contrast-[1.05]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="flex items-center justify-between gap-2 border-t border-[#F7F3EA]/10 px-4 py-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#E5DDCE]">
                  <MapPin className="h-3.5 w-3.5 text-[#E2C47D]" />
                  <span>{CLINIC_INFO.city}</span>
                </span>
                <a
                  href={CLINIC_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#E2C47D] underline underline-offset-4 hover:text-white"
                >
                  Ver zona en mapa
                </a>
              </div>
            </div>

            {/* Clinic Hours */}
            <div className="border-t border-[#F7F3EA]/12 pt-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#E2C47D]">
                <Clock className="h-3.5 w-3.5" />
                <span>Horarios de atención</span>
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                {CLINIC_INFO.hours.map((row) => (
                  <div
                    key={row.days}
                    className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#F7F3EA]/8 pb-2 last:border-0 last:pb-0"
                  >
                    <dt className="text-[#D8CEBC]">{row.days}</dt>
                    <dd className="font-mono-spec text-xs text-[#FAF8F2]">{row.time}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Direct Contact Channels (From Official DentalZen Flyer) */}
            <div className="space-y-2.5 border-t border-[#F7F3EA]/12 pt-5">
              <a
                href={`https://wa.me/${CLINIC_INFO.phoneRaw}?text=${encodeURIComponent(
                  'Hola DentalZen, me gustaría solicitar información y ubicación exacta para agendar mi cita en Tuxtla Gutiérrez.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] items-center justify-between rounded-[12px] border border-[#DFC078]/35 bg-[#221C16] px-4 text-sm font-medium text-[#FAF8F2] no-underline transition-[transform,border-color,background-color] duration-150 active:scale-[0.98] hover:border-[#DFC078] hover:bg-[#2A221A]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <MessageCircle className="h-4 w-4 text-[#E2C47D]" />
                  <span>WhatsApp directo</span>
                </span>
                <span className="font-mono-spec text-xs text-[#E2C47D]">
                  {CLINIC_INFO.phoneDisplay}
                </span>
              </a>

              <a
                href={`tel:+${CLINIC_INFO.phoneRaw}`}
                className="flex min-h-[48px] items-center justify-between rounded-[12px] border border-[#F7F3EA]/12 bg-[#1D1712] px-4 text-sm font-medium text-[#E5DDCE] no-underline transition-[transform,border-color] duration-150 active:scale-[0.98] hover:border-[#DFC078]/50 hover:text-white"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-[#C9AB67]" />
                  <span>Llamar al consultorio</span>
                </span>
                <span className="font-mono-spec text-xs">{CLINIC_INFO.phoneDisplay}</span>
              </a>

              <a
                href={CLINIC_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] items-center justify-between rounded-[12px] border border-[#F7F3EA]/12 bg-[#1D1712] px-4 text-sm font-medium text-[#E5DDCE] no-underline transition-[transform,border-color] duration-150 active:scale-[0.98] hover:border-[#DFC078]/50 hover:text-white"
              >
                <span className="inline-flex items-center gap-2.5">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 text-[#C9AB67]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                    <circle cx="12" cy="12" r="4.2" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                  <span>Instagram oficial</span>
                </span>
                <span className="font-mono-spec text-xs">{CLINIC_INFO.instagramHandle}</span>
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
