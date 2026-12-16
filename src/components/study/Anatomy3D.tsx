import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildBody, disposeModel, type BodyModel, type MatFactory, type Sex } from './anatomy3d/models';

/**
 * Real-time 3D anatomy viewer (three.js).
 *
 * - Drag to orbit, scroll / pinch to zoom, tap a glowing dot to open a structure.
 * - Layers cross-fade: surface, muscles, organs, X-ray.
 * - Living animation: heartbeat (lub-dub), breathing chest and lungs, pulsing arteries.
 * - Optional photoreal swap: drop `public/anatomy/models/male.glb` and/or `female.glb`
 *   (any licensed human skin model); it replaces the procedural skin automatically.
 */

export type Layer3D = 'surface' | 'muscles' | 'organs' | 'xray';

export interface Anatomy3DPart {
  id: string;
  name: string;
  x: number; // 2D diagram coordinates (400 x 800), reused to place hotspots
  y: number;
  side: 'both' | 'front' | 'back';
}

export interface Anatomy3DProps {
  sex: Sex;
  layer: Layer3D;
  parts: Anatomy3DPart[];
  selectedId?: string;
  quiz?: boolean;
  skinColor: string;
  autoRotate: boolean;
  facing: 'front' | 'back';
  /** Bump to re-trigger the turn animation even when `facing` is unchanged. */
  facingNonce?: number;
  onPick: (id: string) => void;
}

const LAYER_TARGETS: Record<Layer3D, Record<'skin' | 'muscles' | 'organs' | 'bones' | 'ghost', number>> = {
  surface: { skin: 1, muscles: 0, organs: 0, bones: 0, ghost: 0 },
  muscles: { skin: 0, muscles: 1, organs: 0, bones: 0, ghost: 0.18 },
  organs: { skin: 0, muscles: 0, organs: 1, bones: 0.32, ghost: 0.55 },
  xray: { skin: 0, muscles: 0, organs: 0, bones: 1, ghost: 0.7 },
};
const LAYER_NAMES = ['skin', 'muscles', 'organs', 'bones', 'ghost'] as const;
const DEFAULT_TARGET = new THREE.Vector3(0, 0.93, 0);
const DEFAULT_RADIUS = 3.6;

interface Hotspot {
  id: string;
  name: string;
  side: 'both' | 'front' | 'back';
  pos: THREE.Vector3;
  dot: THREE.Mesh;
  halo: THREE.Sprite;
  pick: THREE.Mesh;
}

interface Api {
  rebuild(sex: Sex): void;
  setSkin(color: string): void;
  setLayer(layer: Layer3D): void;
  setParts(parts: Anatomy3DPart[], layer: Layer3D): void;
  select(id: string | undefined, fly: boolean): void;
  turnTo(facing: 'front' | 'back'): void;
  reset(): void;
  zoomToSelection(): void;
}

function partPosition(p: Anatomy3DPart, layer: Layer3D): THREE.Vector3 {
  const X = (p.x - 200) * 0.0023;
  const Y = 1.81 - (p.y - 14) * 0.002309;
  const internal = layer === 'organs' || layer === 'xray';
  const dir = p.side === 'front' ? 1 : p.side === 'back' ? -1 : 0;
  let depth = 0.105;
  if (Y > 1.6) depth = 0.095;
  else if (Math.abs(X) > 0.22) depth = 0.045;
  else if (Y < 0.8) depth = 0.065;
  return new THREE.Vector3(X, Y, internal ? dir * 0.035 : dir * depth);
}

