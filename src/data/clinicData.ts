export interface ClinicHotspot {
  id: string;
  zone: 'entrada' | 'recepcion' | 'pasillo' | 'cabina';
  label: string;
  shortTitle: string;
  description: string;
  detail: string;
  ctaLabel: string;
  actionType: 'book-promo' | 'book-treatment' | 'open-video' | 'jump-tooth';
  treatmentId?: string;
  worldPos: [number, number, number];
  visibleRange: [number, number];
}

export interface ToothLayerInfo {
  id: 'escudo' | 'esmalte' | 'dentina' | 'pulpa' | 'raiz';
  name: string;
  latinName: string;
  composition: string;
  thickness: string;
  role: string;
  clinicalCare: string;
  treatmentId: string;
  treatmentLabel: string;
  accentHex: string;
  explodeOffset: [number, number, number];
}

export interface TreatmentItem {
  id: string;
  name: string;
  priceLabel: string;
  duration: string;
  featured?: boolean;
  promoWindow?: string;
  summary: string;
  includes: string[];
  image: string;
  imageAlt: string;
}

export interface FilmChapter {
  id: string;
  title: string;
  durationSec: number;
  caption: string;
  environmentNote: string;
  image: string;
  imageAlt: string;
  panFrom: { x: number; y: number; scale: number };
  panTo: { x: number; y: number; scale: number };
}

export const CLINIC_INFO = {
  brand: 'DentalZen',
  fullTitle: 'Consultorio Dental · DentalZen',
  doctor: 'E.C.D. Jared E. Zenteno Zenteno',
  specialty: 'Cirujano Dentista',
  city: 'Tuxtla Gutiérrez, Chiapas',
  phoneDisplay: '961 213 6751',
  phoneRaw: '529612136751',
  instagramHandle: '@dentalzen_12',
  instagramUrl: 'https://www.instagram.com/dentalzen_12/',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Tuxtla+Guti%C3%A9rrez+Chiapas+Consultorio+Dental',
  promo: {
    price: '$650 MXN',
    label: 'Precio especial',
    includes: 'Consulta + Limpieza dental + Aplicación de flúor',
    validity: 'Del 1 al 15 de diciembre',
  },
  hours: [
    { days: 'Lunes a Viernes', time: '09:00 – 14:00 · 16:00 – 20:00' },
    { days: 'Sábados', time: '09:00 – 14:00' },
    { days: 'Domingos', time: 'Previa cita únicamente' },
  ],
};

export const WALKTHROUGH_STATIONS = [
  {
    id: 'entrada',
    label: 'Entrada',
    scrollAt: 0.0,
    headline: 'Tu sonrisa comienza al cruzar la puerta.',
    subcopy:
      'Bienvenido a DentalZen en Tuxtla Gutiérrez. Desliza suavemente para abrir las puertas y caminar dentro del consultorio.',
  },
  {
    id: 'recepcion',
    label: 'Recepción',
    scrollAt: 0.34,
    headline: 'Calma arquitectónica desde el primer minuto.',
    subcopy:
      'Travertino cálido, luz natural y citas puntuales sin esperas innecesarias. Explora los puntos interactivos de la sala.',
  },
  {
    id: 'cabina',
    label: 'Cabina Clínica',
    scrollAt: 0.68,
    headline: 'Precisión clínica en un entorno sereno.',
    subcopy:
      'Tecnología ultrasónica, iluminación quirúrgica LED de espectro natural y protocolos indoloros diseñados alrededor de tu comodidad.',
  },
  {
    id: 'laboratorio',
    label: 'Anatomía 3D',
    scrollAt: 0.96,
    headline: 'Cada capa del diente merece cuidado experto.',
    subcopy:
      'Continúa al laboratorio anatómico para desfasar el diente en 5 capas interactivas y entender cómo protegemos tu salud bucal.',
  },
] as const;

