import * as THREE from 'three';
import { ThemeId } from '../types/curriculum';

export interface JadeMaterialLibrary {
  jadeMain: THREE.MeshPhysicalMaterial;
  jadeLight: THREE.MeshPhysicalMaterial;
  jadeDark: THREE.MeshStandardMaterial;
  goldBrushed: THREE.MeshPhysicalMaterial;
  rosewood: THREE.MeshStandardMaterial;
  porcelain: THREE.MeshPhysicalMaterial;
  cinnabar: THREE.MeshStandardMaterial;
  bamboo: THREE.MeshStandardMaterial;
  silkLantern: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  inkGloss: THREE.MeshPhysicalMaterial;
  contactShadow: THREE.MeshBasicMaterial;
}

export function createMaterialLibrary(
  jadeColorMap: THREE.CanvasTexture,
  jadeBumpMap: THREE.CanvasTexture,
  contactShadowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean
): JadeMaterialLibrary {
  const jadeMain = new THREE.MeshPhysicalMaterial({
    color: 0x2ca386,
    map: jadeColorMap,
    bumpMap: jadeBumpMap,
    bumpScale: 0.018,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    transmission: isSoftwareGl ? 0 : 0.18,
    thickness: 0.6,
    ior: 1.62,
    attenuationColor: new THREE.Color(0x1b7a63),
    attenuationDistance: 1.4,
  });

  const jadeLight = new THREE.MeshPhysicalMaterial({
    color: 0x62c9ad,
    map: jadeColorMap,
    roughness: 0.26,
    metalness: 0.02,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
  });

  const jadeDark = new THREE.MeshStandardMaterial({
    color: 0x133c34,
    bumpMap: jadeBumpMap,
    bumpScale: 0.015,
    roughness: 0.56,
    metalness: 0.08,
  });

  const goldBrushed = new THREE.MeshPhysicalMaterial({
    color: 0xdcb95d,
    roughness: 0.2,
    metalness: 0.94,
    anisotropy: 0.75,
    anisotropyRotation: 0.4,
    clearcoat: 0.25,
  });

  const rosewood = new THREE.MeshStandardMaterial({
    color: 0x3b221a,
    roughness: 0.52,
    metalness: 0.06,
  });

  const porcelain = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ec,
    roughness: 0.14,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const cinnabar = new THREE.MeshStandardMaterial({
    color: 0xa63429,
    roughness: 0.48,
    metalness: 0.08,
  });

  const bamboo = new THREE.MeshStandardMaterial({
    color: 0x5c8f68,
    roughness: 0.54,
    metalness: 0.02,
  });

  const silkLantern = new THREE.MeshStandardMaterial({
    color: 0xfff0cc,
    emissive: 0xf4b65c,
    emissiveIntensity: 1.15,
    roughness: 0.7,
    metalness: 0.0,
  });

  const stone = new THREE.MeshStandardMaterial({
    color: 0x314a44,
    roughness: 0.86,
    metalness: 0.04,
  });

  const inkGloss = new THREE.MeshPhysicalMaterial({
    color: 0x0c1413,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.52,
  });

  return {
    jadeMain,
    jadeLight,
    jadeDark,
    goldBrushed,
    rosewood,
    porcelain,
    cinnabar,
    bamboo,
    silkLantern,
    stone,
    inkGloss,
    contactShadow,
  };
}

function addContactShadow(parent: THREE.Group, mat: THREE.MeshBasicMaterial, radius: number, y = 0.015) {
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = y;
  parent.add(shadowPlane);
}

/**
 * Helper to create a rounded beveled rectangular slab via ExtrudeGeometry.
 */
function createRoundedSlabGeometry(w: number, h: number, depth: number, radius: number, bevel = 0.04): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + w - radius, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + radius);
  shape.lineTo(x + w, y + h - radius);
  shape.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  shape.lineTo(x + radius, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.center();
  return geo;
}

/**
 * HERO COMPOSITE MODEL (10+ parts): Central Imperial Jade Calligraphy Stele (Bia Ngọc Hán Tự).
 * Pivoted at bottom-center (y = 0).
 */
