// A chip package that comes apart into its layers.
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Stage, Key, Floor, useDrawn, useStagePointer, useTick, damp, seeded, calm, useDark } from './kit.jsx';

export function Slab({ size, r = 0.05, children, ...rest }) {
  const g = useMemo(() => new RoundedBoxGeometry(...size, 4, r), [...size, r]);
  return (
    <mesh geometry={g} castShadow receiveShadow {...rest}>
      {children}
    </mesh>
  );
}

function Instances({ items, geometry, children }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    items.forEach(({ p, s = [1, 1, 1] }, i) => {
      o.position.set(...p);
      o.scale.set(...s);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[null, null, items.length]} castShadow>
      {geometry}
      {children}
    </instancedMesh>
  );
}

function drawDie(c, w) {
  const rnd = seeded(41);
  c.fillStyle = '#55636c';
  c.fillRect(0, 0, w, w);
  const block = (x, y, bw, bh, fill, pitch, across) => {
    c.fillStyle = fill;
    c.fillRect(x, y, bw, bh);
    c.save();
    c.beginPath();
    c.rect(x, y, bw, bh);
    c.clip();
    c.fillStyle = 'rgba(238,241,239,.28)';
    for (let i = 0; i < (across ? bw : bh); i += pitch) across ? c.fillRect(x + i, y, 1.5, bh) : c.fillRect(x, y + i, bw, 1.5);
    c.restore();
  };
  const m = 34;
  // Memory arrays on top, compute blocks below, pads round the edge.
  for (let i = 0; i < 4; i++) block(m + i * 111, m, 103, 150, i % 2 ? '#8ea5ad' : '#7d98a1', 5, i % 2);
  block(m, 196, 214, 128, '#a9b4c2', 9, true);
  block(m + 222, 196, 104, 128, '#5e6572', 6, false);
  block(m + 334, 196, 102, 128, '#93a9b1', 4, true);
  for (let y = 332; y < 470; y += 10)
    for (let x = m; x < 470; x += 10) {
      const k = rnd();
      c.fillStyle = k > 0.7 ? '#c5ced8' : k > 0.4 ? '#75868f' : '#4f5a62';
      c.fillRect(x, y, 8 + (k > 0.8 ? 10 : 0), 8);
    }
  c.fillStyle = '#dbe2e6';
  for (let i = 0; i < 24; i++) {
    const q = 20 + i * 20;
    for (const [x, y] of [[q, 8], [q, w - 18], [8, q], [w - 18, q]]) c.fillRect(x, y, 10, 10);
  }
}