export const CLINIC_HOTSPOTS: ClinicHotspot[] = [
  {
    id: 'hs-puerta',
    zone: 'entrada',
    label: 'Acceso principal DentalZen',
    shortTitle: 'Cruzar la puerta',
    description: 'Puerta de cristal templado y latón champán hacia el consultorio del E.C.D. Jared E. Zenteno Zenteno.',
    detail: 'Atención personalizada en Tuxtla Gutiérrez · Cita previa y paquete preventivo disponible.',
    ctaLabel: 'Ver paquete de $650 MXN',
    actionType: 'book-promo',
    treatmentId: 'paquete-especial',
    worldPos: [0, 1.85, 6.2],
    visibleRange: [0.0, 0.22],
  },
  {
    id: 'hs-recepcion',
    zone: 'recepcion',
    label: 'Mostrador de Recepción',
    shortTitle: 'Promoción vigente · $650',
    description: 'Consulta de valoración + Limpieza dental ultrasónica + Aplicación profesional de flúor.',
    detail: 'Vigente del 1 al 15 de diciembre. Reserva directa por plataforma o WhatsApp 961 213 6751.',
    ctaLabel: 'Reservar promoción',
    actionType: 'book-promo',
    treatmentId: 'paquete-especial',
    worldPos: [-2.15, 1.35, -0.4],
    visibleRange: [0.24, 0.56],
  },
  {
    id: 'hs-sala',
    zone: 'recepcion',
    label: 'Sala de Espera Zen',
    shortTitle: 'Ambiente sin estrés',
    description: 'Diseñada para reducir la ansiedad dental: luz cálida indirecta, acústica suave y atención puntual.',
    detail: 'Cada consulta reserva un bloque exclusivo para explicarte tu diagnóstico con calma.',
    ctaLabel: 'Ver recorrido en video',
    actionType: 'open-video',
    worldPos: [2.45, 1.15, -1.6],
    visibleRange: [0.28, 0.58],
  },
  {
    id: 'hs-sillon',
    zone: 'cabina',
    label: 'Unidad Dental Ergonómica',
    shortTitle: 'Cabina de atención',
    description: 'Sillón ergonómico de soporte lumbar, profilaxis ultrasónica de baja vibración y protocolos sin dolor.',
    detail: 'Esterilización rigurosa grado hospitalario antes y después de cada paciente.',
    ctaLabel: 'Agendar limpieza y valoración',
    actionType: 'book-treatment',
    treatmentId: 'limpieza-ultrasonica',
    worldPos: [-0.25, 1.05, -10.8],
    visibleRange: [0.58, 0.92],
  },
  {
    id: 'hs-monitor',
    zone: 'cabina',
    label: 'Estación de Diagnóstico Visual',
    shortTitle: 'Anatomía & Video clínico',
    description: 'Visualización clara de esmalte, dentina y raíces antes de iniciar cualquier procedimiento.',
    detail: 'Toca para inspeccionar el modelo anatómico 3D por capas.',
    ctaLabel: 'Desfasar diente en capas',
    actionType: 'jump-tooth',
    worldPos: [2.1, 1.75, -11.9],
    visibleRange: [0.62, 0.98],
  },
];

export const TOOTH_LAYERS: ToothLayerInfo[] = [
  {
    id: 'escudo',
    name: 'Escudo Preventivo & Flúor',
    latinName: 'Capa Remineralizante',
    composition: 'Fluorapatita superficial',
    thickness: '0.08 – 0.15 mm',
    role: 'Barrera microscópica que refuerza el esmalte frente a ácidos y sensibilidad térmica diaria.',
    clinicalCare: 'Se potencia mediante profilaxis ultrasónica y barniz de flúor clínico en consulta.',
    treatmentId: 'paquete-especial',
    treatmentLabel: 'Paquete Preventivo $650',
    accentHex: '#DFC078',
    explodeOffset: [0, 1.42, 0],
  },
  {
    id: 'esmalte',
    name: 'Esmalte Dental',
    latinName: 'Substantia adamantina',
    composition: '96% hidroxiapatita cristalina',
    thickness: '1.5 – 2.5 mm',
    role: 'El tejido más mineralizado del cuerpo humano. Protege la corona y otorga translucidez natural.',
    clinicalCare: 'Limpieza ultrasónica no abrasiva, blanqueamiento seguro y micro-selladores conservadores.',
    treatmentId: 'estetica-blanqueamiento',
    treatmentLabel: 'Estética y Blanqueamiento',
    accentHex: '#F3EFE6',
    explodeOffset: [0, 0.78, 0],
  },
  {
    id: 'dentina',
    name: 'Dentina Mineralizada',
    latinName: 'Substantia eburnea',
    composition: '70% mineral · túbulos dentinarios',
    thickness: '2.0 – 3.5 mm',
    role: 'Núcleo estructural elástico que absorbe la carga masticatoria y define el matiz cálido del diente.',
    clinicalCare: 'Restauraciones con resinas nanohíbridas miméticas que sellan caries sin debilitar la pieza.',
    treatmentId: 'resinas-esteticas',
    treatmentLabel: 'Resinas de Alta Precisión',
    accentHex: '#CFA863',
    explodeOffset: [0, 0.1, 0],
  },
  {
    id: 'pulpa',
    name: 'Pulpa Dental y Microvasculatura',
    latinName: 'Pulpa dentis',
    composition: 'Tejido neurovascular vivo',
    thickness: 'Cámara y conductos radiculares',
    role: 'Centro vital que nutre la dentina y transmite sensibilidad protectora ante estímulos profundos.',
    clinicalCare: 'Diagnóstico temprano y endodoncia conservadora indolora para preservar tu pieza natural.',
    treatmentId: 'endodoncia-conservadora',
    treatmentLabel: 'Endodoncia Conservadora',
    accentHex: '#C96A50',
    explodeOffset: [0, -0.42, 0],
  },
  {
    id: 'raiz',
    name: 'Cemento, Raíz y Soporte',
    latinName: 'Radix dentis & Periodontium',
    composition: 'Cemento radicular y ligamento',
    thickness: '11 – 14 mm de anclaje',
    role: 'Ancla el diente con firmeza al hueso alveolar y amortigua cada movimiento al masticar.',
    clinicalCare: 'Control periodontal profundo, valoración de encías y seguimiento preventivo semestral.',
    treatmentId: 'valoracion-integral',
    treatmentLabel: 'Valoración Integral',
    accentHex: '#9C8B74',
    explodeOffset: [0, -1.12, 0],
  },
];

