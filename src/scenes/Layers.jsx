// Multi-layer alignment: three device layers drift apart, then a correction loop brings the marks back together.
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Slab } from './Chip.jsx';
import { Stage, Key, Floor, useDrawn, useStagePointer, useTick, damp, clamp, calm, useDark } from './kit.jsx';

const SIZE = 2.7;
const MARKS = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * 1.17, z * 1.17]);
const GLOW = '#6ea8ff';

/** A 3 x 3 array of simple NMOS transistors, one drawing per layer. */
const cells = (fn) => {
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) fn(256 + x * 256, 256 + y * 256);
};
const art = {
  active: (c) => cells((x, y) => c.fillRect(x - 74, y - 34, 148, 68)),
  gate: (c) => cells((x, y) => (c.fillRect(x - 11, y - 74, 22, 148), c.fillRect(x - 26, y - 100, 52, 40))),
  metal: (c) =>
    cells((x, y) => {
      for (const k of [-1, 1]) {
        c.fillRect(x + k * 50 - 18, y - 22, 36, 44);
        c.fillRect(x + k * 50 - 9, y, 18, 92);
        c.fillRect(x + k * 50 - 30, y + 70, 60, 44);
      }
    }),
};
const marks = (c, w) => {
  for (const [x, z] of MARKS) {
    const px = (x / SIZE + 0.5) * w;
    const py = (z / SIZE + 0.5) * w;
    c.fillRect(px - 4, py - 28, 8, 56);
    c.fillRect(px - 28, py - 4, 56, 8);
  }
};

