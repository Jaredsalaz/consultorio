import * as THREE from 'three';

export interface ClinicMaterialPalette {
  floorStone: THREE.MeshPhysicalMaterial;
  wallStone: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  oak: THREE.MeshStandardMaterial;
  brass: THREE.MeshPhysicalMaterial;
  chrome: THREE.MeshPhysicalMaterial;
  ceramicPearl: THREE.MeshPhysicalMaterial;
  leatherCream: THREE.MeshPhysicalMaterial;
  boucle: THREE.MeshPhysicalMaterial;
  warmEmissive: THREE.MeshStandardMaterial;
  softGlow: THREE.MeshStandardMaterial;
  darkBronze: THREE.MeshStandardMaterial;
  contactShadowTex: THREE.Texture;
}

/** Creates a soft grounded AO shadow decal plane right above floor y = 0.004 */
export function createContactShadow(
  tex: THREE.Texture,
  width: number,
  depth: number,
  opacity = 0.72
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.004;
  return mesh;
}

/** Helper to draw a smooth stadium / rounded rectangle THREE.Shape centered at (0,0) */
function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw, hh);
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

/** Normalizes ExtrudeGeometry UVs from world meters into large architectural stone slabs (~1.6m per slab) */
function scaleExtrudeUVs(geo: THREE.BufferGeometry, scale = 0.22) {
  const uv = geo.attributes.uv;
  if (!uv) return;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * scale, uv.getY(i) * scale);
  }
  uv.needsUpdate = true;
}

/**
 * Monolithic Curved Roman Travertine Reception Desk (matching clinic-reception.jpg)
 */
export function createCurvedReceptionDesk(mats: ClinicMaterialPalette): THREE.Group {
  const group = new THREE.Group();

  // Contact AO shadow grounding the monolithic desk
  group.add(createContactShadow(mats.contactShadowTex, 2.2, 4.1, 0.78));

  // Recessed bronze toe-kick plinth
  const kickGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.92, 2.86, 0.42), {
    depth: 0.11,
    bevelEnabled: false,
    curveSegments: 24,
  });
  kickGeo.rotateX(-Math.PI / 2);
  const kick = new THREE.Mesh(kickGeo, mats.darkBronze);
  kick.position.y = 0.005;
  group.add(kick);

  // Subtle recessed warm LED floor-wash glow strip under overhang
  const glowGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.98, 2.94, 0.44), {
    depth: 0.025,
    bevelEnabled: false,
    curveSegments: 24,
  });
  glowGeo.rotateX(-Math.PI / 2);
  const glow = new THREE.Mesh(glowGeo, mats.softGlow);
  glow.position.y = 0.095;
  group.add(glow);

  // Main sculpted curved travertine body with soft vertical chamfer
  const bodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.12, 3.06, 0.48), {
    depth: 0.9,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 4,
    curveSegments: 32,
  });
  bodyGeo.rotateX(-Math.PI / 2);
  scaleExtrudeUVs(bodyGeo, 0.14);
  const body = new THREE.Mesh(bodyGeo, mats.wallStone);
  body.position.y = 0.12;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Honed overhanging countertop slab with bullnose bevel
  const topGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.22, 3.16, 0.52), {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 4,
    curveSegments: 32,
  });
  topGeo.rotateX(-Math.PI / 2);
  scaleExtrudeUVs(topGeo, 0.08);
  const top = new THREE.Mesh(topGeo, mats.floorStone);
  top.position.y = 1.03;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Brass pinstripe inlay around top edge
  const inlayGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.14, 3.08, 0.49), {
    depth: 0.012,
    bevelEnabled: false,
    curveSegments: 32,
  });
  inlayGeo.rotateX(-Math.PI / 2);
  const inlay = new THREE.Mesh(inlayGeo, mats.brass);
  inlay.position.y = 1.018;
  group.add(inlay);

  // Sculpted matte stoneware ceramic vessel on reception desk (LatheGeometry)
  const vasePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.18, 0.12),
    new THREE.Vector2(0.19, 0.24),
    new THREE.Vector2(0.09, 0.34),
    new THREE.Vector2(0.1, 0.42),
    new THREE.Vector2(0.085, 0.42),
  ];
  const vase = new THREE.Mesh(new THREE.LatheGeometry(vasePts, 28), mats.ceramicPearl);
  vase.position.set(0.05, 1.09, 0.72);
  vase.castShadow = true;
  group.add(vase);

  // Minimalist brushed brass desk lamp on reception counter
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.025, 24), mats.brass);
  lampBase.position.set(-0.08, 1.1, -0.78);
  group.add(lampBase);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 14), mats.brass);
  lampStem.position.set(-0.08, 1.27, -0.78);
  group.add(lampStem);
  const lampDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    mats.brass
  );
  lampDome.position.set(-0.08, 1.4, -0.78);
  lampDome.castShadow = true;
  group.add(lampDome);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), mats.warmEmissive);
  lampBulb.position.set(-0.08, 1.38, -0.78);
  group.add(lampBulb);

  // Sleek digital appointment check-in tablet on angled brass stand
  const tabletStand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.12), mats.brass);
  tabletStand.position.set(0.05, 1.16, -0.15);
  tabletStand.rotation.z = -0.25;
  group.add(tabletStand);
  const tabletBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.24, 0.32),
    mats.darkBronze
  );
  tabletBody.position.set(0.09, 1.24, -0.15);
  tabletBody.rotation.z = -0.45;
  group.add(tabletBody);
  const tabletScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.2),
    new THREE.MeshBasicMaterial({ color: '#f7f1e3' })
  );
  tabletScreen.position.set(0.102, 1.245, -0.15);
  tabletScreen.rotation.y = Math.PI / 2;
  tabletScreen.rotation.x = 0;
  tabletScreen.rotation.order = 'ZYX';
  tabletScreen.rotation.z = -0.45;
  group.add(tabletScreen);

  return group;
}

