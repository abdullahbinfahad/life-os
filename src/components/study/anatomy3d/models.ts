import * as THREE from 'three';

/**
 * Procedural 3D anatomy for Life OS.
 *
 * World units are metres, the body is ~1.81 m tall, feet on y = 0, facing +z.
 * Person's LEFT is world +x (so, seen from the front camera, it is screen right).
 * External genitalia are intentionally not modelled: this is a neutral
 * educational mannequin, like medical teaching models.
 */

export type Sex = 'male' | 'female';
export type MatKind =
  | 'skin' | 'muscle' | 'bone' | 'cartilage' | 'organ' | 'vessel'
  | 'nerve' | 'hair' | 'eyeWhite' | 'iris' | 'teeth' | 'lip' | 'ghost';
export type MatFactory = (kind: MatKind, color?: number) => THREE.Material;

export interface BodyModel {
  root: THREE.Group;
  layers: {
    skin: THREE.Group;
    muscles: THREE.Group;
    organs: THREE.Group;
    bones: THREE.Group;
    ghost: THREE.Group;
  };
  anim: {
    heart: THREE.Object3D;
    lungs: THREE.Object3D[];
    diaphragm: THREE.Object3D;
    diaphragmY: number;
    arteries: THREE.Material[];
  };
}

type V3 = [number, number, number];

// ---------------------------------------------------------------- helpers

const UP = new THREE.Vector3(0, 1, 0);
/** Shared unit spheres at three detail levels (chosen by size); never disposed. */
const SPHERE_HI = new THREE.SphereGeometry(1, 36, 24);
const SPHERE_MID = new THREE.SphereGeometry(1, 24, 16);
const SPHERE_LO = new THREE.SphereGeometry(1, 14, 10);
const SHARED_GEOS = new Set<THREE.BufferGeometry>([SPHERE_HI, SPHERE_MID, SPHERE_LO]);
const sphereFor = (r: number) => (r < 0.03 ? SPHERE_LO : r < 0.062 ? SPHERE_MID : SPHERE_HI);

interface Section { y: number; cx?: number; cz?: number; rx: number; rz: number }

const cr = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);

function smooth(secs: Section[], per: number): Section[] {
  const n = secs.length;
  const at = (i: number) => secs[Math.max(0, Math.min(n - 1, i))];
  const out: Section[] = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < per; k++) {
      const t = k / per;
      out.push({
        y: cr(p0.y, p1.y, p2.y, p3.y, t),
        cx: cr(p0.cx ?? 0, p1.cx ?? 0, p2.cx ?? 0, p3.cx ?? 0, t),
        cz: cr(p0.cz ?? 0, p1.cz ?? 0, p2.cz ?? 0, p3.cz ?? 0, t),
        rx: cr(p0.rx, p1.rx, p2.rx, p3.rx, t),
        rz: cr(p0.rz, p1.rz, p2.rz, p3.rz, t),
      });
    }
  }
  out.push(secs[n - 1]);
  return out;
}

/** Loft elliptical cross-sections (ascending y) into a smooth closed surface. */
export function loft(secsIn: Section[], opts: { radial?: number; inflate?: number; per?: number } = {}): THREE.BufferGeometry {
  const { radial = 56, inflate = 0, per = 6 } = opts;
  let secs = smooth(secsIn, per).map((s) => ({
    ...s,
    rx: Math.max(0.002, s.rx - inflate),
    rz: Math.max(0.002, s.rz - inflate),
  }));
  // rounded end caps
  const f = secs[0], l = secs[secs.length - 1];
  const hf = Math.min(f.rx, f.rz) * 0.8, hl = Math.min(l.rx, l.rz) * 0.8;
  const bottom: Section[] = [], top: Section[] = [];
  for (let k = 4; k >= 1; k--) {
    const a = (k / 4) * (Math.PI / 2);
    bottom.push({ ...f, y: f.y - Math.sin(a) * hf, rx: Math.max(0.001, f.rx * Math.cos(a)), rz: Math.max(0.001, f.rz * Math.cos(a)) });
  }
  for (let k = 1; k <= 4; k++) {
    const a = (k / 4) * (Math.PI / 2);
    top.push({ ...l, y: l.y + Math.sin(a) * hl, rx: Math.max(0.001, l.rx * Math.cos(a)), rz: Math.max(0.001, l.rz * Math.cos(a)) });
  }
  secs = [...bottom, ...secs, ...top];

  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const n = secs.length, row = radial + 1;
  for (let i = 0; i < n; i++) {
    const s = secs[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      pos.push((s.cx ?? 0) + Math.cos(a) * s.rx, s.y, (s.cz ?? 0) + Math.sin(a) * s.rz);
      uv.push(j / radial, i / (n - 1));
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nrm = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const a = i * row, b = a + radial;
    const x = nrm.getX(a) + nrm.getX(b), y = nrm.getY(a) + nrm.getY(b), z = nrm.getZ(a) + nrm.getZ(b);
    const len = Math.hypot(x, y, z) || 1;
    nrm.setXYZ(a, x / len, y / len, z / len);
    nrm.setXYZ(b, x / len, y / len, z / len);
  }
  return g;
}

function ell(mat: THREE.Material, c: V3, r: V3, rot: V3 = [0, 0, 0], tags?: string[]): THREE.Mesh {
  const m = new THREE.Mesh(sphereFor(Math.max(r[0], r[1], r[2])), mat);
  m.position.set(c[0], c[1], c[2]);
  m.scale.set(r[0], r[1], r[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  if (tags) m.userData.tags = tags;
  return m;
}

/** Add a mesh and its mirror image across the sagittal plane. Each gets its own material. */
function pair(group: THREE.Group, mk: () => THREE.Material, c: V3, r: V3, rot: V3 = [0, 0, 0], tags?: string[]) {
  group.add(ell(mk(), c, r, rot, tags));
  group.add(ell(mk(), [-c[0], c[1], c[2]], r, [rot[0], -rot[1], -rot[2]], tags));
}

function tube(mat: THREE.Material, pts: V3[], radius: number, seg = 48, radial = 8, tags?: string[]): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.5);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, radius, radial, false), mat);
  if (tags) m.userData.tags = tags;
  return m;
}
const mirrorPts = (pts: V3[]): V3[] => pts.map(([x, y, z]) => [-x, y, z]);