export const TREATMENTS: TreatmentItem[] = [
  {
    id: 'paquete-especial',
    name: 'Consulta + Limpieza Dental + Aplicación de Flúor',
    priceLabel: '$650 MXN',
    duration: '45 min',
    featured: true,
    promoWindow: 'Del 1 al 15 de diciembre',
    summary:
      'Nuestro paquete preventivo insignia para revisar integralmente tu salud bucal, retirar sarro con ultrasonido suave y blindar tu esmalte con flúor clínico.',
    includes: [
      'Exploración diagnóstica completa con E.C.D. Jared E. Zenteno Zenteno',
      'Limpieza dental ultrasónica y pulido de manchas superficiales',
      'Aplicación de flúor remineralizante contra sensibilidad y caries',
    ],
    image: '/media/smile-portrait.jpg',
    imageAlt: 'Sonrisa saludable e iluminada tras limpieza dental profesional en DentalZen',
  },
  {
    id: 'limpieza-ultrasonica',
    name: 'Profilaxis Ultrasónica Profunda',
    priceLabel: 'Según valoración',
    duration: '40 min',
    summary:
      'Eliminación delicada de placa bacteriana y cálculo supragingival cuidando la integridad de las encías y el brillo del esmalte.',
    includes: [
      'Ultrasonido de alta frecuencia con irrigación templada',
      'Pulido con pasta profiláctica fina de bajo índice abrasivo',
      'Guía personalizada de higiene y prevención',
    ],
    image: '/media/clinic-suite.jpg',
    imageAlt: 'Cabina clínica moderna de DentalZen equipada para limpieza dental ultrasónica',
  },
  {
    id: 'estetica-blanqueamiento',
    name: 'Estética Dental y Blanqueamiento Clínico',
    priceLabel: 'Previa valoración',
    duration: '60 min',
    summary:
      'Aclaramiento supervisado con agentes desensibilizantes y armonización estética respetando la translucidez natural del esmalte.',
    includes: [
      'Registro fotográfico de tono inicial y diagnóstico de esmalte',
      'Protección gingival de barrera y protocolo de baja sensibilidad',
      'Plan de mantenimiento para resultados duraderos',
    ],
    image: '/media/dental-craft.jpg',
    imageAlt: 'Corona y carilla cerámica traslúcida sobre piedra travertino representando estética dental',
  },
  {
    id: 'resinas-esteticas',
    name: 'Restauraciones y Resinas Miméticas',
    priceLabel: 'Previa valoración',
    duration: '45 min',
    summary:
      'Reconstrucción anatómica con resinas de última generación que igualan el tono, brillo y anatomía exacta de tu diente.',
    includes: [
      'Remoción conservadora de tejido afectado bajo aislamiento',
      'Estratificación cromática por capas para acabado imperceptible',
      'Ajuste oclusal fino para una mordida cómoda',
    ],
    image: '/media/clinic-reception.jpg',
    imageAlt: 'Recepción luminosa de DentalZen con acabados en travertino y madera acanalada',
  },
  {
    id: 'endodoncia-conservadora',
    name: 'Endodoncia Conservadora Indolora',
    priceLabel: 'Previa valoración',
    duration: '75 min',
    summary:
      'Tratamiento de conductos enfocado en aliviar el dolor, eliminar la infección pulpar y conservar tu diente natural por años.',
    includes: [
      'Anestesia local progresiva y confort durante toda la sesión',
      'Limpieza y sellado tridimensional de conductos',
      'Coordinación de restauración definitiva para proteger la pieza',
    ],
    image: '/media/clinic-entrance.jpg',
    imageAlt: 'Acceso arquitectónico principal del consultorio DentalZen con puertas de cristal y latón',
  },
  {
    id: 'valoracion-integral',
    name: 'Valoración Dental Integral',
    priceLabel: 'Consulta inicial',
    duration: '35 min',
    summary:
      'Diagnóstico detallado pieza por pieza, plan de tratamiento transparente por etapas y presupuesto claro antes de decidir.',
    includes: [
      'Revisión periodontal, dental y articular completa',
      'Explicación visual del estado de cada pieza sin tecnicismos confusos',
      'Plan preventivo y correctivo adaptado a tus objetivos',
    ],
    image: '/media/clinic-suite.jpg',
    imageAlt: 'Unidad dental de consulta y valoración integral en DentalZen Tuxtla Gutiérrez',
  },
];