/**
 * Sculptural Curved Cream Bouclé Waiting Lounge Sofa (matching clinic-entrance.jpg)
 */
export function createOrganicBoucleSofa(mats: ClinicMaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.add(createContactShadow(mats.contactShadowTex, 2.1, 3.5, 0.72));

  // Recessed walnut/bronze shadow base
  const plinthGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.95, 2.55, 0.44), {
    depth: 0.08,
    bevelEnabled: false,
    curveSegments: 24,
  });
  plinthGeo.rotateX(-Math.PI / 2);
  const plinth = new THREE.Mesh(plinthGeo, mats.darkBronze);
  plinth.position.y = 0.005;
  group.add(plinth);

  // Plush beveled seat cushion
  const seatGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.06, 2.74, 0.48), {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.065,
    bevelSize: 0.055,
    bevelSegments: 6,
    curveSegments: 32,
  });
  seatGeo.rotateX(-Math.PI / 2);
  const seat = new THREE.Mesh(seatGeo, mats.boucle);
  seat.position.y = 0.13;
  seat.castShadow = true;
  seat.receiveShadow = true;
  group.add(seat);

  // Sculpted wrap-around bolster backrest
  const backGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.32, 2.56, 0.15), {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 6,
    curveSegments: 24,
  });
  backGeo.rotateX(-Math.PI / 2);
  const back = new THREE.Mesh(backGeo, mats.boucle);
  back.position.set(0.36, 0.46, 0);
  back.castShadow = true;
  back.receiveShadow = true;
  group.add(back);

  // Rounded curved armrests at both ends
  [-1.12, 1.12].forEach((zOff) => {
    const armGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.84, 0.24, 0.11), {
      depth: 0.32,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.05,
      bevelSegments: 5,
      curveSegments: 20,
    });
    armGeo.rotateX(-Math.PI / 2);
    const arm = new THREE.Mesh(armGeo, mats.boucle);
    arm.position.set(0.08, 0.42, zOff);
    arm.castShadow = true;
    group.add(arm);
  });

  // Two sculpted accent throw pillows
  const pillowGeo = new THREE.SphereGeometry(0.24, 20, 16);
  pillowGeo.scale(0.45, 0.95, 1.2);
  const p1 = new THREE.Mesh(pillowGeo, mats.leatherCream);
  p1.position.set(0.14, 0.68, -0.68);
  p1.rotation.set(0.12, 0.15, 0.25);
  p1.castShadow = true;
  group.add(p1);

  const p2 = new THREE.Mesh(pillowGeo, mats.leatherCream);
  p2.position.set(0.14, 0.68, 0.66);
  p2.rotation.set(-0.1, -0.18, 0.22);
  p2.castShadow = true;
  group.add(p2);

  return group;
}

/**
 * Sculpted Fluted Travertine Coffee Plinth with editorial books & ceramic vessel
 */