export function buildCentralJadeStele(
  mats: JadeMaterialLibrary,
  steleFaceMaterial: THREE.MeshStandardMaterial
): { group: THREE.Group; interactiveProxy: THREE.Mesh; floatPart: THREE.Group } {
  const group = new THREE.Group();
  group.name = 'central-jade-stele';

  // 1. Contact shadow grounded flush at dais level
  addContactShadow(group, mats.contactShadow, 1.55, 0.018);

  // 2. Lower tiered rosewood plinth base
  const baseTier1 = new THREE.Mesh(createRoundedSlabGeometry(2.1, 0.2, 0.96, 0.12, 0.03), mats.rosewood);
  baseTier1.rotation.x = Math.PI / 2;
  baseTier1.position.y = 0.12;
  baseTier1.castShadow = true;
  baseTier1.receiveShadow = true;
  group.add(baseTier1);

  // 3. Upper stepped rosewood saddle
  const baseTier2 = new THREE.Mesh(createRoundedSlabGeometry(1.72, 0.18, 0.68, 0.08, 0.025), mats.rosewood);
  baseTier2.rotation.x = Math.PI / 2;
  baseTier2.position.y = 0.3;
  baseTier2.castShadow = true;
  baseTier2.receiveShadow = true;
  group.add(baseTier2);

  // 4. Brushed gold inlay collar between plinth and jade slab
  const goldCollar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 0.44), mats.goldBrushed);
  goldCollar.position.y = 0.42;
  goldCollar.castShadow = true;
  group.add(goldCollar);

  // 5. Twin side scroll brackets (rosewood + gold caps)
  [-0.84, 0.84].forEach((xPos) => {
    const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.65, 16), mats.rosewood);
    bracket.position.set(xPos, 0.68, 0);
    bracket.castShadow = true;
    group.add(bracket);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), mats.goldBrushed);
    cap.position.set(xPos, 1.02, 0);
    group.add(cap);
  });

  // Floating/breathing upper jade tablet assembly
  const floatPart = new THREE.Group();
  floatPart.position.y = 1.62;
  group.add(floatPart);

  // 6. Primary beveled Imperial Jade tablet body
  const tabletGeo = createRoundedSlabGeometry(1.52, 2.08, 0.16, 0.14, 0.045);
  const tabletMesh = new THREE.Mesh(tabletGeo, mats.jadeMain);
  tabletMesh.castShadow = true;
  tabletMesh.receiveShadow = true;
  floatPart.add(tabletMesh);

  // 7. Front & Back Calligraphy Inlay Faces (with polygonOffset to eliminate Z-fighting)
  const faceGeo = new THREE.PlaneGeometry(1.36, 1.9);
  const frontFace = new THREE.Mesh(faceGeo, steleFaceMaterial);
  frontFace.position.z = 0.128;
  floatPart.add(frontFace);

  const backFace = new THREE.Mesh(faceGeo, steleFaceMaterial);
  backFace.rotation.y = Math.PI;
  backFace.position.z = -0.128;
  floatPart.add(backFace);

  // 8. Carved gold top & bottom frame bars
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.045, 0.27), mats.goldBrushed);
  topBar.position.y = 1.09;
  floatPart.add(topBar);

  const bottomBar = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.045, 0.27), mats.goldBrushed);
  bottomBar.position.y = -1.09;
  floatPart.add(bottomBar);

  // 9. Imperial Cloud Crown Finial (Lathe + Torus medallion)
  const crownNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.16, 18), mats.jadeLight);
  crownNeck.position.y = 1.19;
  floatPart.add(crownNeck);

  const biDisc = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.048, 14, 32), mats.jadeLight);
  biDisc.position.y = 1.42;
  biDisc.castShadow = true;
  floatPart.add(biDisc);

  const biRingGold = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 10, 32), mats.goldBrushed);
  biRingGold.position.y = 1.42;
  floatPart.add(biRingGold);

  // Invisible Layer-1 raycast proxy
  const interactiveProxy = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 3.2, 0.9),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  interactiveProxy.position.y = 1.6;
  interactiveProxy.layers.set(1);
  interactiveProxy.userData = { targetType: 'stele' };
  group.add(interactiveProxy);

  return { group, interactiveProxy, floatPart };
}