export const FILM_CHAPTERS: FilmChapter[] = [
  {
    id: 'ch-umbral',
    title: '01 · El Umbral',
    durationSec: 6,
    caption: 'Arquitectura serena en Tuxtla Gutiérrez diseñada para disolver la tensión antes de sentarte.',
    environmentNote: 'Acceso principal · Luz natural y travertino',
    image: '/media/clinic-entrance.jpg',
    imageAlt: 'Entrada arquitectónica de DentalZen con puertas arqueadas de vidrio y latón champán',
    panFrom: { x: 0, y: 0, scale: 1.02 },
    panTo: { x: 0, y: -1.5, scale: 1.12 },
  },
  {
    id: 'ch-recepcion',
    title: '02 · Recepción Zen',
    durationSec: 6,
    caption: 'Citas puntuales, atención cálida y explicación honesta de tu plan dental.',
    environmentNote: 'Sala de recepción · E.C.D. Jared E. Zenteno Zenteno',
    image: '/media/clinic-reception.jpg',
    imageAlt: 'Recepción luminosa de DentalZen con mostrador curvo de piedra travertino',
    panFrom: { x: -1.8, y: 0, scale: 1.06 },
    panTo: { x: 1.8, y: -1, scale: 1.14 },
  },
  {
    id: 'ch-cabina',
    title: '03 · Cabina Clínica',
    durationSec: 6,
    caption: 'Ergonomía, esterilización estricta y tecnología ultrasónica en cada sesión.',
    environmentNote: 'Cabina de tratamiento · Iluminación LED quirúrgica',
    image: '/media/clinic-suite.jpg',
    imageAlt: 'Cabina clínica moderna con sillón dental ergonómico crema y lámpara LED circular',
    panFrom: { x: 1.5, y: 0.5, scale: 1.04 },
    panTo: { x: -1.5, y: -1.2, scale: 1.13 },
  },
  {
    id: 'ch-precision',
    title: '04 · Precisión Estética',
    durationSec: 6,
    caption: 'Materiales biocompatibles y detalles anatómicos que respetan la naturalidad de tu sonrisa.',
    environmentNote: 'Laboratorio de estética y prevención',
    image: '/media/dental-craft.jpg',
    imageAlt: 'Detalles macro de porcelana estética dental y espejo clínico dorado',
    panFrom: { x: 0, y: 1.5, scale: 1.03 },
    panTo: { x: 0, y: -1.5, scale: 1.12 },
  },
];

export const AVAILABLE_TIME_SLOTS = [
  { time: '09:00', period: 'Mañana' },
  { time: '10:00', period: 'Mañana' },
  { time: '11:00', period: 'Mañana' },
  { time: '12:00', period: 'Mañana' },
  { time: '13:00', period: 'Mañana' },
  { time: '16:00', period: 'Tarde' },
  { time: '17:00', period: 'Tarde' },
  { time: '18:00', period: 'Tarde' },
  { time: '19:00', period: 'Tarde' },
] as const;
