// A memory array: each key is one bit. Word lines read it row by row, and the cursor flips the bits it passes over.
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { NARROW, Stage, Key, useStagePointer, useTick, damp, calm, useDark } from './kit.jsx';

const FONT = {
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  I: ['111', '010', '010', '010', '010', '010', '111'],
};
const PITCH = 0.25;

function layout(word, padX, padZ, gap) {
  const rows = Array.from({ length: 7 }, (_, y) => [...word].map((ch) => FONT[ch][y]).join('0'.repeat(gap)));
  const cols = rows[0].length + padX * 2;
  const deep = 7 + padZ * 2;
  const pins = [];
  for (let z = 0; z < deep; z++)
    for (let x = 0; x < cols; x++)
      pins.push({ x: (x - (cols - 1) / 2) * PITCH, z: (z - (deep - 1) / 2) * PITCH, on: rows[z - padZ]?.[x - padX] === '1' });
  return pins;
}

function Board({ dark, word, padX, padZ, gap = 1 }) {
  const pointer = useStagePointer();
  const mesh = useRef();
  const pins = useMemo(() => layout(word, padX, padZ, gap), [word, padX, padZ, gap]);
  const geometry = useMemo(() => new RoundedBoxGeometry(0.215, 1.6, 0.215, 1, 0.04).translate(0, -0.8, 0), []);
  const tools = useMemo(
    () => ({
      ray: new THREE.Raycaster(), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.2), v: new THREE.Vector2(), hit: new THREE.Vector3(),
      m: new THREE.Matrix4(), c: new THREE.Color(), low: new THREE.Color(), high: new THREE.Color(), touch: new THREE.Color(), read: new THREE.Color('#6ea8ff'),
    }),
    [],
  );
  const s = useRef({ h: null, press: 0, x: 0, z: 0, taps: 0, waves: [], intro: 0 }).current;
  useLayoutEffect(() => {
    s.h = new Float32Array(pins.length);
  }, [pins]);
  tools.low.set(dark ? '#2c3734' : '#f1f4f3');
  tools.high.set(dark ? '#c3d2d8' : '#4d6470');
  tools.touch.set(dark ? '#5d7680' : '#a9bac2');

  useTick((t, dt, { camera }) => {
    const p = pointer.current;
    s.intro = Math.min(1, s.intro + dt * 0.8);
    if (p.over) {
      tools.ray.setFromCamera(tools.v.set(p.x, p.y), camera);
      if (tools.ray.ray.intersectPlane(tools.plane, tools.hit)) {
        s.x = damp(s.x, tools.hit.x, 14, dt);
        s.z = damp(s.z, tools.hit.z, 14, dt);
      }
      if (p.taps !== s.taps) s.waves.push({ x: tools.hit.x, z: tools.hit.z, t });
    }
    s.taps = p.taps;
    s.press = damp(s.press, p.over ? 1 : 0, 6, dt);
    s.waves = s.waves.filter((w) => t - w.t < 2.6);
    const reach = pins[pins.length - 1].z + 0.6;
    const sweep = ((t * 1.1) % (reach * 2 + 1.5)) - reach;
    for (let i = 0; i < pins.length; i++) {
      const { x, z, on } = pins[i];
      const near = Math.exp(-((x - s.x) ** 2 + (z - s.z) ** 2) / 0.55) * s.press;
      const rise = Math.min(1, Math.max(0, s.intro * 2 - (x * 0.09 + 0.5)));
      let h = on ? 0.42 * rise : 0;
      // Under the cursor the picture inverts: raised pins sink and flat ones come up to meet it.
      h += (on ? -0.42 : 0.42) * near;
      if (!calm) h += Math.sin(x * 0.9 + t * 0.9) * Math.cos(z * 1.1 - t * 0.6) * 0.035;
      for (const w of s.waves) {
        const age = t - w.t;
        const d = Math.hypot(x - w.x, z - w.z) - age * 4.2;
        h += Math.exp(-d * d * 5) * 0.5 * Math.exp(-age * 1.3);
      }
      // The word line lifts one row at a time.
      const line = calm ? 0 : Math.exp(-(((z - sweep) / 0.16) ** 2));
      h += line * 0.1;
      s.h[i] = damp(s.h[i], h, 12, dt);
      mesh.current.setMatrixAt(i, tools.m.makeTranslation(x, s.h[i], z));
      const k = Math.min(1, Math.max(0, s.h[i] / 0.42));
      tools.c.copy(tools.low).lerp(on ? tools.high : tools.touch, k).lerp(tools.read, line * (on ? 0.85 : 0.22));
      mesh.current.setColorAt(i, tools.c);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh key={pins.length} ref={mesh} args={[geometry, null, pins.length]} castShadow receiveShadow frustumCulled={false}>
      <meshStandardMaterial roughness={0.45} metalness={0.05} />
    </instancedMesh>
  );
}

function World({ dark }) {
  const size = useThree((s) => s.size);
  const narrow = size.width / size.height < NARROW;
  return (
    <>
      <Key position={[-4, 6, 2.5]} intensity={dark ? 2.4 : 2.1} area={9} />
      {/* Closes the gaps between keys */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.45}>
        <planeGeometry args={[20, 12]} />
        <meshBasicMaterial color={dark ? '#141a18' : '#c3cccf'} />
      </mesh>
      {narrow ? <Board dark={dark} word="HI" gap={2} padX={15} padZ={11} /> : <Board dark={dark} word="HELLO" padX={15} padZ={11} />}
    </>
  );
}

const view = { from: [0, 8, 5.2], at: [0, 0, 0], width: 8.8, height: 3.5, narrow: { from: [0, 8, 5.2], at: [0, 0, 0], width: 3.2, height: 3.5 } };
export default function Memory() {
  const dark = useDark();
  return (
    <Stage dark={dark} view={view} env={[0.55, 0.35]} label="A memory array whose bits spell hello, read one row at a time">
      <World dark={dark} />
    </Stage>
  );
}