function canvasTexture(size: number, paint: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) paint(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export default function Anatomy3D(props: Anatomy3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const apiRef = useRef<Api | null>(null);
  const [ready, setReady] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [glb, setGlb] = useState(false);
  const firstSelect = useRef(true);
  const applied = useRef<{ sex: Sex; layer: Layer3D; parts: Anatomy3DPart[]; skin: string } | null>(null);

  // ------------------------------------------------------------------ scene
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebgl(false);
      return;
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'a3d-canvas';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 40);
    camera.position.set(0, 1.0, DEFAULT_RADIUS);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new (RoomEnvironment as unknown as new () => THREE.Scene)();
    const envTex = pmrem.fromScene(envScene, 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.75;

    // lights: warm key with shadows, cool rim, soft fill
    const key = new THREE.DirectionalLight(0xfff0e0, 2.2);
    key.position.set(2.2, 3.4, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.5; key.shadow.camera.far = 10;
    key.shadow.camera.left = -1.4; key.shadow.camera.right = 1.4;
    key.shadow.camera.top = 2.2; key.shadow.camera.bottom = -0.4;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    const rim = new THREE.DirectionalLight(0x7aa2ff, 1.6);
    rim.position.set(-3, 2.2, -3);
    const fill = new THREE.DirectionalLight(0xffd9c4, 0.55);
    fill.position.set(-2.5, 1.2, 2.5);
    const hemi = new THREE.HemisphereLight(0xbfd0ff, 0x1a1030, 0.35);
    scene.add(key, rim, fill, hemi);

    // platform
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.72, 0.03, 96),
      new THREE.MeshStandardMaterial({ color: 0x151a33, roughness: 0.35, metalness: 0.55 }),
    );
    platform.position.y = -0.015; platform.receiveShadow = true;
    scene.add(platform);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.655, 0.68, 128),
      new THREE.MeshBasicMaterial({ color: 0x7c83ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002;
    scene.add(ring);

    // controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 0.45; controls.maxDistance = 6;
    controls.maxPolarAngle = Math.PI * 0.56; controls.minPolarAngle = Math.PI * 0.12;
    controls.autoRotateSpeed = 1.6;
    controls.update();

    // textures
    const aniso = renderer.capabilities.getMaxAnisotropy();
    const skinBump = canvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 5200; i++) {
        const v = Math.random() > 0.5 ? 255 : 0;
        ctx.fillStyle = `rgba(${v},${v},${v},${0.04 + Math.random() * 0.1})`;
        ctx.beginPath(); ctx.arc(Math.random() * s, Math.random() * s, 0.5 + Math.random() * 1.3, 0, Math.PI * 2); ctx.fill();
      }
    });
    skinBump.repeat.set(14, 14); skinBump.anisotropy = aniso;
    const fibre = canvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#9a9a9a'; ctx.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 2) {
        const v = 90 + Math.random() * 150;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, 0, 1 + Math.random() * 1.5, s);
      }
    });
    fibre.repeat.set(5, 2); fibre.anisotropy = aniso;

    // breathing: expand the chest region in the vertex shader (shared by skin + muscle shell)
    const breath = { value: 0 };
    const addBreath = (m: THREE.MeshPhysicalMaterial) => {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uBreath = breath;
        sh.vertexShader = 'uniform float uBreath;\n' + sh.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float bw = smoothstep(1.02, 1.2, transformed.y) * (1.0 - smoothstep(1.34, 1.46, transformed.y)) * (1.0 - smoothstep(0.17, 0.23, abs(transformed.x)));
           transformed.x *= 1.0 + uBreath * 0.032 * bw;
           transformed.z *= 1.0 + uBreath * 0.06 * bw;`,
        );
      };
      m.customProgramCacheKey = () => 'a3d-breath';
    };

    let skinColor = propsRef.current.skinColor;
    let skinMat: THREE.MeshPhysicalMaterial | null = null;
    const mk: MatFactory = (kind, color) => {
      switch (kind) {
        case 'skin': {
          const m = new THREE.MeshPhysicalMaterial({
            color: skinColor, roughness: 0.5, metalness: 0, bumpMap: skinBump, bumpScale: 0.5,
            sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xffb7a0),
            clearcoat: 0.1, clearcoatRoughness: 0.55, emissive: new THREE.Color(0x3a0f08), emissiveIntensity: 0.22,
          });
          addBreath(m); skinMat = m; return m;
        }
        case 'muscle': {
          const m = new THREE.MeshPhysicalMaterial({
            color: 0xb23a42, roughness: 0.42, map: fibre, bumpMap: fibre, bumpScale: 0.9,
            clearcoat: 0.45, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color(0xff8d8d),
          });
          addBreath(m); return m;
        }
        case 'bone': return new THREE.MeshPhysicalMaterial({ color: color ?? 0xe9e1cf, roughness: 0.6, bumpMap: skinBump, bumpScale: 0.25, clearcoat: 0.08 });
        case 'cartilage': return new THREE.MeshPhysicalMaterial({ color: 0xd9ddd2, roughness: 0.45, clearcoat: 0.3 });
        case 'organ': return new THREE.MeshPhysicalMaterial({
          color: color ?? 0xd98d86, roughness: 0.36, bumpMap: skinBump, bumpScale: 0.35,
          clearcoat: 0.65, clearcoatRoughness: 0.22, sheen: 0.4, sheenColor: new THREE.Color(0xffc0c0),
        });
        case 'vessel': return new THREE.MeshPhysicalMaterial({ color: color ?? 0xb3222c, roughness: 0.32, clearcoat: 0.6, emissive: new THREE.Color(color ?? 0xb3222c), emissiveIntensity: 0.05 });
        case 'nerve': return new THREE.MeshPhysicalMaterial({ color: 0xf0e2a8, roughness: 0.4, clearcoat: 0.4 });
        case 'hair': return new THREE.MeshPhysicalMaterial({ color: color ?? 0x2a1b12, roughness: 0.38, sheen: 1, sheenColor: new THREE.Color(0x8a6a50) });
        case 'eyeWhite': return new THREE.MeshPhysicalMaterial({ color: 0xf4f1ee, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
        case 'iris': return new THREE.MeshPhysicalMaterial({ color: color ?? 0x4a3220, roughness: 0.2, clearcoat: 1 });
        case 'teeth': return new THREE.MeshPhysicalMaterial({ color: color ?? 0xf8f4ea, roughness: 0.3, clearcoat: 0.6 });
        case 'lip': return new THREE.MeshPhysicalMaterial({ color: 0xb8585c, roughness: 0.4, clearcoat: 0.3, sheen: 0.5 });
        case 'ghost':
          return new THREE.ShaderMaterial({
            uniforms: { uOpacity: { value: 0 }, uColor: { value: new THREE.Color(0x6fb8ff) } },
            vertexShader: `varying vec3 vN; varying vec3 vV;
              void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
            fragmentShader: `uniform float uOpacity; uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
              void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
              gl_FragColor = vec4(uColor * (0.22 + f * 1.5), (0.05 + f * 0.8) * uOpacity); }`,
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
          });
      }
    };

    // state
    let model: BodyModel | null = null;
    let sex: Sex = propsRef.current.sex;
    let layer: Layer3D = propsRef.current.layer;
    let layerMats: Record<string, THREE.Material[]> = {};
    let emissiveMeshes: Array<{ layer: string; mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }> = [];
    const fade: Record<string, number> = { skin: 1, muscles: 0, organs: 0, bones: 0, ghost: 0 };
    let target: Record<string, number> = { ...LAYER_TARGETS[layer] };
    let hotspots: Hotspot[] = [];
    const hotGroup = new THREE.Group();
    scene.add(hotGroup);
    let selectedId: string | undefined;
    let hoverId: string | undefined;
    let loadToken = 0;

    const haloTex = canvasTexture(64, (ctx, s) => {
      const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    });
    haloTex.wrapS = haloTex.wrapT = THREE.ClampToEdgeWrapping;
    const dotGeo = new THREE.SphereGeometry(0.0125, 18, 14);
    const pickGeo = new THREE.SphereGeometry(0.034, 8, 6);
    const pickMat = new THREE.MeshBasicMaterial({ visible: false });

    const collect = () => {
      if (!model) return;
      layerMats = {};
      emissiveMeshes = [];
      for (const name of LAYER_NAMES) {
        const set = new Set<THREE.Material>();
        model.layers[name].traverse((o) => {
          const m = (o as THREE.Mesh).material;
          if (!m) return;
          const tags = o.userData.tags as string[] | undefined;
          if (tags && !Array.isArray(m) && (m as THREE.MeshStandardMaterial).emissive && m !== skinMat) {
            emissiveMeshes.push({ layer: name, mesh: o as THREE.Mesh, mat: m as THREE.MeshStandardMaterial });
          }
          (Array.isArray(m) ? m : [m]).forEach((x) => {
            set.add(x);
            if (x.userData.baseOpacity === undefined) {
              x.userData.baseOpacity = x.opacity;
              const e = (x as THREE.MeshStandardMaterial).emissive;
              if (e) { x.userData.baseEmissive = e.getHex(); x.userData.baseEmissiveI = (x as THREE.MeshStandardMaterial).emissiveIntensity; }
            }
          });
        });
        layerMats[name] = [...set];
      }
    };

    const applyShadows = () => {
      model?.layers.skin.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      model?.layers.bones.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = false; });
    };

    const tryLoadGLB = (token: number, s: Sex) => {
      const url = `${import.meta.env.BASE_URL}anatomy/models/${s}.glb`;
      new GLTFLoader().load(
        url,
        (gltf) => {
          if (token !== loadToken || !model) return;
          const obj = gltf.scene;
          const box = new THREE.Box3().setFromObject(obj);
          const size = box.getSize(new THREE.Vector3());
          const k = size.y > 0 ? 1.81 / size.y : 1;
          obj.scale.setScalar(k);
          const b2 = new THREE.Box3().setFromObject(obj);
          const c = b2.getCenter(new THREE.Vector3());
          obj.position.set(-c.x, -b2.min.y, -c.z);
          obj.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          const skin = model.layers.skin;
          skin.children.slice().forEach((ch) => { skin.remove(ch); });
          skin.add(obj);
          collect();
          setGlb(true);
        },
        undefined,
        () => { /* no photoreal model supplied: keep the procedural body */ },
      );
    };

    const rebuild = (s: Sex) => {
      sex = s;
      if (model) { scene.remove(model.root); disposeModel(model); model = null; }
      model = buildBody(s, mk);
      applyShadows();
      scene.add(model.root);
      collect();
      selectedId = undefined; // re-applied by select()
      setGlb(false);
      loadToken += 1;
      tryLoadGLB(loadToken, s);
    };

    const clearHot = () => {
      hotGroup.children.slice().forEach((c) => hotGroup.remove(c));
      hotspots.forEach((h) => { (h.dot.material as THREE.Material).dispose(); h.halo.material.dispose(); });
      hotspots = [];
    };
    const setParts = (parts: Anatomy3DPart[], l: Layer3D) => {
      clearHot();
      for (const p of parts) {
        const pos = partPosition(p, l);
        const dot = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: 0x7c83ff, depthTest: false, transparent: true }));
        dot.position.copy(pos); dot.renderOrder = 20;
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0x7c83ff, depthTest: false, transparent: true, opacity: 0.55 }));
        halo.position.copy(pos); halo.scale.setScalar(0.06); halo.renderOrder = 19;
        const pick = new THREE.Mesh(pickGeo, pickMat);
        pick.position.copy(pos); pick.userData.id = p.id;
        hotGroup.add(dot, halo, pick);
        hotspots.push({ id: p.id, name: p.name, side: p.side, pos, dot, halo, pick });
      }
    };

    // camera flights
    interface Fly { t: number; dur: number; fromT: THREE.Vector3; toT: THREE.Vector3; fromS: THREE.Spherical; toS: THREE.Spherical }
    let fly: Fly | null = null;
    const tmpV = new THREE.Vector3();
    const flyTo = (toTarget: THREE.Vector3, radius: number, theta?: number, phi?: number, dur = 1.15) => {
      const off = tmpV.copy(camera.position).sub(controls.target);
      const fromS = new THREE.Spherical().setFromVector3(off);
      const toS = new THREE.Spherical(radius, phi ?? fromS.phi, theta ?? fromS.theta);
      while (toS.theta - fromS.theta > Math.PI) toS.theta -= Math.PI * 2;
      while (toS.theta - fromS.theta < -Math.PI) toS.theta += Math.PI * 2;
      fly = { t: 0, dur: reduced ? 0.01 : dur, fromT: controls.target.clone(), toT: toTarget.clone(), fromS, toS };
    };
    controls.addEventListener('start', () => { fly = null; });

    const focusPart = (h: Hotspot) => {
      const y = h.pos.y;
      const head = y > 1.55;
      const extremity = y < 0.24 || (y < 0.98 && Math.abs(h.pos.x) > 0.24);
      const radius = head ? 0.85 : extremity ? 0.85 : 1.2;
      const t = new THREE.Vector3(
        head ? 0 : h.pos.x * 0.6,
        head ? 1.68 : Math.max(0.3, Math.min(1.7, y)),
        0,
      );
      const cur = controls.getAzimuthalAngle();
      let theta: number | undefined;
      const facingBack = Math.abs(Math.atan2(Math.sin(cur), Math.cos(cur))) > Math.PI / 2;
      if (h.side === 'front' && facingBack) theta = 0;
      if (h.side === 'back' && !facingBack) theta = Math.PI;
      flyTo(t, radius, theta, Math.PI / 2.05);
    };

    const api: Api = {
      rebuild,
      setSkin(color) { skinColor = color; skinMat?.color.set(color); },
      setLayer(l) { layer = l; target = { ...LAYER_TARGETS[l] }; },
      setParts,
      select(id, doFly) {
        selectedId = id;
        if (!id || !doFly) return;
        const h = hotspots.find((x) => x.id === id);
        if (h) focusPart(h);
      },
      turnTo(f) { flyTo(DEFAULT_TARGET, Math.max(DEFAULT_RADIUS, camera.position.distanceTo(controls.target)), f === 'front' ? 0 : Math.PI, Math.PI / 2.1, 1.0); },
      reset() { flyTo(DEFAULT_TARGET, DEFAULT_RADIUS, undefined, Math.PI / 2.1, 1.1); },
      zoomToSelection() {
        const h = hotspots.find((x) => x.id === selectedId);
        if (h) focusPart(h);
      },
    };
    apiRef.current = api;
    void layer; void sex;
    rebuild(sex);
    setParts(propsRef.current.parts, layer);
    api.select(propsRef.current.selectedId, false);
    applied.current = { sex, layer, parts: propsRef.current.parts, skin: skinColor };

    // sizing
    const resize = () => {
      const w = Math.max(1, mount.clientWidth), h = Math.max(1, mount.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 0.75 ? 38 : 32;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    // picking
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pickAt = (cx: number, cy: number): string | undefined => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(hotspots.filter((h) => h.dot.visible).map((h) => h.pick), false);
      return hits[0]?.object.userData.id as string | undefined;
    };
    let down: { x: number; y: number; t: number } | null = null;
    const el = renderer.domElement;
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const quick = performance.now() - down.t < 600;
      down = null;
      if (moved < 6 && quick) {
        const id = pickAt(e.clientX, e.clientY);
        if (id) propsRef.current.onPick(id);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.buttons !== 0) return;
      hoverId = pickAt(e.clientX, e.clientY);
      el.style.cursor = hoverId ? 'pointer' : 'grab';
    };
    const onLeave = () => { hoverId = undefined; };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);

    // pause offscreen
    let onScreen = true;
    const io = new IntersectionObserver((entries) => { onScreen = entries[0]?.isIntersecting ?? true; });
    io.observe(mount);

    // animation
    const clock = new THREE.Clock();
    let raf = 0;
    const proj = new THREE.Vector3();
    const pulse = (t: number, c: number, w: number) => Math.exp(-Math.pow((t - c) / w, 2));
    const amp = reduced ? 0.35 : 1;
    let first = true;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!onScreen || document.hidden) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const time = clock.elapsedTime;
      const p = propsRef.current;
      controls.autoRotate = p.autoRotate && !reduced && !fly;

      // layer cross-fade
      for (const name of LAYER_NAMES) {
        fade[name] += (target[name] - fade[name]) * Math.min(1, dt * 6);
        const f = fade[name];
        const g = model?.layers[name];
        if (!g) continue;
        g.visible = f > 0.004;
        if (!g.visible) continue;
        for (const m of layerMats[name] ?? []) {
          const sm = m as THREE.ShaderMaterial;
          if (sm.uniforms?.uOpacity) { sm.uniforms.uOpacity.value = f; continue; }
          const base = (m.userData.baseOpacity as number | undefined) ?? 1;
          m.opacity = base * f;
          const tr = f < 0.995 || base < 1;
          if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
          m.depthWrite = f > 0.92 && base >= 1;
        }
      }

      // living animation
      if (model) {
        const b = (Math.sin(time * 1.25 - Math.PI / 2) + 1) / 2;
        breath.value = b * amp;
        for (const lung of model.anim.lungs) lung.scale.set(1 + 0.05 * b * amp, 1 + 0.07 * b * amp, 1 + 0.06 * b * amp);
        model.anim.diaphragm.position.y = model.anim.diaphragmY - 0.014 * b * amp;
        const ph = (time * 1.15) % 1;
        const beat = pulse(ph, 0.06, 0.035) + 0.7 * pulse(ph, 0.3, 0.045);
        const s = 1 + 0.085 * beat * amp;
        model.anim.heart.scale.set(s, s, s);
        for (const a of model.anim.arteries) (a as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.05 + 0.5 * beat * amp;
      }

      // selection highlight (tagged meshes have their own materials)
      if (model) {
        const sel = p.quiz ? undefined : selectedId;
        const glow = 0.35 + 0.25 * Math.sin(time * 4.2);
        for (const { layer: ln, mesh, mat } of emissiveMeshes) {
          if (!model.layers[ln as 'skin'].visible) continue;
          const tags = mesh.userData.tags as string[];
          const on = !!sel && tags.includes(sel);
          if (on) { mat.emissive.setHex(0xff8a1f); mat.emissiveIntensity = glow; }
          else if (mat.userData.hl) { mat.emissive.setHex(mat.userData.baseEmissive ?? 0); mat.emissiveIntensity = mat.userData.baseEmissiveI ?? 1; }
          mat.userData.hl = on;
        }
      }

      // camera flight
      if (fly) {
        fly.t = Math.min(1, fly.t + dt / fly.dur);
        const e = 1 - Math.pow(1 - fly.t, 3);
        controls.target.lerpVectors(fly.fromT, fly.toT, e);
        const sph = new THREE.Spherical(
          THREE.MathUtils.lerp(fly.fromS.radius, fly.toS.radius, e),
          THREE.MathUtils.lerp(fly.fromS.phi, fly.toS.phi, e),
          THREE.MathUtils.lerp(fly.fromS.theta, fly.toS.theta, e),
        );
        camera.position.copy(controls.target).add(tmpV.setFromSpherical(sph));
        if (fly.t >= 1) fly = null;
      }
      controls.update();

      // hotspots: visibility, colour, pulse
      const internal = layer === 'organs' || layer === 'xray';
      const sel = p.quiz ? undefined : selectedId;
      const nz = (camera.position.z - controls.target.z) / Math.max(0.01, camera.position.distanceTo(controls.target));
      for (const h of hotspots) {
        let vis = true;
        if (!internal && h.side === 'front') vis = nz > -0.2;
        if (!internal && h.side === 'back') vis = nz < 0.2;
        h.dot.visible = vis; h.halo.visible = vis;
        const isSel = h.id === sel, isHover = h.id === hoverId;
        const col = isSel ? 0xf59e0b : isHover ? 0xffd166 : 0x7c83ff;
        (h.dot.material as THREE.MeshBasicMaterial).color.setHex(col);
        (h.halo.material as THREE.SpriteMaterial).color.setHex(col);
        const base = isSel ? 0.1 + 0.03 * Math.sin(time * 5) : isHover ? 0.08 : 0.055;
        h.halo.scale.setScalar(base);
        const d = isSel ? 1.5 : isHover ? 1.3 : 1;
        h.dot.scale.setScalar(d);
      }

      // floating label
      const lab = labelRef.current;
      if (lab) {
        const id = hoverId ?? sel;
        const h = id && !p.quiz ? hotspots.find((x) => x.id === id) : undefined;
        if (h && h.dot.visible) {
          proj.copy(h.pos).project(camera);
          if (proj.z < 1) {
            const w = mount.clientWidth, hh = mount.clientHeight;
            lab.style.opacity = '1';
            lab.style.transform = `translate(${(proj.x * 0.5 + 0.5) * w}px, ${(-proj.y * 0.5 + 0.5) * hh}px) translate(-50%, -140%)`;
            if (lab.textContent !== h.name) lab.textContent = h.name;
          } else lab.style.opacity = '0';
        } else lab.style.opacity = '0';
      }

      renderer.render(scene, camera);
      if (first) { first = false; setReady(true); }
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      apiRef.current = null;
      ro.disconnect(); io.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      controls.dispose();
      clearHot();
      if (model) disposeModel(model);
      [skinBump, fibre, haloTex, envTex].forEach((t) => t.dispose());
      dotGeo.dispose(); pickGeo.dispose(); pickMat.dispose();
      platform.geometry.dispose(); (platform.material as THREE.Material).dispose();
      ring.geometry.dispose(); (ring.material as THREE.Material).dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, []);

  // ------------------------------------------------------------------ prop sync
  const { sex, layer, parts, selectedId, skinColor, facing, facingNonce } = props;
  useEffect(() => {
    const a = applied.current, api = apiRef.current;
    if (!a || !api || a.sex === sex) return;
    a.sex = sex;
    api.rebuild(sex);
    api.setParts(propsRef.current.parts, propsRef.current.layer);
    api.select(propsRef.current.selectedId, false);
  }, [sex]);
  useEffect(() => {
    const a = applied.current;
    if (!a || a.skin === skinColor) return;
    a.skin = skinColor;
    apiRef.current?.setSkin(skinColor);
  }, [skinColor]);
  useEffect(() => {
    const a = applied.current, api = apiRef.current;
    if (!a || !api) return;
    if (a.layer !== layer) { a.layer = layer; api.setLayer(layer); }
    a.parts = parts; api.setParts(parts, layer); api.select(propsRef.current.selectedId, false);
  }, [parts, layer]);
  useEffect(() => {
    if (firstSelect.current) { firstSelect.current = false; apiRef.current?.select(selectedId, false); return; }
    apiRef.current?.select(selectedId, !propsRef.current.quiz);
  }, [selectedId]);
  const firstFacing = useRef(true);
  useEffect(() => {
    if (firstFacing.current) { firstFacing.current = false; return; }
    apiRef.current?.turnTo(facing);
  }, [facing, facingNonce]);

  return (
    <div className={`a3d ${layer === 'xray' ? 'a3d--xray' : ''} ${layer === 'organs' ? 'a3d--organs' : ''}`}>
      <div ref={mountRef} className="a3d-mount" />
      <div ref={labelRef} className="a3d-label" aria-hidden="true" />
      {!ready && webgl && <div className="a3d-loading"><span className="a3d-spinner" />Building 3D body…</div>}
      {!webgl && <div className="a3d-loading">3D needs WebGL, which this browser has disabled. Use the 2D view instead.</div>}
      <div className="a3d-hint">Drag to rotate · scroll or pinch to zoom · tap a dot</div>
      <div className="a3d-tools">
        <button type="button" onClick={() => apiRef.current?.reset()}>Reset view</button>
        <button type="button" onClick={() => apiRef.current?.zoomToSelection()}>Zoom to selection</button>
      </div>
      {glb && <div className="a3d-badge">Photoreal model loaded</div>}
    </div>
  );
}