function boneBetween(mat: THREE.Material, a: V3, b: V3, r0: number, r1: number, knob = 1.35, tags?: string[]): THREE.Group {
  const g = new THREE.Group();
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const dir = new THREE.Vector3().subVectors(B, A);
  const len = dir.length();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 14, 1), mat);
  shaft.position.copy(A).addScaledVector(dir, 0.5);
  shaft.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
  g.add(shaft);
  const k0 = new THREE.Mesh(SPHERE_LO, mat); k0.position.copy(A); k0.scale.setScalar(r0 * knob);
  const k1 = new THREE.Mesh(SPHERE_LO, mat); k1.position.copy(B); k1.scale.setScalar(r1 * knob);
  g.add(k0, k1);
  if (tags) g.traverse((o) => { o.userData.tags = tags; });
  return g;
}

const spineZ = (y: number) => -0.045 - 0.018 * Math.cos(((y - 1.3) * Math.PI) / 0.35);

// ---------------------------------------------------------------- body shell

function bodySections(sex: Sex) {
  const female = sex === 'female';
  const torso: Section[] = female
    ? [
        { y: 0.78, rx: 0.115, rz: 0.085 }, { y: 0.86, rx: 0.172, rz: 0.108 }, { y: 0.94, rx: 0.19, rz: 0.116 },
        { y: 1.03, rx: 0.16, rz: 0.1 }, { y: 1.1, rx: 0.128, rz: 0.088 }, { y: 1.18, rx: 0.14, rz: 0.094, cz: 0.004 },
        { y: 1.27, rx: 0.156, rz: 0.104, cz: 0.008 }, { y: 1.35, rx: 0.172, rz: 0.1, cz: 0.006 },
        { y: 1.42, rx: 0.184, rz: 0.088 }, { y: 1.47, rx: 0.118, rz: 0.07 }, { y: 1.51, rx: 0.056, rz: 0.054, cz: 0.004 },
        { y: 1.6, rx: 0.048, rz: 0.05, cz: 0.006 }, { y: 1.66, rx: 0.047, rz: 0.05 },
      ]
    : [
        { y: 0.78, rx: 0.11, rz: 0.08 }, { y: 0.86, rx: 0.165, rz: 0.102 }, { y: 0.95, rx: 0.18, rz: 0.108 },
        { y: 1.03, rx: 0.165, rz: 0.102 }, { y: 1.1, rx: 0.15, rz: 0.096 }, { y: 1.18, rx: 0.16, rz: 0.102, cz: 0.004 },
        { y: 1.27, rx: 0.178, rz: 0.112, cz: 0.008 }, { y: 1.35, rx: 0.19, rz: 0.11, cz: 0.006 },
        { y: 1.42, rx: 0.196, rz: 0.092 }, { y: 1.47, rx: 0.13, rz: 0.075 }, { y: 1.51, rx: 0.064, rz: 0.06, cz: 0.004 },
        { y: 1.6, rx: 0.054, rz: 0.054, cz: 0.006 }, { y: 1.66, rx: 0.052, rz: 0.054 },
      ];
  const t = female ? 0.006 : 0;
  const leg: Section[] = [
    { y: 0.05, cx: 0.085, rx: 0.034, rz: 0.038 }, { y: 0.1, cx: 0.085, rx: 0.036, rz: 0.04 },
    { y: 0.2, cx: 0.086, rx: 0.046, rz: 0.05 }, { y: 0.32, cx: 0.087, cz: -0.012, rx: 0.058, rz: 0.064 },
    { y: 0.42, cx: 0.088, cz: -0.012, rx: 0.062, rz: 0.066 }, { y: 0.5, cx: 0.09, rx: 0.056, rz: 0.06 },
    { y: 0.58, cx: 0.091, rx: 0.07 + t / 2, rz: 0.074 }, { y: 0.7, cx: 0.093, rx: 0.09 + t, rz: 0.09 },
    { y: 0.82, cx: 0.095, rx: 0.1 + t, rz: 0.098 }, { y: 0.92, cx: 0.095, rx: 0.104 + t, rz: 0.1 },
  ];
  const arm: Section[] = [
    { y: 0.88, cx: 0.285, rx: 0.026, rz: 0.024 }, { y: 0.96, cx: 0.278, rx: 0.036, rz: 0.032 },
    { y: 1.05, cx: 0.268, rx: 0.04, rz: 0.036 }, { y: 1.12, cx: 0.257, rx: 0.034, rz: 0.034 },
    { y: 1.2, cx: 0.248, rx: 0.043, rz: 0.041 }, { y: 1.3, cx: 0.235, rx: 0.046, rz: 0.044 },
    { y: 1.38, cx: 0.222, rx: 0.048, rz: 0.046 }, { y: 1.43, cx: 0.21, rx: 0.044, rz: 0.044 },
  ];
  return { torso, leg, arm };
}

function bodyShell(sex: Sex, mat: () => THREE.Material, inflate: number, extras: boolean): THREE.Group {
  const g = new THREE.Group();
  const { torso, leg, arm } = bodySections(sex);
  const torsoMesh = new THREE.Mesh(loft(torso, { inflate }), mat());
  torsoMesh.userData.tags = ['skin'];
  g.add(torsoMesh);
  for (const [geo, name] of [[loft(leg, { radial: 40, inflate }), 'leg'], [loft(arm, { radial: 36, inflate }), 'arm']] as const) {
    const a = new THREE.Mesh(geo, mat()); a.userData.tags = [name];
    const b = new THREE.Mesh(geo, mat()); b.scale.x = -1; b.userData.tags = [name];
    g.add(a, b);
  }
  if (extras) {
    // joint blends: shoulders, elbows, knees
    pair(g, mat, [0.205, 1.405, 0], [0.054, 0.056, 0.054]);
    pair(g, mat, [0.256, 1.13, 0], [0.037, 0.038, 0.037]);
    pair(g, mat, [0.09, 0.5, 0.004], [0.058, 0.06, 0.06]);
    pair(g, mat, [0.093, 0.9, -0.004], [0.108 + (sex === 'female' ? 0.006 : 0), 0.09, 0.1]);
    // hands
    pair(g, mat, [0.292, 0.81, 0.004], [0.015, 0.046, 0.036], [0, 0, 0.1]);
    for (const [dz, len] of [[0.012, 0.05], [0.004, 0.056], [-0.004, 0.052], [-0.011, 0.042]] as const) {
      for (const sx of [1, -1]) {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, len, 6, 10), mat());
        finger.position.set(sx * 0.296, 0.765 - len / 2, dz);
        finger.rotation.z = sx * 0.06;
        g.add(finger);
      }
    }
    for (const sx of [1, -1]) {
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.04, 6, 10), mat());
      thumb.position.set(sx * 0.292, 0.8, 0.034);
      thumb.rotation.set(0.5, 0, sx * 0.15);
      g.add(thumb);
    }
    // feet
    pair(g, mat, [0.088, 0.034, 0.05], [0.04, 0.034, 0.108]);
    pair(g, mat, [0.088, 0.045, -0.035], [0.036, 0.04, 0.045]);
    for (let i = 0; i < 5; i++) {
      const x = 0.07 + i * 0.0165, s = i === 0 ? 0.0135 : 0.0095 - i * 0.0004;
      pair(g, mat, [x, 0.018, 0.145 - (i === 0 ? 0 : i * 0.0035)], [s, s * 0.95, 0.017 + (i === 0 ? 0.006 : 0)]);
    }
  }
  return g;
}

