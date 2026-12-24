// The headshot as the top layer of a chip. The wiring, die, board and solder balls fan out behind it.
import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Stage, Key, useDrawn, useStagePointer, useTick, damp, clamp, seeded, calm, useDark, NARROW } from './kit.jsx';
import { site } from '../data/site';

const metal = { metalness: 1, roughness: 0.28 };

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
    <instancedMesh key={items.length} ref={ref} args={[null, null, items.length]} castShadow>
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

function drawBoard(c, w) {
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
}

/** Solder balls, `rows` deep. */
function Balls({ rows = 11 }) {
  const items = useMemo(() => {
    const out = [];
    for (let x = 0; x < 11; x++) for (let z = 0; z < rows; z++) out.push({ p: [(x - 5) * 0.26, 0, (z - (rows - 1) / 2) * 0.26] });
    return out;
  }, [rows]);
  return (
    <Instances items={items} geometry={<sphereGeometry args={[0.085, 16, 12]} />}>
      <meshStandardMaterial color="#c3ced2" {...metal} />
    </Instances>
  );
}

function Board({ dark, depth = 3 }) {
  const map = useDrawn(1024, 1024, drawBoard);
  return (
    <>
      <Slab size={[3, 0.13, depth]} r={0.04}>
        <meshStandardMaterial color={dark ? '#3a4744' : '#2b3633'} roughness={0.55} metalness={0.2} />
      </Slab>
      <mesh rotation-x={-Math.PI / 2} position-y={0.067} receiveShadow>
        <planeGeometry args={[2.88, depth - 0.12]} />
        <meshStandardMaterial map={map} roughness={0.45} metalness={0.35} />
      </mesh>
    </>
  );
}

function Die() {
  const map = useDrawn(512, 512, drawDie);
  return (
    <>
      <Slab size={[1.56, 0.08, 1.56]} r={0.015}>
        <meshStandardMaterial color="#5e6d75" metalness={0.8} roughness={0.25} />
      </Slab>
      <mesh rotation-x={-Math.PI / 2} position-y={0.0415} receiveShadow>
        <planeGeometry args={[1.52, 1.52]} />
        <meshPhysicalMaterial map={map} metalness={0.55} roughness={0.24} iridescence={0.35} iridescenceIOR={1.5} />
      </mesh>
    </>
  );
}

/** One wiring layer, 0 to 2. */
function Wires({ layer }) {
  const items = useMemo(() => {
    const rnd = seeded(12 + layer * 7);
    const flip = layer === 1;
    return Array.from({ length: 26 }, (_, i) => {
      const len = 0.5 + rnd() * 0.9;
      const at = (rnd() - 0.5) * (1.46 - len);
      const q = (i - 12.5) * 0.056;
      return flip ? { p: [q, 0, at], s: [0.026, 0.022, len] } : { p: [at, 0, q], s: [len, 0.022, 0.026] };
    });
  }, [layer]);
  return (
    <Instances items={items} geometry={<boxGeometry />}>
      <meshStandardMaterial color={['#7d98a1', '#a9b4c2', '#dfe6e9'][layer]} {...metal} />
    </Instances>
  );
}

/** Flat rounded rectangle, centred, with the texture stretched over it once. */
function useCard(w, h, r) {
  return useMemo(() => {
    const s = new THREE.Shape();
    const [x, y] = [-w / 2, -h / 2];
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
    s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI);
    const g = new THREE.ShapeGeometry(s, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    return g;
  }, [w, h, r]);
}

// Size of the portrait layer.
const W = 3;
const H = 3.75;
// Where each part sits when fully open, from the portrait (0) to the solder balls (1).
const spots = { m3: 0.24, m2: 0.35, m1: 0.46, die: 0.6, board: 0.82, balls: 1 };
// The same when shut, in world units behind the portrait.
const packed = { m3: 0.1, m2: 0.125, m1: 0.15, die: 0.2, board: 0.31, balls: 0.42 };

