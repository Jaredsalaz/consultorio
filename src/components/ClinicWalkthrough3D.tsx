import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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
  createBoucleFabricTexture,
  createDoorEtchedGlassTexture,
  createFlutedOakPBR,
  createLimewashPlasterTexture,
  createReceptionSignTexture,
  createSoftShadowTexture,
  createTravertinePBR,
} from '../three/proceduralTextures';
import {
  createArchitecturalArchWall,
  createContactShadow,
  createCurvedReceptionDesk,
  createFlutedCoffeeTable,
  createLinearBrassSconce,
  createOrganicBoucleSofa,
  createRealisticOliveTree,
  createSculptedDentalUnit,
  createSunbeamMesh,
  type ClinicMaterialPalette,
} from '../three/clinicModels';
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
    scrollToProgress(0.34);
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

    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1c1711');
    scene.fog = new THREE.FogExp2('#201a14', 0.025);

    // Physical Image-Based Lighting (RoomEnvironment) for photorealistic reflections on brass, glass, stone & leather
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.68;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      49,
      Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
      0.1,
      65
    );

    // --------------------------------------------------------
    // HIGH-RESOLUTION PROCEDURAL PBR MATERIAL PALETTE
    // --------------------------------------------------------
    const floorTravPBR = createTravertinePBR(5, 14, [2, 2], true);
    const wallTravPBR = createTravertinePBR(4, 2, [2, 3], false);
    const flutedOakPBR = createFlutedOakPBR(4, 1);
    const plasterTex = createLimewashPlasterTexture(4, 3);
    const boucleTex = createBoucleFabricTexture(7, 7);
    const contactShadowTex = createSoftShadowTexture();
    const doorLeftTex = createDoorEtchedGlassTexture('left');
    const doorRightTex = createDoorEtchedGlassTexture('right');
    const receptionSignTex = createReceptionSignTexture();

    const texLoader = new THREE.TextureLoader();
    const receptionPhotoTex = texLoader.load('./media/clinic-reception.jpg');
    receptionPhotoTex.colorSpace = THREE.SRGBColorSpace;
    const smilePhotoTex = texLoader.load('./media/smile-portrait.jpg');
    smilePhotoTex.colorSpace = THREE.SRGBColorSpace;
    const suitePhotoTex = texLoader.load('./media/clinic-suite.jpg');
    suitePhotoTex.colorSpace = THREE.SRGBColorSpace;

    const mats: ClinicMaterialPalette = {
      floorStone: new THREE.MeshPhysicalMaterial({
        map: floorTravPBR.map,
        bumpMap: floorTravPBR.bumpMap,
        bumpScale: 0.012,
        roughnessMap: floorTravPBR.roughnessMap,
        roughness: 0.34,
        metalness: 0.04,
        clearcoat: 0.42,
        clearcoatRoughness: 0.24,
        envMapIntensity: 1.05,
      }),
      wallStone: new THREE.MeshStandardMaterial({
        map: wallTravPBR.map,
        bumpMap: wallTravPBR.bumpMap,
        bumpScale: 0.02,
        roughnessMap: wallTravPBR.roughnessMap,
        color: new THREE.Color('#f1e8d9'),
        roughness: 0.72,
        metalness: 0.02,
        envMapIntensity: 0.65,
      }),
      plaster: new THREE.MeshStandardMaterial({
        map: plasterTex,
        color: new THREE.Color('#f6f0e4'),
        roughness: 0.86,
        metalness: 0.0,
        envMapIntensity: 0.5,
      }),
      oak: new THREE.MeshStandardMaterial({
        map: flutedOakPBR.map,
        bumpMap: flutedOakPBR.bumpMap,
        bumpScale: 0.042,
        roughnessMap: flutedOakPBR.roughnessMap,
        roughness: 0.62,
        metalness: 0.04,
        envMapIntensity: 0.75,
      }),
      brass: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#cfa857'),
        roughness: 0.24,
        metalness: 0.94,
        clearcoat: 0.35,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.65,
      }),
      chrome: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#e6e8ec'),
        roughness: 0.14,
        metalness: 0.96,
        envMapIntensity: 1.5,
      }),
      ceramicPearl: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#f4efe5'),
        roughness: 0.18,
        metalness: 0.03,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.15,
      }),
      leatherCream: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#eae1d0'),
        roughness: 0.38,
        metalness: 0.02,
        clearcoat: 0.28,
        clearcoatRoughness: 0.32,
        sheen: 0.35,
        sheenColor: new THREE.Color('#fff7e8'),
        envMapIntensity: 0.9,
      }),
      boucle: new THREE.MeshPhysicalMaterial({
        map: boucleTex,
        bumpMap: boucleTex,
        bumpScale: 0.016,
        color: new THREE.Color('#ebe2d1'),
        roughness: 0.92,
        metalness: 0.0,
        sheen: 0.85,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color('#fff9ef'),
      }),
      warmEmissive: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#fff7e6'),
        emissive: new THREE.Color('#ffe0a6'),
        emissiveIntensity: 1.6,
        roughness: 0.2,
      }),
      softGlow: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#ffe9bc'),
        emissive: new THREE.Color('#e7b963'),
        emissiveIntensity: 0.95,
        roughness: 0.3,
      }),
      darkBronze: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#2c241c'),
        roughness: 0.44,
        metalness: 0.65,
        envMapIntensity: 1.1,
      }),
      contactShadowTex,
    };

    // --------------------------------------------------------
    // ARCHITECTURAL LIGHTING WITH SOFT SHADOWS
    // --------------------------------------------------------
    const hemiLight = new THREE.HemisphereLight('#fff5e4', '#4d3e2f', 0.85);
    scene.add(hemiLight);

    // Warm morning sun streaming diagonally through the clinic windows (casts real soft shadows!)
    const sunKey = new THREE.DirectionalLight('#ffefd1', 1.85);
    sunKey.position.set(6.5, 6.2, 4.5);
    sunKey.castShadow = true;
    sunKey.shadow.mapSize.set(1024, 1024);
    sunKey.shadow.camera.near = 1;
    sunKey.shadow.camera.far = 34;
    sunKey.shadow.camera.left = -10;
    sunKey.shadow.camera.right = 10;
    sunKey.shadow.camera.top = 10;
    sunKey.shadow.camera.bottom = -16;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.025;
    scene.add(sunKey);

    // Threshold exterior architectural accent light
    const exteriorWarmLight = new THREE.PointLight('#ffe8be', 15, 14, 1.5);
    exteriorWarmLight.position.set(0, 3.65, 9.2);
    scene.add(exteriorWarmLight);

    // Reception soft ceiling cove wash
    const receptionLight = new THREE.PointLight('#fff0d2', 18, 15, 1.5);
    receptionLight.position.set(0.4, 3.7, 0.2);
    scene.add(receptionLight);

    // Corridor warm gallery wash
    const corridorLight = new THREE.PointLight('#f7da9e', 12, 12, 1.55);
    corridorLight.position.set(0, 3.3, -5.8);
    scene.add(corridorLight);

    // Clinical Suite focused overhead surgical key light (casts soft shadows around dental unit)
    const suiteSpot = new THREE.SpotLight('#fff9ee', 34, 16, Math.PI / 2.6, 0.58, 1.4);
    suiteSpot.position.set(-0.2, 4.05, -10.8);
    suiteSpot.target.position.set(-0.2, 0.8, -11.0);
    suiteSpot.castShadow = true;
    suiteSpot.shadow.mapSize.set(1024, 1024);
    suiteSpot.shadow.bias = -0.0004;
    scene.add(suiteSpot);
    scene.add(suiteSpot.target);

    // Specimen pedestal golden rim highlight at the end of the suite
    const pedestalLight = new THREE.PointLight('#ecc97b', 11, 8, 1.6);
    pedestalLight.position.set(0.25, 2.35, -13.9);
    scene.add(pedestalLight);

    // --------------------------------------------------------
    // ARCHITECTURAL SHELL (Honed Stone Floor, Recessed Cove Ceiling, Walls)
    // --------------------------------------------------------
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 34), mats.floorStone);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -2.5);
    floor.receiveShadow = true;
    scene.add(floor);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(14, 34), mats.plaster);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 4.4, -2.5);
    scene.add(ceiling);

    // Left & right structural walls + recessed brushed-bronze baseboards
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 32), mats.wallStone);
    leftWall.position.set(-4.7, 2.2, -2.0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 32), mats.wallStone);
    rightWall.position.set(4.7, 2.2, -2.0);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.6, 0.4), mats.wallStone);
    backWall.position.set(0, 2.2, -16.2);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Recessed architectural shadow-gap baseboards along walls
    [-4.49, 4.49].forEach((wx) => {
      const baseboard = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 30), mats.darkBronze);
      baseboard.position.set(wx, 0.04, -2.0);
      scene.add(baseboard);
    });

    // --------------------------------------------------------
    // STAGE 0: BESPOKE ROMAN ARCH FACADE & CURVED ARCHED GLASS DOORS (Z = +6.2)
    // --------------------------------------------------------
    const entranceGroup = new THREE.Group();
    entranceGroup.position.set(0, 0, 6.2);
    scene.add(entranceGroup);

    // Carved thick architectural travertine arch facade
    const facadeArch = createArchitecturalArchWall(9.6, 4.45, 1.6, 2.02, 0.78, mats);
    entranceGroup.add(facadeArch);

    // Flanking fluted white-oak architectural portal reveals (matching clinic-entrance.jpg!)
    [-2.08, 2.08].forEach((rx) => {
      const oakPanel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.42, 0.86), mats.oak);
      oakPanel.position.set(rx, 2.21, 0.05);
      oakPanel.castShadow = true;
      oakPanel.receiveShadow = true;
      entranceGroup.add(oakPanel);
    });

    // Full continuous brushed champagne-brass Roman arch door frame & vertical jambs
    const archTrim = new THREE.Mesh(
      new THREE.TorusGeometry(1.58, 0.048, 20, 64, Math.PI),
      mats.brass
    );
    archTrim.position.set(0, 2.02, 0.36);
    entranceGroup.add(archTrim);

    [-1.58, 1.58].forEach((jx) => {
      const jamb = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 2.04, 18), mats.brass);
      jamb.position.set(jx, 1.01, 0.36);
      entranceGroup.add(jamb);
    });

    // Concealed overhead warm soffit light washing down across the threshold
    const soffitWash = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.035, 0.08), mats.warmEmissive);
    soffitWash.position.set(0, 3.85, 0.45);
    entranceGroup.add(soffitWash);

    // SWINGING DOUBLE CURVED-ARCH GLASS & BRASS DOORS
    const buildArchedDoorLeaf = (side: 'left' | 'right') => {
      const pivot = new THREE.Group();
      const archR = 1.54;
      const springY = 2.02;
      const hingeX = side === 'left' ? -archR : archR;
      pivot.position.set(hingeX, 0, 0.06);

      const dir = side === 'left' ? 1 : -1;
      const leafW = archR - 0.02;

      // Physically curved half-arch glass door shape matching the Roman portal opening!
      const glassShape = new THREE.Shape();
      if (side === 'left') {
        glassShape.moveTo(0.04, 0.08);
        glassShape.lineTo(leafW - 0.03, 0.08);
        glassShape.lineTo(leafW - 0.03, springY + archR - 0.04);
        glassShape.absarc(archR, springY, archR - 0.04, Math.PI / 2, Math.PI, false);
        glassShape.lineTo(0.04, 0.08);
      } else {
        glassShape.moveTo(-leafW + 0.03, 0.08);
        glassShape.lineTo(-0.04, 0.08);
        glassShape.lineTo(-0.04, springY);
        glassShape.absarc(-archR, springY, archR - 0.04, 0, Math.PI / 2, false);
        glassShape.lineTo(-leafW + 0.03, 0.08);
      }

      const glassGeo = new THREE.ShapeGeometry(glassShape, 36);
      // Normalize UVs cleanly across each leaf so etched DentalZen gold typography aligns crisply
      const posAttr = glassGeo.attributes.position;
      const uvArr = new Float32Array(posAttr.count * 2);
      for (let i = 0; i < posAttr.count; i++) {
        const px = posAttr.getX(i);
        const py = posAttr.getY(i);
        const u = side === 'left' ? px / leafW : (px + leafW) / leafW;
        const v = py / (springY + archR);
        uvArr[i * 2] = clamp(u, 0, 1);
        uvArr[i * 2 + 1] = clamp(v, 0, 1);
      }
      glassGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

      // Crystal-clear architectural glass pane (lets warm sunlit clinic interior shine through)
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#fcf8ef'),
        roughness: 0.06,
        metalness: 0.04,
        transparent: true,
        opacity: 0.24,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.95,
        envMapIntensity: 1.5,
        side: THREE.DoubleSide,
      });
      const pane = new THREE.Mesh(glassGeo, glassMat);
      pivot.add(pane);

      // Dedicated crisp high-contrast smoked-espresso & champagne-gold door lettering overlay (never washed out by glass opacity)
      const letteringMat = new THREE.MeshBasicMaterial({
        map: side === 'left' ? doorLeftTex : doorRightTex,
        transparent: true,
        toneMapped: false,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const letteringOverlay = new THREE.Mesh(glassGeo, letteringMat);
      letteringOverlay.position.z = 0.008;
      pivot.add(letteringOverlay);

      // Brushed brass perimeter stiles & curved top arch rail
      const outerStile = new THREE.Mesh(new THREE.BoxGeometry(0.055, springY + 0.02, 0.065), mats.brass);
      outerStile.position.set(dir * 0.028, springY / 2, 0);
      pivot.add(outerStile);

      const centerStile = new THREE.Mesh(
        new THREE.BoxGeometry(0.052, springY + archR - 0.03, 0.065),
        mats.brass
      );
      centerStile.position.set(dir * (leafW - 0.026), (springY + archR - 0.03) / 2, 0);
      pivot.add(centerStile);

      const bottomRail = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.095, 0.068), mats.brass);
      bottomRail.position.set(dir * (leafW / 2), 0.05, 0);
      pivot.add(bottomRail);

      // Curved brass arch edge following the quarter-circle top of the door leaf
      const topArchRail = new THREE.Mesh(
        new THREE.TorusGeometry(
          archR - 0.025,
          0.032,
          14,
          36,
          Math.PI / 2
        ),
        mats.brass
      );
      topArchRail.position.set(dir * archR, springY, 0);
      topArchRail.rotation.z = side === 'left' ? Math.PI / 2 : 0;
      pivot.add(topArchRail);

      // Bespoke Pill-Shaped Brushed Brass D-Pull Handle (matching clinic-entrance.jpg!)
      const handleX = dir * (leafW - 0.14);
      const handleFront = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.46, 10, 16), mats.brass);
      handleFront.position.set(handleX, 1.32, 0.11);
      pivot.add(handleFront);

      const handleBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.46, 10, 16), mats.brass);
      handleBack.position.set(handleX, 1.32, -0.11);
      pivot.add(handleBack);

      [1.52, 1.12].forEach((hy) => {
        const standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 12), mats.brass);
        standoff.rotation.x = Math.PI / 2;
        standoff.position.set(handleX, hy, 0);
        pivot.add(standoff);
      });

      return pivot;
    };

    const leftDoorPivot = buildArchedDoorLeaf('left');
    const rightDoorPivot = buildArchedDoorLeaf('right');
    entranceGroup.add(leftDoorPivot, rightDoorPivot);

    // --------------------------------------------------------
    // STAGE 1: SUNLIT RECEPTION SANCTUARY (Z = +5.2 to -3.4)
    // --------------------------------------------------------
    // Fluted white-oak accent wall behind reception with two vertical brushed-brass sconces
    const receptionOakWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.32, 6.4), mats.oak);
    receptionOakWall.position.set(-4.42, 2.16, -0.35);
    receptionOakWall.receiveShadow = true;
    scene.add(receptionOakWall);

    [-2.55, 1.85].forEach((sz) => {
      const sconce = createLinearBrassSconce(mats);
      sconce.position.set(-4.31, 2.35, sz);
      sconce.rotation.y = Math.PI / 2;
      scene.add(sconce);
    });

    // Sculpted Architectural Obsidian & Brushed-Brass DentalZen Wall Plaque behind Reception
    const receptionSignGroup = new THREE.Group();
    receptionSignGroup.position.set(-4.29, 2.52, -0.35);
    receptionSignGroup.rotation.y = Math.PI / 2;

    // Concealed warm architectural halo glow behind the brass nameplate
    const signBackGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.62, 1.08),
      mats.softGlow
    );
    signBackGlow.position.z = -0.025;
    receptionSignGroup.add(signBackGlow);

    // Solid brushed champagne-brass outer architectural bezel
    const signBezel = new THREE.Mesh(
      new THREE.BoxGeometry(3.52, 0.98, 0.05),
      mats.brass
    );
    signBezel.castShadow = true;
    receptionSignGroup.add(signBezel);

    // Razor-sharp obsidian-espresso face with luminous champagne-gold DentalZen typography
    const signPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(3.42, 0.9),
      new THREE.MeshBasicMaterial({ map: receptionSignTex, toneMapped: false })
    );
    signPanel.position.z = 0.028;
    receptionSignGroup.add(signPanel);
    scene.add(receptionSignGroup);

    // Sculpted Monolithic Curved Travertine Reception Desk
    const receptionDesk = createCurvedReceptionDesk(mats);
    receptionDesk.position.set(-2.25, 0, -0.4);
    scene.add(receptionDesk);

    // Sculpted Organic Cream Bouclé Waiting Lounge Sofa
    const loungeSofa = createOrganicBoucleSofa(mats);
    loungeSofa.position.set(3.05, 0, -1.35);
    scene.add(loungeSofa);

    // Sculpted Fluted Travertine Coffee Plinth with Books
    const coffeeTable = createFlutedCoffeeTable(mats);
    coffeeTable.position.set(1.7, 0, -1.35);
    scene.add(coffeeTable);

    // Realistic 260-Leaf Mediterranean Studio Olive Tree in Stoneware Amphora
    const oliveTree = createRealisticOliveTree(mats);
    oliveTree.position.set(2.95, 0, 2.35);
    scene.add(oliveTree);

    // Second delicate olive tree flanking the far left threshold for spatial balance
    const oliveTreeLeft = createRealisticOliveTree(mats);
    oliveTreeLeft.scale.setScalar(0.84);
    oliveTreeLeft.position.set(-3.35, 0, 3.65);
    scene.add(oliveTreeLeft);

    // Framed Editorial Gallery Artworks in brushed brass shadow-box frames
    const buildGalleryFrame = (tex: THREE.Texture, w: number, h: number) => {
      const grp = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.055), mats.brass);
      outer.castShadow = true;
      grp.add(outer);
      const matBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(w + 0.02, h + 0.02),
        mats.plaster
      );
      matBoard.position.z = 0.029;
      grp.add(matBoard);
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(w - 0.06, h - 0.06),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      art.position.z = 0.032;
      grp.add(art);
      return grp;
    };

    const art1 = buildGalleryFrame(smilePhotoTex, 1.48, 1.12);
    art1.position.set(4.46, 2.15, 0.85);
    art1.rotation.y = -Math.PI / 2;
    scene.add(art1);

    const art2 = buildGalleryFrame(receptionPhotoTex, 1.78, 1.05);
    art2.position.set(4.46, 2.15, -1.55);
    art2.rotation.y = -Math.PI / 2;
    scene.add(art2);

    // Recessed architectural ceiling cove ring in Reception
    const receptionCove = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.038, 16, 64), mats.warmEmissive);
    receptionCove.rotation.x = Math.PI / 2;
    receptionCove.position.set(0.2, 4.35, 0.1);
    scene.add(receptionCove);

    // Diagonal Volumetric Morning Sunbeam pouring into Reception
    const receptionSunbeam = createSunbeamMesh(3.4, 5.2);
    receptionSunbeam.position.set(1.6, 2.1, 1.4);
    receptionSunbeam.rotation.set(0.18, -0.45, 0.42);
    scene.add(receptionSunbeam);

    // --------------------------------------------------------
    // STAGE 2: ARCHITECTURAL ROMAN ARCH GALLERY CORRIDOR (Z = -3.8 to -7.8)
    // --------------------------------------------------------
    [-4.0, -6.1, -8.0].forEach((zPos) => {
      const archWall = createArchitecturalArchWall(9.2, 4.42, 2.35, 1.48, 0.56, mats);
      archWall.position.set(0, 0, zPos);
      scene.add(archWall);
    });

    // Subtle brass sconces inside corridor gallery bays
    [-5.05, -7.05].forEach((cz) => {
      const sconceL = createLinearBrassSconce(mats);
      sconceL.position.set(-4.44, 2.15, cz);
      sconceL.rotation.y = Math.PI / 2;
      scene.add(sconceL);

      const sconceR = createLinearBrassSconce(mats);
      sconceR.position.set(4.44, 2.15, cz);
      sconceR.rotation.y = -Math.PI / 2;
      scene.add(sconceR);
    });

    // --------------------------------------------------------
    // STAGE 3: SWISS-BOUTIQUE CLINICAL TREATMENT SUITE (Z = -8.5 to -15.6)
    // --------------------------------------------------------
    const suiteGroup = new THREE.Group();
    suiteGroup.position.set(0, 0, -11.4);
    scene.add(suiteGroup);

    // Fluted white-oak clinical cabinetry with honed travertine countertop & brushed brass gooseneck faucet
    const cabLower = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.9, 5.4), mats.oak);
    cabLower.position.set(-4.02, 0.45, 0.1);
    cabLower.castShadow = true;
    cabLower.receiveShadow = true;
    suiteGroup.add(cabLower);

    const cabTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.055, 5.46), mats.floorStone);
    cabTop.position.set(-4.02, 0.93, 0.1);
    cabTop.receiveShadow = true;
    suiteGroup.add(cabTop);

    const cabBacksplash = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.98, 5.4), mats.wallStone);
    cabBacksplash.position.set(-4.46, 1.44, 0.1);
    suiteGroup.add(cabBacksplash);

    const cabUpper = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.4, 5.4), mats.oak);
    cabUpper.position.set(-4.2, 2.66, 0.1);
    cabUpper.castShadow = true;
    suiteGroup.add(cabUpper);

    const underCabLed = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 5.2), mats.warmEmissive);
    underCabLed.position.set(-4.0, 1.94, 0.1);
    suiteGroup.add(underCabLed);

    // Sculpted Brushed-Brass Gooseneck Clinic Sink Faucet
    const faucetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.18, 0.96, 1.15),
      new THREE.Vector3(-4.18, 1.24, 1.15),
      new THREE.Vector3(-4.06, 1.32, 1.15),
      new THREE.Vector3(-3.95, 1.24, 1.15),
    ]);
    const faucet = new THREE.Mesh(
      new THREE.TubeGeometry(faucetCurve, 18, 0.014, 10, false),
      mats.brass
    );
    suiteGroup.add(faucet);

    // Sculpted Swiss-Boutique Ergonomic Dental Unit (Chair + Delivery Arm + Surgical Lamp!)
    const dentalUnit = createSculptedDentalUnit(mats);
    dentalUnit.position.set(-0.32, 0, 0.42);
    dentalUnit.rotation.y = 0.24;
    suiteGroup.add(dentalUnit);

    // Overhead Architectural Circular LED Ceiling Halo (matching clinic-suite.jpg!)
    const ceilingRingBody = new THREE.Mesh(
      new THREE.TorusGeometry(0.98, 0.055, 20, 72),
      mats.ceramicPearl
    );
    ceilingRingBody.rotation.x = Math.PI / 2;
    ceilingRingBody.position.set(-0.22, 3.82, 0.25);
    suiteGroup.add(ceilingRingBody);

    const ceilingRingGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.98, 0.036, 16, 72),
      mats.warmEmissive
    );
    ceilingRingGlow.rotation.x = Math.PI / 2;
    ceilingRingGlow.position.set(-0.22, 3.78, 0.25);
    suiteGroup.add(ceilingRingGlow);

    // Thin suspension cables holding the ring light from ceiling
    [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((ang) => {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.62, 6), mats.brass);
      cable.position.set(-0.22 + Math.cos(ang) * 0.98, 4.12, 0.25 + Math.sin(ang) * 0.98);
      suiteGroup.add(cable);
    });

    // Arched Sunlit Frosted Architectural Window on Suite Right Wall (matching clinic-suite.jpg!)
    const winShape = new THREE.Shape();
    winShape.moveTo(-0.78, 0);
    winShape.lineTo(0.78, 0);
    winShape.lineTo(0.78, 1.52);
    winShape.absarc(0, 1.52, 0.78, 0, Math.PI, false);
    winShape.lineTo(-0.78, 0);

    const frostedWin = new THREE.Mesh(
      new THREE.ShapeGeometry(winShape, 36),
      new THREE.MeshBasicMaterial({ color: '#fbf5e8' })
    );
    frostedWin.position.set(4.46, 0.85, 1.75);
    frostedWin.rotation.y = -Math.PI / 2;
    suiteGroup.add(frostedWin);

    const winBrassTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.79, 0.025, 12, 36, Math.PI),
      mats.brass
    );
    winBrassTrim.position.set(4.44, 2.37, 1.75);
    winBrassTrim.rotation.y = -Math.PI / 2;
    suiteGroup.add(winBrassTrim);

    // Soft Volumetric Sunbeam entering through the suite arched window
    const suiteSunbeam = createSunbeamMesh(2.6, 4.8);
    suiteSunbeam.position.set(2.4, 2.0, 1.5);
    suiteSunbeam.rotation.set(0.12, -0.35, 0.55);
    suiteGroup.add(suiteSunbeam);

    // Wall Diagnostic Display (right side of clinical suite)
    const monitorFrame = buildGalleryFrame(suitePhotoTex, 2.02, 1.15);
    monitorFrame.position.set(4.02, 1.98, -0.95);
    monitorFrame.rotation.y = -Math.PI / 2.28;
    suiteGroup.add(monitorFrame);

    // Sculpted Fluted Stone Specimen Pedestal + Floating 5-Layer Porcelain Tooth Preview
    const plinthShadow = createContactShadow(contactShadowTex, 1.75, 1.75, 0.72);
    plinthShadow.position.set(0.0, 0.004, -2.95);
    suiteGroup.add(plinthShadow);

    const plinthBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.56, 1.04, 40),
      mats.wallStone
    );
    plinthBody.position.set(0.0, 0.52, -2.95);
    plinthBody.castShadow = true;
    plinthBody.receiveShadow = true;
    suiteGroup.add(plinthBody);

    const plinthCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.53, 0.04, 40),
      mats.floorStone
    );
    plinthCap.position.set(0.0, 1.055, -2.95);
    suiteGroup.add(plinthCap);

    const plinthBrassRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.535, 0.016, 14, 56),
      mats.brass
    );
    plinthBrassRim.rotation.x = Math.PI / 2;
    plinthBrassRim.position.set(0.0, 1.08, -2.95);
    suiteGroup.add(plinthBrassRim);

    const miniTooth = buildAnatomicalToothRig();
    miniTooth.rootGroup.scale.setScalar(0.32);
    miniTooth.rootGroup.position.set(0.0, 1.92, -2.95);
    suiteGroup.add(miniTooth.rootGroup);

    // --------------------------------------------------------
    // SUBTLE FLOATING GOLDEN SUNLIGHT DUST MOTES
    // --------------------------------------------------------
    const particleCount = 120;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 7.2;
      pPositions[i * 3 + 1] = 0.5 + Math.random() * 3.4;
      pPositions[i * 3 + 2] = 9.0 - Math.random() * 23.5;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: new THREE.Color('#f4dca0'),
      size: 0.036,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(pGeo, pMat);
    scene.add(dustPoints);

    // --------------------------------------------------------
    // FIRST-PERSON CAMERA SPLINE RAIL (Walking Through the Doors!)
    // --------------------------------------------------------
    const camPosCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 1.66, 10.6),   // Facing the bespoke arched brass & glass doors
      new THREE.Vector3(0.0, 1.65, 7.1),    // Crossing the threshold as doors swing open
      new THREE.Vector3(0.24, 1.64, 3.1),   // Entering sunlit reception with olive trees & curved desk
      new THREE.Vector3(0.32, 1.63, -1.1),  // Passing lounge sofa & monolithic reception desk
      new THREE.Vector3(0.0, 1.63, -5.8),   // Walking through thick Roman stone gallery arches
      new THREE.Vector3(0.58, 1.67, -9.1),  // Entering clinical suite framing sculpted dental unit
      new THREE.Vector3(0.0, 1.84, -12.35), // Framing porcelain tooth specimen pedestal
    ]);

    const camLookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 1.66, 5.0),
      new THREE.Vector3(0.0, 1.6, 1.4),
      new THREE.Vector3(-0.55, 1.48, -1.6),
      new THREE.Vector3(0.1, 1.54, -6.2),
      new THREE.Vector3(-0.08, 1.48, -11.0),
      new THREE.Vector3(-0.18, 1.42, -12.4),
      new THREE.Vector3(0.0, 1.88, -14.35),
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
    // 60FPS ANIMATION LOOP
    // --------------------------------------------------------
    // Pause 3D walkthrough rendering whenever the walkthrough section is scrolled completely off-screen
    let isSectionVisible = true;
    const visObserver = new IntersectionObserver(
      (entries) => {
        isSectionVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '200px 0px' }
    );
    if (sectionRef.current) visObserver.observe(sectionRef.current);

    let rafId = 0;
    let lastTime = performance.now();
    let lastUiSync = 0;
    const tempVec = new THREE.Vector3();
    const lookSmooth = new THREE.Vector3(0, 1.66, 5.0);
    const posSmooth = new THREE.Vector3(0, 1.66, 10.6);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (!isSectionVisible && !autoTourRef.current) {
        lastTime = now;
        return;
      }
      const dt = Math.max(0.001, Math.min(0.05, (now - lastTime) / 1000));
      lastTime = now;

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

      const lerpAlpha = reducedMotionRef.current ? 1 : 1 - Math.exp(-dt * 7.5);
      progressSmoothRef.current +=
        (progressTargetRef.current - progressSmoothRef.current) * lerpAlpha;
      const t = clamp(progressSmoothRef.current, 0, 1);

      // Door opening choreography: swings open smoothly between 3% and 23% scroll
      const doorOpen = smoothstep(0.03, 0.23, t);
      const maxAngle = Math.PI * 0.54;
      leftDoorPivot.rotation.y = doorOpen * maxAngle;
      rightDoorPivot.rotation.y = -doorOpen * maxAngle;

      const targetPos = camPosCurve.getPointAt(t);
      const targetLook = camLookCurve.getPointAt(t);

      const strideBob = reducedMotionRef.current ? 0 : Math.sin(t * Math.PI * 12) * 0.022;
      const headYaw = reducedMotionRef.current ? 0 : pointerNormRef.current.x * 0.3;
      const headPitch = reducedMotionRef.current ? 0 : -pointerNormRef.current.y * 0.14;

      posSmooth.lerp(
        tempVec.set(targetPos.x + headYaw * 0.16, targetPos.y + strideBob, targetPos.z),
        lerpAlpha
      );
      lookSmooth.lerp(
        new THREE.Vector3(
          targetLook.x + headYaw * 0.78,
          targetLook.y + headPitch * 0.4,
          targetLook.z
        ),
        lerpAlpha
      );

      camera.position.copy(posSmooth);
      camera.lookAt(lookSmooth);

      const elapsed = now * 0.001;
      if (!reducedMotionRef.current) {
        miniTooth.rootGroup.rotation.y = elapsed * 0.45;
        miniTooth.rootGroup.position.y = 1.92 + Math.sin(elapsed * 1.4) * 0.045;
        const previewExplode = smoothstep(0.74, 0.98, t) * 0.65;
        miniTooth.layers.forEach((layer) => {
          layer.group.position.lerpVectors(layer.baseOffset, layer.explodeTarget, previewExplode);
        });
        dustPoints.rotation.y = Math.sin(elapsed * 0.08) * 0.035;
      }

      renderer.render(scene, camera);

      if (now - lastUiSync > 32) {
        lastUiSync = now;
        setProgress(t);

        const stationIndex = t < 0.22 ? 0 : t < 0.56 ? 1 : t < 0.86 ? 2 : 3;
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
      visObserver.disconnect();
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      mqReduced.removeEventListener('change', onMqChange);
      envTarget.dispose();
      floorTravPBR.dispose();
      wallTravPBR.dispose();
      flutedOakPBR.dispose();
      plasterTex.dispose();
      boucleTex.dispose();
      contactShadowTex.dispose();
      doorLeftTex.dispose();
      doorRightTex.dispose();
      receptionSignTex.dispose();
      receptionPhotoTex.dispose();
      smilePhotoTex.dispose();
      suitePhotoTex.dispose();
      renderer.dispose();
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
        {/* Live Photorealistic PBR 3D WebGL Canvas */}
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
                  ? './media/clinic-entrance.jpg'
                  : activeStationIdx === 1
                  ? './media/clinic-reception.jpg'
                  : './media/clinic-suite.jpg'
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
              : 'linear-gradient(180deg, rgba(22,18,14,0.52) 0%, rgba(22,18,14,0.04) 34%, rgba(22,18,14,0.68) 100%)',
            transition: 'background 360ms ease',
          }}
          aria-hidden="true"
        />

        {/* INTERACTIVE 3D ENVIRONMENT HOTSPOTS */}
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
            <p className="mt-2 text-xs leading-relaxed text-[#C7BCA9]">{openHotspot.detail}</p>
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

        {/* HERO ENTRY OVERLAY */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-full flex-col justify-between pt-20 pb-24 sm:pt-24 sm:pb-24">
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
              <div
                key={currentStation.id}
                className="dz-popover max-w-lg rounded-[14px] border border-[#F7F3EA]/12 bg-[#16120E]/72 px-5 py-4 backdrop-blur-md"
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

        {/* BOTTOM ARCHITECTURAL WAYFINDER RAIL */}
        <div className="absolute inset-x-0 bottom-4 z-30 sm:bottom-5">
          <div className="dz-wrap flex items-center justify-between gap-3">
            <nav
              aria-label="Estaciones del recorrido virtual"
              className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto rounded-full border border-[#F7F3EA]/14 bg-[#16120E]/82 p-1.5 backdrop-blur-xl sm:flex-initial"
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
