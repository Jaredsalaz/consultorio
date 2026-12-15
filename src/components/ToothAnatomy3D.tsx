import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Calendar, Layers, RotateCcw, Sparkles, SlidersHorizontal } from 'lucide-react';
import { TOOTH_LAYERS, type ToothLayerInfo } from '../data/clinicData';
import { buildAnatomicalToothRig } from '../three/toothGeometry';

interface ToothAnatomy3DProps {
  onSelectTreatmentAndBook: (treatmentId: string) => void;
}

interface ProjectedPin {
  id: ToothLayerInfo['id'];
  name: string;
  x: number;
  y: number;
  visible: boolean;
}

export const ToothAnatomy3D: React.FC<ToothAnatomy3DProps> = ({
  onSelectTreatmentAndBook,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const [selectedLayerId, setSelectedLayerId] = useState<ToothLayerInfo['id']>('esmalte');
  const [explodeFactor, setExplodeFactor] = useState<number>(0.72);
  const [manualOverride, setManualOverride] = useState<boolean>(false);
  const [pins, setPins] = useState<ProjectedPin[]>([]);
  const [webglReady, setWebglReady] = useState(true);

  const explodeRef = useRef(0.72);
  const manualOverrideRef = useRef(false);
  const selectedIdRef = useRef<ToothLayerInfo['id']>('esmalte');
  const rotYTargetRef = useRef(0.35);
  const rotXTargetRef = useRef(0.14);
  const isDraggingRef = useRef(false);
  const lastDragRef = useRef({ x: 0, y: 0 });
  const activePointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    explodeRef.current = explodeFactor;
  }, [explodeFactor]);

  useEffect(() => {
    manualOverrideRef.current = manualOverride;
  }, [manualOverride]);

  useEffect(() => {
    selectedIdRef.current = selectedLayerId;
  }, [selectedLayerId]);

  const activeLayer =
    TOOTH_LAYERS.find((l) => l.id === selectedLayerId) ?? TOOTH_LAYERS[1];

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mqReduced.matches;
    const onMq = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    mqReduced.addEventListener('change', onMq);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return () => mqReduced.removeEventListener('change', onMq);
    }

    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio RoomEnvironment IBL reflections for realistic porcelain enamel & precious champagne gold
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.85;
    roomEnv.dispose();
    pmrem.dispose();

    const initAspect = Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight);
    const camera = new THREE.PerspectiveCamera(38, initAspect, 0.1, 40);
    camera.position.set(0, 0.12, initAspect < 0.95 ? 9.4 : 8.7);
    camera.lookAt(0, -0.18, 0);

    // Studio three-point jewelry-grade lighting
    const ambient = new THREE.AmbientLight('#fff4e2', 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#fff8ec', 2.4);
    keyLight.position.set(4.5, 6.2, 5.2);
    scene.add(keyLight);

    const goldRimLight = new THREE.PointLight('#e6c273', 18, 16, 1.5);
    goldRimLight.position.set(-4.2, 2.2, -2.5);
    scene.add(goldRimLight);

    const coolPorcelainFill = new THREE.PointLight('#dce7f2', 11, 16, 1.6);
    coolPorcelainFill.position.set(4.4, -2.2, 3.2);
    scene.add(coolPorcelainFill);

    const pulpGlowLight = new THREE.PointLight('#d97154', 5, 6, 1.8);
    pulpGlowLight.position.set(0, -0.2, 1.8);
    scene.add(pulpGlowLight);

    // Build sculpted 5-layer anatomical tooth rig
    const { rootGroup, layers } = buildAnatomicalToothRig();
    rootGroup.position.set(0, 0.12, 0);
    scene.add(rootGroup);

    // Subtle vertical clinical measurement axis line behind the tooth
    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -3.2, -0.7),
      new THREE.Vector3(0, 3.1, -0.7),
    ]);
    const axisMat = new THREE.LineBasicMaterial({
      color: '#c9ab67',
      transparent: true,
      opacity: 0.22,
    });
    scene.add(new THREE.Line(axisGeo, axisMat));

    // Scroll-driven automatic layer separation unless user takes manual slider control
    const onScroll = () => {
      if (manualOverrideRef.current || !sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const vh = window.innerHeight;
      const ratio = Math.max(0, Math.min(1, (vh * 0.88 - rect.top) / (vh * 0.95)));
      const target = Math.max(0.08, Math.min(1, ratio));
      explodeRef.current = target;
      setExplodeFactor(Number(target.toFixed(2)));
    };

    // Raycaster for clicking directly on any 3D layer of the tooth
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      if (activePointerIdRef.current !== null) return; // Multi-touch guard (Animate skill!)
      activePointerIdRef.current = e.pointerId;
      isDraggingRef.current = true;
      lastDragRef.current = { x: e.clientX, y: e.clientY };
      downPos = { x: e.clientX, y: e.clientY };
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if unsupported
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current || e.pointerId !== activePointerIdRef.current) return;
      const dx = e.clientX - lastDragRef.current.x;
      const dy = e.clientY - lastDragRef.current.y;
      lastDragRef.current = { x: e.clientX, y: e.clientY };
      rotYTargetRef.current += dx * 0.011;
      rotXTargetRef.current = Math.max(-0.55, Math.min(0.65, rotXTargetRef.current + dy * 0.007));
    };

    const endDrag = (e: PointerEvent) => {
      if (e.pointerId !== activePointerIdRef.current) return;
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      isDraggingRef.current = false;
      activePointerIdRef.current = null;

      // Tap / Click hit-test on individual 3D tooth layer
      if (moved < 8) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(rootGroup.children, true);
        for (const hit of hits) {
          const layerId = hit.object.userData?.layerId as ToothLayerInfo['id'] | undefined;
          if (layerId) {
            setSelectedLayerId(layerId);
            setManualOverride(true);
            setExplodeFactor((prev) => (prev < 0.55 ? 0.85 : prev));
            break;
          }
        }
      }
    };

    const onLostCapture = () => {
      isDraggingRef.current = false;
      activePointerIdRef.current = null;
    };

    const onResize = () => {
      if (!host) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.position.z = aspect < 0.95 ? 9.4 : 8.7;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    renderer.domElement.addEventListener('lostpointercapture', onLostCapture);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    onScroll();

    let rafId = 0;
    let lastTime = performance.now();
    let lastPinSync = 0;
    let currentExplode = explodeRef.current;
    let currentRotY = rotYTargetRef.current;
    let currentRotX = rotXTargetRef.current;

    const baseOpacities: Record<ToothLayerInfo['id'], number> = {
      escudo: 0.48,
      esmalte: 0.94,
      dentina: 0.97,
      pulpa: 0.96,
      raiz: 0.96,
    };

    // Pause 3D tooth WebGL loop when section is scrolled off-screen to preserve mobile battery & 60fps
    let isVisible = true;
    const visObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '250px 0px' }
    );
    if (sectionRef.current) visObserver.observe(sectionRef.current);

    // Position layers initially so the very first rendered frame shows the sculpted tooth cleanly
    layers.forEach((layer) => {
      layer.group.position.lerpVectors(layer.baseOffset, layer.explodeTarget, currentExplode);
    });
    renderer.render(scene, camera);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) {
        lastTime = now;
        return;
      }
      const dt = Math.max(0.001, Math.min(0.05, (now - lastTime) / 1000));
      lastTime = now;
      const smooth = reducedMotion ? 1 : 1 - Math.exp(-dt * 8.5);

      // Gentle ambient rotation when user is not dragging
      if (!isDraggingRef.current && !reducedMotion) {
        rotYTargetRef.current += dt * 0.24;
      }

      currentExplode += (explodeRef.current - currentExplode) * smooth;
      currentRotY += (rotYTargetRef.current - currentRotY) * smooth;
      currentRotX += (rotXTargetRef.current - currentRotX) * smooth;

      rootGroup.rotation.y = currentRotY;
      rootGroup.rotation.x = currentRotX;

      const selectedId = selectedIdRef.current;
      const pulse = reducedMotion ? 0.72 : 0.68 + Math.sin(now * 0.003) * 0.16;

      layers.forEach((layer) => {
        // Compute layer offset along Y + subtle forward showcase shift when active
        const isSelected = layer.id === selectedId;
        const targetVec = new THREE.Vector3().lerpVectors(
          layer.baseOffset,
          layer.explodeTarget,
          currentExplode
        );
        if (isSelected && currentExplode > 0.25) {
          targetVec.z += 0.22;
        }
        layer.group.position.lerp(targetVec, smooth);

        // Smooth scale & focus highlight for the selected anatomical layer
        const targetScale = isSelected ? 1.045 : 0.98;
        layer.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), smooth);

        layer.materials.forEach((mat) => {
          const fullOp = baseOpacities[layer.id];
          const targetOp =
            currentExplode > 0.2
              ? isSelected
                ? Math.min(1, fullOp + 0.12)
                : Math.max(0.28, fullOp * 0.46)
              : fullOp;
          mat.opacity += (targetOp - mat.opacity) * smooth;

          if (layer.id === 'pulpa') {
            mat.emissiveIntensity = isSelected ? pulse + 0.32 : pulse * 0.75;
          }
        });
      });

      renderer.render(scene, camera);

      // Project crisp 3D layer callout pin coordinates at ~25fps
      if (now - lastPinSync > 40) {
        lastPinSync = now;
        const w = host.clientWidth;
        const h = host.clientHeight;
        const nextPins: ProjectedPin[] = layers.map((layer) => {
          const worldPt = new THREE.Vector3(0.95, layer.group.position.y + 0.25, 0);
          worldPt.applyEuler(rootGroup.rotation);
          worldPt.add(rootGroup.position);
          worldPt.project(camera);
          const sx = (worldPt.x * 0.5 + 0.5) * w;
          const sy = (-worldPt.y * 0.5 + 0.5) * h;
          const shortLabels: Record<ToothLayerInfo['id'], string> = {
            escudo: 'Escudo',
            esmalte: 'Esmalte',
            dentina: 'Dentina',
            pulpa: 'Pulpa',
            raiz: 'Raíz',
          };
          return {
            id: layer.id,
            name: shortLabels[layer.id],
            x: Math.max(64, Math.min(w - 64, sx)),
            y: Math.max(36, Math.min(h - 36, sy)),
            visible: currentExplode > 0.22 && worldPt.z < 1,
          };
        });
        setPins(nextPins);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      visObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      renderer.domElement.removeEventListener('lostpointercapture', onLostCapture);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      mqReduced.removeEventListener('change', onMq);
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleResetView = () => {
    setManualOverride(true);
    setExplodeFactor((prev) => (prev > 0.5 ? 0 : 0.92));
    rotYTargetRef.current = 0.35;
    rotXTargetRef.current = 0.14;
  };

  return (
    <section
      ref={sectionRef}
      id="anatomia-dental"
      aria-labelledby="heading-anatomia"
      className="relative w-full bg-[#16120E] py-20 text-[#F7F3EA] sm:py-28"
    >
      <div className="dz-wrap">
        {/* Section Header — clean editorial hierarchy (zero kicker pills) */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h2
              id="heading-anatomia"
              className="font-display text-[clamp(2.25rem,4.6vw,4.15rem)] font-semibold leading-[1.03] tracking-[-0.025em] text-[#FAF8F2]"
            >
              Anatomía viva:{' '}
              <span className="text-[#E8CC86]">el diente en cinco capas.</span>
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-base leading-relaxed text-[#CFC4B1]">
              Cada tratamiento en DentalZen respeta la arquitectura biológica de tu pieza dental.
              Desfasa el modelo 3D, arrástralo para girarlo y selecciona cada capa para descubrir
              cómo la cuidamos.
            </p>
          </div>
        </div>

        {/* Main Split Interactive Stage */}
        <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* LEFT: Interactive 3D Exploded Tooth Canvas */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#F7F3EA]/12 bg-[#1D1712] lg:col-span-7">
            {/* Subtle radial architectural studio backdrop light */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 44%, rgba(226, 196, 125, 0.13) 0%, rgba(22, 18, 14, 0) 64%)',
              }}
              aria-hidden="true"
            />

            {/* Top Utility Bar inside Stage */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#F7F3EA]/10 px-5 py-3.5">
              <div className="flex items-center gap-2 text-xs text-[#D6CBB8]">
                <Layers className="h-4 w-4 text-[#DFC078]" />
                <span>Arrastra para girar 360° · Toca una capa del diente</span>
              </div>
              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DFC078]/35 px-3.5 text-xs font-medium text-[#E2C47D] transition-[transform,background-color] duration-150 active:scale-[0.97] hover:bg-[#DFC078]/12"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{explodeFactor > 0.5 ? 'Ensamblar diente' : 'Desfasar capas'}</span>
              </button>
            </div>

            {/* WebGL Viewport */}
            <div className="relative h-[420px] w-full sm:h-[520px]">
              <div
                ref={canvasHostRef}
                className="h-full w-full cursor-grab active:cursor-grabbing"
                style={{ touchAction: 'pan-y' }}
                aria-label="Modelo 3D interactivo de molar anatómico separado en cinco capas"
              />

              {!webglReady && (
                <img
                  src="./media/dental-craft.jpg"
                  alt="Macro de corona de porcelana y anatomía dental en piedra travertino"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}

              {/* Live Projected Layer Indicator Dots (desktop/tablet) */}
              <div className="pointer-events-none absolute inset-0 hidden sm:block">
                {pins.map((pin, idx) => {
                  if (!pin.visible) return null;
                  const isSel = pin.id === selectedLayerId;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => {
                        setSelectedLayerId(pin.id);
                        setManualOverride(true);
                      }}
                      className={`pointer-events-auto absolute flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition-[transform,background-color,border-color,color] duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] ${
                        isSel
                          ? 'border-[#E8CC86] bg-[#E2C47D] text-[#16120E]'
                          : 'border-[#F7F3EA]/22 bg-[#16120E]/82 text-[#EFE8DA] hover:border-[#E8CC86]/65'
                      }`}
                      style={{
                        transform: `translate3d(${Math.round(pin.x)}px, ${Math.round(pin.y)}px, 0) translate(-50%, -50%)`,
                      }}
                    >
                      <span className="font-mono-spec text-[11px]">0{idx + 1}</span>
                      <span className="whitespace-nowrap">{pin.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Interactive Explosion Scrubber */}
            <div className="relative z-10 border-t border-[#F7F3EA]/10 bg-[#18130E]/90 px-5 py-4">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="tooth-explode-range"
                  className="flex items-center gap-2 text-xs font-medium text-[#E2C47D]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Desfase anatómico de capas</span>
                </label>
                <span className="font-mono-spec text-xs text-[#F7F3EA]">
                  {Math.round(explodeFactor * 100)}%
                </span>
              </div>
              <input
                id="tooth-explode-range"
                type="range"
                min={0}
                max={100}
                value={Math.round(explodeFactor * 100)}
                onChange={(e) => {
                  setManualOverride(true);
                  setExplodeFactor(Number(e.target.value) / 100);
                }}
                className="dz-slider mt-1"
              />
            </div>
          </div>

          {/* RIGHT: 5-Layer Clinical Selector & Detail Card */}
          <div className="flex flex-col justify-between gap-5 lg:col-span-5">
            {/* Layer Selector List */}
            <div
              role="tablist"
              aria-label="Capas anatómicas del diente"
              className="grid gap-2"
            >
              {TOOTH_LAYERS.map((layer, index) => {
                const isSelected = layer.id === selectedLayerId;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedLayerId(layer.id);
                      setManualOverride(true);
                      if (explodeFactor < 0.45) setExplodeFactor(0.85);
                    }}
                    className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-left transition-[transform,background-color,border-color] duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.985] ${
                      isSelected
                        ? 'border-[#DFC078] bg-[#282018] text-[#FAF8F2]'
                        : 'border-[#F7F3EA]/12 bg-[#1B1611] text-[#D2C7B5] hover:border-[#F7F3EA]/26 hover:bg-[#221B14]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-white/25"
                        style={{ backgroundColor: layer.accentHex }}
                        aria-hidden="true"
                      />
                      <div>
                        <div className="text-sm font-semibold">{layer.name}</div>
                        <div className="text-xs italic text-[#B8AB97]">{layer.latinName}</div>
                      </div>
                    </div>
                    <span className="font-mono-spec text-xs text-[#DFC078]">0{index + 1}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Layer Diagnostic Specification Sheet */}
            <div
              key={activeLayer.id}
              role="tabpanel"
              aria-label={activeLayer.name}
              className="dz-popover flex flex-1 flex-col justify-between rounded-[16px] border border-[#DFC078]/32 bg-[#211B15] p-6"
              style={{ ['--transform-origin' as string]: 'center top' }}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-3xl font-medium text-[#FAF8F2]">
                    {activeLayer.name}
                  </h3>
                  <Sparkles className="h-4 w-4 shrink-0 text-[#DFC078]" />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-[#F7F3EA]/10 py-3.5 text-xs">
                  <div>
                    <dt className="text-[#B8AB97]">Composición</dt>
                    <dd className="font-mono-spec mt-1 text-[#F7F3EA]">
                      {activeLayer.composition}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#B8AB97]">Espesor clínico</dt>
                    <dd className="font-mono-spec mt-1 text-[#DFC078]">
                      {activeLayer.thickness}
                    </dd>
                  </div>
                </dl>

                <p className="mt-4 text-sm leading-relaxed text-[#E3DAC9]">
                  {activeLayer.role}
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-[#CFC4B1]">
                  <strong className="font-semibold text-[#FAF8F2]">Protocolo DentalZen: </strong>
                  {activeLayer.clinicalCare}
                </p>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onSelectTreatmentAndBook(activeLayer.treatmentId)}
                  className="dz-btn dz-btn-primary w-full"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Agendar {activeLayer.treatmentLabel}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