export function createFlutedCoffeeTable(mats: ClinicMaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.add(createContactShadow(mats.contactShadowTex, 1.45, 1.45, 0.65));

  // Fluted stone drum base
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.32, 36), mats.wallStone);
  drum.position.y = 0.16;
  drum.castShadow = true;
  drum.receiveShadow = true;
  group.add(drum);

  // Subtle vertical ribs around the drum
  const ribGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.31, 8);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, mats.wallStone);
    rib.position.set(Math.cos(a) * 0.45, 0.16, Math.sin(a) * 0.45);
    group.add(rib);
  }

  // Honed overhanging circular marble top with soft edge
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.51, 0.036, 40), mats.floorStone);
  top.position.y = 0.34;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Stacked editorial art books on table
  const book1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.22), mats.ceramicPearl);
  book1.position.set(-0.1, 0.375, 0.06);
  book1.rotation.y = 0.28;
  group.add(book1);

  const book2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.026, 0.18), mats.darkBronze);
  book2.position.set(-0.1, 0.404, 0.05);
  book2.rotation.y = 0.42;
  group.add(book2);

  // Ceramic decorative bowl
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.07, 0.055, 24),
    mats.brass
  );
  bowl.position.set(0.18, 0.386, -0.1);
  group.add(bowl);

  return group;
}

/**
 * Refined Mediterranean Studio Olive Tree (Lathe stoneware amphora + twisting branches + 240 instanced olive leaves!)
 */