function buildHead(sex: Sex, mk: MatFactory): THREE.Group {
  const female = sex === 'female';
  const g = new THREE.Group();
  const skin = mk('skin');
  g.add(ell(skin, [0, 0.008, 0], [0.092, 0.112, 0.1]));
  g.add(ell(skin, [0, -0.062, 0.014], [0.076, 0.066, 0.082]));
  g.add(ell(skin, [0, -0.025, 0.086], [0.05, 0.05, 0.03])); // midface
  g.add(ell(skin, [0, -0.018, 0.105], [0.0135, 0.026, 0.02], [0.18, 0, 0])); // nose bridge
  g.add(ell(skin, [0, -0.037, 0.113], [0.017, 0.012, 0.015])); // nose tip
  pair(g, () => skin, [0.011, -0.04, 0.104], [0.008, 0.008, 0.008]); // nostril wings
  pair(g, () => skin, [0.094, -0.005, -0.003], [0.011, 0.026, 0.017], [0, 0, 0.12]); // ears
  pair(g, () => skin, [0.055, -0.045, 0.065], [0.02, 0.022, 0.02]); // cheeks
  g.add(ell(skin, [0, -0.095, 0.085], [0.025, 0.014, 0.018])); // chin
  // eyes
  for (const sx of [1, -1]) {
    g.add(ell(mk('eyeWhite'), [sx * 0.036, 0.012, 0.082], [0.0125, 0.0125, 0.0125]));
    g.add(ell(mk('iris', female ? 0x4a6f8a : 0x4a3220), [sx * 0.036, 0.012, 0.0942], [0.0068, 0.0068, 0.004]));
    g.add(ell(mk('hair', 0x080808), [sx * 0.036, 0.012, 0.0968], [0.0032, 0.0032, 0.0022]));
    g.add(ell(skin, [sx * 0.036, 0.0215, 0.0865], [0.0155, 0.0075, 0.012], [0.25, 0, 0]));
    g.add(ell(skin, [sx * 0.036, 0.0025, 0.087], [0.0145, 0.005, 0.011], [-0.2, 0, 0]));
    g.add(ell(mk('hair', female ? 0x3a2418 : 0x2a1b12), [sx * 0.038, 0.038, 0.0885], [0.02, 0.0042, 0.01], [0, 0, sx * -0.12]));
  }
  // lips
  g.add(ell(mk('lip'), [0, -0.062, 0.093], [0.025, 0.0065, 0.011]));
  g.add(ell(mk('lip'), [0, -0.0725, 0.09], [0.021, 0.0075, 0.011]));
  // hair
  const hairColor = female ? 0x3a2418 : 0x2a1b12;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, female ? 1.85 : 1.72), mk('hair', hairColor));
  cap.scale.set(0.098, 0.1, 0.106); cap.position.set(0, 0.014, -0.008); cap.rotation.x = -0.12;
  cap.userData.tags = ['hair-scalp'];
  g.add(cap);
  if (female) {
    const back = ell(mk('hair', hairColor), [0, -0.1, -0.052], [0.096, 0.2, 0.058], [0.08, 0, 0], ['hair-scalp']);
    g.add(back);
    pair(g, () => mk('hair', hairColor), [0.088, -0.07, 0.004], [0.026, 0.12, 0.042], [0, 0, 0.04], ['hair-scalp']);
  }
  return g;
}

// ---------------------------------------------------------------- muscles

