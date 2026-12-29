import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw, Shield, Sparkles } from 'lucide-react';
import type { HeroLoadout } from '../lib/heroAvatar';
import {
  buildHeroCharacter,
  updateHeroAnimation,
  type HeroCharacterRig,
} from '../lib/three/heroCharacterBuilder';

export type HeroCameraPreset = 'front' | 'quarter' | 'back' | 'weapon';

export interface AthleteHero3DLabels {
  camFront: string;
  camQuarter: string;
  camBack: string;
  camWeapon: string;
  autoSpin: string;
  pauseSpin: string;
  showControls: string;
  hideControls: string;
  dragHint: string;
  webglFallback: string;
}

interface AthleteHero3DProps {
  loadout: HeroLoadout;
  labels: AthleteHero3DLabels;
  compact?: boolean;
  className?: string;
}

const CAMERA_PRESETS: Record<
  HeroCameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  front: { pos: [0, 1.24, 4.35], target: [0, 0.96, 0] },
  quarter: { pos: [1.95, 1.38, 3.85], target: [0, 0.96, 0] },
  back: { pos: [-0.35, 1.34, -4.15], target: [0, 0.96, 0] },
  weapon: { pos: [-1.75, 1.44, 2.65], target: [-0.26, 1.12, 0.12] },
};

function aspectDistanceScale(aspect: number): number {
  if (aspect >= 1.05) return 1;
  return Math.min(1.42, 1.05 / Math.max(0.55, aspect));
}

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = String(
      debugExt ? gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    );
    return /swiftshader|llvmpipe|software|warp|subzero/i.test(raw);
  } catch {
    return false;
  }
}