/**
 * 1. GREETINGS ARTIFACT: Imperial Jade Tea Set (Trà Cụ Ngọc Bích — 8 parts)
 */
function buildTeaSetArtifact(mats: JadeMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  // Bamboo tray
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.5, 0.06, 24), mats.rosewood);
  tray.position.y = 0.03;
  tray.castShadow = true;
  tray.receiveShadow = true;
  g.add(tray);

  const trayRim = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.02, 10, 32), mats.goldBrushed);
  trayRim.rotation.x = Math.PI / 2;
  trayRim.position.y = 0.06;
  g.add(trayRim);

  // Teapot body (LatheGeometry)
  const potProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.24, 0.1),
    new THREE.Vector2(0.26, 0.22),
    new THREE.Vector2(0.2, 0.34),
    new THREE.Vector2(0.13, 0.38),
  ];
  const potBody = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 28), mats.jadeLight);
  potBody.position.set(-0.08, 0.06, 0);
  potBody.castShadow = true;
  g.add(potBody);

  // Teapot lid & gold finial
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.jadeMain);
  lid.position.set(-0.08, 0.41, 0);
  g.add(lid);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 12), mats.goldBrushed);
  finial.position.set(-0.08, 0.55, 0);
  g.add(finial);

  // Curved spout (TubeGeometry)
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.13, 0.22, 0),
    new THREE.Vector3(0.24, 0.27, 0),
    new THREE.Vector3(0.32, 0.38, 0),
  ]);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 16, 0.028, 10, false), mats.jadeLight);
  g.add(spout);

  // Arched handle (TubeGeometry)
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.27, 0.36, 0),
    new THREE.Vector3(-0.42, 0.32, 0),
    new THREE.Vector3(-0.4, 0.17, 0),
    new THREE.Vector3(-0.28, 0.14, 0),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 16, 0.022, 10, false), mats.jadeLight);
  g.add(handle);

  // Two small celadon teacups
  const cupProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.085, 0.07),
    new THREE.Vector2(0.092, 0.13),
  ];
  const cupGeo = new THREE.LatheGeometry(cupProfile, 20);
  [
    [0.24, 0.19],
    [0.26, -0.17],
  ].forEach(([cx, cz]) => {
    const cup = new THREE.Mesh(cupGeo, mats.porcelain);
    cup.position.set(cx, 0.06, cz);
    cup.castShadow = true;
    g.add(cup);
  });

  return g;
}

/**
 * 2. DINING ARTIFACT: Celadon Noodle Bowl, Steamer & Chopsticks (Bát Ngọc & Đũa — 7 parts)
 */
function buildDiningBowlArtifact(mats: JadeMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  const tray = new THREE.Mesh(createRoundedSlabGeometry(0.95, 0.72, 0.05, 0.08, 0.015), mats.rosewood);
  tray.rotation.x = Math.PI / 2;
  tray.position.y = 0.04;
  tray.castShadow = true;
  tray.receiveShadow = true;
  g.add(tray);

  // Bowl (LatheGeometry)
  const bowlProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.13, 0.0),
    new THREE.Vector2(0.14, 0.04),
    new THREE.Vector2(0.24, 0.16),
    new THREE.Vector2(0.28, 0.28),
    new THREE.Vector2(0.25, 0.28),
    new THREE.Vector2(0.2, 0.14),
    new THREE.Vector2(0.0, 0.05),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlProfile, 28), mats.porcelain);
  bowl.position.set(-0.15, 0.065, 0);
  bowl.castShadow = true;
  g.add(bowl);

  // Gold bowl rim
  const bowlRim = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.012, 10, 32), mats.goldBrushed);
  bowlRim.rotation.x = Math.PI / 2;
  bowlRim.position.set(-0.15, 0.345, 0);
  g.add(bowlRim);

  // Bamboo steamer beside bowl
  const steamer = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.18, 20), mats.bamboo);
  steamer.position.set(0.25, 0.155, -0.08);
  steamer.castShadow = true;
  g.add(steamer);

  const steamerLid = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.04, 20), mats.jadeLight);
  steamerLid.position.set(0.25, 0.265, -0.08);
  g.add(steamerLid);

  // Jade chopstick rest + twin tapered chopsticks
  const rest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.14), mats.jadeMain);
  rest.position.set(0.16, 0.085, 0.2);
  g.add(rest);

  [-0.025, 0.025].forEach((offset) => {
    const chopstick = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.016, 0.56, 10), mats.rosewood);
    chopstick.rotation.z = Math.PI / 2;
    chopstick.position.set(0.05, 0.115, 0.2 + offset);
    g.add(chopstick);
  });

  return g;
}

