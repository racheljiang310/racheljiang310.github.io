// A temporal neural network reading a radio signal: the waveform becomes spikes, spikes race through the
// network, and the first output neuron to fire names the kind of interference. Four kinds take turns.
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Stage, Key, useStagePointer, useTick, damp, clamp, seeded, calm } from './kit.jsx';

const CYCLE = 4.2; // seconds per signal
const KINDS = 4;
const FLIGHT = 0.55; // seconds a spike takes along a connection
const BINS = 260;
const COLORS = { rest: '#5e6572', fire: '#ffffff', spike: '#cfe4ff', wire: '#7d98a1' };

/** Four signals with different shapes: a tone, a sweeping tone, bursts and wideband noise. */
const signals = [
  (x) => Math.sin(x * 8),
  (x) => Math.sin(x * 9 + Math.sin(x * 1.9) * 5),
  (x) => Math.sin(x * 15) * clamp(Math.sin(x * 3.4) * 4, 0.05, 1),
  (x) => (Math.sin(x * 7) + Math.sin(x * 12.3 + 1) + Math.sin(x * 17.9 + 2)) / 2.2,
];

/** Neurons, connections, and when each one fires for each signal. Drawn once with a fixed seed. */
function wireUp() {
  const rnd = seeded(41);
  const neurons = [];
  const add = (x, y, z, r, layer) => neurons.push({ p: new THREE.Vector3(x, y, z), r, layer, fires: Array(KINDS).fill(null) }) - 1;
  const input = [];
  // Two rails per input: one for the positive half of the signal, one for the negative.
  for (let i = 0; i < 7; i++) for (const z of [-0.45, 0.45]) input.push(add(-1.15, (3 - i) * 0.55, z, 0.085, 0));
  const hidden = [];
  for (let i = 0; i < 12; i++) hidden.push(add(1.05, (1.5 - (i % 4)) * 0.92, (Math.floor(i / 4) - 1) * 0.95, 0.13, 1));
  const output = [];
  for (let i = 0; i < KINDS; i++) output.push(add(3.2, (1.5 - i) * 0.92, 0, 0.2, 2));
  for (let k = 0; k < KINDS; k++) {
    input.forEach((n) => (neurons[n].fires[k] = 0.5 + rnd() * 0.85));
    hidden.forEach((n, i) => i % KINDS === k && (neurons[n].fires[k] = 1.95 + rnd() * 0.3));
    neurons[output[k]].fires[k] = 2.85;
  }
  const wires = [];
  hidden.forEach((h) => {
    const from = [...input].sort(() => rnd() - 0.5).slice(0, 6);
    from.forEach((i) => wires.push([i, h]));
  });
  hidden.forEach((h) => output.forEach((o) => wires.push([h, o])));
  return { neurons, wires };
}