function buildMuscles(sex: Sex, mk: MatFactory, root: THREE.Group) {
  const m = () => mk('muscle');
  const t = (...tags: string[]) => ['muscles', ...tags];
  const add = (c: V3, r: V3, rot: V3, ...tags: string[]) => pair(root, m, c, r, rot, t(...tags));

  // chest, shoulder, arm
  add([0.085, 1.3, 0.085], [0.085, 0.05, 0.032], [0, 0, 0.32], 'chest');
  add([0.208, 1.4, 0], [0.048, 0.07, 0.056], [0, 0, -0.2], 'shoulder');
  add([0.247, 1.245, 0.022], [0.032, 0.09, 0.032], [0, 0, 0.155], 'upper-arm');
  add([0.243, 1.245, -0.022], [0.034, 0.09, 0.032], [0, 0, 0.155], 'upper-arm');
  add([0.268, 1.03, 0.012], [0.03, 0.1, 0.026], [0, 0, 0.09], 'forearm');
  add([0.266, 1.03, -0.014], [0.028, 0.1, 0.024], [0, 0, 0.09], 'forearm');
  add([0.286, 0.915, 0], [0.012, 0.035, 0.016], [0, 0, 0.05], 'wrist');
  // abdomen
  for (const y of [1.19, 1.122, 1.054]) pair(root, m, [0.027, y, 0.098], [0.026, 0.024, 0.014], [0, 0, 0], t('abdomen'));
  add([0.12, 1.12, 0.062], [0.04, 0.085, 0.035], [0, 0, -0.28], 'abdomen');
  add([0.14, 1.25, 0.052], [0.03, 0.05, 0.03], [0, 0, -0.2], 'chest');
  // neck
  add([0.032, 1.54, 0.025], [0.012, 0.06, 0.014], [0, 0, -0.3], 'neck');
  // back
  add([0.085, 1.4, -0.082], [0.1, 0.065, 0.026], [0, 0, -0.3], 'neck', 'spine');
  add([0.105, 1.2, -0.075], [0.075, 0.14, 0.03], [0, 0, -0.22], 'spine');
  add([0.1, 1.33, -0.092], [0.045, 0.04, 0.015], [0, 0, 0], 'shoulder');
  add([0.032, 1.1, -0.088], [0.024, 0.17, 0.022], [0, 0, 0], 'spine');
  // hips and legs
  add([0.092, 0.9, -0.078], [0.085, 0.085, 0.065], [0, 0, -0.5], 'buttocks');
  add([0.14, 0.96, -0.04], [0.05, 0.05, 0.04], [0, 0, 0], 'buttocks', 'pelvis-hip');
  add([0.09, 0.7, 0.052], [0.048, 0.17, 0.05], [0, 0, 0.03], 'thigh');
  add([0.125, 0.69, 0.03], [0.04, 0.165, 0.05], [0, 0, 0.03], 'thigh');
  add([0.06, 0.6, 0.048], [0.035, 0.09, 0.04], [0, 0, -0.05], 'thigh', 'knee');
  add([0.055, 0.74, 0.015], [0.03, 0.13, 0.045], [0, 0, -0.05], 'thigh');
  add([0.095, 0.68, -0.05], [0.055, 0.16, 0.05], [0, 0, 0.03], 'thigh');
  add([0.088, 0.3, 0.032], [0.026, 0.11, 0.024], [0, 0, 0], 'lower-leg');
  add([0.07, 0.4, -0.035], [0.032, 0.1, 0.036], [0, 0, 0], 'lower-leg');
  add([0.105, 0.4, -0.035], [0.032, 0.1, 0.036], [0, 0, 0], 'lower-leg');
  add([0.088, 0.3, -0.02], [0.04, 0.12, 0.03], [0, 0, 0], 'lower-leg');
  // head muscles (simplified)
  root.add(ell(mk('muscle'), [0, 1.699, 0.005], [0.09, 0.11, 0.098], [0, 0, 0], t('muscles')));
  root.add(ell(mk('muscle'), [0, 1.634, 0.019], [0.075, 0.066, 0.082], [0, 0, 0], t('muscles')));
  for (const sx of [1, -1]) {
    root.add(ell(mk('eyeWhite'), [sx * 0.036, 1.701, 0.087], [0.0125, 0.0125, 0.0125]));
    root.add(ell(mk('iris', 0x4a3220), [sx * 0.036, 1.701, 0.0992], [0.0068, 0.0068, 0.004]));
    root.add(ell(mk('muscle'), [sx * 0.07, 1.635, 0.03], [0.02, 0.04, 0.03], [0, 0, 0], t('muscles')));
  }
  // underlayer
  root.add(bodyShell(sex, () => mk('muscle'), 0.008, false));
  // tendons
  const tendon = () => mk('cartilage');
  for (const sx of [1, -1]) {
    root.add(tube(tendon(), [[sx * 0.088, 0.27, -0.032], [sx * 0.088, 0.14, -0.038], [sx * 0.088, 0.05, -0.04]], 0.008, 12, 6, t('lower-leg', 'ankle')));
  }
}

// ---------------------------------------------------------------- skeleton

