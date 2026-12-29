import * as THREE from 'three';
import type {
  HeroCrownId,
  HeroLoadout,
  HeroOrbitalProp,
  HeroShieldId,
  HeroWeaponId,
} from '../heroAvatar';

export interface HeroCharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmGroup: THREE.Group;
  rightArmGroup: THREE.Group;
  capeMesh: THREE.Object3D | null;
  haloGroup: THREE.Object3D | null;
  crownGroup: THREE.Object3D | null;
  coreOrbGroup: THREE.Object3D | null;
  orbitals: Array<{
    group: THREE.Group;
    baseY: number;
    phase: number;
    spinSpeed: number;
  }>;
  snowPoints: THREE.Points | null;
  dispose: () => void;
}

class ResourceTracker {
  geometries = new Set<THREE.BufferGeometry>();
  materials = new Set<THREE.Material>();
  textures = new Set<THREE.Texture>();

  geo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.add(g);
    return g;
  }
  mat<T extends THREE.Material>(m: T): T {
    this.materials.add(m);
    return m;
  }
  tex<T extends THREE.Texture>(t: T): T {
    this.textures.add(t);
    return t;
  }
  dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.geometries.clear();
    this.materials.clear();
    this.textures.clear();
  }
}

function makeContactShadowTexture(opacity: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, `rgba(10, 15, 28, ${opacity})`);
    grad.addColorStop(0.55, `rgba(10, 15, 28, ${opacity * 0.42})`);
    grad.addColorStop(1, 'rgba(10, 15, 28, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFabricBumpTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const v = (x + y) % 4 === 0 ? 142 : 112;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function makeCrownEmblemTexture(accentHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(20, 92);
    ctx.lineTo(14, 38);
    ctx.lineTo(44, 62);
    ctx.lineTo(64, 24);
    ctx.lineTo(84, 62);
    ctx.lineTo(114, 38);
    ctx.lineTo(108, 92);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(22, 98, 84, 10);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSnowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.5, 'rgba(186,230,253,0.75)');
    grad.addColorStop(1, 'rgba(186,230,253,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSneaker(
  res: ResourceTracker,
  darkMat: THREE.Material,
  whiteMat: THREE.Material,
  accentMat: THREE.Material
): THREE.Group {
  const shoe = new THREE.Group();

  // Midsole (crisp white rubber platform)
  const midsole = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.148, 0.048, 0.305)), whiteMat);
  midsole.position.set(0, 0.032, 0.04);
  midsole.castShadow = true;
  midsole.receiveShadow = true;
  shoe.add(midsole);

  // Dark rubber outsole rim
  const outsole = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.152, 0.014, 0.31)), darkMat);
  outsole.position.set(0, 0.007, 0.04);
  shoe.add(outsole);

  // Rounded front toe midsole cap
  const toeSole = new THREE.Mesh(
    res.geo(new THREE.CylinderGeometry(0.074, 0.076, 0.048, 16)),
    whiteMat
  );
  toeSole.position.set(0, 0.032, 0.188);
  shoe.add(toeSole);

  // White toe vamp
  const vamp = new THREE.Mesh(
    res.geo(new THREE.SphereGeometry(0.072, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    whiteMat
  );
  vamp.scale.set(0.96, 0.72, 1.35);
  vamp.position.set(0, 0.056, 0.148);
  vamp.castShadow = true;
  shoe.add(vamp);

  // Black toe-cap mudguard overlay
  const mudguard = new THREE.Mesh(
    res.geo(new THREE.TorusGeometry(0.068, 0.017, 10, 18, Math.PI)),
    darkMat
  );
  mudguard.rotation.x = Math.PI / 2;
  mudguard.rotation.z = Math.PI;
  mudguard.position.set(0, 0.062, 0.168);
  shoe.add(mudguard);

  // White side quarters
  const quarter = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.132, 0.072, 0.16)), whiteMat);
  quarter.position.set(0, 0.088, 0.01);
  quarter.castShadow = true;
  shoe.add(quarter);

  // High-top black padded collar
  const collar = new THREE.Mesh(
    res.geo(new THREE.CylinderGeometry(0.072, 0.074, 0.105, 16)),
    darkMat
  );
  collar.position.set(0, 0.138, -0.028);
  collar.castShadow = true;
  shoe.add(collar);

  // Crisp white collar trim ring
  const collarTrim = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.071, 0.009, 8, 18)), whiteMat);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.set(0, 0.184, -0.028);
  shoe.add(collarTrim);

  // Heel counter overlay
  const heel = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.142, 0.095, 0.07)), darkMat);
  heel.position.set(0, 0.095, -0.072);
  shoe.add(heel);

  // Angled sporty side stripes (outer & inner)
  const stripeGeo = res.geo(new THREE.BoxGeometry(0.012, 0.022, 0.115));
  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(stripeGeo, darkMat);
    stripe.position.set(side * 0.069, 0.09, 0.032);
    stripe.rotation.x = -0.26;
    shoe.add(stripe);

    const accent = new THREE.Mesh(
      res.geo(new THREE.BoxGeometry(0.014, 0.007, 0.078)),
      accentMat
    );
    accent.position.set(side * 0.071, 0.108, 0.012);
    accent.rotation.x = -0.26;
    shoe.add(accent);
  }

  // Tongue + crisp white laces
  const tongue = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.088, 0.125, 0.032)), darkMat);
  tongue.position.set(0, 0.13, 0.055);
  tongue.rotation.x = -0.35;
  shoe.add(tongue);

  const laceGeo = res.geo(new THREE.BoxGeometry(0.088, 0.011, 0.014));
  for (let i = 0; i < 4; i++) {
    const lace = new THREE.Mesh(laceGeo, whiteMat);
    lace.position.set(0, 0.095 + i * 0.02, 0.115 - i * 0.018);
    shoe.add(lace);
  }

  return shoe;
}