export function createRealisticOliveTree(mats: ClinicMaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.add(createContactShadow(mats.contactShadowTex, 1.15, 1.15, 0.62));

  // Turned matte stoneware planter amphora
  const potProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.27, 0.16),
    new THREE.Vector2(0.3, 0.38),
    new THREE.Vector2(0.24, 0.56),
    new THREE.Vector2(0.26, 0.6),
    new THREE.Vector2(0.22, 0.6),
    new THREE.Vector2(0.21, 0.5),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 32), mats.wallStone);
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  // Dark soil disk inside pot
  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.215, 24),
    new THREE.MeshStandardMaterial({ color: '#3b3026', roughness: 0.96 })
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.53;
  group.add(soil);

  // Organic multi-branch olive wood trunk & boughs
  const barkMat = new THREE.MeshStandardMaterial({
    color: '#6b5947',
    roughness: 0.9,
    metalness: 0.0,
  });

  const branchSpecs: { pts: THREE.Vector3[]; r: number }[] = [
    {
      pts: [
        new THREE.Vector3(0, 0.5, 0),
        new THREE.Vector3(-0.04, 0.92, 0.03),
        new THREE.Vector3(0.03, 1.32, -0.02),
        new THREE.Vector3(-0.06, 1.72, 0.05),
      ],
      r: 0.036,
    },
    {
      pts: [
        new THREE.Vector3(-0.02, 1.08, 0.02),
        new THREE.Vector3(-0.24, 1.36, 0.14),
        new THREE.Vector3(-0.42, 1.64, 0.22),
      ],
      r: 0.021,
    },
    {
      pts: [
        new THREE.Vector3(0.02, 1.18, -0.01),
        new THREE.Vector3(0.26, 1.46, -0.14),
        new THREE.Vector3(0.42, 1.76, -0.18),
      ],
      r: 0.02,
    },
    {
      pts: [
        new THREE.Vector3(0.01, 1.35, 0.0),
        new THREE.Vector3(0.18, 1.66, 0.24),
        new THREE.Vector3(0.3, 1.94, 0.34),
      ],
      r: 0.017,
    },
    {
      pts: [
        new THREE.Vector3(-0.03, 1.48, 0.02),
        new THREE.Vector3(-0.22, 1.78, -0.2),
        new THREE.Vector3(-0.34, 2.02, -0.28),
      ],
      r: 0.016,
    },
    {
      pts: [
        new THREE.Vector3(-0.04, 1.65, 0.04),
        new THREE.Vector3(0.04, 1.96, 0.02),
        new THREE.Vector3(0.08, 2.18, -0.04),
      ],
      r: 0.014,
    },
  ];

  const tipAnchors: THREE.Vector3[] = [];
  branchSpecs.forEach(({ pts, r }) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, r, 8, false), barkMat);
    tube.castShadow = true;
    group.add(tube);
    tipAnchors.push(curve.getPoint(0.55), curve.getPoint(0.78), curve.getPoint(1.0));
  });

  // Delicate elongated olive leaf blade geometry rendered via a single InstancedMesh
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.026, 0.045, 0, 0.11);
  leafShape.quadraticCurveTo(-0.026, 0.045, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 5);

  const leafMat = new THREE.MeshStandardMaterial({
    color: '#6b7a5e',
    roughness: 0.64,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const leafCount = 260;
  const instancedLeaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const oliveTones = ['#5d6d51', '#6e7e61', '#7d8c6e', '#516047', '#899679'];

  for (let i = 0; i < leafCount; i++) {
    const anchor = tipAnchors[i % tipAnchors.length];
    const seed1 = Math.sin(i * 12.9898) * 43758.5453;
    const r1 = seed1 - Math.floor(seed1);
    const seed2 = Math.sin(i * 78.233) * 43758.5453;
    const r2 = seed2 - Math.floor(seed2);
    const seed3 = Math.sin(i * 41.173) * 43758.5453;
    const r3 = seed3 - Math.floor(seed3);

    const phi = r1 * Math.PI * 2;
    const rad = 0.05 + r2 * 0.24;
    const ySpread = (r3 - 0.42) * 0.26;

    dummy.position.set(
      anchor.x + Math.cos(phi) * rad,
      anchor.y + ySpread,
      anchor.z + Math.sin(phi) * rad
    );
    dummy.rotation.set(
      (r1 - 0.5) * 2.1,
      phi + r3 * 1.8,
      (r2 - 0.5) * 1.4
    );
    const sc = 0.72 + r3 * 0.65;
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    instancedLeaves.setMatrixAt(i, dummy.matrix);

    color.set(oliveTones[i % oliveTones.length]);
    instancedLeaves.setColorAt(i, color);
  }
  instancedLeaves.instanceMatrix.needsUpdate = true;
  if (instancedLeaves.instanceColor) instancedLeaves.instanceColor.needsUpdate = true;
  instancedLeaves.castShadow = true;
  group.add(instancedLeaves);

  return group;
}

/**
 * Swiss-Boutique Sculpted Ergonomic Dental Unit (inspired directly by clinic-suite.jpg)
 */
export function createSculptedDentalUnit(mats: ClinicMaterialPalette): THREE.Group {
  const group = new THREE.Group();

  // Grounded AO shadow beneath the entire dental unit
  group.add(createContactShadow(mats.contactShadowTex, 2.3, 2.9, 0.8));

  // Cast matte-pearl sculpted floor baseplate with chamfered pill profile
  const baseGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.84, 1.48, 0.4), {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 5,
    curveSegments: 28,
  });
  baseGeo.rotateX(-Math.PI / 2);
  const basePlate = new THREE.Mesh(baseGeo, mats.ceramicPearl);
  basePlate.position.set(0, 0.02, 0.1);
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  group.add(basePlate);

  // Subtle brass foot-pedal & trim ring next to base
  const pedal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 24), mats.chrome);
  pedal.position.set(-0.68, 0.025, 0.35);
  group.add(pedal);
  const pedalArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.012, 10, 24, Math.PI),
    mats.brass
  );
  pedalArch.position.set(-0.68, 0.045, 0.35);
  group.add(pedalArch);

  // Sculpted cantilevered hydraulic lift housing
  const liftHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.32, 0.56, 28),
    mats.ceramicPearl
  );
  liftHousing.position.set(0, 0.36, -0.08);
  liftHousing.rotation.x = 0.22;
  liftHousing.castShadow = true;
  group.add(liftHousing);

  const pivotCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.12, 24),
    mats.brass
  );
  pivotCollar.rotation.z = Math.PI / 2;
  pivotCollar.position.set(0, 0.64, -0.02);
  group.add(pivotCollar);

  // Ergonomic Cream Napa Leather Seat Pan (smooth rounded cushion)
  const seatGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.68, 0.78, 0.24), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.045,
    bevelSegments: 5,
    curveSegments: 24,
  });
  seatGeo.rotateX(-Math.PI / 2);
  const seat = new THREE.Mesh(seatGeo, mats.leatherCream);
  seat.position.set(0, 0.72, 0.12);
  seat.rotation.x = -0.08;
  seat.castShadow = true;
  seat.receiveShadow = true;
  group.add(seat);

  // Contoured Knee-Break Leg Rest + Calf Cushion
  const legGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.6, 0.72, 0.22), {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.04,
    bevelSegments: 5,
    curveSegments: 24,
  });
  legGeo.rotateX(-Math.PI / 2);
  const legRest = new THREE.Mesh(legGeo, mats.leatherCream);
  legRest.position.set(0, 0.57, 0.79);
  legRest.rotation.x = 0.42;
  legRest.castShadow = true;
  group.add(legRest);

  // Sculpted Tapered Lumbar Backrest (ergonomic narrower upper shoulders)
  const backShape = new THREE.Shape();
  backShape.moveTo(-0.31, -0.45);
  backShape.quadraticCurveTo(-0.35, -0.1, -0.25, 0.42);
  backShape.quadraticCurveTo(0, 0.52, 0.25, 0.42);
  backShape.quadraticCurveTo(0.35, -0.1, 0.31, -0.45);
  backShape.quadraticCurveTo(0, -0.52, -0.31, -0.45);

  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 5,
    curveSegments: 24,
  });
  const backRest = new THREE.Mesh(backGeo, mats.leatherCream);
  backRest.position.set(0, 1.13, -0.53);
  backRest.rotation.x = -0.54;
  backRest.castShadow = true;
  group.add(backRest);

  // Pearl sculpted rear shell behind backrest
  const shellGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 20,
  });
  const backShell = new THREE.Mesh(shellGeo, mats.ceramicPearl);
  backShell.position.set(0, 1.1, -0.58);
  backShell.rotation.x = -0.54;
  group.add(backShell);

  // Articulated Double-Hinge Slim Headrest
  const neckRod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 12), mats.chrome);
  neckRod.position.set(0, 1.54, -0.84);
  neckRod.rotation.x = -0.45;
  group.add(neckRod);

  const headGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.28, 0.2, 0.085), {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.028,
    bevelSegments: 4,
    curveSegments: 20,
  });
  const headRest = new THREE.Mesh(headGeo, mats.leatherCream);
  headRest.position.set(0, 1.66, -0.96);
  headRest.rotation.x = -0.32;
  headRest.castShadow = true;
  group.add(headRest);

  // Sculpted Curved Brushed Brass + Leather Armrests
  [-0.41, 0.41].forEach((ax) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ax, 0.72, -0.26),
      new THREE.Vector3(ax, 0.94, -0.14),
      new THREE.Vector3(ax, 0.95, 0.38),
      new THREE.Vector3(ax, 0.86, 0.46),
    ]);
    const armBar = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 20, 0.026, 12, false), mats.brass);
    armBar.castShadow = true;
    group.add(armBar);

    const armPad = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.42, 8, 14), mats.leatherCream);
    armPad.rotation.x = Math.PI / 2;
    armPad.position.set(ax, 0.97, 0.1);
    group.add(armPad);
  });

  // Side Clinical Water/Spittoon Delivery Pedestal + Articulated Instrument Arm
  const sideTower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.21, 0.95, 24),
    mats.ceramicPearl
  );
  sideTower.position.set(0.68, 0.5, -0.32);
  sideTower.castShadow = true;
  group.add(sideTower);

  // Glazed ceramic cuspidor bowl
  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.1, 0.0),
    new THREE.Vector2(0.17, 0.08),
    new THREE.Vector2(0.18, 0.14),
    new THREE.Vector2(0.16, 0.14),
    new THREE.Vector2(0.14, 0.06),
  ];
  const cuspidor = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 24), mats.ceramicPearl);
  cuspidor.position.set(0.66, 0.98, -0.28);
  group.add(cuspidor);

  // Articulated Doctor Instrument Delivery Boom & Handpiece Tray
  const boomCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.68, 0.92, -0.32),
    new THREE.Vector3(0.95, 1.15, 0.08),
    new THREE.Vector3(0.76, 1.12, 0.52),
  ]);
  const boomTube = new THREE.Mesh(new THREE.TubeGeometry(boomCurve, 20, 0.026, 12, false), mats.ceramicPearl);
  boomTube.castShadow = true;
  group.add(boomTube);

  const trayGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.42, 0.3, 0.06), {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 16,
  });
  trayGeo.rotateX(-Math.PI / 2);
  const tray = new THREE.Mesh(trayGeo, mats.ceramicPearl);
  tray.position.set(0.76, 1.1, 0.54);
  tray.rotation.y = -0.35;
  tray.castShadow = true;
  group.add(tray);

  // 4 Metallic Precision Handpieces docked on delivery tray
  [-0.12, -0.04, 0.04, 0.12].forEach((hx) => {
    const piece = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.18, 10), mats.chrome);
    piece.rotation.x = Math.PI / 2.6;
    piece.position.set(0.76 + hx * 0.9, 1.16, 0.66);
    group.add(piece);
  });

  // Tall Articulated Operating Dental Lamp Arm & Optical Surgical Head
  const lampPostCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.68, 0.94, -0.34),
    new THREE.Vector3(0.68, 2.22, -0.45),
    new THREE.Vector3(0.32, 2.38, -0.25),
    new THREE.Vector3(0.08, 2.08, 0.06),
  ]);
  const lampArm = new THREE.Mesh(
    new THREE.TubeGeometry(lampPostCurve, 28, 0.026, 12, false),
    mats.ceramicPearl
  );
  lampArm.castShadow = true;
  group.add(lampArm);

  const lampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.09, 28), mats.ceramicPearl);
  lampHead.position.set(0.06, 2.02, 0.08);
  lampHead.rotation.x = 0.25;
  group.add(lampHead);

  const lampLens = new THREE.Mesh(new THREE.CircleGeometry(0.125, 24), mats.warmEmissive);
  lampLens.rotation.x = Math.PI / 2 + 0.25;
  lampLens.position.set(0.06, 1.97, 0.09);
  group.add(lampLens);

  return group;
}