function buildBones(sex: Sex, mk: MatFactory, root: THREE.Group) {
  const B = (color = 0xe9e1cf) => mk('bone', color);
  const tag = (o: THREE.Object3D, ...tags: string[]) => { o.traverse((c) => { c.userData.tags = ['bones', ...tags]; }); return o; };

  // skull
  const head = new THREE.Group();
  head.position.set(0, 1.699, 0.005);
  head.add(tag(ell(B(), [0, 0.01, -0.002], [0.088, 0.098, 0.1]), 'skull'));
  head.add(tag(ell(B(), [0, -0.045, 0.045], [0.058, 0.05, 0.06]), 'skull'));
  pair(head, () => B(0x2a2620), [0.036, 0.0, 0.082], [0.018, 0.018, 0.016], [0, 0, 0], ['bones', 'skull']);
  head.add(tag(ell(B(0x2a2620), [0, -0.028, 0.098], [0.011, 0.016, 0.012]), 'skull'));
  pair(head, () => B(), [0.062, -0.02, 0.07], [0.02, 0.012, 0.02], [0, 0, 0], ['bones', 'skull']);
  const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0085, 10, 28, Math.PI), B());
  jaw.rotation.x = Math.PI / 2; jaw.position.set(0, -0.07, 0.0); jaw.scale.set(1, 0.9, 1);
  head.add(tag(jaw, 'skull', 'teeth'));
  for (const sx of [1, -1]) {
    const ramus = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.055, 8), B());
    ramus.position.set(sx * 0.052, -0.045, 0.0); head.add(tag(ramus, 'skull'));
  }
  for (let i = -4; i <= 3; i++) {
    for (const [y, z, c] of [[-0.052, 0.08, 0xfaf6ec], [-0.062, 0.078, 0xf4f0e2]] as const) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.0048, 0.008, 0.004), mk('teeth', c));
      tooth.position.set((i + 0.5) * 0.0054, y, z - Math.abs(i + 0.5) * Math.abs(i + 0.5) * 0.0011);
      tooth.rotation.y = -(i + 0.5) * 0.12;
      head.add(tag(tooth, 'teeth'));
    }
  }
  root.add(head);

  // spine
  for (let i = 0; i < 24; i++) {
    const y = i < 7 ? 1.575 - i * 0.0165 : i < 19 ? 1.455 - (i - 7) * 0.0225 : 1.185 - (i - 19) * 0.032;
    const r = i < 7 ? 0.0125 + i * 0.0004 : i < 19 ? 0.0155 + (i - 7) * 0.0003 : 0.022 + (i - 19) * 0.0006;
    const h = i < 7 ? 0.011 : i < 19 ? 0.016 : 0.022;
    const z = spineZ(y);
    const v = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, h, 14), B(0xe3d9c4));
    const spin = new THREE.Mesh(new THREE.BoxGeometry(0.006, h * 0.8, 0.026), B(0xe3d9c4));
    spin.position.set(0, -0.003, -r - 0.012); spin.rotation.x = 0.35;
    const trans = new THREE.Mesh(new THREE.BoxGeometry(r * 4.2, 0.006, 0.01), B(0xe3d9c4));
    trans.position.set(0, 0, -r * 0.8);
    v.add(body, spin, trans);
    v.position.set(0, y, z);
    root.add(tag(v, 'spine'));
  }
  const sacrum = ell(B(0xe3d9c4), [0, 0.965, -0.052], [0.05, 0.07, 0.02], [-0.35, 0, 0]);
  root.add(tag(sacrum, 'spine', 'pelvis-hip'));
  root.add(tag(ell(B(0xe3d9c4), [0, 0.9, -0.062], [0.016, 0.03, 0.012], [-0.5, 0, 0]), 'spine'));

  // ribcage
  const rib = B(0xe7dfcf), cart = mk('cartilage');
  for (let k = 0; k < 12; k++) {
    const y0 = 1.4 - k * 0.0235;
    const rx = 0.085 + 0.06 * Math.sin((Math.PI * (k + 0.5)) / 12) + (sex === 'female' ? -0.008 : 0.004);
    const rz = 0.07 + 0.035 * Math.sin((Math.PI * (k + 0.5)) / 12);
    const z0 = -0.002 + (sex === 'female' ? -0.002 : 0);
    const phiEnd = k < 10 ? Math.PI / 2 - 0.38 : Math.PI / 2 - 0.95;
    const pts: V3[] = [];
    const steps = 14;
    for (let s = 0; s <= steps; s++) {
      const phi = -Math.PI / 2 + 0.1 + (s / steps) * (phiEnd + Math.PI / 2 - 0.1);
      const drop = 0.045 * ((Math.sin(phi + Math.PI / 2) + 0) / 1) * (k < 10 ? 1 : 0.6);
      pts.push([rx * Math.cos(phi), y0 - drop * 0.6, z0 + rz * Math.sin(phi)]);
    }
    for (const sx of [1, -1]) {
      const rp = pts.map(([x, y, z]) => [sx * x, y, z] as V3);
      root.add(tag(tube(rib.clone(), rp, 0.0042, 40, 6), 'ribs'));
      if (k < 10) {
        const end = rp[rp.length - 1];
        root.add(tag(tube(cart.clone(), [end, [sx * 0.045, end[1] + 0.012 + k * 0.001, end[2] + 0.004], [sx * 0.016, end[1] + 0.024 + k * 0.002, 0.074]], 0.0045, 12, 6), 'ribs'));
      }
    }
  }
  root.add(tag(ell(B(0xe9e1cf), [0, 1.36, 0.076], [0.022, 0.07, 0.0055]), 'ribs'));
  root.add(tag(ell(B(0xe9e1cf), [0, 1.445, 0.066], [0.03, 0.022, 0.007]), 'ribs'));
  // clavicles + scapulae
  for (const sx of [1, -1]) {
    root.add(tag(tube(B(), [[sx * 0.02, 1.455, 0.052], [sx * 0.08, 1.462, 0.056], [sx * 0.14, 1.452, 0.03], [sx * 0.2, 1.44, 0.004]], 0.0075, 20, 8), 'shoulder'));
    root.add(tag(ell(B(), [sx * 0.115, 1.33, -0.085], [0.058, 0.075, 0.008], [0.1, sx * 0.25, sx * 0.1]), 'shoulder'));
  }

  // pelvis
  for (const sx of [1, -1]) {
    root.add(tag(ell(B(0xe3d9c4), [sx * 0.105, 0.985, -0.01], [0.078, 0.062, 0.024], [0, sx * -0.55, sx * -0.25]), 'pelvis-hip'));
    root.add(tag(ell(B(0xe3d9c4), [sx * 0.062, 0.87, 0.045], [0.034, 0.03, 0.014], [0, sx * 0.5, 0]), 'pelvis-hip'));
  }
  const pubic = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 8, 20, Math.PI), B(0xe3d9c4));
  pubic.position.set(0, 0.835, 0.056); pubic.rotation.x = Math.PI; root.add(tag(pubic, 'pelvis-hip'));

  // limbs
  const arm = (sx: number) => {
    const s = (p: V3): V3 => [sx * p[0], p[1], p[2]];
    root.add(tag(boneBetween(B(), s([0.205, 1.4, 0]), s([0.255, 1.13, 0]), 0.0135, 0.0115), 'upper-arm', 'shoulder', 'elbow'));
    root.add(tag(boneBetween(B(), s([0.262, 1.125, 0.012]), s([0.282, 0.885, 0.012]), 0.009, 0.0085), 'forearm', 'elbow', 'wrist'));
    root.add(tag(boneBetween(B(), s([0.256, 1.135, -0.01]), s([0.288, 0.895, -0.01]), 0.009, 0.007), 'forearm', 'elbow', 'wrist'));
    // hand bones
    root.add(tag(ell(B(), [sx * 0.288, 0.87, 0.002], [0.012, 0.016, 0.026]), 'wrist'));
    const fz = [0.014, 0.005, -0.004, -0.012];
    fz.forEach((z, f) => {
      const len = [0.095, 0.1, 0.095, 0.08][f];
      const x = sx * (0.292 + f * 0.0005);
      let y = 0.86;
      const segs = [0.4, 0.3, 0.2, 0.1];
      for (let j = 0; j < 4; j++) {
        const d = len * segs[j] * 0.6;
        root.add(tag(boneBetween(B(), [x, y, z], [x, y - d, z], 0.0055 - j * 0.0007, 0.005 - j * 0.0007, 1.25), 'hand', 'fingers'));
        y -= d;
      }
    });
    root.add(tag(boneBetween(B(), s([0.287, 0.865, 0.02]), s([0.294, 0.775, 0.038]), 0.0065, 0.005, 1.25), 'hand', 'fingers'));
  };
  arm(1); arm(-1);
  const leg = (sx: number) => {
    const s = (p: V3): V3 => [sx * p[0], p[1], p[2]];
    root.add(tag(ell(B(), s([0.082, 0.9, 0]), [0.026, 0.026, 0.026]), 'pelvis-hip'));
    root.add(tag(boneBetween(B(), s([0.084, 0.9, 0]), s([0.116, 0.865, -0.004]), 0.014, 0.017), 'thigh', 'pelvis-hip'));
    root.add(tag(boneBetween(B(), s([0.116, 0.865, -0.004]), s([0.088, 0.515, 0.006]), 0.0185, 0.0165), 'thigh'));
    root.add(tag(ell(B(), s([0.088, 0.5, 0.006]), [0.036, 0.03, 0.034]), 'knee'));
    root.add(tag(ell(B(), s([0.088, 0.512, 0.044]), [0.02, 0.022, 0.009]), 'knee'));
    root.add(tag(boneBetween(B(), s([0.088, 0.49, 0.008]), s([0.085, 0.085, 0.0]), 0.018, 0.013), 'lower-leg', 'knee', 'ankle'));
    root.add(tag(boneBetween(B(), s([0.118, 0.47, -0.006]), s([0.112, 0.08, -0.012]), 0.007, 0.007), 'lower-leg'));
    root.add(tag(ell(B(), s([0.085, 0.06, 0.0]), [0.026, 0.02, 0.028]), 'ankle'));
    root.add(tag(ell(B(), s([0.088, 0.03, -0.04]), [0.022, 0.022, 0.036]), 'foot'));
    for (let i = 0; i < 5; i++) {
      const x = 0.072 + i * 0.0165, zEnd = i === 0 ? 0.13 : 0.14 - i * 0.005;
      root.add(tag(boneBetween(B(), s([x, 0.026, 0.0]), s([x, 0.02, zEnd - 0.03]), 0.0058, 0.005, 1.2), 'foot', 'toes'));
      root.add(tag(boneBetween(B(), s([x, 0.02, zEnd - 0.03]), s([x, 0.017, zEnd + 0.012]), 0.0048, 0.0042, 1.2), 'foot', 'toes'));
    }
  };
  leg(1); leg(-1);
}