function buildWeaponMesh(
  res: ResourceTracker,
  weaponId: HeroWeaponId,
  accentHex: string
): THREE.Group {
  const g = new THREE.Group();

  const steelMat = res.mat(
    new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.88, roughness: 0.22 })
  );
  const darkMetalMat = res.mat(
    new THREE.MeshStandardMaterial({ color: '#1E242E', metalness: 0.82, roughness: 0.28 })
  );
  const iceMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: '#BAE6FD',
      emissive: '#38BDF8',
      emissiveIntensity: 0.55,
      metalness: 0.25,
      roughness: 0.16,
      transparent: true,
      opacity: 0.9,
    })
  );
  const goldMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      emissive: '#B45309',
      emissiveIntensity: 0.22,
      metalness: 0.9,
      roughness: 0.2,
    })
  );
  const glowMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.2,
    })
  );

  switch (weaponId) {
    case 'carbon_katana': {
      // Hilt
      const hilt = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.018, 0.016, 0.26, 10)), darkMetalMat);
      hilt.position.y = -0.1;
      g.add(hilt);
      // Pommel cap
      const pommel = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.022, 0.02, 0.03, 10)), steelMat);
      pommel.position.y = -0.23;
      g.add(pommel);
      // Oval tsuba guard
      const tsuba = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.014, 18)), darkMetalMat);
      tsuba.scale.set(0.8, 1, 1.1);
      tsuba.position.y = 0.03;
      g.add(tsuba);
      const tsubaRim = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.062, 0.005, 8, 18)), glowMat);
      tsubaRim.rotation.x = Math.PI / 2;
      tsubaRim.scale.set(0.82, 1.12, 1);
      tsubaRim.position.y = 0.03;
      g.add(tsubaRim);
      // Curved blade segments
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-0.016, 0);
      bladeShape.lineTo(0.022, 0);
      bladeShape.quadraticCurveTo(0.048, 0.5, 0.062, 0.96);
      bladeShape.lineTo(0.038, 1.03);
      bladeShape.quadraticCurveTo(0.008, 0.55, -0.016, 0);
      const bladeGeo = res.geo(
        new THREE.ExtrudeGeometry(bladeShape, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 })
      );
      bladeGeo.translate(0, 0.04, -0.006);
      const blade = new THREE.Mesh(bladeGeo, steelMat);
      blade.castShadow = true;
      g.add(blade);
      // Subtle glowing spine line
      const spine = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.009, 0.85, 0.022)), glowMat);
      spine.position.set(0.022, 0.48, 0);
      spine.rotation.z = -0.045;
      g.add(spine);
      break;
    }
    case 'frostfang_dagger': {
      const hilt = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.017, 0.015, 0.18, 10)), darkMetalMat);
      hilt.position.y = -0.07;
      g.add(hilt);
      const guard = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.16, 0.025, 0.035)), steelMat);
      guard.position.y = 0.02;
      g.add(guard);
      const shard1 = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.042, 0.48, 5)), iceMat);
      shard1.scale.set(0.45, 1, 1.15);
      shard1.position.y = 0.27;
      shard1.castShadow = true;
      g.add(shard1);
      const shard2 = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.025, 0.18, 5)), iceMat);
      shard2.position.set(0.032, 0.11, 0);
      shard2.rotation.z = -0.5;
      g.add(shard2);
      const shard3 = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.025, 0.18, 5)), iceMat);
      shard3.position.set(-0.032, 0.11, 0);
      shard3.rotation.z = 0.5;
      g.add(shard3);
      break;
    }
    case 'glacial_battleaxe': {
      const shaft = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.022, 0.022, 1.28, 12)), darkMetalMat);
      shaft.position.y = 0.34;
      shaft.castShadow = true;
      g.add(shaft);
      for (const y of [-0.15, 0.18, 0.65]) {
        const ring = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.025, 0.006, 8, 14)), steelMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y;
        g.add(ring);
      }
      const collar = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.11, 0.16, 0.075)), steelMat);
      collar.position.y = 0.84;
      g.add(collar);
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0, -0.08);
      bladeShape.lineTo(0.24, -0.2);
      bladeShape.quadraticCurveTo(0.32, 0, 0.24, 0.22);
      bladeShape.lineTo(0, 0.08);
      bladeShape.closePath();
      const axeGeo = res.geo(
        new THREE.ExtrudeGeometry(bladeShape, { depth: 0.028, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 })
      );
      axeGeo.translate(0, 0, -0.014);
      const rightBlade = new THREE.Mesh(axeGeo, iceMat);
      rightBlade.position.set(0.04, 0.84, 0);
      rightBlade.castShadow = true;
      g.add(rightBlade);
      const leftBlade = new THREE.Mesh(axeGeo, iceMat);
      leftBlade.position.set(-0.04, 0.84, 0);
      leftBlade.rotation.y = Math.PI;
      leftBlade.castShadow = true;
      g.add(leftBlade);
      const tip = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.045, 0.26, 6)), iceMat);
      tip.position.y = 1.07;
      g.add(tip);
      break;
    }
    case 'storm_halberd': {
      const shaft = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.02, 0.02, 1.56, 12)), darkMetalMat);
      shaft.position.y = 0.44;
      shaft.castShadow = true;
      g.add(shaft);
      const spear = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.046, 0.36, 4)), steelMat);
      spear.scale.set(0.55, 1, 1.2);
      spear.position.y = 1.38;
      g.add(spear);
      const coreRing = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.072, 0.012, 8, 20)), glowMat);
      coreRing.position.set(0, 1.06, 0);
      g.add(coreRing);
      const crescentShape = new THREE.Shape();
      crescentShape.moveTo(0, -0.14);
      crescentShape.quadraticCurveTo(0.26, 0, 0.14, 0.22);
      crescentShape.quadraticCurveTo(0.18, 0.02, 0, 0.04);
      crescentShape.closePath();
      const headGeo = res.geo(
        new THREE.ExtrudeGeometry(crescentShape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 })
      );
      headGeo.translate(0, 0, -0.01);
      const crescent = new THREE.Mesh(headGeo, steelMat);
      crescent.position.set(0.02, 1.04, 0);
      g.add(crescent);
      const hook = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.032, 0.2, 4)), steelMat);
      hook.rotation.z = Math.PI * 0.62;
      hook.position.set(-0.1, 1.07, 0);
      g.add(hook);
      break;
    }
    case 'solar_spear':
    case 'borealis_spear': {
      const isBorealis = weaponId === 'borealis_spear';
      const headMat = isBorealis ? iceMat : goldMat;
      const shaft = new THREE.Mesh(
        res.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.62, 12)),
        isBorealis ? darkMetalMat : goldMat
      );
      shaft.position.y = 0.44;
      shaft.castShadow = true;
      g.add(shaft);
      const guardRing = new THREE.Mesh(
        res.geo(new THREE.TorusGeometry(0.095, 0.012, 8, 24)),
        isBorealis ? glowMat : goldMat
      );
      guardRing.position.set(0, 1.16, 0);
      guardRing.rotation.x = Math.PI * 0.25;
      g.add(guardRing);
      if (isBorealis) {
        const ring2 = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.115, 0.009, 8, 24)), iceMat);
        ring2.position.set(0, 1.16, 0);
        ring2.rotation.y = Math.PI * 0.4;
        g.add(ring2);
      }
      const wingGeo = res.geo(new THREE.ConeGeometry(0.04, 0.24, 4));
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(wingGeo, isBorealis ? steelMat : goldMat);
        wing.position.set(side * 0.09, 1.18, 0);
        wing.rotation.z = side * -1.05;
        g.add(wing);
      }
      const tip = new THREE.Mesh(res.geo(new THREE.OctahedronGeometry(0.068, 0)), headMat);
      tip.scale.set(0.65, 2.8, 0.65);
      tip.position.y = 1.4;
      tip.castShadow = true;
      g.add(tip);
      break;
    }
    case 'iron_knuckles':
    case 'obsidian_gauntlets':
    case 'permafrost_gauntlets': {
      const mat =
        weaponId === 'permafrost_gauntlets'
          ? iceMat
          : weaponId === 'obsidian_gauntlets'
            ? darkMetalMat
            : steelMat;
      const body = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.13, 0.12, 0.13)), mat);
      body.position.y = 0.01;
      g.add(body);
      for (let i = -1; i <= 1; i++) {
        const spike = new THREE.Mesh(
          res.geo(new THREE.ConeGeometry(0.018, weaponId === 'iron_knuckles' ? 0.06 : 0.12, 5)),
          weaponId === 'obsidian_gauntlets' ? glowMat : mat
        );
        spike.position.set(i * 0.038, 0.075, 0.04);
        spike.rotation.x = 0.55;
        g.add(spike);
      }
      break;
    }
  }

  return g;
}