/**
 * True Thick Extruded Roman Architectural Travertine Arch Partition with concealed warm wall-wash cove
 */
export function createArchitecturalArchWall(
  totalWidth: number,
  totalHeight: number,
  openingHalfWidth: number,
  springY: number,
  depth: number,
  mats: ClinicMaterialPalette
): THREE.Group {
  const group = new THREE.Group();

  // Solid architectural wall with carved Roman semicircular arch opening
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-totalWidth / 2, 0);
  wallShape.lineTo(-totalWidth / 2, totalHeight);
  wallShape.lineTo(totalWidth / 2, totalHeight);
  wallShape.lineTo(totalWidth / 2, 0);
  wallShape.lineTo(openingHalfWidth, 0);
  wallShape.lineTo(openingHalfWidth, springY);
  wallShape.absarc(0, springY, openingHalfWidth, 0, Math.PI, false);
  wallShape.lineTo(-openingHalfWidth, 0);
  wallShape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 3,
    curveSegments: 40,
  });
  extrudeGeo.translate(0, 0, -depth / 2);
  scaleExtrudeUVs(extrudeGeo, 0.12);

  const wallMesh = new THREE.Mesh(extrudeGeo, mats.wallStone);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  group.add(wallMesh);

  // Subtle recessed warm indirect architectural light cove tucked inside the back lip of the arch
  const coveArch = new THREE.Mesh(
    new THREE.TorusGeometry(openingHalfWidth - 0.015, 0.014, 10, 48, Math.PI),
    mats.softGlow
  );
  coveArch.position.set(0, springY, -depth / 2 + 0.04);
  group.add(coveArch);

  // Flush brushed champagne-brass floor transition inlay
  const floorBar = new THREE.Mesh(
    new THREE.BoxGeometry(openingHalfWidth * 2, 0.008, 0.055),
    mats.brass
  );
  floorBar.position.set(0, 0.004, 0);
  group.add(floorBar);

  return group;
}