// ---------------------------------------------------------------- organs

function brainGroup(mk: MatFactory): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 72, 52);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const a = Math.atan2(v.z, v.x), b = Math.asin(v.y);
    const f = Math.sin(a * 9 + Math.sin(b * 7) * 2) * Math.sin(b * 11 + a * 3) * 0.5 + 0.5;
    const fissure = v.y > 0 ? 0.05 * Math.exp(-Math.pow(v.x / 0.07, 2)) : 0;
    const r = 1 + 0.04 * f - fissure;
    p.setXYZ(i, v.x * r, v.y * r, v.z * r);
  }
  geo.computeVertexNormals();
  const cerebrum = new THREE.Mesh(geo, mk('organ', 0xe5b3b0));
  cerebrum.scale.set(0.072, 0.063, 0.086); cerebrum.userData.tags = ['brain'];
  g.add(cerebrum);
  const cb = new THREE.Mesh(geo, mk('organ', 0xd49a98));
  cb.scale.set(0.05, 0.027, 0.034); cb.position.set(0, -0.043, -0.056); cb.userData.tags = ['brain'];
  g.add(cb);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.06, 12), mk('organ', 0xd9a7a2));
  stem.position.set(0, -0.06, -0.02); stem.rotation.x = -0.25; stem.userData.tags = ['brain'];
  g.add(stem);
  return g;
}

