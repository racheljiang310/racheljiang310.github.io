// Satellites in a 53 degree shell, passing packets to each other over laser links.
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { land } from './land.js';
import { Stage, useStagePointer, useTick, damp, calm, useDark } from './kit.jsx';

const PLANES = 12;
const PER = 11;
const COUNT = PLANES * PER;
const SHELL = 1.95;
const EARTH = 1.5;
const TILT = (53 * Math.PI) / 180;
const GLOW = '#6ea8ff';
const HOPS = 14;

const wrap = (v, n) => ((v % n) + n) % n;
const id = (plane, slot) => wrap(plane, PLANES) * PER + wrap(slot, PER);
const near = (i) => {
  const plane = Math.floor(i / PER);
  const slot = i % PER;
  return [id(plane, slot + 1), id(plane, slot - 1), id(plane + 1, slot), id(plane - 1, slot)];
};
/** Fewest hops between two satellites, breadth first. */
function route(from, to) {
  const prev = new Map([[from, -1]]);
  const queue = [from];
  while (queue.length && !prev.has(to)) {
    const at = queue.shift();
    for (const n of near(at)) if (!prev.has(n)) prev.set(n, at), queue.push(n);
  }
  const path = [];
  for (let at = to; at !== -1; at = prev.get(at)) path.unshift(at);
  return path;
}

function Globe({ dark }) {
  const dots = useRef();
  const places = useMemo(() => {
    const out = [];
    for (const [lat, row] of land)
      [...row].forEach((on, i) => {
        if (on === '1') out.push([(lat * Math.PI) / 180, (i / row.length) * Math.PI * 2 - Math.PI]);
      });
    return out;
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    places.forEach(([lat, lon], i) => {
      o.position.set(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)).multiplyScalar(EARTH + 0.004);
      o.lookAt(o.position.x * 2, o.position.y * 2, o.position.z * 2);
      o.updateMatrix();
      dots.current.setMatrixAt(i, o.matrix);
    });
    dots.current.instanceMatrix.needsUpdate = true;
  }, [places]);
  return (
    <>
      <mesh>
        <sphereGeometry args={[EARTH, 96, 64]} />
        <meshStandardMaterial color={dark ? '#2b3633' : '#e9eeee'} roughness={0.75} />
      </mesh>
      <instancedMesh ref={dots} args={[null, null, places.length]} frustumCulled={false}>
        <circleGeometry args={[0.021, 10]} />
        <meshStandardMaterial color={dark ? '#9fb8c0' : '#5b7680'} roughness={0.8} />
      </instancedMesh>
    </>
  );
}

