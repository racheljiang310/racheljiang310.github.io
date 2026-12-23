// Shared pieces for every scene: a canvas that sleeps off screen, pointer tracking, lighting, camera fit.
import { Component, createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** True while the page is in dark mode. Follows the sidebar button and the system setting. */
export function useDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const system = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setDark((root.dataset.theme ?? (system.matches ? 'dark' : 'light')) === 'dark');
    const watch = new MutationObserver(sync);
    watch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    system.addEventListener('change', sync);
    sync();
    return () => {
      watch.disconnect();
      system.removeEventListener('change', sync);
    };
  }, []);
  return dark;
}

const PointerCtx = createContext(null);
/** Ref with x, y (-1..1), over, down, drag (accumulated radians) and taps. */
export const useStagePointer = () => useContext(PointerCtx);

export const damp = (from, to, speed, dt) => from + (to - from) * (1 - Math.exp(-speed * dt));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** useFrame with a clamped delta and its own clock, which does not jump after the scene has slept. */
export function useTick(fn) {
  const t = useRef(0);
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    t.current += dt;
    fn(t.current, dt, state);
  });
}

class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="nogl">This browser could not start 3D graphics.</p> : this.props.children;
  }
}

function Studio({ level }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = target.texture;
    return () => {
      scene.environment = null;
      target.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  useEffect(() => {
    scene.environmentIntensity = level;
  }, [scene, level]);
  return null;
}

/** Pulls the camera back along its own line of sight until `width` x `height` world units fit. */
export const NARROW = 1.7; // width / height below which a scene counts as a phone view
function Fit({ narrow, ...view }) {
  const { camera, size } = useThree();
  const { from, at, width, height } = narrow && size.width / size.height < NARROW ? narrow : view;
  useLayoutEffect(() => {
    const target = new THREE.Vector3(...at);
    const dir = new THREE.Vector3(...from).sub(target).normalize();
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(height / (2 * t), width / (2 * t * (size.width / size.height)));
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }, [camera, size, from, at, width, height]);
  return null;
}

/** Lets the page take a picture of the scene: `stage.still()` returns an image URL. */
function Still({ box }) {
  const { gl, scene, camera } = useThree();
  const frames = useRef(0);
  useEffect(() => {
    box.current.still = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL('image/webp', 0.9);
    };
  }, [gl, scene, camera]);
  useFrame(() => {
    if (++frames.current === 3) box.current.classList.add('drawn');
  });
  return null;
}

export function Stage({ label, dark, view, env = [0.75, 0.4], children }) {
  const box = useRef(null);
  const pointer = useRef({ x: 0, y: 0, over: false, down: false, drag: 0, taps: 0 });
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  // A scene on a postcard that is not at the front of its deck rests after its first frames.
  const [resting, setResting] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    const pre = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '400px' });
    io.observe(box.current);
    pre.observe(box.current);
    const card = box.current.closest('.card');
    let timer;
    const sync = () => {
      clearTimeout(timer);
      if (card.inert) timer = setTimeout(() => setResting(true), 2500);
      else setResting(false);
    };
    const watch = card && new MutationObserver(sync);
    watch?.observe(card, { attributes: true, attributeFilter: ['inert'] });
    if (card) sync();
    return () => {
      io.disconnect();
      pre.disconnect();
      watch?.disconnect();
      clearTimeout(timer);
    };
  }, []);
  const move = (e) => {
    const r = box.current.getBoundingClientRect();
    const p = pointer.current;
    const x = ((e.clientX - r.left) / r.width) * 2 - 1;
    if (p.down) p.drag += (x - p.x) * 2.2;
    p.x = x;
    p.y = 1 - ((e.clientY - r.top) / r.height) * 2;
    p.over = true;
  };
  const leave = () => Object.assign(pointer.current, { over: false, down: false });
  return (
    <div
      ref={box}
      className="stage"
      role="img"
      aria-label={label}
      onPointerMove={move}
      onPointerDown={(e) => {
        move(e);
        pointer.current.down = true;
      }}
      onPointerUp={(e) => {
        pointer.current.down = false;
        if (e.pointerType !== 'mouse') leave();
      }}
      onPointerCancel={leave}
      onPointerLeave={leave}
      onClick={() => pointer.current.taps++}
    >
      {near && (
        <Guard>
          <Canvas
            shadows="percentage"
            dpr={[1, 1.75]}
            frameloop={!seen ? 'never' : resting ? 'demand' : 'always'}
            camera={{ fov: 28, near: 0.1, far: 80 }}
            gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
          >
            <PointerCtx.Provider value={pointer}>
              <Studio level={dark ? env[1] : env[0]} />
              <Fit {...view} />
              <Still box={box} />
              {children}
            </PointerCtx.Provider>
          </Canvas>
        </Guard>
      )}
    </div>
  );
}

/** Key light with a soft shadow map covering `area` units. */
export function Key({ position, intensity, area = 4, color = '#ffffff' }) {
  return (
    <directionalLight
      castShadow
      position={position}
      intensity={intensity}
      color={color}
      shadow-mapSize={[1024, 1024]}
      shadow-radius={6}
      shadow-bias={-0.0004}
      shadow-normalBias={0.03}
    >
      <orthographicCamera attach="shadow-camera" args={[-area, area, area, -area, 0.1, 30]} />
    </directionalLight>
  );
}

/** Invisible floor that only shows shadows. */
export function Floor({ y = 0, dark, size = 30 }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={y} receiveShadow>
      <planeGeometry args={[size, size]} />
      <shadowMaterial opacity={dark ? 0.45 : 0.16} color={dark ? '#000000' : '#1c2321'} />
    </mesh>
  );
}

/** Texture drawn once with the 2D canvas API. */
export function useDrawn(w, h, draw, deps = []) {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, deps);
}

/** Small seeded random, so drawings look the same on every load. */
export function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
