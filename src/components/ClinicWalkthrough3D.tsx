import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  ArrowDown,
  Calendar,
  Compass,
  Play,
  Pause,
  Sparkles,
  Video,
  X,
  ArrowRight,
  Layers,
} from 'lucide-react';
import {
  CLINIC_HOTSPOTS,
  CLINIC_INFO,
  WALKTHROUGH_STATIONS,
  type ClinicHotspot,
} from '../data/clinicData';
import {
  createDoorEtchedGlassTexture,
  createFlutedOakTexture,
  createReceptionSignTexture,
  createTravertineTexture,
} from '../three/proceduralTextures';
import { buildAnatomicalToothRig } from '../three/toothGeometry';

interface ClinicWalkthrough3DProps {
  onSelectTreatmentAndBook: (treatmentId?: string) => void;
  onOpenVideoReel: () => void;
  onJumpToTooth: () => void;
}

interface ProjectedHotspot {
  hotspot: ClinicHotspot;
  x: number;
  y: number;
  visible: boolean;
  opacity: number;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export const ClinicWalkthrough3D: React.FC<ClinicWalkthrough3DProps> = ({
  onSelectTreatmentAndBook,
  onOpenVideoReel,
  onJumpToTooth,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const [progress, setProgress] = useState(0);
  const [activeStationIdx, setActiveStationIdx] = useState(0);
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);
  const [openHotspot, setOpenHotspot] = useState<ClinicHotspot | null>(null);
  const [autoTour, setAutoTour] = useState(false);
  const [webglReady, setWebglReady] = useState(true);

  const progressTargetRef = useRef(0);
  const progressSmoothRef = useRef(0);
  const autoTourRef = useRef(false);
  const pointerNormRef = useRef({ x: 0, y: 0 });
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    autoTourRef.current = autoTour;
  }, [autoTour]);

  // Helper to smoothly scroll the window to a normalized progress [0..1] within the walkthrough runway
  const scrollToProgress = useCallback((targetRatio: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetY = sectionTop + clamp(targetRatio, 0, 1) * scrollable;
    window.scrollTo({
      top: targetY,
      behavior: reducedMotionRef.current ? 'auto' : 'smooth',
    });
  }, []);

  const handleEnterClinic = useCallback(() => {
    setOpenHotspot(null);
    scrollToProgress(0.35);
  }, [scrollToProgress]);

  const handleHotspotAction = useCallback(
    (hs: ClinicHotspot) => {
      setOpenHotspot(null);
      if (hs.actionType === 'open-video') {
        onOpenVideoReel();
      } else if (hs.actionType === 'jump-tooth') {
        onJumpToTooth();
      } else {
        onSelectTreatmentAndBook(hs.treatmentId);
      }
    },
    [onJumpToTooth, onOpenVideoReel, onSelectTreatmentAndBook]
  );

  // Keyboard Escape closes open hotspot popover
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenHotspot(null);
        setAutoTour(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Main Three.js Architectural Clinic Engine
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mqReduced.matches;
    const onMqChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mqReduced.addEventListener('change', onMqChange);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return () => mqReduced.removeEventListener('change', onMqChange);
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#19140f');
    scene.fog = new THREE.FogExp2('#1b1611', 0.036);

    const camera = new THREE.PerspectiveCamera(
      52,
      Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
      0.1,
      60
    );

    // --------------------------------------------------------
    // TEXTURES & MATERIALS (Warm Travertine, Fluted Oak, Brass)
    // --------------------------------------------------------
    const travertineFloorTex = createTravertineTexture(6, 16);
    const travertineWallTex = createTravertineTexture(3, 2);
    const flutedOakTex = createFlutedOakTexture(4, 1);
    const doorLeftTex = createDoorEtchedGlassTexture('left');
    const doorRightTex = createDoorEtchedGlassTexture('right');
    const receptionSignTex = createReceptionSignTexture();

    const texLoader = new THREE.TextureLoader();
    const receptionPhotoTex = texLoader.load('/media/clinic-reception.jpg');
    receptionPhotoTex.colorSpace = THREE.SRGBColorSpace;
    const smilePhotoTex = texLoader.load('/media/smile-portrait.jpg');
    smilePhotoTex.colorSpace = THREE.SRGBColorSpace;
    const suitePhotoTex = texLoader.load('/media/clinic-suite.jpg');
    suitePhotoTex.colorSpace = THREE.SRGBColorSpace;

    const floorMat = new THREE.MeshStandardMaterial({
      map: travertineFloorTex,
      roughness: 0.42,
      metalness: 0.06,
    });
    const wallStoneMat = new THREE.MeshStandardMaterial({
      map: travertineWallTex,
      color: new THREE.Color('#eee5d4'),
      roughness: 0.68,
      metalness: 0.02,
    });
    const plasterMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f4eee1'),
      roughness: 0.82,
      metalness: 0.02,
    });
    const oakMat = new THREE.MeshStandardMaterial({
      map: flutedOakTex,
      roughness: 0.56,
      metalness: 0.05,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c8a65a'),
      roughness: 0.26,
      metalness: 0.88,
    });
    const warmLightMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fff5df'),
      emissive: new THREE.Color('#ffdca2'),
      emissiveIntensity: 1.85,
      roughness: 0.2,
    });
    const leatherCreamMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ece4d5'),
      roughness: 0.42,
      metalness: 0.02,
      clearcoat: 0.22,
    });
    const linenSofaMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e2d7c5'),
      roughness: 0.88,
      metalness: 0.0,
    });

    // --------------------------------------------------------
    // LIGHTING — Architectural Sunlit Sanctuary
    // --------------------------------------------------------
    const hemiLight = new THREE.HemisphereLight('#fff6e8', '#3c3024', 0.95);
    scene.add(hemiLight);

    const exteriorLight = new THREE.PointLight('#ffe8c2', 16, 16, 1.5);
    exteriorLight.position.set(0, 3.8, 9.6);
    scene.add(exteriorLight);

    const receptionSun = new THREE.PointLight('#fff0d4', 24, 18, 1.4);
    receptionSun.position.set(1.2, 3.6, 0.2);
    scene.add(receptionSun);

    const corridorGlow = new THREE.PointLight('#f6d799', 15, 14, 1.5);
    corridorGlow.position.set(0, 3.2, -5.8);
    scene.add(corridorGlow);

    const suiteSurgicalLight = new THREE.PointLight('#fffaf0', 28, 18, 1.45);
    suiteSurgicalLight.position.set(-0.2, 3.3, -11.0);
    scene.add(suiteSurgicalLight);

    const pedestalRimLight = new THREE.PointLight('#e6c273', 14, 9, 1.6);
    pedestalRimLight.position.set(0.2, 2.2, -13.9);
    scene.add(pedestalRimLight);

    // --------------------------------------------------------
    // ARCHITECTURAL SHELL (Floor, Ceiling, Walls)
    // --------------------------------------------------------
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 34), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -2.5);
    scene.add(floor);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(14, 34), plasterMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 4.4, -2.5);
    scene.add(ceiling);

    // Side structural walls of the clinic
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 32), wallStoneMat);
    leftWall.position.set(-4.7, 2.2, -2.0);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 32), wallStoneMat);
    rightWall.position.set(4.7, 2.2, -2.0);
    scene.add(rightWall);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.6, 0.4), wallStoneMat);
    backWall.position.set(0, 2.2, -16.2);
    scene.add(backWall);

    // --------------------------------------------------------
    // ACT I STAGE 0: THE ENTRANCE FACADE & SWINGING ARCH DOORS (Z = +6.2)
    // --------------------------------------------------------
    const entranceGroup = new THREE.Group();
    entranceGroup.position.set(0, 0, 6.2);
    scene.add(entranceGroup);

    // Flanking stone facade piers + fluted oak reveals
    const leftPier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.5, 0.9), wallStoneMat);
    leftPier.position.set(-3.35, 2.25, 0);
    entranceGroup.add(leftPier);

    const rightPier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.5, 0.9), wallStoneMat);
    rightPier.position.set(3.35, 2.25, 0);
    entranceGroup.add(rightPier);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.95, 0.9), wallStoneMat);
    lintel.position.set(0, 4.02, 0);
    entranceGroup.add(lintel);

    const leftOakReveal = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 1.0), oakMat);
    leftOakReveal.position.set(-1.72, 1.8, 0.04);
    entranceGroup.add(leftOakReveal);

    const rightOakReveal = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 1.0), oakMat);
    rightOakReveal.position.set(1.72, 1.8, 0.04);
    entranceGroup.add(rightOakReveal);

    // Arched brass architectural portal molding + full-height vertical brass jambs
    const archTrim = new THREE.Mesh(
      new THREE.TorusGeometry(1.58, 0.055, 16, 48, Math.PI),
      brassMat
    );
    archTrim.position.set(0, 2.02, 0.44);
    entranceGroup.add(archTrim);

    [-1.58, 1.58].forEach((jx) => {
      const jambLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.04, 16), brassMat);
      jambLeg.position.set(jx, 1.01, 0.44);
      entranceGroup.add(jambLeg);
    });

    // Architectural travertine spandrel plate above the brass arch
    const archSpandrelShape = new THREE.Shape();
    archSpandrelShape.moveTo(-1.75, 2.02);
    archSpandrelShape.lineTo(-1.75, 3.62);
    archSpandrelShape.lineTo(1.75, 3.62);
    archSpandrelShape.lineTo(1.75, 2.02);
    archSpandrelShape.absarc(0, 2.02, 1.58, 0, Math.PI, false);
    const spandrelGeo = new THREE.ExtrudeGeometry(archSpandrelShape, {
      depth: 0.48,
      bevelEnabled: false,
    });
    const spandrelMesh = new THREE.Mesh(spandrelGeo, wallStoneMat);
    spandrelMesh.position.set(0, 0, 0.01);
    entranceGroup.add(spandrelMesh);

    // Brass threshold inlay on floor
    const thresholdBar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.02, 0.22), brassMat);
    thresholdBar.position.set(0, 0.01, 0.1);
    entranceGroup.add(thresholdBar);

    // Glowing overhead architectural light strip on entrance soffit
    const entranceSoffitLight = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.04, 0.08), warmLightMat);
    entranceSoffitLight.position.set(0, 3.55, 0.35);
    entranceGroup.add(entranceSoffitLight);

    // SWINGING DOUBLE GLASS & BRASS DOORS
    const buildDoorLeaf = (side: 'left' | 'right') => {
      const pivot = new THREE.Group();
      const hingeX = side === 'left' ? -1.56 : 1.56;
      pivot.position.set(hingeX, 0, 0.06);

      const leafW = 1.52;
      const leafH = 3.42;
      const dir = side === 'left' ? 1 : -1;
      const centerX = dir * (leafW / 2);

      // Etched frosted glass pane
      const glassMat = new THREE.MeshPhysicalMaterial({
        map: side === 'left' ? doorLeftTex : doorRightTex,
        color: new THREE.Color('#fbf7ee'),
        roughness: 0.14,
        metalness: 0.05,
        transparent: true,
        opacity: 0.72,
        clearcoat: 1.0,
        side: THREE.DoubleSide,
      });
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(leafW - 0.12, leafH - 0.14), glassMat);
      pane.position.set(centerX, leafH / 2 + 0.04, 0);
      pivot.add(pane);

      // Brushed brass perimeter stiles & rails
      const outerStile = new THREE.Mesh(new THREE.BoxGeometry(0.065, leafH, 0.07), brassMat);
      outerStile.position.set(dir * 0.032, leafH / 2 + 0.02, 0);
      pivot.add(outerStile);

      const innerStile = new THREE.Mesh(new THREE.BoxGeometry(0.065, leafH, 0.07), brassMat);
      innerStile.position.set(dir * (leafW - 0.032), leafH / 2 + 0.02, 0);
      pivot.add(innerStile);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.07, 0.07), brassMat);
      topRail.position.set(centerX, leafH - 0.015, 0);
      pivot.add(topRail);

      const bottomRail = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.12, 0.07), brassMat);
      bottomRail.position.set(centerX, 0.06, 0);
      pivot.add(bottomRail);

      // Sculptural brass D-pull handle (matching clinic-entrance.jpg!)
      const handleX = dir * (leafW - 0.15);
      const handleBarFront = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 16), brassMat);
      handleBarFront.position.set(handleX, 1.38, 0.12);
      pivot.add(handleBarFront);

      const handleBarBack = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 16), brassMat);
      handleBarBack.position.set(handleX, 1.38, -0.12);
      pivot.add(handleBarBack);

      const standoffTop = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 12), brassMat);
      standoffTop.rotation.x = Math.PI / 2;
      standoffTop.position.set(handleX, 1.62, 0);
      pivot.add(standoffTop);

      const standoffBot = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 12), brassMat);
      standoffBot.rotation.x = Math.PI / 2;
      standoffBot.position.set(handleX, 1.14, 0);
      pivot.add(standoffBot);

      return pivot;
    };

    const leftDoorPivot = buildDoorLeaf('left');
    const rightDoorPivot = buildDoorLeaf('right');
    entranceGroup.add(leftDoorPivot, rightDoorPivot);

    // --------------------------------------------------------
    // ACT I STAGE 1: RECEPTION SANCTUARY (Z = +5 to -3.5)
    // --------------------------------------------------------
    // Fluted oak feature accent wall behind reception
    const receptionOakWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.3, 6.2), oakMat);
    receptionOakWall.position.set(-4.42, 2.15, -0.4);
    scene.add(receptionOakWall);

    // Monolithic travertine reception desk
    const deskBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 3.1), wallStoneMat);
    deskBase.position.set(-2.25, 0.525, -0.4);
    scene.add(deskBase);

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 3.18), plasterMat);
    deskTop.position.set(-2.25, 1.07, -0.4);
    scene.add(deskTop);

    // Warm recessed brass LED strip under reception desk
    const deskGlow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 2.9), warmLightMat);
    deskGlow.position.set(-1.66, 0.08, -0.4);
    scene.add(deskGlow);

    // Illuminated DentalZen architectural signage above reception
    const signPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.8),
      new THREE.MeshBasicMaterial({ map: receptionSignTex, transparent: true })
    );
    signPanel.position.set(-4.28, 2.55, -0.4);
    signPanel.rotation.y = Math.PI / 2;
    scene.add(signPanel);

    // Curved waiting lounge sofa + warm accent table on right side
    const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.44, 2.7), linenSofaMat);
    sofaSeat.position.set(2.9, 0.24, -1.3);
    scene.add(sofaSeat);

    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 2.7), linenSofaMat);
    sofaBack.position.set(3.32, 0.66, -1.3);
    scene.add(sofaBack);

    // Minimal travertine coffee plinth + sculptural botanical olive planter
    const coffeeTable = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.36, 32), wallStoneMat);
    coffeeTable.position.set(1.75, 0.18, -1.3);
    scene.add(coffeeTable);

    const planterPot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.48, 24), wallStoneMat);
    planterPot.position.set(2.55, 0.24, 1.85);
    scene.add(planterPot);

    const oliveLeafMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#5a6b4e'),
      roughness: 0.78,
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: '#5c4734', roughness: 0.85 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 1.35, 10), stemMat);
    stem.position.set(2.55, 1.05, 1.85);
    scene.add(stem);

    [
      [2.55, 1.72, 1.85, 0.36],
      [2.32, 1.54, 1.72, 0.26],
      [2.76, 1.56, 1.96, 0.28],
      [2.48, 1.94, 1.92, 0.24],
    ].forEach(([lx, ly, lz, lr]) => {
      const foliage = new THREE.Mesh(new THREE.IcosahedronGeometry(lr, 1), oliveLeafMat);
      foliage.position.set(lx, ly, lz);
      scene.add(foliage);
    });

    // Editorial framed clinic art panels on reception right wall
    const buildFramedArt = (tex: THREE.Texture, w: number, h: number) => {
      const grp = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06), brassMat);
      grp.add(frame);
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      art.position.z = 0.035;
      grp.add(art);
      return grp;
    };

    const art1 = buildFramedArt(smilePhotoTex, 1.55, 1.18);
    art1.position.set(4.44, 2.1, 1.3);
    art1.rotation.y = -Math.PI / 2;
    scene.add(art1);

    const art2 = buildFramedArt(receptionPhotoTex, 1.85, 1.08);
    art2.position.set(4.44, 2.1, -1.5);
    art2.rotation.y = -Math.PI / 2;
    scene.add(art2);

    // Ceiling recessed warm light coves in reception
    const receptionCove = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.42, 48), warmLightMat);
    receptionCove.rotation.x = Math.PI / 2;
    receptionCove.position.set(0, 4.36, 0.2);
    scene.add(receptionCove);

    // --------------------------------------------------------
    // ACT I STAGE 2: ILLUMINATED ARCHED CORRIDOR (Z = -3.8 to -7.8)
    // --------------------------------------------------------
    [-4.1, -5.9, -7.7].forEach((zPos) => {
      const archPortal = new THREE.Group();
      archPortal.position.set(0, 0, zPos);

      const leftCol = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.4, 0.42), wallStoneMat);
      leftCol.position.set(-3.75, 2.2, 0);
      archPortal.add(leftCol);

      const rightCol = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.4, 0.42), wallStoneMat);
      rightCol.position.set(3.75, 2.2, 0);
      archPortal.add(rightCol);

      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.85, 0.42), wallStoneMat);
      topBeam.position.set(0, 3.98, 0);
      archPortal.add(topBeam);

      // Subtle warm gold light ring illuminating each architectural portal
      const corridorArchMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#e8cb82'),
        emissive: new THREE.Color('#c89c45'),
        emissiveIntensity: 0.72,
        roughness: 0.3,
      });
      const lightArch = new THREE.Mesh(
        new THREE.TorusGeometry(2.96, 0.02, 12, 48, Math.PI),
        corridorArchMat
      );
      lightArch.position.set(0, 0.9, 0.22);
      archPortal.add(lightArch);

      // Floor brass accent strip
      const floorStrip = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.012, 0.045), brassMat);
      floorStrip.position.set(0, 0.006, 0);
      archPortal.add(floorStrip);

      scene.add(archPortal);
    });

    // --------------------------------------------------------
    // ACT I STAGE 3: CLINICAL TREATMENT SUITE (Z = -8.5 to -15.5)
    // --------------------------------------------------------
    const suiteGroup = new THREE.Group();
    suiteGroup.position.set(0, 0, -11.2);
    scene.add(suiteGroup);

    // Fluted oak clinical cabinetry along left wall
    const cabinetLower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.92, 5.2), oakMat);
    cabinetLower.position.set(-4.0, 0.46, 0.2);
    suiteGroup.add(cabinetLower);

    const cabinetTop = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 5.24), wallStoneMat);
    cabinetTop.position.set(-4.0, 0.95, 0.2);
    suiteGroup.add(cabinetTop);

    const cabinetUpper = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 5.2), oakMat);
    cabinetUpper.position.set(-4.2, 2.65, 0.2);
    suiteGroup.add(cabinetUpper);

    const underCabLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 5.0), warmLightMat);
    underCabLight.position.set(-3.98, 1.98, 0.2);
    suiteGroup.add(underCabLight);

    // Sculpted Ergonomic Dental Chair (Cream leather + brushed brass + matte pearl)
    const chairGroup = new THREE.Group();
    chairGroup.position.set(-0.35, 0, 0.3);
    chairGroup.rotation.y = 0.22;
    suiteGroup.add(chairGroup);

    const chairPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.24, 32), plasterMat);
    chairPedestal.position.set(0, 0.12, 0);
    chairGroup.add(chairPedestal);

    const chairColumn = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.55, 0.42), plasterMat);
    chairColumn.position.set(0, 0.46, 0.06);
    chairGroup.add(chairColumn);

    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.15, 0.95), leatherCreamMat);
    chairSeat.position.set(0, 0.78, 0.12);
    chairGroup.add(chairSeat);

    const chairLegRest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.13, 0.78), leatherCreamMat);
    chairLegRest.position.set(0, 0.56, 0.84);
    chairLegRest.rotation.x = 0.42;
    chairGroup.add(chairLegRest);

    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.98, 0.14), leatherCreamMat);
    chairBack.position.set(0, 1.18, -0.58);
    chairBack.rotation.x = -0.58;
    chairGroup.add(chairBack);

    const chairHeadrest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.11), leatherCreamMat);
    chairHeadrest.position.set(0, 1.62, -0.94);
    chairHeadrest.rotation.x = -0.35;
    chairGroup.add(chairHeadrest);

    // Brushed brass armrests
    [-0.43, 0.43].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.62), brassMat);
      arm.position.set(ax, 0.96, 0.02);
      chairGroup.add(arm);
    });

    // Overhead Circular Surgical LED Ring Light (matches clinic-suite.jpg!)
    const surgicalRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.052, 18, 64), warmLightMat);
    surgicalRing.rotation.x = Math.PI / 2;
    surgicalRing.position.set(-0.25, 3.72, 0.1);
    suiteGroup.add(surgicalRing);

    const surgicalRingRim = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.025, 16, 64), brassMat);
    surgicalRingRim.rotation.x = Math.PI / 2;
    surgicalRingRim.position.set(-0.25, 3.74, 0.1);
    suiteGroup.add(surgicalRingRim);

    // Wall Diagnostic Display (right side of clinical suite)
    const monitorFrame = buildFramedArt(suitePhotoTex, 2.05, 1.18);
    monitorFrame.position.set(3.95, 1.95, -0.45);
    monitorFrame.rotation.y = -Math.PI / 2.35;
    suiteGroup.add(monitorFrame);

    // Frosted sunlit arched clinic window on right wall
    const archedWindowGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 2.65),
      new THREE.MeshBasicMaterial({ color: '#fbf4e4' })
    );
    archedWindowGlow.position.set(4.46, 2.0, 1.9);
    archedWindowGlow.rotation.y = -Math.PI / 2;
    suiteGroup.add(archedWindowGlow);

    // Back-of-suite Specimen Plinth with Miniature Rotating 3D Tooth Preview (bridges into Act II!)
    const toothPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 1.05, 36), wallStoneMat);
    toothPlinth.position.set(0.0, 0.525, -3.1);
    suiteGroup.add(toothPlinth);

    const plinthBrassRim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.018, 12, 48), brassMat);
    plinthBrassRim.rotation.x = Math.PI / 2;
    plinthBrassRim.position.set(0.0, 1.05, -3.1);
    suiteGroup.add(plinthBrassRim);

    const miniTooth = buildAnatomicalToothRig();
    miniTooth.rootGroup.scale.setScalar(0.32);
    miniTooth.rootGroup.position.set(0.0, 1.88, -3.1);
    suiteGroup.add(miniTooth.rootGroup);

    // --------------------------------------------------------
    // VOLUMETRIC GOLDEN SUNLIGHT DUST MOTES
    // --------------------------------------------------------
    const particleCount = 160;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 7.6;
      pPositions[i * 3 + 1] = 0.4 + Math.random() * 3.6;
      pPositions[i * 3 + 2] = 9.5 - Math.random() * 24.5;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: new THREE.Color('#efd38f'),
      size: 0.048,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(pGeo, pMat);
    scene.add(dustPoints);

    // --------------------------------------------------------
    // FIRST-PERSON CAMERA SPLINE RAIL (Walking through the Doors!)
    // --------------------------------------------------------
    const camPosCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 1.68, 10.6),   // Outside facing arched glass & brass doors
      new THREE.Vector3(0.0, 1.66, 7.2),    // Stepping across threshold as doors swing open
      new THREE.Vector3(0.18, 1.65, 2.9),   // Entering sunlit reception hall
      new THREE.Vector3(0.32, 1.64, -1.2),  // Passing curved travertine reception & lounge
      new THREE.Vector3(0.0, 1.64, -5.8),   // Gliding down illuminated arched gallery
      new THREE.Vector3(0.55, 1.68, -9.2),  // Entering clinical suite with ergonomic chair
      new THREE.Vector3(0.0, 1.82, -12.35), // Framing specimen pedestal & anatomical tooth
    ]);

    const camLookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 1.66, 5.2),
      new THREE.Vector3(0.0, 1.62, 1.5),
      new THREE.Vector3(-0.65, 1.52, -1.6),
      new THREE.Vector3(0.15, 1.55, -6.2),
      new THREE.Vector3(-0.1, 1.52, -10.8),
      new THREE.Vector3(-0.15, 1.44, -12.6),
      new THREE.Vector3(0.0, 1.86, -14.3),
    ]);

    // --------------------------------------------------------
    // SCROLL & POINTER LISTENERS
    // --------------------------------------------------------
    const updateScrollTarget = () => {
      const sec = sectionRef.current;
      if (!sec) return;
      const rect = sec.getBoundingClientRect();
      const scrollable = Math.max(1, sec.offsetHeight - window.innerHeight);
      const raw = clamp(-rect.top / scrollable, 0, 1);
      progressTargetRef.current = raw;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || reducedMotionRef.current) return;
      pointerNormRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNormRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const onResize = () => {
      if (!host) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    updateScrollTarget();
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);

    // --------------------------------------------------------
    // ANIMATION LOOP (60fps smooth camera + doors + projected hotspots)
    // --------------------------------------------------------
    let rafId = 0;
    let lastTime = performance.now();
    let lastUiSync = 0;
    const tempVec = new THREE.Vector3();
    const lookSmooth = new THREE.Vector3(0, 1.66, 5.2);
    const posSmooth = new THREE.Vector3(0, 1.68, 10.6);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Auto-tour mode smoothly scrolls down the walkthrough runway
      if (autoTourRef.current && sectionRef.current) {
        const sec = sectionRef.current;
        const scrollable = Math.max(1, sec.offsetHeight - window.innerHeight);
        const nextProg = progressTargetRef.current + dt * 0.068;
        if (nextProg >= 0.995) {
          setAutoTour(false);
          autoTourRef.current = false;
        } else {
          const rect = sec.getBoundingClientRect();
          const secTop = window.scrollY + rect.top;
          window.scrollTo({ top: secTop + nextProg * scrollable, behavior: 'auto' });
          progressTargetRef.current = nextProg;
        }
      }

      // Smooth camera rail damping
      const lerpAlpha = reducedMotionRef.current ? 1 : 1 - Math.exp(-dt * 7.5);
      progressSmoothRef.current += (progressTargetRef.current - progressSmoothRef.current) * lerpAlpha;
      const t = clamp(progressSmoothRef.current, 0, 1);

      // Door opening choreography: swings open smoothly between 3% and 23% scroll!
      const doorOpen = smoothstep(0.03, 0.23, t);
      const maxAngle = Math.PI * 0.54;
      leftDoorPivot.rotation.y = doorOpen * maxAngle;
      rightDoorPivot.rotation.y = -doorOpen * maxAngle;

      // Camera rail evaluation + subtle first-person head-look & organic stride cadence
      const targetPos = camPosCurve.getPointAt(t);
      const targetLook = camLookCurve.getPointAt(t);

      const strideBob = reducedMotionRef.current ? 0 : Math.sin(t * Math.PI * 12) * 0.025;
      const headYaw = reducedMotionRef.current ? 0 : pointerNormRef.current.x * 0.34;
      const headPitch = reducedMotionRef.current ? 0 : -pointerNormRef.current.y * 0.16;

      posSmooth.lerp(
        tempVec.set(targetPos.x + headYaw * 0.18, targetPos.y + strideBob, targetPos.z),
        lerpAlpha
      );
      lookSmooth.lerp(
        new THREE.Vector3(targetLook.x + headYaw * 0.85, targetLook.y + headPitch * 0.45, targetLook.z),
        lerpAlpha
      );

      camera.position.copy(posSmooth);
      camera.lookAt(lookSmooth);

      // Gently animate floating mini-tooth specimen in back of suite
      const elapsed = now * 0.001;
      if (!reducedMotionRef.current) {
        miniTooth.rootGroup.rotation.y = elapsed * 0.45;
        miniTooth.rootGroup.position.y = 1.88 + Math.sin(elapsed * 1.4) * 0.05;
        const previewExplode = smoothstep(0.74, 0.98, t) * 0.65;
        miniTooth.layers.forEach((layer) => {
          layer.group.position.lerpVectors(layer.baseOffset, layer.explodeTarget, previewExplode);
        });
        dustPoints.rotation.y = Math.sin(elapsed * 0.08) * 0.04;
      }

      renderer.render(scene, camera);

      // Sync React HUD + 3D-to-2D projected hotspot positions at ~30fps to keep React lightweight
      if (now - lastUiSync > 32) {
        lastUiSync = now;
        setProgress(t);

        const stationIndex =
          t < 0.22 ? 0 : t < 0.56 ? 1 : t < 0.86 ? 2 : 3;
        setActiveStationIdx(stationIndex);

        const w = host.clientWidth;
        const h = host.clientHeight;
        const nextHotspots: ProjectedHotspot[] = CLINIC_HOTSPOTS.map((hs) => {
          const [minR, maxR] = hs.visibleRange;
          const fadeIn = smoothstep(minR - 0.04, minR + 0.04, t);
          const fadeOut = 1 - smoothstep(maxR - 0.05, maxR + 0.04, t);
          const opacity = clamp(fadeIn * fadeOut, 0, 1);

          const v = new THREE.Vector3(...hs.worldPos);
          v.project(camera);
          const inFront = v.z < 1 && v.z > -1;
          const sx = (v.x * 0.5 + 0.5) * w;
          const sy = (-v.y * 0.5 + 0.5) * h;
          const inBounds = sx > 32 && sx < w - 32 && sy > 78 && sy < h - 108;

          return {
            hotspot: hs,
            x: sx,
            y: sy,
            visible: opacity > 0.08 && inFront && inBounds,
            opacity,
          };
        });
        setProjectedHotspots(nextHotspots);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      mqReduced.removeEventListener('change', onMqChange);
      renderer.dispose();
      travertineFloorTex.dispose();
      travertineWallTex.dispose();
      flutedOakTex.dispose();
      doorLeftTex.dispose();
      doorRightTex.dispose();
      receptionSignTex.dispose();
      receptionPhotoTex.dispose();
      smilePhotoTex.dispose();
      suitePhotoTex.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentStation = WALKTHROUGH_STATIONS[activeStationIdx];
  const isAtDoors = progress < 0.14;

  return (
    <section
      ref={sectionRef}
      id="recorrido"
      aria-label="Recorrido virtual 3D del Consultorio Dental DentalZen"
      className="relative w-full bg-[#16120E] text-[#F7F3EA]"
      style={{ height: '420vh', minHeight: '2800px' }}
    >
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
        {/* Live 3D WebGL Canvas */}
        <div
          ref={canvasHostRef}
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        />

        {/* Graceful Photographic Fallback if WebGL is unavailable */}
        {!webglReady && (
          <div className="absolute inset-0 h-full w-full">
            <img
              src={
                activeStationIdx === 0
                  ? '/media/clinic-entrance.jpg'
                  : activeStationIdx === 1
                  ? '/media/clinic-reception.jpg'
                  : '/media/clinic-suite.jpg'
              }
              alt="Recorrido arquitectónico de Consultorio Dental DentalZen"
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {/* Architectural Scrim for AAA Text Legibility over Sunlit 3D Doors */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: isAtDoors
              ? 'linear-gradient(100deg, rgba(18,14,10,0.88) 0%, rgba(18,14,10,0.68) 44%, rgba(18,14,10,0.22) 86%, rgba(18,14,10,0.42) 100%), linear-gradient(180deg, rgba(18,14,10,0.52) 0%, rgba(18,14,10,0.08) 42%, rgba(18,14,10,0.82) 100%)'
              : 'linear-gradient(180deg, rgba(22,18,14,0.56) 0%, rgba(22,18,14,0.06) 35%, rgba(22,18,14,0.72) 100%)',
            transition: 'background 360ms ease',
          }}
          aria-hidden="true"
        />

        {/* ============================================================
            INTERACTIVE 3D ENVIRONMENT HOTSPOTS (Projected from WebGL)
            ============================================================ */}
        <div className="pointer-events-none absolute inset-0 z-20">
          {projectedHotspots.map(({ hotspot, x, y, visible, opacity }) => {
            if (!visible || isAtDoors) return null;
            const isSelected = openHotspot?.id === hotspot.id;
            return (
              <div
                key={hotspot.id}
                className="pointer-events-auto absolute"
                style={{
                  transform: `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) translate(-50%, -50%)`,
                  opacity,
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenHotspot(isSelected ? null : hotspot)}
                  aria-expanded={isSelected}
                  aria-label={`${hotspot.label}: ${hotspot.shortTitle}`}
                  className="group relative inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-[#DFC078]/65 bg-[#16120E]/86 px-3.5 py-2 text-left text-xs leading-none font-medium text-[#F7F3EA] backdrop-blur-md transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]"
                >
                  <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
                    <span className="dz-beacon-ring absolute inline-flex h-full w-full rounded-full bg-[#DFC078]" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#DFC078]" />
                  </span>
                  <span className="whitespace-nowrap leading-none">{hotspot.shortTitle}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Origin-Aware Interactive Hotspot Inspector Card */}
        {openHotspot && (
          <div
            role="dialog"
            aria-label={openHotspot.label}
            className="dz-popover absolute bottom-24 left-1/2 z-30 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-[16px] border border-[#DFC078]/40 bg-[#1B1510]/94 p-5 text-[#F7F3EA] shadow-2xl backdrop-blur-xl sm:bottom-28"
            style={{ ['--transform-origin' as string]: 'center bottom' }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono-spec text-[11px] uppercase tracking-[0.14em] text-[#DFC078]">
                  {openHotspot.label}
                </p>
                <h3 className="font-display mt-1 text-2xl font-semibold text-[#FAF8F2]">
                  {openHotspot.shortTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpenHotspot(null)}
                aria-label="Cerrar detalle del entorno"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#F7F3EA]/15 text-[#F7F3EA]/80 transition-[transform,background-color] duration-150 active:scale-[0.97] hover:bg-[#F7F3EA]/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#E3DAC9]">
              {openHotspot.description}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#C7BCA9]">
              {openHotspot.detail}
            </p>
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleHotspotAction(openHotspot)}
                className="dz-btn dz-btn-primary w-full text-sm"
              >
                {openHotspot.actionType === 'open-video' ? (
                  <Video className="h-4 w-4" />
                ) : openHotspot.actionType === 'jump-tooth' ? (
                  <Layers className="h-4 w-4" />
                ) : (
                  <Calendar className="h-4 w-4" />
                )}
                <span>{openHotspot.ctaLabel}</span>
              </button>
            </div>
          </div>
        )}

        {/* ============================================================
            HERO ENTRY OVERLAY (Visible cleanly at the doors, recedes as you walk in)
            ============================================================ */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-full flex-col justify-between pt-20 pb-24 sm:pt-24 sm:pb-24"
        >
          <div className="dz-wrap">
            {isAtDoors ? (
              <div className="max-w-2xl pt-2 sm:pt-6">
                <h1 className="dz-enter-1 font-display text-[clamp(2.6rem,6vw,5.15rem)] font-semibold leading-[1.01] tracking-[-0.025em] text-[#FAF8F2]">
                  Tu sonrisa comienza{' '}
                  <span className="text-[#E8CC86]">al cruzar la puerta.</span>
                </h1>
                <p className="dz-enter-2 mt-4 max-w-xl text-[clamp(0.96rem,1.45vw,1.12rem)] leading-relaxed text-[#EFE8DA]">
                  Consultorio Dental DentalZen en {CLINIC_INFO.city} con{' '}
                  <strong className="font-semibold text-[#FAF8F2]">{CLINIC_INFO.doctor}</strong>.
                  Consulta, limpieza dental y aplicación de flúor por{' '}
                  <span className="font-mono-spec font-semibold text-[#F4DDA1]">$650 MXN</span>{' '}
                  ({CLINIC_INFO.promo.validity.toLowerCase()}).
                </p>

                <div className="dz-enter-3 pointer-events-auto mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleEnterClinic}
                    className="dz-btn dz-btn-primary"
                  >
                    <span>Entrar al consultorio</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTreatmentAndBook('paquete-especial')}
                    className="dz-btn dz-btn-outline-dark"
                  >
                    <Calendar className="h-4 w-4 text-[#E2C47D]" />
                    <span>Agendar cita</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Receding Editorial Room Caption while walking inside the 3D clinic */
              <div
                key={currentStation.id}
                className="dz-popover max-w-lg rounded-[14px] border border-[#F7F3EA]/12 bg-[#16120E]/68 px-5 py-4 backdrop-blur-md"
                style={{ ['--transform-origin' as string]: 'left top' }}
              >
                <h2 className="font-display text-[clamp(1.65rem,3vw,2.35rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[#FAF8F2]">
                  {currentStation.headline}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#D8CEBC]">
                  {currentStation.subcopy}
                </p>
              </div>
            )}
          </div>

          {/* Scroll Prompt at Doorway */}
          {isAtDoors && (
            <div className="dz-wrap flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#F0D694]">
                <ArrowDown className="h-4 w-4 shrink-0" />
                <span>Desliza hacia abajo para abrir las puertas y caminar dentro</span>
              </div>
              <div className="hidden items-center gap-2 text-xs text-[#D6CBB8] md:inline-flex">
                <Sparkles className="h-3.5 w-3.5 text-[#E8CC86]" />
                <span>Mueve el cursor para mirar alrededor · Explora los puntos interactivos</span>
              </div>
            </div>
          )}
        </div>

        {/* ============================================================
            BOTTOM ARCHITECTURAL WAYFINDER RAIL (Game-like Room Teleport & Auto-Walk)
            ============================================================ */}
        <div className="absolute inset-x-0 bottom-4 z-30 sm:bottom-5">
          <div className="dz-wrap flex items-center justify-between gap-3">
            <nav
              aria-label="Estaciones del recorrido virtual"
              className="flex flex-1 items-center gap-1 overflow-x-auto rounded-full border border-[#F7F3EA]/14 bg-[#16120E]/82 p-1.5 backdrop-blur-xl sm:flex-initial"
            >
              {WALKTHROUGH_STATIONS.map((st, idx) => {
                const isActive = activeStationIdx === idx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setAutoTour(false);
                      setOpenHotspot(null);
                      if (st.id === 'laboratorio') {
                        onJumpToTooth();
                      } else {
                        scrollToProgress(st.scrollAt + (idx === 0 ? 0 : 0.02));
                      }
                    }}
                    aria-current={isActive ? 'step' : undefined}
                    className={`flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] ${
                      isActive
                        ? 'bg-[#E2C47D] text-[#16120E]'
                        : 'text-[#E3DAC9] hover:bg-[#F7F3EA]/10 hover:text-[#FAF8F2]'
                    }`}
                  >
                    <span className="font-mono-spec text-[11px] opacity-85">0{idx + 1}</span>
                    <span>{st.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoTour((v) => !v)}
                aria-pressed={autoTour}
                className="flex min-h-[44px] items-center gap-2 rounded-full border border-[#DFC078]/40 bg-[#16120E]/85 px-4 text-xs font-semibold text-[#FAF8F2] backdrop-blur-xl transition-[transform,background-color,border-color] duration-150 active:scale-[0.97] hover:border-[#DFC078]"
              >
                {autoTour ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[#DFC078]" />
                    <span className="hidden sm:inline">Pausar recorrido</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-[#DFC078]" />
                    <span className="hidden sm:inline">Recorrido automático</span>
                  </>
                )}
              </button>

              <div
                aria-hidden="true"
                className="hidden h-[44px] items-center gap-2 rounded-full border border-[#F7F3EA]/12 bg-[#16120E]/78 px-3.5 font-mono-spec text-[11px] text-[#C7BCA9] backdrop-blur-md lg:flex"
              >
                <Compass className="h-3.5 w-3.5 text-[#DFC078]" />
                <span>{Math.round(progress * 100)}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