function World() {
  const pointer = useStagePointer();
  const { neurons, wires } = useMemo(wireUp, []);
  const all = useRef();
  const balls = useRef();
  const pulses = useRef();
  const ring = useRef();
  const s = useRef({ kind: 0, at: 0, taps: 0, x: 0, y: 0 }).current;
  const tmp = useMemo(
    () => ({ m: new THREE.Matrix4(), v: new THREE.Vector3(), c: new THREE.Color(), rest: new THREE.Color(COLORS.rest), fire: new THREE.Color(COLORS.fire), wire: new THREE.Color(COLORS.wire) }),
    [],
  );

  const lines = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints(wires.flatMap(([a, b]) => [neurons[a].p, neurons[b].p]));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(wires.length * 8), 4));
    return g;
  }, []);
  // The incoming waveform: a thin ribbon that is bent every frame.
  const ribbon = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BINS * 6), 3));
    g.setIndex(Array.from({ length: BINS - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    return g;
  }, []);

  useTick((t, dt) => {
    const p = pointer.current;
    s.at += calm ? 0 : dt;
    if (p.taps !== s.taps || s.at > CYCLE) {
      s.kind = (s.kind + 1) % KINDS;
      s.at = 0;
    }
    s.taps = p.taps;
    const k = s.kind;
    const now = calm ? 2.95 : s.at;
    s.x = damp(s.x, p.over ? p.x * 0.28 : calm ? 0 : Math.sin(t * 0.3) * 0.1, 4, dt);
    s.y = damp(s.y, p.over ? -p.y * 0.12 : 0, 4, dt);
    all.current.rotation.set(s.y, s.x + p.drag * 0.4, 0);

    // Signal: swells in, scrolls toward the network, and fades before the next one.
    const level = clamp(now / 0.5, 0, 1) * clamp((CYCLE - now) / 0.6, 0, 1);
    const pos = ribbon.attributes.position;
    const height = (i) => {
      const u = i / (BINS - 1);
      const taper = Math.sin(Math.PI * clamp(u, 0, 1)) ** 0.6;
      return signals[k](u * 3.2 - (calm ? 0 : t * 0.55) + 40) * 0.95 * taper * level;
    };
    const dx = 3.25 / (BINS - 1);
    for (let i = 0; i < BINS; i++) {
      // Offset sideways from the curve, so the line keeps its thickness on steep parts.
      const slope = (height(Math.min(i + 1, BINS - 1)) - height(Math.max(i - 1, 0))) / (2 * dx);
      const n = 0.017 / Math.hypot(1, slope);
      const [x, y] = [-4.6 + i * dx, height(i)];
      pos.setXYZ(i * 2, x - slope * n, y + n, 0);
      pos.setXYZ(i * 2 + 1, x + slope * n, y - n, 0);
    }
    pos.needsUpdate = true;

    // A neuron flashes when it fires, then settles.
    neurons.forEach((n, i) => {
      const since = now - (n.fires[k] ?? 99);
      const flash = since < 0 ? 0 : Math.exp(-since * (n.layer === 2 ? 1.6 : 4.5));
      const size = n.r * (1 + flash * (n.layer === 2 ? 0.45 : 0.35));
      balls.current.setMatrixAt(i, tmp.m.makeScale(size, size, size).setPosition(n.p));
      balls.current.setColorAt(i, tmp.c.copy(tmp.rest).lerp(tmp.fire, flash));
    });
    balls.current.instanceMatrix.needsUpdate = true;
    balls.current.instanceColor.needsUpdate = true;

    // Spikes run along the connections; the ones a firing neuron was waiting for stay lit for a while.
    const color = lines.attributes.color;
    wires.forEach(([a, b], i) => {
      const left = neurons[a].fires[k];
      const go = left === null ? -1 : (now - left) / FLIGHT;
      const flying = go > 0 && go < 1;
      const size = flying ? 0.05 : 0.0001;
      tmp.v.lerpVectors(neurons[a].p, neurons[b].p, clamp(go, 0, 1));
      pulses.current.setMatrixAt(i, tmp.m.makeScale(size, size, size).setPosition(tmp.v));
      const learned = go > 1 && neurons[b].fires[k] !== null ? 0.6 * Math.exp(-(go - 1) * 0.35) : 0;
      const alpha = 0.13 + Math.max(flying ? 0.3 : 0, learned);
      for (const v of [i * 2, i * 2 + 1]) color.setXYZW(v, tmp.wire.r + learned * 0.5, tmp.wire.g + learned * 0.5, tmp.wire.b + learned * 0.5, alpha);
    });
    pulses.current.instanceMatrix.needsUpdate = true;
    color.needsUpdate = true;

    // A ring opens around the winning output.
    const won = neurons[neurons.length - KINDS + k];
    const since = now - won.fires[k];
    ring.current.visible = since > 0;
    ring.current.position.copy(won.p);
    ring.current.scale.setScalar(0.3 + 0.22 * (1 - Math.exp(-Math.max(since, 0) * 5)));
    ring.current.material.opacity = 0.9 * clamp((CYCLE - now) / 0.6, 0, 1);
  });

  return (
    <>
      <Key position={[3, 6, 7]} intensity={1.7} area={5} />
      <group ref={all}>
        <mesh geometry={ribbon} frustumCulled={false}>
          <meshBasicMaterial color="#eef1ef" side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        <lineSegments geometry={lines} frustumCulled={false}>
          <lineBasicMaterial vertexColors transparent depthWrite={false} toneMapped={false} />
        </lineSegments>
        <instancedMesh ref={balls} args={[null, null, neurons.length]} frustumCulled={false}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshStandardMaterial roughness={0.35} metalness={0.1} />
        </instancedMesh>
        <instancedMesh ref={pulses} args={[null, null, wires.length]} frustumCulled={false}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshBasicMaterial color={COLORS.spike} toneMapped={false} />
        </instancedMesh>
        <mesh ref={ring}>
          <ringGeometry args={[0.94, 1, 64]} />
          <meshBasicMaterial color={COLORS.fire} transparent side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}

const view = { from: [-1.6, 1.5, 10], at: [-0.55, 0, 0], width: 9, height: 4.7, narrow: { from: [-1.6, 1.5, 10], at: [-0.6, 0, 0], width: 8.8, height: 4.7 } };
export default function Spikes() {
  return (
    <Stage dark view={view} label="A spiking neural network turning a radio signal into spikes and picking one of four kinds of interference">
      <World />
    </Stage>
  );
}
