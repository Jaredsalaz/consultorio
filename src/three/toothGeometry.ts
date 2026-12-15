import * as THREE from 'three';
import { createDentinStriationTexture } from './proceduralTextures';
import type { ToothLayerInfo } from '../data/clinicData';

export interface ToothLayerRig {
  id: ToothLayerInfo['id'];
  group: THREE.Group;
  materials: THREE.MeshPhysicalMaterial[];
  baseOffset: THREE.Vector3;
  explodeTarget: THREE.Vector3;
}

/**
 * Parametric sculpted 4-cusp molar crown geometry.
 * Uses spherical coordinates modulated by anatomical molar cusp harmonics
 * so the tooth reads unmistakably as a sculptural real molar, never a primitive blob.
 */
function buildMolarCrownGeometry(
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  radiusBase: number,
  cutoutFraction = 0
): THREE.BufferGeometry {
  const uSegs = 56;
  const vSegs = 40;
  const phiLength = Math.PI * 2 * (1 - cutoutFraction);
  const geo = new THREE.SphereGeometry(radiusBase, uSegs, vSegs, 0, phiLength, 0, Math.PI * 0.72);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const angle = Math.atan2(z, x);
    const rHoriz = Math.sqrt(x * x + z * z);
    const normY = y / radiusBase; // 1 at top occlusal surface, ~ -0.64 at cervical rim

    // Rounded-square horizontal cross-section characteristic of molars
    const sqFactor = 1 + 0.11 * Math.cos(4 * angle);
    x *= sqFactor;
    z *= sqFactor * 0.92;

    // 4 anatomical cusps + central occlusal fossa dip on the top face
    if (normY > 0.25) {
      const topBlend = Math.pow((normY - 0.25) / 0.75, 1.25);
      // 4 cusp peaks at diagonals (+/-45 deg, +/-135 deg)
      const cuspWave = Math.cos(2 * (angle - Math.PI / 4)) * Math.cos(2 * (angle + Math.PI / 4));
      const fourCusp = Math.max(0, -Math.cos(4 * angle));
      const ringProfile = Math.sin(Math.min(1, rHoriz / (radiusBase * 0.92)) * Math.PI);

      // Central occlusal valley (fossa) + 4 raised smooth cusps
      const fossaDip = (1 - Math.min(1, rHoriz / (radiusBase * 0.58))) * 0.34;
      const cuspLift = (0.22 * fourCusp + 0.08 * Math.abs(cuspWave)) * ringProfile;
      y += topBlend * radiusBase * (cuspLift - fossaDip);
    }

    // Gentle cervical waist narrowing near the gumline
    if (normY < 0.05) {
      const waist = 1 - Math.min(1, (0.05 - normY) / 0.7) * 0.24;
      x *= waist;
      z *= waist;
    }

    pos.setXYZ(i, x * scaleX, y * scaleY, z * scaleZ);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single tapered organic root mesh along a 3D CatmullRom spine.
 */
function buildTaperedRootMesh(
  points: THREE.Vector3[],
  baseRadius: number,
  tipRadius: number,
  material: THREE.Material
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const tubularSegments = 28;
  const radialSegments = 20;
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Smooth organic root taper
    const r = baseRadius * Math.pow(1 - t, 0.78) + tipRadius * t;

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      // Slight elliptical cross-section for mesial/distal anatomical fidelity
      const rx = r * 1.12;
      const rz = r * 0.88;

      const vx = center.x + rx * cos * N.x + rz * sin * B.x;
      const vy = center.y + rx * cos * N.y + rz * sin * B.y;
      const vz = center.z + rx * cos * N.z + rz * sin * B.z;

      vertices.push(vx, vy, vz);
      uvs.push(j / radialSegments, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  return new THREE.Mesh(geo, material);
}

/**
 * Constructs the complete 5-layer exploded anatomical molar rig.
 */
export function buildAnatomicalToothRig(): { rootGroup: THREE.Group; layers: ToothLayerRig[] } {
  const rootGroup = new THREE.Group();
  const dentinTex = createDentinStriationTexture();

  // ------------------------------------------------------------------
  // LAYER 1: ESCUDO PREVENTIVO & FLÚOR (Golden crystalline aura cap)
  // ------------------------------------------------------------------
  const escudoGroup = new THREE.Group();
  const escudoMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e8ca82'),
    emissive: new THREE.Color('#8c6b26'),
    emissiveIntensity: 0.28,
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    side: THREE.DoubleSide,
  });
  const escudoMesh = new THREE.Mesh(buildMolarCrownGeometry(1.08, 1.04, 1.08, 1.05, 0), escudoMat);
  escudoMesh.position.y = 0.48;
  escudoMesh.userData.layerId = 'escudo';
  escudoGroup.add(escudoMesh);

  // Delicate floating architectural measurement halo around the preventive shield
  const haloRingMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e5c87e'),
    emissive: new THREE.Color('#b69142'),
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.85,
    transparent: true,
    opacity: 0.85,
  });
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.012, 16, 96), haloRingMat);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = 0.62;
  haloRing.userData.layerId = 'escudo';
  escudoGroup.add(haloRing);

  // ------------------------------------------------------------------
  // LAYER 2: ESMALTE DENTAL (Pearlescent translucent porcelain shell)
  // ------------------------------------------------------------------
  const esmalteGroup = new THREE.Group();
  const esmalteMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#fbf7ee'),
    roughness: 0.11,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    ior: 1.62, // Real refractive index of human tooth enamel
    reflectivity: 0.9,
    sheen: 0.35,
    sheenColor: new THREE.Color('#fff5dd'),
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
  });
  // Slight architectural cutaway window (0.14) so dentin & pulp subtly peek when inspected
  const esmalteMesh = new THREE.Mesh(buildMolarCrownGeometry(1.02, 1.0, 1.02, 1.0, 0.14), esmalteMat);
  esmalteMesh.position.y = 0.4;
  esmalteMesh.rotation.y = Math.PI * 0.2;
  esmalteMesh.userData.layerId = 'esmalte';
  esmalteGroup.add(esmalteMesh);

  // ------------------------------------------------------------------
  // LAYER 3: DENTINA MINERALIZADA (Warm champagne-gold inner body)
  // ------------------------------------------------------------------
  const dentinaGroup = new THREE.Group();
  const dentinaMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d7b16a'),
    map: dentinTex,
    roughness: 0.36,
    metalness: 0.08,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
    transparent: true,
    opacity: 0.97,
    side: THREE.DoubleSide,
  });
  const dentinaCrown = new THREE.Mesh(buildMolarCrownGeometry(0.84, 0.86, 0.84, 0.96, 0.2), dentinaMat);
  dentinaCrown.position.y = 0.28;
  dentinaCrown.rotation.y = Math.PI * 0.22;
  dentinaCrown.userData.layerId = 'dentina';
  dentinaGroup.add(dentinaCrown);

  // Inner cervical collar connecting dentin smoothly toward root furcation
  const dentinaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.56, 0.42, 36), dentinaMat);
  dentinaBase.position.y = -0.18;
  dentinaBase.userData.layerId = 'dentina';
  dentinaGroup.add(dentinaBase);

  // ------------------------------------------------------------------
  // LAYER 4: PULPA DENTAL Y MICROVASCULATURA (Luminous warm amber core)
  // ------------------------------------------------------------------
  const pulpaGroup = new THREE.Group();
  const pulpaMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d97154'),
    emissive: new THREE.Color('#b4482a'),
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.7,
    transparent: true,
    opacity: 0.95,
  });

  // Central pulp chamber with delicate pulp horns
  const chamber = new THREE.Mesh(buildMolarCrownGeometry(0.45, 0.5, 0.45, 0.84, 0), pulpaMat);
  chamber.position.y = 0.14;
  chamber.userData.layerId = 'pulpa';
  pulpaGroup.add(chamber);

  // 3 sculpted root canal nerve & microvessel filaments descending into the roots
  const canal1 = buildTaperedRootMesh(
    [
      new THREE.Vector3(-0.22, 0.05, 0.06),
      new THREE.Vector3(-0.34, -0.58, 0.12),
      new THREE.Vector3(-0.42, -1.25, 0.08),
      new THREE.Vector3(-0.32, -1.78, -0.02),
    ],
    0.11,
    0.022,
    pulpaMat
  );
  const canal2 = buildTaperedRootMesh(
    [
      new THREE.Vector3(0.22, 0.05, 0.04),
      new THREE.Vector3(0.36, -0.6, 0.1),
      new THREE.Vector3(0.44, -1.28, 0.05),
      new THREE.Vector3(0.38, -1.76, -0.04),
    ],
    0.11,
    0.022,
    pulpaMat
  );
  const canal3 = buildTaperedRootMesh(
    [
      new THREE.Vector3(0.0, 0.04, -0.18),
      new THREE.Vector3(0.04, -0.62, -0.34),
      new THREE.Vector3(0.08, -1.24, -0.4),
      new THREE.Vector3(0.05, -1.68, -0.32),
    ],
    0.095,
    0.02,
    pulpaMat
  );
  [canal1, canal2, canal3].forEach((m) => {
    m.userData.layerId = 'pulpa';
    pulpaGroup.add(m);
  });

  // ------------------------------------------------------------------
  // LAYER 5: CEMENTO, RAÍZ Y SOPORTE PERIODONTAL (Bifurcated roots + collar)
  // ------------------------------------------------------------------
  const raizGroup = new THREE.Group();
  const raizMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#cfc2ac'),
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.2,
    transparent: true,
    opacity: 0.96,
  });

  const rootTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.54, 0.44, 36), raizMat);
  rootTrunk.position.y = -0.32;
  rootTrunk.userData.layerId = 'raiz';
  raizGroup.add(rootTrunk);

  const mesialRoot = buildTaperedRootMesh(
    [
      new THREE.Vector3(-0.26, -0.4, 0.08),
      new THREE.Vector3(-0.42, -0.92, 0.14),
      new THREE.Vector3(-0.48, -1.48, 0.08),
      new THREE.Vector3(-0.34, -1.96, -0.02),
    ],
    0.34,
    0.06,
    raizMat
  );
  const distalRoot = buildTaperedRootMesh(
    [
      new THREE.Vector3(0.26, -0.4, 0.06),
      new THREE.Vector3(0.42, -0.94, 0.12),
      new THREE.Vector3(0.49, -1.5, 0.05),
      new THREE.Vector3(0.41, -1.94, -0.04),
    ],
    0.33,
    0.06,
    raizMat
  );
  const palatalRoot = buildTaperedRootMesh(
    [
      new THREE.Vector3(0.0, -0.4, -0.22),
      new THREE.Vector3(0.05, -0.92, -0.38),
      new THREE.Vector3(0.09, -1.45, -0.44),
      new THREE.Vector3(0.05, -1.86, -0.34),
    ],
    0.29,
    0.055,
    raizMat
  );

  // Subtle architectural bone/periodontal support base ring
  const boneCollarMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#705d47'),
    roughness: 0.62,
    metalness: 0.15,
    transparent: true,
    opacity: 0.55,
  });
  const boneRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.032, 16, 72), boneCollarMat);
  boneRing.rotation.x = Math.PI / 2;
  boneRing.position.y = -1.98;
  boneRing.userData.layerId = 'raiz';

  [mesialRoot, distalRoot, palatalRoot, boneRing].forEach((m) => {
    m.userData.layerId = 'raiz';
    raizGroup.add(m);
  });

  rootGroup.add(escudoGroup, esmalteGroup, dentinaGroup, pulpaGroup, raizGroup);

  const layers: ToothLayerRig[] = [
    {
      id: 'escudo',
      group: escudoGroup,
      materials: [escudoMat, haloRingMat],
      baseOffset: new THREE.Vector3(0, 0, 0),
      explodeTarget: new THREE.Vector3(0, 1.48, 0),
    },
    {
      id: 'esmalte',
      group: esmalteGroup,
      materials: [esmalteMat],
      baseOffset: new THREE.Vector3(0, 0, 0),
      explodeTarget: new THREE.Vector3(0, 0.82, 0),
    },
    {
      id: 'dentina',
      group: dentinaGroup,
      materials: [dentinaMat],
      baseOffset: new THREE.Vector3(0, 0, 0),
      explodeTarget: new THREE.Vector3(0, 0.14, 0),
    },
    {
      id: 'pulpa',
      group: pulpaGroup,
      materials: [pulpaMat],
      baseOffset: new THREE.Vector3(0, 0, 0),
      explodeTarget: new THREE.Vector3(0, -0.44, 0),
    },
    {
      id: 'raiz',
      group: raizGroup,
      materials: [raizMat, boneCollarMat],
      baseOffset: new THREE.Vector3(0, 0, 0),
      explodeTarget: new THREE.Vector3(0, -1.12, 0),
    },
  ];

  return { rootGroup, layers };
}