function buildShieldMesh(res: ResourceTracker, shieldId: HeroShieldId): THREE.Group {
  const g = new THREE.Group();
  const isWinter = shieldId === 'winter_aegis_shield';

  const rimMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: isWinter ? '#BAE6FD' : '#CBD5E1',
      metalness: 0.85,
      roughness: 0.22,
    })
  );
  const bodyMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: isWinter ? '#0C253D' : '#1E2430',
      metalness: 0.62,
      roughness: 0.34,
    })
  );
  const coreMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: isWinter ? '#38BDF8' : '#10B981',
      emissive: isWinter ? '#38BDF8' : '#10B981',
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.25,
    })
  );

  const shape = new THREE.Shape();
  shape.moveTo(0, -0.34);
  shape.lineTo(0.24, -0.14);
  shape.lineTo(0.26, 0.16);
  shape.lineTo(0, 0.28);
  shape.lineTo(-0.26, 0.16);
  shape.lineTo(-0.24, -0.14);
  shape.closePath();

  const bodyGeo = res.geo(
    new THREE.ExtrudeGeometry(shape, { depth: 0.042, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 })
  );
  bodyGeo.translate(0, 0, -0.021);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  g.add(body);

  const rimShape = new THREE.Shape();
  rimShape.moveTo(0, -0.36);
  rimShape.lineTo(0.26, -0.15);
  rimShape.lineTo(0.28, 0.17);
  rimShape.lineTo(0, 0.3);
  rimShape.lineTo(-0.28, 0.17);
  rimShape.lineTo(-0.26, -0.15);
  rimShape.closePath();
  const rimHole = new THREE.Path();
  rimHole.moveTo(0, -0.29);
  rimHole.lineTo(0.21, -0.11);
  rimHole.lineTo(0.225, 0.13);
  rimHole.lineTo(0, 0.23);
  rimHole.lineTo(-0.225, 0.13);
  rimHole.lineTo(-0.21, -0.11);
  rimHole.closePath();
  rimShape.holes.push(rimHole);

  const rimGeo = res.geo(new THREE.ExtrudeGeometry(rimShape, { depth: 0.056, bevelEnabled: false }));
  rimGeo.translate(0, 0, -0.024);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  g.add(rim);

  // Center luminous boss emblem
  const boss = new THREE.Mesh(
    res.geo(isWinter ? new THREE.OctahedronGeometry(0.085, 0) : new THREE.CylinderGeometry(0.075, 0.09, 0.04, 6)),
    coreMat
  );
  if (!isWinter) boss.rotation.x = Math.PI / 2;
  boss.position.set(0, 0, 0.048);
  g.add(boss);

  if (isWinter) {
    // 6-point ice crystal spokes
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.018, 0.22, 4)), rimMat);
      spoke.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.045);
      spoke.rotation.z = a - Math.PI / 2;
      g.add(spoke);
    }
  }

  return g;
}

function buildCrownMesh(res: ResourceTracker, crownId: HeroCrownId): THREE.Group {
  const g = new THREE.Group();
  const isCryo = crownId === 'cryo_crown_emblem';

  const primaryMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: isCryo ? '#BAE6FD' : '#FBBF24',
      emissive: isCryo ? '#38BDF8' : '#F59E0B',
      emissiveIntensity: 0.72,
      metalness: isCryo ? 0.35 : 0.9,
      roughness: 0.18,
    })
  );

  if (isCryo) {
    const band = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.185, 0.012, 8, 24)), primaryMat);
    band.rotation.x = Math.PI / 2;
    g.add(band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const h = i % 2 === 0 ? 0.13 : 0.08;
      const spike = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.022, h, 4)), primaryMat);
      spike.position.set(Math.cos(a) * 0.185, h * 0.45, Math.sin(a) * 0.185);
      g.add(spike);
    }
  } else {
    const ring = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.28, 0.014, 10, 32)), primaryMat);
    g.add(ring);
    for (const side of [-1, 1]) {
      const blade = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.036, 0.34, 4)), primaryMat);
      blade.position.set(side * 0.33, 0.08, 0);
      blade.rotation.z = side * -0.55;
      g.add(blade);
    }
  }

  return g;
}