/**
 * Brushed Champagne-Brass Linear Vertical Wall Sconce (matching clinic-reception.jpg!)
 */
export function createLinearBrassSconce(mats: ClinicMaterialPalette): THREE.Group {
  const group = new THREE.Group();
  const backplate = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 24), mats.brass);
  backplate.rotation.x = Math.PI / 2;
  group.add(backplate);

  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.92, 16), mats.warmEmissive);
  tube.position.z = 0.045;
  group.add(tube);

  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 14), mats.brass);
  capTop.position.set(0, 0.47, 0.045);
  group.add(capTop);

  const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 14), mats.brass);
  capBot.position.set(0, -0.47, 0.045);
  group.add(capBot);

  return group;
}

/**
 * Soft Volumetric Diagonal Sunbeam Plane (feathered shader-free radial gradient canvas)
 */
export function createSunbeamMesh(width: number, height: number): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, 'rgba(255, 239, 206, 0.18)');
  grad.addColorStop(0.45, 'rgba(255, 232, 190, 0.09)');
  grad.addColorStop(1.0, 'rgba(255, 232, 190, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Soft lateral vignette
  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, 256, 0);
  hGrad.addColorStop(0.0, 'rgba(0,0,0,0)');
  hGrad.addColorStop(0.25, 'rgba(0,0,0,1)');
  hGrad.addColorStop(0.75, 'rgba(0,0,0,1)');
  hGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 256, 512);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
}