function buildOrgans(sex: Sex, mk: MatFactory, root: THREE.Group, anim: BodyModel['anim']) {
  const female = sex === 'female';
  const O = (c: number) => mk('organ', c);
  const tags = (o: THREE.Object3D, ...t: string[]) => { o.traverse((c) => { c.userData.tags = t; }); return o; };

  // brain
  const brain = brainGroup(mk);
  brain.position.set(0, 1.71, 0.002);
  root.add(brain);

  // airway
  root.add(tags(tube(O(0xd8e3ec), [[0, 1.58, 0.022], [0, 1.5, 0.02], [0, 1.42, 0.012], [0, 1.37, 0.008]], 0.0105, 24, 12), 'larynx'));
  for (let i = 0; i < 12; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0108, 0.0019, 6, 14), O(0xc9d8e4));
    ring.position.set(0, 1.5 - i * 0.0105, 0.0186 - i * 0.0008); ring.rotation.x = Math.PI / 2;
    root.add(tags(ring, 'larynx'));
  }
  for (const sx of [1, -1]) {
    root.add(tags(tube(O(0xd8e3ec), [[0, 1.37, 0.008], [sx * 0.03, 1.34, 0.004], [sx * 0.065, 1.3, 0.0]], 0.0075, 14, 8), 'larynx', 'lungs'));
    root.add(tags(ell(O(0xcc7f55), [sx * 0.015, 1.526, 0.026], [0.014, 0.019, 0.011], [0, 0, sx * -0.2]), 'thyroid'));
  }
  root.add(tags(ell(O(0xcc7f55), [0, 1.52, 0.03], [0.012, 0.005, 0.006]), 'thyroid'));

  // lungs (animated)
  for (const sx of [-1, 1]) {
    const lung = new THREE.Group();
    const left = sx === 1;
    lung.position.set(sx * (left ? 0.104 : 0.098), 1.3, -0.006);
    const main = ell(O(0xeaa5ad), [0, 0, 0], [left ? 0.056 : 0.06, 0.13, 0.075], [0, 0, sx * -0.06]);
    const low = ell(O(0xe397a1), [sx * 0.004, -0.06, -0.006], [left ? 0.058 : 0.064, 0.08, 0.08]);
    lung.add(main, low);
    root.add(tags(lung, 'lungs'));
    anim.lungs.push(lung);
  }

  // diaphragm
  const dia = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), O(0xb8545a));
  dia.scale.set(0.17, 0.062, 0.11); dia.position.set(0, 1.205, 0);
  (dia.material as THREE.MeshPhysicalMaterial).side = THREE.DoubleSide;
  dia.userData.tags = ['diaphragm'];
  root.add(dia);
  anim.diaphragm = dia; anim.diaphragmY = dia.position.y;

  // heart (animated)
  const heart = new THREE.Group();
  heart.position.set(0.03, 1.285, 0.05);
  heart.rotation.z = 0.55;
  const hm = (c: number) => mk('organ', c);
  heart.add(ell(hm(0xc0434d), [0.004, -0.012, 0], [0.036, 0.054, 0.034]));
  heart.add(ell(hm(0xb03a50), [-0.03, -0.006, 0.012], [0.032, 0.046, 0.03]));
  heart.add(ell(hm(0xa8404c), [-0.04, 0.026, -0.004], [0.02, 0.025, 0.02]));
  heart.add(ell(hm(0xa8404c), [0.026, 0.034, -0.02], [0.02, 0.018, 0.02]));
  const art = mk('vessel', 0xb3222c), vein = mk('vessel', 0x3b5bb8);
  anim.arteries.push(art);
  heart.add(tube(art, [[0, 0.03, 0], [-0.005, 0.066, 0], [0.015, 0.087, -0.01], [0.04, 0.062, -0.02], [0.046, 0.02, -0.03]], 0.0125, 24, 10));
  heart.add(tube(vein, [[-0.02, 0.03, 0.025], [-0.008, 0.066, 0.02]], 0.011, 10, 8));
  heart.add(tube(vein, [[-0.046, 0.04, -0.005], [-0.05, 0.1, -0.005]], 0.008, 10, 8));
  heart.add(tube(art, [[0.0, 0.02, 0.034], [0.02, -0.01, 0.036], [0.02, -0.04, 0.03]], 0.0028, 14, 6));
  heart.add(tube(art, [[-0.02, 0.01, 0.034], [-0.03, -0.015, 0.038], [-0.02, -0.04, 0.034]], 0.0028, 14, 6));
  root.add(tags(heart, 'heart'));
  anim.heart = heart;

  // liver, gallbladder, stomach, spleen, pancreas
  root.add(tags(ell(O(0x7b3326), [-0.068, 1.155, 0.03], [0.1, 0.05, 0.07], [0, 0, 0.18]), 'liver'));
  root.add(tags(ell(O(0x7b3326), [0.01, 1.175, 0.045], [0.04, 0.032, 0.045], [0, 0, 0.1]), 'liver'));
  root.add(tags(ell(O(0x5a8a3a), [-0.045, 1.115, 0.06], [0.012, 0.022, 0.012], [0, 0, 0.3]), 'gallbladder'));
  root.add(tags(ell(O(0xd98d86), [0.07, 1.13, 0.045], [0.056, 0.078, 0.045], [0, 0, -0.6]), 'stomach'));
  root.add(tags(ell(O(0x7d4a72), [0.125, 1.155, -0.03], [0.024, 0.046, 0.02], [0, 0, -0.2]), 'spleen'));
  root.add(tags(tube(O(0xe6c47e), [[-0.03, 1.07, 0.01], [0.0, 1.085, 0.005], [0.06, 1.105, -0.015], [0.11, 1.13, -0.03]], 0.012, 20, 8), 'pancreas'));

  // kidneys + adrenals + ureters
  for (const sx of [1, -1]) {
    root.add(tags(ell(O(0x8a3c3c), [sx * 0.07, 1.075, -0.06], [0.026, 0.046, 0.022], [0, 0, sx * 0.12]), 'kidneys'));
    root.add(tags(ell(O(0xe0b25a), [sx * 0.062, 1.13, -0.06], [0.017, 0.01, 0.014], [0, 0, sx * -0.3]), 'adrenals'));
    root.add(tags(tube(O(0xe8d7a0), [[sx * 0.058, 1.05, -0.05], [sx * 0.05, 0.99, -0.045], [sx * 0.04, 0.93, -0.03], [sx * 0.02, 0.89, 0.0]], 0.0034, 20, 6), 'kidneys'));
  }

  // small intestine
  const pts: V3[] = [];
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const row = Math.min(4, Math.floor(t * 5)), u = (t * 5) - row;
    const dir = row % 2 === 0 ? u : 1 - u;
    pts.push([-0.078 + dir * 0.156, 1.06 - t * 0.16 + 0.007 * Math.sin(t * 70), 0.032 + 0.026 * Math.sin(t * 41)]);
  }
  root.add(tags(tube(O(0xe6a38f), pts, 0.0108, 320, 8), 'small-intestine'));

  // large intestine
  const colon: V3[] = [
    [-0.1, 0.9, 0.03], [-0.115, 0.95, 0.032], [-0.118, 1.02, 0.03], [-0.116, 1.08, 0.04], [-0.07, 1.11, 0.056],
    [0, 1.1, 0.058], [0.07, 1.11, 0.056], [0.116, 1.08, 0.04], [0.12, 1.02, 0.03], [0.116, 0.95, 0.026],
    [0.095, 0.9, 0.02], [0.06, 0.885, 0.014], [0.03, 0.9, 0.0], [0.01, 0.88, -0.03], [0, 0.82, -0.045],
  ];
  root.add(tags(tube(O(0xc98068), colon, 0.0165, 160, 10), 'large-intestine', 'rectum-anus'));
  root.add(tags(ell(O(0xb87058), [-0.1, 0.885, 0.03], [0.022, 0.026, 0.022]), 'large-intestine'));

  // bladder
  root.add(tags(ell(O(0xe9d28f), [0, 0.875, 0.04], [0.038, 0.034, 0.032]), 'bladder'));

  // internal reproductive organs (internal anatomy only)
  if (female) {
    root.add(tags(ell(O(0xc96a7d), [0, 0.935, 0.008], [0.03, 0.045, 0.022], [0.15, 0, 0]), 'uterus'));
    root.add(tags(ell(O(0xb85a6d), [0, 0.885, 0.0], [0.011, 0.02, 0.011]), 'cervix'));
    root.add(tags(tube(O(0xd98a9b), [[0, 0.87, 0.0], [0, 0.84, -0.01], [0, 0.8, -0.02]], 0.011, 10, 8), 'vagina'));
    for (const sx of [1, -1]) {
      root.add(tags(tube(O(0xd98a9b), [[sx * 0.02, 0.96, 0.008], [sx * 0.05, 0.975, 0.01], [sx * 0.08, 0.955, 0.0]], 0.0035, 20, 6), 'ovaries-tubes'));
      root.add(tags(ell(O(0xe8d8e2), [sx * 0.088, 0.935, -0.004], [0.017, 0.011, 0.01]), 'ovaries-tubes'));
    }
  } else {
    root.add(tags(ell(O(0xc9a08a), [0, 0.845, 0.012], [0.022, 0.018, 0.018]), 'prostate'));
    root.add(tags(ell(O(0xc9a08a), [0, 0.862, -0.012], [0.03, 0.018, 0.013]), 'vas-seminal'));
  }

  // blood vessels
  const veinM = mk('vessel', 0x3b5bb8);
  const artM = anim.arteries[0];
  const aorta: V3[] = [[0.02, 1.34, 0.02], [0.04, 1.375, -0.01], [0.046, 1.33, -0.04], [0.022, 1.2, -0.05], [0.012, 1.05, -0.05], [0.01, 0.95, -0.045]];
  root.add(tags(tube(artM, aorta, 0.0085, 40, 8), 'blood-vessels'));
  root.add(tags(tube(veinM, [[-0.028, 1.34, 0.0], [-0.024, 1.2, -0.04], [-0.018, 1.05, -0.05], [-0.014, 0.95, -0.05]], 0.0095, 30, 8), 'blood-vessels'));
  const legArt: V3[] = [[0.01, 0.95, -0.045], [0.05, 0.88, -0.03], [0.08, 0.76, 0.015], [0.09, 0.6, 0.012], [0.09, 0.5, -0.002], [0.088, 0.3, -0.012], [0.086, 0.07, 0.01]];
  const armArt: V3[] = [[0.04, 1.375, 0.0], [0.2, 1.4, 0.016], [0.25, 1.13, 0.022], [0.285, 0.88, 0.02], [0.29, 0.8, 0.02]];
  const neckArt: V3[] = [[0.025, 1.37, 0.02], [0.025, 1.55, 0.02], [0.03, 1.65, 0.03], [0.025, 1.72, 0.03]];
  const off = (p: V3[], dx: number, dz: number): V3[] => p.map(([x, y, z]) => [x + dx, y, z + dz]);
  for (const sx of [1, -1]) {
    const m = (p: V3[]) => (sx === 1 ? p : mirrorPts(p));
    root.add(tags(tube(artM, m(legArt), 0.0062, 40, 6), 'blood-vessels'));
    root.add(tags(tube(veinM, m(off(legArt, -0.012, -0.012)), 0.0058, 40, 6), 'blood-vessels'));
    root.add(tags(tube(artM, m(armArt), 0.0048, 40, 6), 'blood-vessels'));
    root.add(tags(tube(veinM, m(off(armArt, 0.008, -0.01)), 0.0042, 40, 6), 'blood-vessels'));
    root.add(tags(tube(artM, m(neckArt), 0.0055, 24, 6), 'blood-vessels'));
    root.add(tags(tube(veinM, m(off(neckArt, 0.014, -0.006)), 0.006, 24, 6), 'blood-vessels'));
  }

  // nerves
  const nerve = mk('nerve');
  const cord: V3[] = [[0, 1.66, -0.03], [0, 1.5, -0.04], [0, 1.3, -0.063], [0, 1.1, -0.045], [0, 1.02, -0.05]];
  root.add(tags(tube(nerve, cord, 0.0048, 40, 8), 'spinal-cord'));
  for (const sx of [1, -1]) {
    const m = (p: V3[]) => (sx === 1 ? p : mirrorPts(p));
    root.add(tags(tube(nerve, m([[0.01, 1.42, -0.05], [0.12, 1.44, -0.03], [0.25, 1.14, -0.012], [0.285, 0.88, -0.004]]), 0.0034, 40, 6), 'peripheral-nerves'));
    root.add(tags(tube(nerve, m([[0.01, 1.05, -0.055], [0.06, 0.94, -0.065], [0.092, 0.72, -0.058], [0.09, 0.52, -0.03], [0.088, 0.3, -0.02]]), 0.0042, 40, 6), 'peripheral-nerves'));
    root.add(tags(tube(nerve, m([[0.01, 1.55, -0.03], [0.04, 1.62, 0.02], [0.06, 1.68, 0.06]]), 0.0022, 16, 5), 'cranial-nerves'));
  }
}