function buildOrbitalProp(res: ResourceTracker, prop: HeroOrbitalProp): THREE.Group {
  const g = new THREE.Group();
  const darkIron = res.mat(
    new THREE.MeshStandardMaterial({ color: '#1A1F29', metalness: 0.65, roughness: 0.38 })
  );
  const chrome = res.mat(
    new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.92, roughness: 0.18 })
  );
  const accentMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: prop.accentHex,
      emissive: prop.accentHex,
      emissiveIntensity: 0.72,
      metalness: 0.35,
      roughness: 0.22,
    })
  );

  switch (prop.id) {
    case 'dumbbell': {
      // Knurled steel bar
      const bar = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 12)), chrome);
      bar.rotation.z = Math.PI / 2;
      g.add(bar);
      for (const side of [-1, 1]) {
        const inner = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.115, 0.115, 0.055, 18)), darkIron);
        inner.rotation.z = Math.PI / 2;
        inner.position.x = side * 0.14;
        inner.castShadow = true;
        g.add(inner);
        const outer = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.095, 0.095, 0.045, 18)), darkIron);
        outer.rotation.z = Math.PI / 2;
        outer.position.x = side * 0.19;
        g.add(outer);
        const cap = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.088, 0.008, 8, 18)), chrome);
        cap.rotation.y = Math.PI / 2;
        cap.position.x = side * 0.214;
        g.add(cap);
      }
      g.rotation.z = 0.28;
      g.rotation.y = 0.35;
      break;
    }
    case 'level_core': {
      // Luminous core orb + dual orbital gyro rings (echoing reference image!)
      const orb = new THREE.Mesh(res.geo(new THREE.IcosahedronGeometry(0.115, 2)), accentMat);
      g.add(orb);
      const r1 = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.185, 0.008, 8, 28)), chrome);
      r1.rotation.x = Math.PI * 0.36;
      g.add(r1);
      const r2 = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.215, 0.007, 8, 28)), accentMat);
      r2.rotation.y = Math.PI * 0.35;
      r2.rotation.x = -0.35;
      g.add(r2);
      break;
    }
    case 'arena_trophy': {
      const goldMat = res.mat(
        new THREE.MeshStandardMaterial({ color: '#FBBF24', emissive: '#B45309', emissiveIntensity: 0.2, metalness: 0.9, roughness: 0.18 })
      );
      const pts = [
        new THREE.Vector2(0.004, -0.14),
        new THREE.Vector2(0.09, -0.14),
        new THREE.Vector2(0.075, -0.09),
        new THREE.Vector2(0.025, -0.07),
        new THREE.Vector2(0.032, -0.01),
        new THREE.Vector2(0.11, 0.06),
        new THREE.Vector2(0.125, 0.18),
        new THREE.Vector2(0.105, 0.18),
        new THREE.Vector2(0.08, 0.06),
        new THREE.Vector2(0.004, 0.03),
      ];
      const cup = new THREE.Mesh(res.geo(new THREE.LatheGeometry(pts, 18)), goldMat);
      cup.castShadow = true;
      g.add(cup);
      for (const side of [-1, 1]) {
        const handle = new THREE.Mesh(
          res.geo(new THREE.TorusGeometry(0.055, 0.01, 8, 16, Math.PI * 1.1)),
          goldMat
        );
        handle.position.set(side * 0.115, 0.11, 0);
        handle.rotation.z = side > 0 ? -Math.PI * 0.52 : Math.PI * 0.45;
        g.add(handle);
      }
      break;
    }
    case 'streak_flame': {
      const main = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.095, 0.26, 6)), accentMat);
      main.position.y = 0.04;
      g.add(main);
      const base = new THREE.Mesh(res.geo(new THREE.SphereGeometry(0.092, 12, 10)), accentMat);
      base.position.y = -0.05;
      g.add(base);
      const inner = new THREE.Mesh(
        res.geo(new THREE.ConeGeometry(0.052, 0.16, 6)),
        res.mat(new THREE.MeshBasicMaterial({ color: '#FEF08A' }))
      );
      inner.position.y = -0.01;
      g.add(inner);
      break;
    }
    case 'quest_shield': {
      const s = new THREE.Shape();
      s.moveTo(0, -0.16);
      s.lineTo(0.12, -0.06);
      s.lineTo(0.125, 0.09);
      s.lineTo(0, 0.14);
      s.lineTo(-0.125, 0.09);
      s.lineTo(-0.12, -0.06);
      s.closePath();
      const mesh = new THREE.Mesh(
        res.geo(new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 })),
        accentMat
      );
      mesh.position.z = -0.012;
      g.add(mesh);
      break;
    }
    case 'winter_crystal': {
      const core = new THREE.Mesh(res.geo(new THREE.OctahedronGeometry(0.085, 0)), accentMat);
      g.add(core);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const arm = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.018, 0.17, 4)), chrome);
        arm.position.set(Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0);
        arm.rotation.z = a - Math.PI / 2;
        g.add(arm);
      }
      break;
    }
  }

  return g;
}