function World({ dark }) {
  const pointer = useStagePointer();
  const spin = useRef();
  const bodies = useRef();
  const wings = useRef();
  const lines = useRef();
  const lit = useRef();
  const packet = useRef();
  const s = useRef({ turn: 1.0, tip: 0.32, path: null, k: 0, wait: 0.6, taps: 0, pick: 0 }).current;
  const pos = useMemo(() => Array.from({ length: COUNT }, () => new THREE.Vector3()), []);
  const links = useMemo(() => {
    const out = [];
    for (let i = 0; i < COUNT; i++) out.push([i, near(i)[0]], [i, near(i)[2]]);
    return out;
  }, []);
  const lineGeometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(links.length * 6), 3));
    return g;
  }, [links]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const ahead = useMemo(() => new THREE.Vector3(), []);

  useTick((t, dt, { camera }) => {
    const p = pointer.current;
    if (!calm && !p.over) s.turn += dt * 0.07;
    s.tip = damp(s.tip, 0.32 + (p.over ? -p.y * 0.25 : 0), 3, dt);
    spin.current.rotation.set(s.tip, s.turn + p.drag, 0);
    spin.current.updateMatrixWorld();

    const flow = calm ? 0 : t * 0.05;
    for (let i = 0; i < COUNT; i++) {
      const raan = (Math.floor(i / PER) / PLANES) * Math.PI * 2;
      const u = ((i % PER) / PER) * Math.PI * 2 + flow;
      const at = (angle, out) => {
        const x = Math.cos(angle);
        const y = Math.sin(angle) * Math.sin(TILT);
        const z = Math.sin(angle) * Math.cos(TILT);
        return out.set(x * Math.cos(raan) - z * Math.sin(raan), y, -(x * Math.sin(raan) + z * Math.cos(raan))).multiplyScalar(SHELL);
      };
      at(u, pos[i]);
      at(u + 0.05, ahead);
      o.position.copy(pos[i]);
      o.up.copy(pos[i]).normalize();
      o.lookAt(ahead);
      o.scale.setScalar(1);
      o.updateMatrix();
      bodies.current.setMatrixAt(i, o.matrix);
      wings.current.setMatrixAt(i, o.matrix);
    }
    bodies.current.instanceMatrix.needsUpdate = true;
    wings.current.instanceMatrix.needsUpdate = true;
    const a = lineGeometry.attributes.position;
    links.forEach(([m, n], i) => {
      a.setXYZ(i * 2, pos[m].x, pos[m].y, pos[m].z);
      a.setXYZ(i * 2 + 1, pos[n].x, pos[n].y, pos[n].z);
    });
    a.needsUpdate = true;

    // Closest satellite to the cursor on the near side.
    if (p.over) {
      let best = Infinity;
      for (let i = 0; i < COUNT; i++) {
        v.copy(pos[i]).applyMatrix4(spin.current.matrixWorld);
        const front = v.z;
        v.project(camera);
        const d = Math.hypot(v.x - p.x, v.y - p.y) + (front < 0 ? 5 : 0);
        if (d < best) (best = d), (s.pick = i);
      }
    }
    const send = (from) => {
      let path;
      do path = route(from, Math.floor(Math.random() * COUNT));
      while (path.length < 5);
      Object.assign(s, { path: path.slice(0, HOPS + 1), k: 0 });
    };
    if (p.taps !== s.taps) {
      s.taps = p.taps;
      send(s.pick);
    }
    if (s.path) {
      s.k += dt * 3.4;
      if (s.k > s.path.length + 3) Object.assign(s, { path: null, wait: 1.1 });
    } else if (!calm && (s.wait -= dt) < 0) {
      let from = 0;
      for (let i = 0, z = -9; i < COUNT; i++) {
        v.copy(pos[i]).applyMatrix4(spin.current.matrixWorld);
        if (v.z - Math.abs(v.x) > z) (z = v.z - Math.abs(v.x)), (from = i);
      }
      send(p.over ? s.pick : from);
    }
    for (let i = 0; i < HOPS; i++) {
      const on = s.path && i < s.path.length - 1 ? THREE.MathUtils.clamp(s.k - i, 0, 1) : 0;
      const fade = s.path ? THREE.MathUtils.clamp(s.path.length + 2.6 - s.k, 0, 1) : 0;
      if (on > 0 && fade > 0) {
        const from = pos[s.path[i]];
        ahead.copy(pos[s.path[i + 1]]).sub(from).multiplyScalar(on);
        o.position.copy(from).addScaledVector(ahead, 0.5);
        o.up.set(0, 1, 0);
        o.lookAt(v.copy(from).add(ahead));
        o.scale.set(fade, fade, Math.max(0.001, ahead.length()));
      } else o.scale.setScalar(0);
      o.updateMatrix();
      lit.current.setMatrixAt(i, o.matrix);
    }
    lit.current.instanceMatrix.needsUpdate = true;
    const last = s.path ? s.path.length - 1 : 0;
    packet.current.visible = true;
    if (s.path) {
      const i = Math.min(Math.floor(s.k), last - 1);
      packet.current.position.lerpVectors(pos[s.path[i]], pos[s.path[i + 1]], Math.min(1, s.k - i));
      packet.current.scale.setScalar(THREE.MathUtils.clamp(last + 2 - s.k, 0, 1));
    } else if (p.over) {
      packet.current.position.copy(pos[s.pick]);
      packet.current.scale.setScalar(1);
    } else packet.current.visible = false;
  });
  return (
    <>
      <directionalLight position={[4, 4, 5]} intensity={dark ? 2.4 : 1.9} />
      <directionalLight position={[-5, 1, -3]} intensity={dark ? 2.6 : 0.5} color="#a9b4c2" />
      <group ref={spin}>
        <Globe dark={dark} />
        <lineSegments ref={lines} geometry={lineGeometry} frustumCulled={false}>
          <lineBasicMaterial color={dark ? '#a9b4c2' : '#7d98a1'} transparent opacity={dark ? 0.24 : 0.34} />
        </lineSegments>
        <instancedMesh ref={bodies} args={[null, null, COUNT]} frustumCulled={false}>
          <boxGeometry args={[0.032, 0.014, 0.056]} />
          <meshStandardMaterial color={dark ? '#eef1ef' : '#2a3331'} roughness={0.4} metalness={0.3} />
        </instancedMesh>
        <instancedMesh ref={wings} args={[null, null, COUNT]} frustumCulled={false}>
          <boxGeometry args={[0.15, 0.005, 0.034]} />
          <meshStandardMaterial color={dark ? '#a9b4c2' : '#5e6572'} roughness={0.3} metalness={0.7} />
        </instancedMesh>
        <instancedMesh ref={lit} args={[null, null, HOPS]} frustumCulled={false}>
          <boxGeometry args={[0.013, 0.013, 1]} />
          <meshBasicMaterial color={dark ? GLOW : '#2f74e0'} toneMapped={false} />
        </instancedMesh>
        <mesh ref={packet}>
          <sphereGeometry args={[0.045, 20, 14]} />
          <meshBasicMaterial color={dark ? '#ffffff' : '#2f74e0'} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}

const view = { from: [0, 0, 10], at: [0, 0, 0], width: 4.3, height: 4.3 };
export default function Constellation() {
  const dark = useDark();
  return (
    <Stage dark={dark} view={view} label="A dotted globe ringed by satellites that pass a signal to each other">
      <World dark={dark} />
    </Stage>
  );
}