// ---------------------------------------------------------------- assembly

export function buildBody(sex: Sex, mk: MatFactory): BodyModel {
  const root = new THREE.Group();
  const layers = {
    skin: new THREE.Group(), muscles: new THREE.Group(), organs: new THREE.Group(),
    bones: new THREE.Group(), ghost: new THREE.Group(),
  };
  const anim: BodyModel['anim'] = { heart: new THREE.Group(), lungs: [], diaphragm: new THREE.Group(), diaphragmY: 0, arteries: [] };

  // skin: one shared material
  const skinMat = mk('skin');
  layers.skin.add(bodyShell(sex, () => skinMat, 0, true));
  const head = buildHead(sex, mk);
  head.position.set(0, 1.699, 0.005);
  layers.skin.add(head);
  if (sex === 'female') {
    for (const sx of [1, -1]) layers.skin.add(ell(skinMat, [sx * 0.082, 1.265, 0.07], [0.066, 0.06, 0.05], [0.1, sx * -0.18, 0], ['breasts']));
  }
  // neck blend
  layers.skin.add(ell(skinMat, [0, 1.5, 0.004], [0.062, 0.04, 0.058]));

  buildMuscles(sex, mk, layers.muscles);
  buildBones(sex, mk, layers.bones);
  buildOrgans(sex, mk, layers.organs, anim);

  // ghost silhouette
  const ghostMat = mk('ghost');
  layers.ghost.add(bodyShell(sex, () => ghostMat, 0, false));
  layers.ghost.add(ell(ghostMat, [0, 1.699, 0.005], [0.092, 0.112, 0.1]));
  layers.ghost.add(ell(ghostMat, [0, 1.637, 0.019], [0.076, 0.066, 0.082]));
  if (sex === 'female') for (const sx of [1, -1]) layers.ghost.add(ell(ghostMat, [sx * 0.082, 1.265, 0.07], [0.066, 0.06, 0.05], [0.1, sx * -0.18, 0]));

  layers.skin.name = 'skin'; layers.muscles.name = 'muscles'; layers.organs.name = 'organs';
  layers.bones.name = 'bones'; layers.ghost.name = 'ghost';
  root.add(layers.ghost, layers.skin, layers.muscles, layers.bones, layers.organs);
  return { root, layers, anim };
}

/** Free geometry and materials owned by a model (shared geometry is kept). */
export function disposeModel(model: BodyModel) {
  model.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry && !SHARED_GEOS.has(m.geometry)) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    mats.forEach((x) => x.dispose());
  });
}