/**
 * 3. TRAVEL ARTIFACT: Carved Imperial Palace Lantern (Đèn Lồng Cung Đình — 9 parts)
 */
function buildPalaceLanternArtifact(mats: JadeMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  // Hexagonal stone base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.1, 6), mats.jadeDark);
  base.position.y = 0.05;
  base.castShadow = true;
  g.add(base);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 6), mats.rosewood);
  collar.position.y = 0.13;
  g.add(collar);

  // Glowing warm silk core
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.42, 6), mats.silkLantern);
  core.position.y = 0.37;
  g.add(core);

  // 6 vertical lacquered ribs
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 8), mats.rosewood);
    rib.position.set(Math.cos(a) * 0.19, 0.37, Math.sin(a) * 0.19);
    g.add(rib);
  }

  // Swept pagoda eaves roof (Lathe)
  const roofProfile = [
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.24, 0.08),
    new THREE.Vector2(0.13, 0.2),
    new THREE.Vector2(0.05, 0.27),
  ];
  const roof = new THREE.Mesh(new THREE.LatheGeometry(roofProfile, 6), mats.jadeMain);
  roof.position.y = 0.56;
  roof.castShadow = true;
  g.add(roof);

  // Gold lotus finial
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 12), mats.goldBrushed);
  spire.position.y = 0.89;
  g.add(spire);

  // Subtle cinnabar tassel bead accents at corners
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mats.cinnabar);
    bead.position.set(Math.cos(a) * 0.33, 0.52, Math.sin(a) * 0.33);
    g.add(bead);
  }

  return g;
}

/**
 * 4. SHOPPING ARTIFACT: Rosewood & Jade Abacus (Bàn Tính Ngọc — 8+ parts)
 */
function buildJadeAbacusArtifact(mats: JadeMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  // Tilted easel stand so abacus is clearly readable
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.36), mats.rosewood);
  stand.position.y = 0.03;
  stand.castShadow = true;
  g.add(stand);

  const frame = new THREE.Group();
  frame.position.set(0, 0.33, 0);
  frame.rotation.x = -0.32;
  g.add(frame);

  // 4 frame rails
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.055, 0.07), mats.rosewood);
  topRail.position.y = 0.27;
  frame.add(topRail);

  const botRail = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.055, 0.07), mats.rosewood);
  botRail.position.y = -0.27;
  frame.add(botRail);

  [-0.395, 0.395].forEach((x) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.59, 0.07), mats.rosewood);
    side.position.x = x;
    frame.add(side);
  });

  // Brass divider beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.03, 0.055), mats.goldBrushed);
  beam.position.y = 0.07;
  frame.add(beam);

  // 5 brass rods with carved jade beads
  const beadGeo = new THREE.SphereGeometry(0.042, 14, 10);
  beadGeo.scale(1.15, 0.65, 1.15);

  for (let r = 0; r < 5; r++) {
    const rx = -0.26 + r * 0.13;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.52, 8), mats.goldBrushed);
    rod.position.x = rx;
    frame.add(rod);

    // Upper heaven bead
    const topBead = new THREE.Mesh(beadGeo, mats.jadeLight);
    topBead.position.set(rx, 0.165, 0);
    frame.add(topBead);

    // 3 lower earth beads
    for (let b = 0; b < 3; b++) {
      const bead = new THREE.Mesh(beadGeo, b === 0 && r % 2 === 0 ? mats.jadeLight : mats.jadeMain);
      bead.position.set(rx, -0.19 + b * 0.068, 0);
      frame.add(bead);
    }
  }

  return g;
}