export const AthleteHero3D: React.FC<AthleteHero3DProps> = ({
  loadout,
  labels,
  compact = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const targetGoalRef = useRef<THREE.Vector3 | null>(null);
  const posGoalRef = useRef<THREE.Vector3 | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  const [preset, setPreset] = useState<HeroCameraPreset>(compact ? 'quarter' : 'front');
  const [autoSpin, setAutoSpin] = useState<boolean>(compact);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);
  const autoSpinRef = useRef<boolean>(autoSpin);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    if (requestRenderRef.current) requestRenderRef.current();
  }, [autoSpin]);

  // Serialize loadout key so Three.js only rebuilds geometry when equipment/theme/tier actually changes
  const loadoutKey = useMemo(
    () =>
      JSON.stringify({
        t: loadout.armorTier,
        w: loadout.handWeapon,
        s: loadout.shield,
        wg: loadout.wristGear,
        v: loadout.hasVisor,
        c: loadout.crownEmblem,
        wa: loadout.winterAura,
        bg: loadout.studioPalette.backgroundHex,
        trim: loadout.outfitPalette.trimHex,
        props: loadout.orbitalProps.map((p) => `${p.id}:${p.tier}`).join(','),
      }),
    [loadout]
  );

  const applyPreset = (next: HeroCameraPreset) => {
    setPreset(next);
    const p = CAMERA_PRESETS[next];
    const cam = cameraRef.current;
    const scale = cam ? aspectDistanceScale(cam.aspect) : 1;
    const tx = p.target[0];
    const ty = p.target[1];
    const tz = p.target[2];
    posGoalRef.current = new THREE.Vector3(
      tx + (p.pos[0] - tx) * scale,
      ty + (p.pos[1] - ty) * (0.9 + scale * 0.1),
      tz + (p.pos[2] - tz) * scale
    );
    targetGoalRef.current = new THREE.Vector3(tx, ty, tz);
    setAutoSpin(false);
    if (requestRenderRef.current) requestRenderRef.current();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl =
        probeCanvas.getContext('webgl2') ||
        probeCanvas.getContext('webgl');
      if (!probeGl) {
        setWebglFailed(true);
        return;
      }
      const debugExt = probeGl.getExtension('WEBGL_debug_renderer_info');
      const rawRenderer = String(
        debugExt
          ? probeGl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)
          : probeGl.getParameter(probeGl.RENDERER)
      );
      const isSwProbe = /swiftshader|llvmpipe|software|warp|subzero/i.test(rawRenderer);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSwProbe,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL(renderer);
    setWebglFailed(false);

    const width = Math.max(container.clientWidth, 160);
    const height = Math.max(container.clientHeight, 160);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = loadout.studioPalette.isLight ? 1.02 : 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.innerHTML = '';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const sp = loadout.studioPalette;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(sp.backgroundHex);
    scene.fog = new THREE.Fog(sp.fogHex, 6.2, 13.5);

    // Mandatory studio environment map via RoomEnvironment (never flat black metal!)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const aspect = width / height;
    const scale = aspectDistanceScale(aspect);
    const camera = new THREE.PerspectiveCamera(compact ? 38 : 37, aspect, 0.1, 40);
    const initialPreset = CAMERA_PRESETS[compact ? 'quarter' : 'front'];
    const baseDist = compact ? 1.04 : 1.0;
    camera.position.set(
      initialPreset.target[0] + (initialPreset.pos[0] - initialPreset.target[0]) * scale * baseDist,
      initialPreset.target[1] + (initialPreset.pos[1] - initialPreset.target[1]) * (0.92 + scale * 0.08),
      initialPreset.target[2] + (initialPreset.pos[2] - initialPreset.target[2]) * scale * baseDist
    );
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(initialPreset.target[0], initialPreset.target[1], initialPreset.target[2]);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = compact ? 3.2 : 2.2;
    controls.maxDistance = compact ? 6.8 : 7.8;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.autoRotate = false;
    controls.update();
    controlsRef.current = controls;

    // 3-Point Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(sp.hemiSky, sp.hemiGround, sp.hemiIntensity);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(sp.keyColor, sp.keyIntensity);
    key.position.set(3.2, 5.4, 4.2);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 14;
      key.shadow.camera.left = -2.4;
      key.shadow.camera.right = 2.4;
      key.shadow.camera.top = 2.8;
      key.shadow.camera.bottom = -1.2;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);

    const fill = new THREE.DirectionalLight('#E2E8F0', sp.isLight ? 0.8 : 0.45);
    fill.position.set(-3.5, 2.2, 2.5);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(sp.rimColor, sp.rimIntensity);
    rim.position.set(-2.4, 3.8, -3.8);
    scene.add(rim);

    // Subtle ground studio disc extending gently into fog (matches seamless white/dark studio!)
    const floorGeo = new THREE.CircleGeometry(9, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: sp.backgroundHex,
      roughness: sp.isLight ? 0.92 : 0.85,
      metalness: sp.isLight ? 0.0 : 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.175;
    floor.receiveShadow = true;
    scene.add(floor);

    // Build Procedural Athlete Hero Rig
    const rig: HeroCharacterRig = buildHeroCharacter(loadout);
    scene.add(rig.root);

    let disposed = false;
    let frameId = 0;
    let swTimerId: ReturnType<typeof setTimeout> | null = null;
    let lastTime = performance.now();
    let elapsedSec = 0;

    // Cancel camera tween when user manually drags
    const onControlStart = () => {
      posGoalRef.current = null;
      targetGoalRef.current = null;
      if (autoSpinRef.current) {
        autoSpinRef.current = false;
        setAutoSpin(false);
      }
    };
    controls.addEventListener('start', onControlStart);

    const renderFrame = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsedSec += dt;

      // Smooth preset camera transitions
      if (posGoalRef.current && targetGoalRef.current) {
        const lerpAlpha = isSoftwareGl ? 1 : 1 - Math.exp(-dt * 6.5);
        camera.position.lerp(posGoalRef.current, lerpAlpha);
        controls.target.lerp(targetGoalRef.current, lerpAlpha);
        if (
          camera.position.distanceTo(posGoalRef.current) < 0.02 &&
          controls.target.distanceTo(targetGoalRef.current) < 0.02
        ) {
          posGoalRef.current = null;
          targetGoalRef.current = null;
        }
      }

      if (autoSpinRef.current) {
        const angle = dt * 0.42;
        const offsetX = camera.position.x - controls.target.x;
        const offsetZ = camera.position.z - controls.target.z;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        camera.position.x = controls.target.x + offsetX * cos - offsetZ * sin;
        camera.position.z = controls.target.z + offsetX * sin + offsetZ * cos;
      }

      updateHeroAnimation(rig, elapsedSec);
      controls.update();
      renderer.render(scene, camera);
    };

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        if (swTimerId) clearTimeout(swTimerId);
        // Safe paced loop on software WebGL so UI never stalls
        swTimerId = setTimeout(() => {
          if (disposed) return;
          renderFrame(performance.now());
          scheduleNext();
        }, 90);
      } else {
        frameId = requestAnimationFrame((now) => {
          renderFrame(now);
          scheduleNext();
        });
      }
    };

    requestRenderRef.current = () => {
      if (!disposed) {
        renderFrame(performance.now());
      }
    };

    // Draw initial frame immediately and start paced loop
    renderFrame(performance.now());
    scheduleNext();

    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 160);
      const h = Math.max(entry.contentRect.height, 160);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderFrame(performance.now());
    });
    resizeObserver.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    return () => {
      disposed = true;
      requestRenderRef.current = null;
      if (frameId) cancelAnimationFrame(frameId);
      if (swTimerId) clearTimeout(swTimerId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      rig.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      envTarget.dispose();
      scene.environment = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadoutKey, compact]);

  const sp = loadout.studioPalette;

  if (webglFailed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 rounded-3xl border p-6 text-center ${
          sp.isLight
            ? 'border-slate-200 bg-slate-50 text-slate-700'
            : 'border-white/10 bg-[#0E131D] text-[#CBD5E1]'
        } ${className}`}
      >
        <Shield className="h-10 w-10 text-[#38BDF8]" />
        <p className="text-sm font-medium">{labels.webglFallback}</p>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-3xl border ${
        sp.isLight ? 'border-slate-200' : 'border-white/10'
      } ${className}`}
      style={{ backgroundColor: sp.backgroundHex }}
    >
      {/* Dedicated unobstructed 3D stage area */}
      <div className="relative min-h-0 flex-1 w-full">
        {/* Dedicated empty mount point for WebGL canvas (no React children inside) */}
        <div ref={mountRef} className="h-full w-full" aria-label="3D Athlete Showcase" />

        {/* Minimal top drag hint — no backdrop-filter over WebGL canvas */}
        {!compact && (
          <div
            className={`pointer-events-none absolute left-3.5 top-3.5 flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
              sp.isLight
                ? 'border-slate-300 bg-white/95 text-slate-700'
                : 'border-white/15 bg-[#0D131F]/90 text-[#E2E8F0]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>{labels.dragHint}</span>
          </div>
        )}
      </div>

      {/* Collapsible control dock seated cleanly BELOW canvas (never obscures sneakers or pedestal!) */}
      {!compact && (
        <div
          className={`shrink-0 border-t px-3 py-2 ${
            sp.isLight ? 'border-slate-200 bg-white' : 'border-white/10 bg-[#0D131F]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            {dockOpen ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'front', label: labels.camFront },
                    { id: 'quarter', label: labels.camQuarter },
                    { id: 'back', label: labels.camBack },
                    { id: 'weapon', label: labels.camWeapon },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applyPreset(item.id)}
                    className={`min-h-[32px] rounded-xl px-2.5 text-[11px] font-bold transition-colors ${
                      preset === item.id
                        ? 'bg-[#38BDF8] text-[#051524]'
                        : sp.isLight
                          ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          : 'bg-[#172030] text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setAutoSpin((s) => !s)}
                  aria-label={autoSpin ? labels.pauseSpin : labels.autoSpin}
                  className={`inline-flex min-h-[32px] items-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold transition-colors ${
                    autoSpin
                      ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                      : sp.isLight
                        ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        : 'border-white/15 bg-[#172030] text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  {autoSpin ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{autoSpin ? labels.pauseSpin : labels.autoSpin}</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyPreset('front')}
                  aria-label={labels.camFront}
                  className={`flex h-[32px] w-[32px] items-center justify-center rounded-xl border transition-colors ${
                    sp.isLight
                      ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      : 'border-white/15 bg-[#172030] text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <span className={`text-[11px] font-medium ${sp.isLight ? 'text-slate-500' : 'text-[#8F96A8]'}`}>
                {labels.dragHint}
              </span>
            )}

            <button
              type="button"
              onClick={() => setDockOpen((prev) => !prev)}
              aria-expanded={dockOpen}
              aria-label={dockOpen ? labels.hideControls : labels.showControls}
              className={`flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-xl border transition-colors ${
                sp.isLight
                  ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  : 'border-white/15 bg-[#172030] text-[#CBD5E1] hover:text-white'
              }`}
            >
              {dockOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
