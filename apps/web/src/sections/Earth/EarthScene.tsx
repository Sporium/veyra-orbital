import { useEffect, useRef } from 'react';
import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  type Material,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three';
import { ticker } from '../../lib/fx/ticker';
import { watchFrames } from '../../lib/fx/watchdog';
import { watchContextLoss } from '../../lib/webgl';
import { clampPitch, decay, easeInOutCubic, facing, shortestDelta } from './earth-logic';
import { INCLINATION, PERIOD_S } from './orbit';
import { ATMOS_FRAG, ATMOS_VERT, EARTH_FRAG, EARTH_VERT } from './shaders';
import { DEFAULT_VIEW, type Viewpoint } from './viewpoints';

export interface EarthSceneProps {
  /** Latest requested viewpoint (a new object each click triggers a glide). */
  target: Viewpoint | null;
  /** Mouse hover steers the sun (full motion only). */
  dawnFollow: boolean;
  mobile: boolean;
  onFallback: () => void;
  onReady: () => void;
}

const SUN = new Vector3(-0.62, 0.34, 0.71).normalize();
const BASE_Z = 4.3;

/**
 * The live Earth. Raw three (no R3F: the reconciler would cost ~45 KB gz of the 260 KB budget),
 * rendering on demand through the shared ticker: it only draws while something moves or while the
 * station marker advances (10 fps), and not at all while offscreen or hidden.
 */