function World({ dark }) {
  const pointer = useStagePointer();
  const turn = useRef();
  const parts = useRef({});
  const live = useRef({ open: 0, spin: 0, tiltX: 0, taps: 0, shut: false });
  const die = useDrawn(512, 512, drawDie);
  const board = useDrawn(1024, 1024, (c, w) => {
    c.fillStyle = '#2b3633';
    c.fillRect(0, 0, w, w);
    c.strokeStyle = '#6f8a93';
    c.lineWidth = 4;
    const n = 20;
    for (let side = 0; side < 4; side++) {
      c.save();
      c.translate(w / 2, w / 2);
      c.rotate((side * Math.PI) / 2);
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) / n;
        const a = u * 470;
        const b = u * 860;
        c.beginPath();
        c.moveTo(a, 262);
        c.lineTo(a, 300);
        c.lineTo(b, 300 + Math.abs(b - a) * 0.8);
        c.lineTo(b, 465);
        c.stroke();
        c.fillStyle = '#a9bcc3';
        c.beginPath();
        c.arc(b, 468, 8, 0, 7);
        c.fill();
      }
      c.restore();
    }
  });
  const balls = useMemo(() => {
    const out = [];
    for (let x = 0; x < 11; x++) for (let z = 0; z < 11; z++) out.push({ p: [(x - 5) * 0.26, 0, (z - 5) * 0.26] });
    return out;
  }, []);
  const wires = useMemo(() => {
    const rnd = seeded(12);
    const row = (flip) =>
      Array.from({ length: 26 }, (_, i) => {
        const len = 0.5 + rnd() * 0.9;
        const at = (rnd() - 0.5) * (1.46 - len);
        const q = (i - 12.5) * 0.056;
        return flip ? { p: [q, 0, at], s: [0.026, 0.022, len] } : { p: [at, 0, q], s: [len, 0.022, 0.026] };
      });
    return [row(false), row(true), row(false).slice(5, 21)];
  }, []);
  useTick((t, dt) => {
    const p = pointer.current;
    const s = live.current;
    if (p.taps !== s.taps) {
      s.taps = p.taps;
      s.shut = !s.shut;
    }
    const goal = s.shut ? 0 : p.over ? 1 : 0.62 + (calm ? 0 : Math.sin(t * 0.7) * 0.05);
    s.open = damp(s.open, goal, 2.6, dt);
    if (!calm && !p.over) s.spin += dt * 0.12;
    s.tiltX = damp(s.tiltX, p.over ? -p.y * 0.14 : 0, 4, dt);
    turn.current.rotation.set(s.tiltX, Math.PI / 4 + s.spin + p.drag, 0);
    const k = s.open;
    const set = (name, y) => (parts.current[name].position.y = y);
    set('balls', -0.12 - k * 0.55);
    set('board', 0);
    set('die', 0.1 + k * 0.55);
    set('m1', 0.155 + k * 0.92);
    set('m2', 0.18 + k * 1.17);
    set('m3', 0.205 + k * 1.42);
    set('lid', 0.27 + k * 2.0);
  });
  const part = (name) => (el) => {
    if (el) parts.current[name] = el;
  };
  const metal = { metalness: 1, roughness: 0.28 };
  return (
    <>
      <Key position={[3, 7, 3.5]} intensity={dark ? 2.2 : 2.2} area={3.5} />
      <directionalLight position={[-5, 2, -3]} intensity={dark ? 1.6 : 0.5} color="#a9b4c2" />
      <Floor y={-1.05} dark={dark} />
      <group ref={turn}>
        <group ref={part('balls')}>
          <Instances items={balls} geometry={<sphereGeometry args={[0.085, 16, 12]} />}>
            <meshStandardMaterial color="#c3ced2" {...metal} />
          </Instances>
        </group>
        <group ref={part('board')}>
          <Slab size={[3, 0.13, 3]} r={0.04}>
            <meshStandardMaterial color={dark ? '#3a4744' : '#2b3633'} roughness={0.55} metalness={0.2} />
          </Slab>
          <mesh rotation-x={-Math.PI / 2} position-y={0.067} receiveShadow>
            <planeGeometry args={[2.88, 2.88]} />
            <meshStandardMaterial map={board} roughness={0.45} metalness={0.35} />
          </mesh>
        </group>
        <group ref={part('die')}>
          <Slab size={[1.56, 0.08, 1.56]} r={0.015}>
            <meshStandardMaterial color="#5e6d75" metalness={0.8} roughness={0.25} />
          </Slab>
          <mesh rotation-x={-Math.PI / 2} position-y={0.0415} receiveShadow>
            <planeGeometry args={[1.52, 1.52]} />
            <meshPhysicalMaterial map={die} metalness={0.55} roughness={0.24} iridescence={0.35} iridescenceIOR={1.5} />
          </mesh>
        </group>
        {wires.map((items, i) => (
          <group key={i} ref={part(`m${i + 1}`)}>
            <Instances items={items} geometry={<boxGeometry />}>
              <meshStandardMaterial color={['#7d98a1', '#a9b4c2', '#dfe6e9'][i]} {...metal} />
            </Instances>
          </group>
        ))}
        <group ref={part('lid')}>
          <Slab size={[2.3, 0.1, 2.3]} r={0.05}>
            <meshStandardMaterial color={dark ? '#aab6ba' : '#c6d0d3'} metalness={1} roughness={0.34} />
          </Slab>
          <Slab size={[1.72, 0.1, 1.72]} r={0.05} position-y={0.07}>
            <meshStandardMaterial color={dark ? '#b7c3c7' : '#d3dcde'} metalness={1} roughness={0.26} />
          </Slab>
        </group>
      </group>
    </>
  );
}

const view = { from: [0, 4.4, 8], at: [0, 0.55, 0], width: 4.8, height: 4.8 };
export default function Chip() {
  const dark = useDark();
  return (
    <Stage dark={dark} view={view} label="A chip package floating apart into solder balls, board, die, wiring and lid">
      <World dark={dark} />
    </Stage>
  );
}