/**
 * 5. FAMILY ARTIFACT: Scholar's Inkstone & Brush Rack (Nghiên Mực & Bút Lông — 8 parts)
 */
function buildScholarInkstoneArtifact(mats: JadeMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  // Carved dark jade inkstone slab
  const inkstone = new THREE.Mesh(createRoundedSlabGeometry(0.56, 0.42, 0.08, 0.07, 0.02), mats.jadeDark);
  inkstone.rotation.x = Math.PI / 2;
  inkstone.position.set(-0.12, 0.06, 0.08);
  inkstone.castShadow = true;
  g.add(inkstone);

  // Glossy black ink well pool
  const inkPool = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.015, 24), mats.inkGloss);
  inkPool.position.set(-0.12, 0.112, 0.05);
  g.add(inkPool);

  // Brass water dropper pot
  const dropper = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 14), mats.goldBrushed);
  dropper.scale.set(1, 0.72, 1);
  dropper.position.set(0.3, 0.065, 0.14);
  g.add(dropper);

  // Miniature wooden brush stand behind inkstone
  const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.14), mats.rosewood);
  standBase.position.set(0.05, 0.025, -0.22);
  g.add(standBase);

  [-0.22, 0.32].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.52, 12), mats.rosewood);
    pillar.position.set(px, 0.28, -0.22);
    g.add(pillar);
  });

  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 12), mats.goldBrushed);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0.05, 0.52, -0.22);
  g.add(crossbar);

  // Two hanging calligraphy brushes
  [-0.04, 0.15].forEach((bx) => {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.32, 10), mats.bamboo);
    shaft.position.set(bx, 0.33, -0.22);
    g.add(shaft);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 10), mats.porcelain);
    tip.rotation.x = Math.PI;
    tip.position.set(bx, 0.13, -0.22);
    g.add(tip);
  });

  return g;
}

/**
 * 6. STUDY ARTIFACT: Bamboo Scroll & Imperial Jade Seal (Thẻ Tre & Ấn Ngọc — 7 parts)
 */
function buildBambooScrollSealArtifact(mats: JadeMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  // Rolled bamboo scroll bundle
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.68, 20), mats.bamboo);
  scroll.rotation.z = Math.PI / 2;
  scroll.rotation.y = 0.28;
  scroll.position.set(-0.08, 0.11, -0.14);
  scroll.castShadow = true;
  g.add(scroll);

  // Gold end caps + silk cord ribbon
  [-0.35, 0.35].forEach((offset) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.04, 18), mats.goldBrushed);
    cap.rotation.z = Math.PI / 2;
    cap.rotation.y = 0.28;
    cap.position.set(-0.08 + Math.cos(0.28) * offset, 0.11, -0.14 - Math.sin(0.28) * offset);
    g.add(cap);
  });

  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.018, 10, 24), mats.cinnabar);
  ribbon.rotation.y = Math.PI / 2 + 0.28;
  ribbon.position.set(-0.08, 0.11, -0.14);
  g.add(ribbon);

  // Imperial Square Jade Seal
  const sealBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), mats.jadeLight);
  sealBase.position.set(0.2, 0.11, 0.16);
  sealBase.castShadow = true;
  g.add(sealBase);

  const sealKnob = new THREE.Mesh(new THREE.TorusKnotGeometry(0.055, 0.018, 36, 8, 2, 3), mats.goldBrushed);
  sealKnob.position.set(0.2, 0.28, 0.16);
  g.add(sealKnob);

  // Round porcelain & cinnabar ink paste box
  const inkBox = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.08, 20), mats.porcelain);
  inkBox.position.set(-0.22, 0.04, 0.18);
  inkBox.castShadow = true;
  g.add(inkBox);

  const paste = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 20), mats.cinnabar);
  paste.position.set(-0.22, 0.082, 0.18);
  g.add(paste);

  return g;
}

export interface TopicArtifactNode {
  themeId: ThemeId;
  root: THREE.Group;
  artifactGroup: THREE.Group;
  ringMesh: THREE.Mesh;
  proxy: THREE.Mesh;
  worldPos: THREE.Vector3;
}