function World({ dark }) {
  const pointer = useStagePointer();
  const { size, gl } = useThree();
  const photo = useLoader(THREE.TextureLoader, site.headshot.src);
  photo.colorSpace = THREE.SRGBColorSpace;
  photo.anisotropy = gl.capabilities.getMaxAnisotropy();
  const card = useCard(W - 0.1, H - 0.1, 0.1);
  const turn = useRef();
  const middle = useRef();
  const parts = useRef({});
  const live = useRef({ open: 0, yaw: 0, tilt: 0, taps: 0, drag: 0, shut: false });
  const ticks = useRef(0);
  useTick((t, dt) => {
    // Drawn with the photo on it: the page can now hide the plain headshot underneath.
    if (++ticks.current === 3) gl.domElement.closest('.stage').classList.add('has-photo');
    const p = pointer.current;
    const s = live.current;
    if (p.taps !== s.taps) {
      s.taps = p.taps;
      // Letting go after a drag also counts as a tap, so only a still tap opens or shuts the stack.
      if (Math.abs(p.drag - s.drag) < 0.05) s.shut = !s.shut;
      s.drag = p.drag;
    }
    const narrow = size.width / size.height < NARROW;
    const sway = calm ? 0 : Math.sin(t * 0.5) * 0.05;
    s.open = damp(s.open, s.shut ? 0 : p.over ? 1 : 0.86, 2.4, dt);
    s.yaw = damp(s.yaw, s.shut ? 0 : p.over ? -0.56 - p.x * 0.2 : -0.56 + sway, 3, dt);
    s.tilt = damp(s.tilt, s.shut ? 0 : p.over ? 0.1 - p.y * 0.1 : 0.12, 3, dt);
    turn.current.rotation.set(s.tilt, clamp(s.yaw + (s.shut ? 0 : p.drag * 0.4), -1.05, 0.9), 0);
    const reach = (narrow ? 2.7 : 6.4) * s.open;
    middle.current.position.z = reach * 0.46;
    for (const name in spots) {
      parts.current[name].position.z = -packed[name] - spots[name] * reach;
      parts.current[name].position.x = spots[name] * reach * 0.3; // slide sideways too, so the photo hides less of them
    }
    middle.current.position.x = -reach * (narrow ? 0.05 : 0.08);
    middle.current.scale.setScalar(1 + (1 - s.open) * 0.3); // step forward when shut
  });
  const part = (name, children) => (
    <group ref={(el) => el && (parts.current[name] = el)}>
      <group rotation-x={Math.PI / 2}>{children}</group>
    </group>
  );
  return (
    <>
      <Key position={[-3, 5, 8]} intensity={dark ? 2 : 2.2} area={5.5} />
      <directionalLight position={[6, 2, -2]} intensity={dark ? 1.8 : 0.8} color="#a9b4c2" />
      <group ref={turn}>
        <group ref={middle}>
          <Slab size={[W, H, 0.09]} r={0.04}>
            <meshStandardMaterial color={dark ? '#aab6ba' : '#d3dcde'} metalness={1} roughness={0.28} />
          </Slab>
          {/* Unlit, so the photo keeps its own colors. */}
          <mesh geometry={card} position-z={0.0465}>
            <meshBasicMaterial map={photo} toneMapped={false} />
          </mesh>
          {part('m3', <group scale={1.5}><Wires layer={2} /></group>)}
          {part('m2', <group scale={1.5}><Wires layer={1} /></group>)}
          {part('m1', <group scale={1.5}><Wires layer={0} /></group>)}
          {part('die', <group scale={[1.5, 1, 1.5]}><Die /></group>)}
          {part('board', <Board dark={dark} depth={H} />)}
          {part('balls', <Balls rows={14} />)}
        </group>
      </group>
    </>
  );
}

const view = {
  from: [0, 0, 12],
  at: [0, 0, 0],
  width: 8.6,
  height: 6.1,
  narrow: { from: [0, 0, 12], at: [0, 0, 0], width: 5.6, height: 5.4 },
};
export default function Chip() {
  const dark = useDark();
  return (
    <Stage dark={dark} view={view} label="The headshot as the top layer of a chip, with the wiring, die, board and solder balls fanned out behind it">
      <Suspense fallback={null}>
        <World dark={dark} />
      </Suspense>
    </Stage>
  );
}