export function buildHeroCharacter(loadout: HeroLoadout): HeroCharacterRig {
  const res = new ResourceTracker();
  const root = new THREE.Group();
  const p = loadout.outfitPalette;
  const sp = loadout.studioPalette;

  // Materials
  const headMat = res.mat(
    new THREE.MeshStandardMaterial({ color: p.headHex, roughness: 0.42, metalness: 0.04 })
  );
  const fabricBump = res.tex(makeFabricBumpTexture());
  const hoodieMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: p.hoodieHex,
      roughness: 0.86,
      metalness: 0.06,
      bumpMap: fabricBump,
      bumpScale: 0.012,
    })
  );
  const joggersMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: p.joggersHex,
      roughness: 0.88,
      metalness: 0.05,
      bumpMap: fabricBump,
      bumpScale: 0.01,
    })
  );
  const innerTeeMat = res.mat(
    new THREE.MeshStandardMaterial({ color: '#0B0D12', roughness: 0.92, metalness: 0.02 })
  );
  const zipperMat = res.mat(
    new THREE.MeshStandardMaterial({ color: p.zipperHex, metalness: 0.9, roughness: 0.2 })
  );
  const armorMat = res.mat(
    new THREE.MeshStandardMaterial({ color: p.armorHex, metalness: 0.72, roughness: 0.28 })
  );
  const armorTrimMat = res.mat(
    new THREE.MeshStandardMaterial({ color: p.armorTrimHex, metalness: 0.85, roughness: 0.2 })
  );
  const glowMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: p.glowHex,
      emissive: p.glowHex,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.2,
    })
  );
  const capeMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: p.capeHex,
      roughness: 0.82,
      metalness: 0.12,
      side: THREE.DoubleSide,
    })
  );
  const sneakerDarkMat = res.mat(
    new THREE.MeshStandardMaterial({ color: p.sneakerDarkHex, roughness: 0.52, metalness: 0.1 })
  );
  const sneakerWhiteMat = res.mat(
    new THREE.MeshStandardMaterial({ color: p.sneakerLightHex, roughness: 0.42, metalness: 0.04 })
  );

  // Studio Pedestal (top surface flush at y = 0!)
  const pedestalTop = new THREE.Mesh(
    res.geo(new THREE.CylinderGeometry(0.92, 0.96, 0.08, 48)),
    res.mat(
      new THREE.MeshStandardMaterial({
        color: sp.pedestalTopHex,
        roughness: sp.isLight ? 0.35 : 0.45,
        metalness: sp.isLight ? 0.08 : 0.35,
      })
    )
  );
  pedestalTop.position.y = -0.04;
  pedestalTop.receiveShadow = true;
  root.add(pedestalTop);

  const pedestalBase = new THREE.Mesh(
    res.geo(new THREE.CylinderGeometry(0.99, 1.06, 0.1, 48)),
    res.mat(
      new THREE.MeshStandardMaterial({
        color: sp.pedestalSideHex,
        roughness: 0.55,
        metalness: 0.3,
      })
    )
  );
  pedestalBase.position.y = -0.12;
  root.add(pedestalBase);

  const pedestalRing = new THREE.Mesh(
    res.geo(new THREE.TorusGeometry(0.935, 0.014, 10, 64)),
    res.mat(
      new THREE.MeshStandardMaterial({
        color: sp.pedestalRingHex,
        emissive: sp.pedestalRingHex,
        emissiveIntensity: sp.isLight ? 0.25 : 0.85,
        roughness: 0.22,
        metalness: 0.5,
      })
    )
  );
  pedestalRing.rotation.x = Math.PI / 2;
  pedestalRing.position.y = -0.002;
  root.add(pedestalRing);

  // Grounding contact shadow disc
  const shadowTex = res.tex(makeContactShadowTexture(sp.shadowOpacity));
  const shadowPlane = new THREE.Mesh(
    res.geo(new THREE.PlaneGeometry(1.45, 1.45)),
    res.mat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    )
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.003;
  root.add(shadowPlane);

  // Character Assembly
  const character = new THREE.Group();
  root.add(character);

  // LEGS & HIGH-TOP SNEAKERS (athletic wide stance matching reference)
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.145, 0, 0);
    leg.rotation.y = side * 0.2;

    const sneaker = makeSneaker(res, sneakerDarkMat, sneakerWhiteMat, armorTrimMat);
    leg.add(sneaker);

    // Ankle cuff (stacked fabric folds)
    const cuff = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.084, 0.026, 12, 20)), joggersMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0.205, -0.025);
    leg.add(cuff);
    const cuff2 = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.092, 0.022, 10, 20)), joggersMat);
    cuff2.rotation.x = Math.PI / 2;
    cuff2.position.set(side * 0.005, 0.245, -0.022);
    leg.add(cuff2);

    // Calf (loose jogger drape)
    const calf = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.118, 0.094, 0.34, 20)), joggersMat);
    calf.position.set(side * 0.01, 0.41, -0.012);
    calf.rotation.z = side * -0.05;
    calf.castShadow = true;
    leg.add(calf);

    // Smooth knee joint sphere
    const kneeSphere = new THREE.Mesh(res.geo(new THREE.SphereGeometry(0.118, 16, 12)), joggersMat);
    kneeSphere.position.set(side * 0.015, 0.56, 0.004);
    leg.add(kneeSphere);

    // Thigh (relaxed baggy cargo jogger)
    const thigh = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.136, 0.12, 0.36, 20)), joggersMat);
    thigh.position.set(side * 0.004, 0.725, 0);
    thigh.rotation.z = side * 0.05;
    thigh.castShadow = true;
    leg.add(thigh);

    // Cargo side flap pocket
    const pocket = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.052, 0.15, 0.128)), joggersMat);
    pocket.position.set(side * 0.136, 0.68, 0.018);
    pocket.rotation.z = side * 0.05;
    pocket.castShadow = true;
    leg.add(pocket);

    const pocketFlap = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.058, 0.036, 0.134)), hoodieMat);
    pocketFlap.position.set(side * 0.14, 0.745, 0.018);
    leg.add(pocketFlap);

    // Armored knee guard for Tier 2+
    if (loadout.armorTier >= 2) {
      const knee = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.118, 0.122, 0.06)), armorMat);
      knee.position.set(side * 0.01, 0.56, 0.118);
      knee.castShadow = true;
      leg.add(knee);
      const kneeAccent = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.078, 0.018, 0.015)), armorTrimMat);
      kneeAccent.position.set(side * 0.01, 0.59, 0.148);
      leg.add(kneeAccent);
    }

    character.add(leg);
  }

  // Pelvis / Hips connecting joggers smoothly (tucked seamlessly under hoodie hem)
  const pelvis = new THREE.Mesh(res.geo(new THREE.SphereGeometry(0.228, 22, 16)), joggersMat);
  pelvis.scale.set(1.14, 0.78, 0.84);
  pelvis.position.set(0, 0.885, 0);
  pelvis.castShadow = true;
  character.add(pelvis);

  // Upper Body Group (breathes gently)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.94, 0);
  character.add(bodyGroup);

  // Ribbed hoodie waist hem overlapping hips cleanly
  const hem = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.252, 0.236, 0.11, 24)), hoodieMat);
  hem.scale.set(1.06, 1, 0.82);
  hem.position.y = 0.015;
  hem.castShadow = true;
  bodyGroup.add(hem);

  // Tactical belt (Tier 1+)
  if (loadout.armorTier >= 1) {
    const belt = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.252, 0.246, 0.052, 22)), armorMat);
    belt.scale.set(1.07, 1, 0.82);
    belt.position.y = 0.04;
    bodyGroup.add(belt);
    const buckle = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.11, 0.068, 0.042)), armorTrimMat);
    buckle.position.set(0, 0.04, 0.21);
    bodyGroup.add(buckle);
  }

  // Sculpted Athletic Zip Hoodie Torso
  const torsoPts = [
    new THREE.Vector2(0.215, 0.06),
    new THREE.Vector2(0.248, 0.16),
    new THREE.Vector2(0.275, 0.34),
    new THREE.Vector2(0.292, 0.48),
    new THREE.Vector2(0.22, 0.56),
    new THREE.Vector2(0.09, 0.58),
  ];
  const torso = new THREE.Mesh(res.geo(new THREE.LatheGeometry(torsoPts, 24)), hoodieMat);
  torso.scale.set(1.08, 1, 0.78);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Inner black tee panel down the center chest (open-zip look matching reference)
  const innerTee = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.14, 0.49, 0.045)), innerTeeMat);
  innerTee.position.set(0, 0.31, 0.205);
  bodyGroup.add(innerTee);

  // Dual silver zipper tracks
  for (const side of [-1, 1]) {
    const zip = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.012, 0.47, 0.018)), zipperMat);
    zip.position.set(side * 0.072, 0.3, 0.222);
    bodyGroup.add(zip);
  }

  // Hoodie kangaroo pocket seams
  for (const side of [-1, 1]) {
    const pocket = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.125, 0.14, 0.03)), hoodieMat);
    pocket.position.set(side * 0.145, 0.17, 0.19);
    pocket.rotation.y = side * -0.32;
    bodyGroup.add(pocket);
  }

  // White crown emblem printed on left chest (faithful to reference image!)
  const crownTex = res.tex(makeCrownEmblemTexture(p.trimHex));
  const chestCrown = new THREE.Mesh(
    res.geo(new THREE.PlaneGeometry(0.085, 0.085)),
    res.mat(new THREE.MeshBasicMaterial({ map: crownTex, transparent: true }))
  );
  chestCrown.position.set(0.165, 0.39, 0.214);
  chestCrown.rotation.y = 0.22;
  bodyGroup.add(chestCrown);

  // Silver chain necklace pendant
  const chain = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.092, 0.005, 8, 22)), zipperMat);
  chain.position.set(0, 0.5, 0.15);
  chain.rotation.x = 0.85;
  bodyGroup.add(chain);
  const pendant = new THREE.Mesh(res.geo(new THREE.OctahedronGeometry(0.018, 0)), armorTrimMat);
  pendant.position.set(0, 0.39, 0.228);
  bodyGroup.add(pendant);

  // Draped hood behind shoulders
  const hoodBack = new THREE.Mesh(
    res.geo(new THREE.SphereGeometry(0.215, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.65)),
    hoodieMat
  );
  hoodBack.scale.set(1.06, 0.82, 0.88);
  hoodBack.position.set(0, 0.54, -0.09);
  hoodBack.rotation.x = -0.58;
  hoodBack.castShadow = true;
  bodyGroup.add(hoodBack);

  // Drawstrings
  for (const side of [-1, 1]) {
    const stringMesh = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6)), sneakerWhiteMat);
    stringMesh.position.set(side * 0.088, 0.44, 0.228);
    stringMesh.rotation.z = side * 0.06;
    bodyGroup.add(stringMesh);
    const aglet = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.02, 6)), zipperMat);
    aglet.position.set(side * 0.093, 0.355, 0.228);
    bodyGroup.add(aglet);
  }

  // Collar Over-Ear Headphones (signature detail from reference image!)
  const hpBand = new THREE.Mesh(
    res.geo(new THREE.TorusGeometry(0.145, 0.02, 10, 24, Math.PI * 1.45)),
    sneakerDarkMat
  );
  hpBand.rotation.x = Math.PI / 2 - 0.18;
  hpBand.rotation.z = Math.PI * 0.78;
  hpBand.position.set(0, 0.56, 0.02);
  bodyGroup.add(hpBand);

  for (const side of [-1, 1]) {
    const earCup = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.044, 18)), sneakerDarkMat);
    earCup.rotation.z = Math.PI / 2;
    earCup.rotation.y = side * -0.4;
    earCup.position.set(side * 0.125, 0.525, 0.115);
    bodyGroup.add(earCup);
    const earRing = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.044, 0.005, 8, 18)), zipperMat);
    earRing.rotation.y = Math.PI / 2 + side * -0.4;
    earRing.position.set(side * 0.145, 0.525, 0.124);
    bodyGroup.add(earRing);
  }

  // Armor chestplate & pauldrons (evolves smoothly with League & Level!)
  if (loadout.armorTier >= 1) {
    // Shoulder straps
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.055, 0.42, 0.24)), armorMat);
      strap.position.set(side * 0.165, 0.36, 0.05);
      strap.rotation.z = side * -0.14;
      bodyGroup.add(strap);
    }
  }

  if (loadout.armorTier >= 2) {
    const chestPlate = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.36, 0.25, 0.085)), armorMat);
    chestPlate.position.set(0, 0.36, 0.2);
    chestPlate.castShadow = true;
    bodyGroup.add(chestPlate);

    const coreGem = new THREE.Mesh(res.geo(new THREE.OctahedronGeometry(0.048, 0)), glowMat);
    coreGem.scale.set(0.95, 1.35, 0.55);
    coreGem.position.set(0, 0.37, 0.255);
    bodyGroup.add(coreGem);

    const plateTrim = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.38, 0.022, 0.095)), armorTrimMat);
    plateTrim.position.set(0, 0.47, 0.2);
    bodyGroup.add(plateTrim);

    // Sculpted layered shoulder pauldrons
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        res.geo(new THREE.SphereGeometry(0.155, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
        armorMat
      );
      pauldron.position.set(side * 0.31, 0.46, 0);
      pauldron.rotation.z = side * -0.58;
      pauldron.castShadow = true;
      bodyGroup.add(pauldron);

      const trim = new THREE.Mesh(
        res.geo(new THREE.TorusGeometry(0.142, 0.011, 8, 18, Math.PI * 1.15)),
        armorTrimMat
      );
      trim.position.set(side * 0.32, 0.44, 0);
      trim.rotation.z = side * -0.58;
      trim.rotation.x = Math.PI / 2;
      bodyGroup.add(trim);

      if (loadout.armorTier >= 3) {
        const outerFin = new THREE.Mesh(res.geo(new THREE.ConeGeometry(0.055, 0.22, 4)), armorTrimMat);
        outerFin.position.set(side * 0.41, 0.56, -0.02);
        outerFin.rotation.z = side * -0.95;
        bodyGroup.add(outerFin);
      }
    }
  }

  // Flowing Athlete Cape (Tier 3+ or Winter Aegis Shield)
  let capeMesh: THREE.Object3D | null = null;
  if (loadout.hasCape) {
    const capeShape = new THREE.Shape();
    capeShape.moveTo(-0.24, 0.52);
    capeShape.lineTo(0.24, 0.52);
    capeShape.lineTo(0.39, -0.62);
    capeShape.quadraticCurveTo(0, -0.74, -0.39, -0.62);
    capeShape.closePath();
    const capeGeo = res.geo(new THREE.ShapeGeometry(capeShape, 8));
    capeMesh = new THREE.Mesh(capeGeo, capeMat);
    capeMesh.position.set(0, 0.04, -0.22);
    capeMesh.rotation.x = 0.16;
    capeMesh.castShadow = true;
    bodyGroup.add(capeMesh);

    const capeHem = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.76, 0.032, 0.016)), armorTrimMat);
    capeHem.position.set(0, -0.62, 0.004);
    capeMesh.add(capeHem);
  }

  // Mounted Shield on Back (diagonal hero silhouette!)
  if (loadout.shield) {
    const shieldObj = buildShieldMesh(res, loadout.shield);
    shieldObj.position.set(-0.08, 0.34, loadout.hasCape ? -0.28 : -0.24);
    shieldObj.rotation.y = Math.PI + 0.12;
    shieldObj.rotation.z = 0.28;
    shieldObj.scale.setScalar(0.92);
    bodyGroup.add(shieldObj);
  }

  // Champion Halo Ring behind shoulders (Tier 4 or Crown Emblem)
  let haloGroup: THREE.Object3D | null = null;
  if (loadout.hasHalo) {
    const halo = new THREE.Group();
    halo.position.set(0, 0.72, -0.24);
    const ring = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.38, 0.012, 8, 42)), glowMat);
    halo.add(ring);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tick = new THREE.Mesh(res.geo(new THREE.OctahedronGeometry(0.025, 0)), armorTrimMat);
      tick.position.set(Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0);
      halo.add(tick);
    }
    bodyGroup.add(halo);
    haloGroup = halo;
  }

  // HEAD GROUP (iconic matte-white oversized smooth sphere head from reference!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0.01);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.068, 0.082, 0.11, 16)), headMat);
  neck.position.y = 0.01;
  headGroup.add(neck);

  const head = new THREE.Mesh(res.geo(new THREE.SphereGeometry(0.228, 36, 28)), headMat);
  head.scale.set(0.98, 1.03, 0.98);
  head.position.y = 0.225;
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  // Precision Visor (unlocked/equipped collectible!)
  if (loadout.hasVisor) {
    const visorMat = res.mat(
      new THREE.MeshStandardMaterial({
        color: '#0EA5E9',
        emissive: '#38BDF8',
        emissiveIntensity: 0.75,
        metalness: 0.4,
        roughness: 0.12,
        transparent: true,
        opacity: 0.88,
      })
    );
    const visor = new THREE.Mesh(
      res.geo(new THREE.CylinderGeometry(0.236, 0.232, 0.072, 28, 1, true, -Math.PI * 0.36, Math.PI * 0.72)),
      visorMat
    );
    visor.position.set(0, 0.235, 0.008);
    headGroup.add(visor);
    for (const side of [-1, 1]) {
      const hinge = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.032, 0.044, 0.055)), armorMat);
      hinge.position.set(side * 0.22, 0.235, 0.07);
      headGroup.add(hinge);
    }
  }

  // Floating Crown / Apex Emblem above head
  let crownGroup: THREE.Object3D | null = null;
  if (loadout.crownEmblem) {
    const crown = buildCrownMesh(res, loadout.crownEmblem);
    crown.position.set(0, loadout.crownEmblem === 'cryo_crown_emblem' ? 0.54 : 0.26, loadout.crownEmblem === 'cryo_crown_emblem' ? 0 : -0.22);
    headGroup.add(crown);
    crownGroup = crown;
  }

  // ARMS & HANDS
  const makeHand = (isOpenPalm: boolean): THREE.Group => {
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(res.geo(new THREE.SphereGeometry(0.064, 14, 12)), headMat);
    palm.scale.set(1.05, 0.72, 1.25);
    hand.add(palm);
    if (isOpenPalm) {
      for (let i = -1.5; i <= 1.5; i++) {
        const finger = new THREE.Mesh(res.geo(new THREE.CapsuleGeometry(0.013, 0.05, 6, 8)), headMat);
        finger.position.set(i * 0.026, 0.015, 0.075);
        finger.rotation.x = Math.PI * 0.44;
        hand.add(finger);
      }
    } else {
      const knuckles = new THREE.Mesh(res.geo(new THREE.BoxGeometry(0.095, 0.055, 0.055)), headMat);
      knuckles.position.set(0, -0.01, 0.045);
      hand.add(knuckles);
    }
    return hand;
  };

  // RIGHT ARM (viewer's left — rounded shoulder + elbow + sleeve cuff holding equipped weapon!)
  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(-0.275, 0.455, 0.0);
  bodyGroup.add(rightArmGroup);

  const rShoulder = new THREE.Mesh(res.geo(new THREE.SphereGeometry(0.112, 18, 14)), hoodieMat);
  rShoulder.castShadow = true;
  rightArmGroup.add(rShoulder);

  const rUpper = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.095, 0.084, 0.29, 18)), hoodieMat);
  rUpper.position.set(-0.048, -0.125, 0.024);
  rUpper.rotation.z = -0.32;
  rUpper.rotation.x = -0.18;
  rUpper.castShadow = true;
  rightArmGroup.add(rUpper);

  const rElbow = new THREE.Mesh(res.geo(new THREE.SphereGeometry(0.085, 16, 12)), hoodieMat);
  rElbow.position.set(-0.095, -0.245, 0.055);
  rightArmGroup.add(rElbow);

  const rForearm = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.084, 0.068, 0.26, 18)), hoodieMat);
  rForearm.position.set(-0.108, -0.305, 0.165);
  rForearm.rotation.x = -1.12;
  rForearm.rotation.z = 0.1;
  rForearm.castShadow = true;
  rightArmGroup.add(rForearm);

  const rCuff = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.066, 0.014, 10, 18)), hoodieMat);
  rCuff.position.set(-0.118, -0.355, 0.262);
  rCuff.rotation.x = 0.45;
  rightArmGroup.add(rCuff);

  const rWristMat = loadout.wristGear === 'titanium_wristbands' ? armorTrimMat : sneakerDarkMat;
  const rWrist = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 16)), rWristMat);
  rWrist.position.set(-0.12, -0.365, 0.285);
  rWrist.rotation.x = -1.12;
  rightArmGroup.add(rWrist);

  const rHand = makeHand(false);
  rHand.position.set(-0.122, -0.378, 0.335);
  rHand.rotation.x = -0.2;
  rightArmGroup.add(rHand);

  if (loadout.handWeapon) {
    const weapon = buildWeaponMesh(res, loadout.handWeapon, p.glowHex);
    if (
      loadout.handWeapon === 'iron_knuckles' ||
      loadout.handWeapon === 'obsidian_gauntlets' ||
      loadout.handWeapon === 'permafrost_gauntlets'
    ) {
      weapon.position.set(0, 0.01, 0.02);
      rHand.add(weapon);
    } else {
      weapon.position.set(-0.125, -0.378, 0.345);
      weapon.rotation.set(0.28, 0.12, 0.14);
      rightArmGroup.add(weapon);
    }
  }

  // LEFT ARM (viewer's right — raised open palm presenting glowing Level Core Orb, like the reference!)
  const leftArmGroup = new THREE.Group();
  leftArmGroup.position.set(0.275, 0.455, 0.0);
  bodyGroup.add(leftArmGroup);

  const lShoulder = new THREE.Mesh(res.geo(new THREE.SphereGeometry(0.112, 18, 14)), hoodieMat);
  lShoulder.castShadow = true;
  leftArmGroup.add(lShoulder);

  const lUpper = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.095, 0.084, 0.28, 18)), hoodieMat);
  lUpper.position.set(0.075, -0.075, 0.036);
  lUpper.rotation.z = 0.62;
  lUpper.rotation.x = -0.22;
  lUpper.castShadow = true;
  leftArmGroup.add(lUpper);

  const lElbow = new THREE.Mesh(res.geo(new THREE.SphereGeometry(0.084, 16, 12)), hoodieMat);
  lElbow.position.set(0.155, -0.145, 0.072);
  leftArmGroup.add(lElbow);

  const lForearm = new THREE.Mesh(res.geo(new THREE.CylinderGeometry(0.082, 0.066, 0.25, 18)), hoodieMat);
  lForearm.position.set(0.215, -0.065, 0.178);
  lForearm.rotation.x = -1.92;
  lForearm.rotation.z = -0.36;
  lForearm.castShadow = true;
  leftArmGroup.add(lForearm);

  const lCuff = new THREE.Mesh(res.geo(new THREE.TorusGeometry(0.064, 0.014, 10, 18)), hoodieMat);
  lCuff.position.set(0.255, 0.015, 0.265);
  lCuff.rotation.x = -0.4;
  leftArmGroup.add(lCuff);

  // Smartwatch / wrist gear on left wrist
  const lWrist = new THREE.Mesh(
    res.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.052, 16)),
    loadout.wristGear === 'titanium_wristbands' ? armorTrimMat : sneakerDarkMat
  );
  lWrist.position.set(0.262, 0.028, 0.295);
  lWrist.rotation.x = -1.92;
  leftArmGroup.add(lWrist);

  const lHand = makeHand(true);
  lHand.position.set(0.27, 0.042, 0.345);
  lHand.rotation.set(0.15, -0.2, 0);
  leftArmGroup.add(lHand);

  if (
    loadout.handWeapon === 'iron_knuckles' ||
    loadout.handWeapon === 'obsidian_gauntlets' ||
    loadout.handWeapon === 'permafrost_gauntlets'
  ) {
    const offGauntlet = buildWeaponMesh(res, loadout.handWeapon, p.glowHex);
    offGauntlet.position.set(0, 0.01, 0.02);
    lHand.add(offGauntlet);
  }

  // FLOATING ORBITAL ACHIEVEMENT PROPS (tight balanced arc fitting portrait & desktop!)
  const orbitals: HeroCharacterRig['orbitals'] = [];
  let coreOrbGroup: THREE.Object3D | null = null;

  const sideSlots: Array<[number, number, number]> = [
    [-0.76, 1.16, 0.22], // Left mid (dumbbell!)
    [-0.68, 1.66, -0.06], // Left high (winter crystal / trophy!)
    [0.78, 1.02, 0.14], // Right mid
    [-0.68, 0.56, 0.28], // Left low
    [0.72, 0.52, 0.26], // Right low
  ];
  let slotIdx = 0;

  for (const prop of loadout.orbitalProps) {
    const obj = buildOrbitalProp(res, prop);
    if (prop.id === 'level_core') {
      // Hovering directly above the athlete's raised left palm!
      obj.position.set(0.56, 1.62, 0.36);
      obj.scale.setScalar(0.92);
      coreOrbGroup = obj;
      root.add(obj);
      orbitals.push({ group: obj, baseY: 1.62, phase: 0.4, spinSpeed: 0.65 });
      continue;
    }

    const pos = sideSlots[slotIdx % sideSlots.length];
    slotIdx++;
    obj.position.set(pos[0], pos[1], pos[2]);
    obj.scale.setScalar(prop.id === 'dumbbell' ? 0.9 : 0.88);
    root.add(obj);
    orbitals.push({
      group: obj,
      baseY: pos[1],
      phase: slotIdx * 1.15,
      spinSpeed: prop.id === 'winter_crystal' ? 0.85 : 0.42,
    });
  }

  // Subtle Winter Frost Crystal Particles orbiting studio when Winter Aura active
  let snowPoints: THREE.Points | null = null;
  if (loadout.winterAura) {
    const count = 48;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 0.85 + Math.random() * 1.35;
      const theta = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = 0.15 + Math.random() * 2.25;
      positions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const geo = res.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const snowTex = res.tex(makeSnowSpriteTexture());
    const mat = res.mat(
      new THREE.PointsMaterial({
        size: 0.065,
        map: snowTex,
        color: sp.isLight ? '#38BDF8' : '#E0F2FE',
        transparent: true,
        opacity: sp.isLight ? 0.65 : 0.82,
        depthWrite: false,
      })
    );
    snowPoints = new THREE.Points(geo, mat);
    root.add(snowPoints);
  }

  return {
    root,
    bodyGroup,
    headGroup,
    leftArmGroup,
    rightArmGroup,
    capeMesh,
    haloGroup,
    crownGroup,
    coreOrbGroup,
    orbitals,
    snowPoints,
    dispose: () => res.dispose(),
  };
}