function World({ dark }) {
  const pointer = useStagePointer();
  const root = useRef();
  const plates = useRef([]);
  const glows = useRef([]);
  const threads = useRef();
  const mid = useMemo(() => [new THREE.Vector3(), new THREE.Vector3()], []);
  // Each moving layer keeps where it is (x, z, turn) and where the loop has told it to go.
  const s = useRef({
    now: [{ x: 0.2, z: -0.12, r: 0.06 }, { x: -0.3, z: 0.22, r: -0.13 }],
    cmd: [{ x: 0.2, z: -0.12, r: 0.06 }, { x: -0.3, z: 0.22, r: -0.13 }],
    beat: 0.8, gap: 1, lock: 0, hold: 0, taps: 0, auto: false,
  }).current;
  const draw = (name, fill) => useDrawn(1024, 1024, (c, w) => {
    c.clearRect(0, 0, w, w);
    c.fillStyle = fill;
    art[name](c);
    marks(c, w);
  }, [fill]);
  const maps = [
    draw('active', '#a9bcc3'),
    draw('gate', dark ? '#7fa3b0' : '#4d6a73'),
    draw('metal', dark ? '#eef1ef' : '#1c2321'),
  ];
  const threadGeometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MARKS.length * 4 * 3), 3));
    return g;
  }, []);

  useTick((t, dt) => {
    const p = pointer.current;
    if (p.taps !== s.taps) {
      s.taps = p.taps;
      s.auto = true;
      s.beat = 0;
    }
    if (!p.over) s.auto = false;
    const steering = p.over && !s.auto;
    const error = Math.max(...s.now.map((n) => Math.hypot(n.x, n.z) + Math.abs(n.r)));
    if (steering) {
      s.cmd[1] = { x: p.x * 0.75, z: -p.y * 0.6, r: p.x * 0.28 };
      s.cmd[0] = { x: -p.x * 0.3, z: p.y * 0.25, r: -p.x * 0.1 };
      s.hold = 0;
      s.beat = 0.5;
    } else {
      s.beat -= dt;
      if (s.beat < 0) {
        s.beat = 0.62;
        // Measure, correct most of the error, look again.
        for (const c of s.cmd) for (const k of ['x', 'z', 'r']) c[k] = Math.abs(c[k]) < 0.012 ? 0 : c[k] * 0.36;
      }
      if (error < 0.012) s.hold += dt;
      if (s.hold > 3.2 && !p.over && !calm) {
        const r = () => (Math.random() - 0.5) * 2;
        s.cmd = [{ x: r() * 0.25, z: r() * 0.25, r: r() * 0.12 }, { x: r() * 0.45, z: r() * 0.4, r: r() * 0.24 }];
        s.hold = 0;
        s.beat = 1.5;
      }
    }
    s.now.forEach((n, i) => ['x', 'z', 'r'].forEach((k) => (n[k] = damp(n[k], s.cmd[i][k], steering ? 7 : 9, dt))));
    s.lock = damp(s.lock, error < 0.02 ? 1 : 0, 7, dt);
    s.gap = damp(s.gap, s.hold > 0.25 ? 0.16 : 1, 3.2, dt);

    root.current.rotation.y = Math.PI / 4 - 0.12 + (calm ? 0 : Math.sin(t * 0.25) * 0.1);
    const spots = [{ x: 0, z: 0, r: 0 }, ...s.now];
    const a = threadGeometry.attributes.position;
    spots.forEach((q, i) => {
      const y = i * (0.09 + s.gap * 0.72);
      plates.current[i].position.set(q.x, y, q.z);
      plates.current[i].rotation.y = q.r;
      MARKS.forEach(([x, z], m) => {
        const wx = q.x + x * Math.cos(q.r) + z * Math.sin(q.r);
        const wz = q.z - x * Math.sin(q.r) + z * Math.cos(q.r);
        // Each corner has two segments: layer 0 to 1, then 1 to 2.
        if (i < 2) a.setXYZ(m * 4 + i * 2, wx, y + 0.05, wz);
        if (i > 0) a.setXYZ(m * 4 + i * 2 - 1, wx, y + 0.05, wz);
      });
    });
    a.needsUpdate = true;
    glows.current.forEach((g) => (g.opacity = s.lock));
    threads.current.opacity = 0.75;
  });

  return (
    <>
      <Key position={[3, 8, 3]} intensity={dark ? 2.2 : 2.1} area={4} />
      <directionalLight position={[-5, 2, -3]} intensity={dark ? 1.8 : 0.5} color="#a9b4c2" />
      <Floor y={-0.32} dark={dark} />
      <group ref={root}>
        {maps.map((map, i) => (
          <group key={i} ref={(el) => el && (plates.current[i] = el)}>
            {i === 0 ? (
              <Slab size={[SIZE, 0.16, SIZE]} r={0.05} position-y={-0.05}>
                <meshStandardMaterial color="#50606a" metalness={0.75} roughness={0.28} />
              </Slab>
            ) : (
              <Slab size={[SIZE, 0.035, SIZE]} r={0.016} castShadow={false} receiveShadow={false}>
                <meshPhysicalMaterial color={dark ? '#a9c0c8' : '#c6d6dc'} transparent opacity={dark ? 0.17 : 0.26} roughness={0.08} depthWrite={false} />
              </Slab>
            )}
            <mesh rotation-x={-Math.PI / 2} position-y={0.034} renderOrder={i * 2 + 1} castShadow={i > 0}>
              <planeGeometry args={[SIZE, SIZE]} />
              <meshStandardMaterial map={map} alphaTest={0.5} side={THREE.DoubleSide} metalness={0.35} roughness={0.35} />
            </mesh>
            {MARKS.map(([x, z], m) => (
              <mesh key={m} position={[x, 0.04, z]} rotation-x={-Math.PI / 2} renderOrder={i * 2 + 2}>
                <ringGeometry args={[0.1, 0.125, 40]} />
                <meshBasicMaterial ref={(el) => el && (glows.current[i * 4 + m] = el)} color={dark ? GLOW : '#2f74e0'} transparent opacity={0} toneMapped={false} side={THREE.DoubleSide} />
              </mesh>
            ))}
          </group>
        ))}
        <lineSegments geometry={threadGeometry} frustumCulled={false}>
          <lineBasicMaterial ref={threads} color={dark ? GLOW : '#2f74e0'} transparent toneMapped={false} />
        </lineSegments>
      </group>
    </>
  );
}

const view = { from: [0, 6.6, 8], at: [0, 0.62, 0], width: 4.9, height: 4.3 };
export default function Layers() {
  const dark = useDark();
  return (
    <Stage dark={dark} view={view} label="Three layers of a chip pattern sliding until their alignment marks line up">
      <World dark={dark} />
    </Stage>
  );
}