export default function EarthScene({
  target,
  dawnFollow,
  mobile,
  onFallback,
  onReady,
}: EarthSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{
    glide: (v: Viewpoint) => void;
    nudge: (dx: number, dy: number) => void;
  } | null>(null);
  const dawn = useRef(dawnFollow);
  useEffect(() => {
    dawn.current = dawnFollow;
  }, [dawnFollow]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onFallback();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:inherit';
    el.appendChild(canvas);

    const scene = new Scene();
    const camera = new PerspectiveCamera(32, 1, 0.1, 20);
    camera.position.z = BASE_Z;
    const globe = new Group();
    scene.add(globe);

    const segs = mobile ? 48 : 64;
    const loader = new TextureLoader();
    const size = mobile ? 1024 : 2048;
    const load = (name: string) => {
      const t = loader.load(`/textures/${name}-${size}.webp`, () => {
        dirty = true;
      });
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    const sun = SUN.clone();
    const earthMat = new ShaderMaterial({
      vertexShader: EARTH_VERT,
      fragmentShader: EARTH_FRAG,
      uniforms: {
        uDay: { value: load('earth-day') },
        uNight: { value: load('earth-night') },
        uSun: { value: sun },
      },
    });
    globe.add(new Mesh(new SphereGeometry(1, segs, segs), earthMat));

    const atmosMat = new ShaderMaterial({
      vertexShader: ATMOS_VERT,
      fragmentShader: ATMOS_FRAG,
      uniforms: { uSun: { value: sun } },
      side: BackSide,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    scene.add(new Mesh(new SphereGeometry(1.14, segs, segs), atmosMat));

    // Orbit track (child of the globe) and the station marker riding it.
    const pts: number[] = [];
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      pts.push(Math.cos(a) * 1.09, 0, Math.sin(a) * 1.09);
    }
    const ringGeo = new BufferGeometry();
    ringGeo.setAttribute('position', new Float32BufferAttribute(pts, 3));
    const ring = new Line(
      ringGeo,
      new LineBasicMaterial({ color: 0x8fb3de, transparent: true, opacity: 0.55 }),
    );
    ring.rotation.z = INCLINATION;
    globe.add(ring);
    const marker = new Mesh(
      new SphereGeometry(0.018, 12, 12),
      new MeshBasicMaterial({ color: 0xf6d9b0 }),
    );
    ring.add(marker);

    // Interaction state.
    const view = facing(DEFAULT_VIEW.lat, DEFAULT_VIEW.lon);
    let yaw = view.yaw;
    let pitch = view.pitch;
    let wYaw = 0;
    let wPitch = 0;
    let dragging = false;
    let last = { x: 0, y: 0, t: 0 };
    let glide: null | { t0: number; from: [number, number]; to: [number, number] } = null;
    let sunYaw = 0;
    let sunTarget = 0;
    let sunHold = 0;
    let dirty = true;
    let visible = false;
    let markerClock = 0;
    let stopWatch: (() => void) | null = null;

    const resize = () => {
      const r = el.getBoundingClientRect();
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Keep the whole sphere in frame on portrait boxes.
      camera.fov = camera.aspect < 1 ? 32 / Math.max(0.6, camera.aspect) : 32;
      camera.updateProjectionMatrix();
      dirty = true;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    const onDown = (e: PointerEvent) => {
      dragging = true;
      glide = null;
      last = { x: e.clientX, y: e.clientY, t: performance.now() };
      wYaw = wPitch = 0;
      canvas.setPointerCapture(e.pointerId);
      stopWatch?.();
      stopWatch = watchFrames('earth-drag');
      el.dataset.dragging = '';
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) {
        if (dawn.current && e.pointerType === 'mouse') {
          const r = canvas.getBoundingClientRect();
          sunTarget = ((e.clientX - r.left) / r.width - 0.5) * 2 * ((30 * Math.PI) / 180);
          sunHold = 2000;
          dirty = true;
        }
        return;
      }
      const now = performance.now();
      const dt = Math.max(1, now - last.t);
      const k = 0.0052;
      const dx = (e.clientX - last.x) * k;
      const dy = e.pointerType === 'touch' ? 0 : (e.clientY - last.y) * k;
      yaw += dx;
      pitch = clampPitch(pitch + dy);
      wYaw = dx / dt;
      wPitch = dy / dt;
      last = { x: e.clientX, y: e.clientY, t: now };
      dirty = true;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      stopWatch?.();
      stopWatch = null;
      delete el.dataset.dragging;
      if (performance.now() - last.t > 80) wYaw = wPitch = 0;
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    api.current = {
      glide: (v) => {
        const to = facing(v.lat, v.lon);
        glide = {
          t0: performance.now(),
          from: [yaw, pitch],
          to: [yaw + shortestDelta(yaw, to.yaw), clampPitch(to.pitch)],
        };
        wYaw = wPitch = 0;
        wake();
      },
      nudge: (dx, dy) => {
        yaw += dx;
        pitch = clampPitch(pitch + dy);
        dirty = true;
        wake();
      },
    };

    const tick = (_now: number, dt: number) => {
      if (!visible || document.hidden) return;
      if (glide) {
        const t = Math.min(1, (performance.now() - glide.t0) / 1400);
        const e = easeInOutCubic(t);
        yaw = glide.from[0] + (glide.to[0] - glide.from[0]) * e;
        pitch = glide.from[1] + (glide.to[1] - glide.from[1]) * e;
        camera.position.z = BASE_Z * (1 + 0.06 * Math.sin(Math.PI * t));
        if (t >= 1) glide = null;
        dirty = true;
      } else if (camera.position.z !== BASE_Z) {
        camera.position.z = BASE_Z;
        dirty = true;
      }
      if (!dragging && (Math.abs(wYaw) > 1e-6 || Math.abs(wPitch) > 1e-6)) {
        yaw += wYaw * dt;
        pitch = clampPitch(pitch + wPitch * dt);
        wYaw = decay(wYaw, dt);
        wPitch = decay(wPitch, dt);
        if (Math.abs(wYaw) < 1e-6) wYaw = 0;
        if (Math.abs(wPitch) < 1e-6) wPitch = 0;
        dirty = true;
      }
      if (sunHold > 0) {
        sunHold -= dt;
        if (sunHold <= 0) sunTarget = 0;
      }
      if (Math.abs(sunTarget - sunYaw) > 1e-4) {
        sunYaw += (sunTarget - sunYaw) * (1 - Math.exp(-dt / 220));
        sun.set(SUN.x, SUN.y, SUN.z).applyAxisAngle(new Vector3(0, 1, 0), sunYaw);
        dirty = true;
      }
      markerClock += dt;
      if (markerClock > 100) {
        const orbitT = (performance.now() / 1000) * 90; // 90x speed: one lap in about a minute
        const a = (2 * Math.PI * orbitT) / PERIOD_S;
        marker.position.set(Math.cos(a) * 1.09, 0, Math.sin(a) * 1.09);
        markerClock = 0;
        dirty = true;
      }
      if (!dirty) return;
      globe.rotation.set(pitch, yaw, 0);
      renderer.render(scene, camera);
      dirty = false;
    };
    let off: (() => void) | null = null;
    const wake = () => {
      if (!off && visible) off = ticker.add(tick);
    };
    const sleep = () => {
      off?.();
      off = null;
    };

    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting;
      if (visible) {
        dirty = true;
        wake();
      } else sleep();
    });
    io.observe(el);
    const onVis = () => {
      if (!document.hidden) dirty = true;
    };
    document.addEventListener('visibilitychange', onVis);

    const onKey = (e: KeyboardEvent) => {
      const step = 0.12;
      const map: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      const d = map[e.key];
      if (!d) return;
      e.preventDefault();
      api.current?.nudge(d[0], d[1]);
    };
    el.addEventListener('keydown', onKey);

    const stopLoss = watchContextLoss(canvas, { onLost: onFallback });
    requestAnimationFrameFirstPaint(onReady);

    return () => {
      sleep();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      el.removeEventListener('keydown', onKey);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      stopLoss();
      stopWatch?.();
      earthMat.uniforms.uDay!.value.dispose();
      earthMat.uniforms.uNight!.value.dispose();
      earthMat.dispose();
      atmosMat.dispose();
      ringGeo.dispose();
      scene.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        const mat = m.material as Material | Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      api.current = null;
    };
    // The scene is built once; props that change later go through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (target) api.current?.glide(target);
  }, [target]);

  return (
    <div
      ref={host}
      className="absolute inset-0 outline-offset-4 focus-visible:outline-2 focus-visible:outline-terminator"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- role=application canvas host
      tabIndex={0}
      role="application"
      aria-label="Interactive Earth. Drag or use the arrow keys to rotate."
      data-cursor="rotate"
    />
  );
}

/** Report ready after the first frame has been presented (one tick after mount). */
function requestAnimationFrameFirstPaint(cb: () => void) {
  let off: (() => void) | null = null;
  let done = false;
  off = ticker.add(() => {
    if (done) return;
    done = true;
    off?.();
    cb();
  });
}