export function updateHeroAnimation(rig: HeroCharacterRig, elapsedSec: number): void {
  // Subtle natural athlete breathing
  const breath = Math.sin(elapsedSec * 1.75);
  rig.bodyGroup.position.y = 0.94 + breath * 0.012;
  rig.headGroup.rotation.y = Math.sin(elapsedSec * 0.55) * 0.055;
  rig.headGroup.rotation.x = breath * 0.02;

  // Subtle weapon readiness & hand poise
  rig.rightArmGroup.rotation.x = Math.sin(elapsedSec * 1.2) * 0.028;
  rig.leftArmGroup.position.y = 0.47 + Math.sin(elapsedSec * 1.75 + 0.3) * 0.009;

  if (rig.capeMesh) {
    rig.capeMesh.rotation.x = 0.16 + Math.sin(elapsedSec * 1.6) * 0.045;
  }

  if (rig.haloGroup) {
    rig.haloGroup.rotation.z = elapsedSec * 0.25;
  }

  if (rig.crownGroup) {
    rig.crownGroup.rotation.y = elapsedSec * 0.55;
  }

  // Gentle orbital float & slow spin on achievement trophies
  for (const item of rig.orbitals) {
    item.group.position.y = item.baseY + Math.sin(elapsedSec * 1.45 + item.phase) * 0.048;
    item.group.rotation.y = elapsedSec * item.spinSpeed + item.phase;
  }

  // Slow swirling winter snowfall aura
  if (rig.snowPoints) {
    rig.snowPoints.rotation.y = elapsedSec * 0.08;
  }
}