/**
 * Builds all 6 themed composite 3D artifacts arranged on carved plinths in a serene courtyard arc.
 */
export function buildTopicArtifacts(mats: JadeMaterialLibrary): TopicArtifactNode[] {
  const configs: { themeId: ThemeId; angleDeg: number; builder: (m: JadeMaterialLibrary) => THREE.Group }[] = [
    { themeId: 'greetings', angleDeg: -145, builder: buildTeaSetArtifact },
    { themeId: 'dining', angleDeg: -95, builder: buildDiningBowlArtifact },
    { themeId: 'travel', angleDeg: -45, builder: buildPalaceLanternArtifact },
    { themeId: 'shopping', angleDeg: 45, builder: buildJadeAbacusArtifact },
    { themeId: 'family', angleDeg: 95, builder: buildScholarInkstoneArtifact },
    { themeId: 'study', angleDeg: 145, builder: buildBambooScrollSealArtifact },
  ];

  const radius = 4.35;

  return configs.map(({ themeId, angleDeg, builder }) => {
    const rad = THREE.MathUtils.degToRad(angleDeg);
    const x = Math.sin(rad) * radius;
    const z = Math.cos(rad) * radius;

    const root = new THREE.Group();
    root.position.set(x, 0, z);
    root.rotation.y = Math.atan2(-x, -z);

    // Contact shadow on courtyard dais
    addContactShadow(root, mats.contactShadow, 0.92, 0.016);

    // Stepped octagonal jade-stone pedestal
    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.24, 8), mats.stone);
    pedBase.position.y = 0.12;
    pedBase.castShadow = true;
    pedBase.receiveShadow = true;
    root.add(pedBase);

    const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.14, 8), mats.jadeDark);
    pedTop.position.y = 0.31;
    pedTop.receiveShadow = true;
    root.add(pedTop);

    // Selection glow ring inlaid at top edge of pedestal
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xdcb95d,
      emissive: 0x3ad1a8,
      emissiveIntensity: 0.2,
      roughness: 0.28,
      metalness: 0.85,
    });
    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.02, 10, 32), ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.382;
    root.add(ringMesh);

    // Composite topic artifact resting flush at y = 0.38
    const artifactGroup = builder(mats);
    artifactGroup.position.y = 0.38;
    root.add(artifactGroup);

    // Invisible Layer-1 raycast proxy
    const proxy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 1.45, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.y = 0.72;
    proxy.layers.set(1);
    proxy.userData = { targetType: 'artifact', themeId };
    root.add(proxy);

    return {
      themeId,
      root,
      artifactGroup,
      ringMesh,
      proxy,
      worldPos: new THREE.Vector3(x, 0.65, z),
    };
  });
}

/**
 * Builds the outdoor Jade Scholar Courtyard, reflecting lotus pond (custom PBR ripple via onBeforeCompile),
 * natural Taihu rock perimeter, instanced bamboo grove, and drifting golden motes.
 */
export function buildCourtyardEnvironment(
  mats: JadeMaterialLibrary,
  courtyardColorMap: THREE.CanvasTexture,
  courtyardBumpMap: THREE.CanvasTexture
): {
  envGroup: THREE.Group;
  waterUniforms: { uTime: { value: number } };
  fireflies: THREE.InstancedMesh;
  fireflySeeds: { basePos: THREE.Vector3; phase: number; speed: number }[];
} {
  const envGroup = new THREE.Group();

  // 1. Central octagonal stepped marble courtyard dais (top flush at y = 0)
  const daisMat = new THREE.MeshStandardMaterial({
    color: 0xb6d6cc,
    map: courtyardColorMap,
    bumpMap: courtyardBumpMap,
    bumpScale: 0.02,
    roughness: 0.42,
    metalness: 0.08,
  });

  const mainDais = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.95, 0.45, 16), daisMat);
  mainDais.position.y = -0.225;
  mainDais.receiveShadow = true;
  envGroup.add(mainDais);

  // Subtle gold trim bevel around courtyard rim
  const daisTrim = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.045, 10, 48), mats.goldBrushed);
  daisTrim.rotation.x = Math.PI / 2;
  daisTrim.position.y = -0.01;
  envGroup.add(daisTrim);

  // Lower stone foundation step into pond
  const lowerStep = new THREE.Mesh(new THREE.CylinderGeometry(6.35, 6.7, 0.35, 16), mats.stone);
  lowerStep.position.y = -0.52;
  lowerStep.receiveShadow = true;
  envGroup.add(lowerStep);

  // 2. Reflecting Jade Pond with onBeforeCompile subtle animated ripples (full PBR lighting preserved)
  const waterUniforms = { uTime: { value: 0 } };
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x11453b,
    roughness: 0.14,
    metalness: 0.38,
  });

  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float dist = length(position.xz);
         float wave = sin(dist * 1.4 - uTime * 1.15) * 0.032 + cos(position.x * 0.65 + uTime * 0.7) * 0.02;
         transformed.y += wave;`
      );
  };

  const waterPlane = new THREE.Mesh(new THREE.CircleGeometry(38, 64), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = -0.58;
  waterPlane.receiveShadow = true;
  envGroup.add(waterPlane);

  // 3. Natural outdoor perimeter: Sculpted Scholar Rocks (Taihu Stones) ringing the outer pond bank
  const rockGeo = new THREE.DodecahedronGeometry(1.2, 1);
  const posAttr = rockGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const noise = 0.82 + 0.28 * Math.sin(vx * 3.1 + vy * 2.4) * Math.cos(vz * 2.7);
    posAttr.setXYZ(i, vx * noise * 1.15, vy * noise * 0.82, vz * noise);
  }
  rockGeo.computeVertexNormals();

  const rockCount = 16;
  const rockInstanced = new THREE.InstancedMesh(rockGeo, mats.stone, rockCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < rockCount; i++) {
    const angle = (i / rockCount) * Math.PI * 2 + 0.18;
    const dist = 10.5 + (i % 3) * 2.1;
    dummy.position.set(Math.cos(angle) * dist, -0.35 + (i % 2) * 0.2, Math.sin(angle) * dist);
    dummy.rotation.set(0.1 * i, angle * 1.7, 0.08 * (i % 3));
    const s = 0.9 + (i % 4) * 0.35;
    dummy.scale.set(s * 1.25, s * 0.95, s);
    dummy.updateMatrix();
    rockInstanced.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.46, 0.18, 0.24 + (i % 3) * 0.04);
    rockInstanced.setColorAt(i, tint);
  }
  rockInstanced.instanceMatrix.needsUpdate = true;
  if (rockInstanced.instanceColor) rockInstanced.instanceColor.needsUpdate = true;
  rockInstanced.computeBoundingSphere();
  envGroup.add(rockInstanced);

  // 4. Instanced Bamboo Grove Perimeter (72 culms + subtle scale & color tint variation)
  const bambooCount = 72;
  const culmGeo = new THREE.CylinderGeometry(0.065, 0.095, 6.2, 8);
  culmGeo.translate(0, 3.1, 0); // bottom-center pivot
  const bambooMat = new THREE.MeshStandardMaterial({
    color: 0x3f8463,
    roughness: 0.48,
    metalness: 0.04,
  });
  const bambooInstanced = new THREE.InstancedMesh(culmGeo, bambooMat, bambooCount);

  const leafGeo = new THREE.ConeGeometry(0.42, 1.35, 5);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2a6e54,
    roughness: 0.65,
    metalness: 0.02,
  });
  const canopyInstanced = new THREE.InstancedMesh(leafGeo, leafMat, bambooCount);

  for (let i = 0; i < bambooCount; i++) {
    // Cluster bamboo gracefully around back and sides while keeping front camera open
    const clusterAngle = ((i / bambooCount) * Math.PI * 1.72) + Math.PI * 0.64;
    const jitterAngle = Math.sin(i * 17.3) * 0.14;
    const angle = clusterAngle + jitterAngle;
    const dist = 8.8 + ((i * 37) % 10) * 0.62;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;
    const hScale = 0.85 + ((i * 19) % 10) * 0.045;
    const rScale = 0.85 + ((i * 13) % 7) * 0.05;

    dummy.position.set(bx, -0.6, bz);
    dummy.rotation.set(Math.sin(i * 3.1) * 0.055, i * 0.8, Math.cos(i * 2.7) * 0.055);
    dummy.scale.set(rScale, hScale, rScale);
    dummy.updateMatrix();
    bambooInstanced.setMatrixAt(i, dummy.matrix);

    tint.setHSL(0.43 + (i % 5) * 0.01, 0.36, 0.3 + (i % 4) * 0.05);
    bambooInstanced.setColorAt(i, tint);

    dummy.position.set(bx, -0.6 + 5.7 * hScale, bz);
    dummy.scale.set(1.1 * rScale, 1.0, 1.1 * rScale);
    dummy.updateMatrix();
    canopyInstanced.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.44, 0.42, 0.24 + (i % 4) * 0.04);
    canopyInstanced.setColorAt(i, tint);
  }
  bambooInstanced.instanceMatrix.needsUpdate = true;
  if (bambooInstanced.instanceColor) bambooInstanced.instanceColor.needsUpdate = true;
  bambooInstanced.computeBoundingSphere();

  canopyInstanced.instanceMatrix.needsUpdate = true;
  if (canopyInstanced.instanceColor) canopyInstanced.instanceColor.needsUpdate = true;
  canopyInstanced.computeBoundingSphere();

  envGroup.add(bambooInstanced);
  envGroup.add(canopyInstanced);

  // 5. Instanced Floating Lotus Pads on the pond
  const lotusCount = 26;
  const lotusGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.025, 16, 1, false, 0.25, Math.PI * 1.85);
  const lotusMat = new THREE.MeshStandardMaterial({
    color: 0x2f7d60,
    roughness: 0.62,
    metalness: 0.02,
  });
  const lotusInstanced = new THREE.InstancedMesh(lotusGeo, lotusMat, lotusCount);
  for (let i = 0; i < lotusCount; i++) {
    const a = (i / lotusCount) * Math.PI * 2 + 0.12;
    const d = 7.15 + (i % 3) * 0.85;
    dummy.position.set(Math.cos(a) * d, -0.54, Math.sin(a) * d);
    dummy.rotation.set(0, a * 2.3, 0);
    const s = 0.72 + (i % 4) * 0.2;
    dummy.scale.set(s, 1, s);
    dummy.updateMatrix();
    lotusInstanced.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.43, 0.4, 0.28 + (i % 3) * 0.05);
    lotusInstanced.setColorAt(i, tint);
  }
  lotusInstanced.instanceMatrix.needsUpdate = true;
  if (lotusInstanced.instanceColor) lotusInstanced.instanceColor.needsUpdate = true;
  lotusInstanced.computeBoundingSphere();
  envGroup.add(lotusInstanced);

  // 6. Instanced Drifting Golden Firefly / Incense Dust Motes
  const fireflyCount = 42;
  const fireflyGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const fireflyMat = new THREE.MeshBasicMaterial({
    color: 0xffe49e,
  });
  const fireflies = new THREE.InstancedMesh(fireflyGeo, fireflyMat, fireflyCount);
  fireflies.frustumCulled = false;

  const fireflySeeds: { basePos: THREE.Vector3; phase: number; speed: number }[] = [];
  for (let i = 0; i < fireflyCount; i++) {
    const a = (i / fireflyCount) * Math.PI * 2;
    const dist = 2.4 + ((i * 23) % 10) * 0.78;
    const y = 0.65 + ((i * 11) % 10) * 0.34;
    const basePos = new THREE.Vector3(Math.cos(a) * dist, y, Math.sin(a) * dist);
    fireflySeeds.push({
      basePos,
      phase: i * 1.37,
      speed: 0.45 + (i % 5) * 0.16,
    });
    dummy.position.copy(basePos);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    fireflies.setMatrixAt(i, dummy.matrix);
  }
  fireflies.instanceMatrix.needsUpdate = true;
  envGroup.add(fireflies);

  return { envGroup, waterUniforms, fireflies, fireflySeeds };
}
