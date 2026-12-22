// A tabletop maskless stepper: the stage steps, the projector flashes, and the pattern builds up tile by tile.
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Slab } from './Chip.jsx';
import { Stage, Key, Floor, useStagePointer, useTick, damp, clamp, seeded, calm, useDark } from './kit.jsx';

const N = 5;
const TILE = 0.3;
const PX = 128;
const GLOW = '#6ea8ff';

/** The full pattern, cut into tiles as the stepper exposes it. */
function drawPattern() {
  const c = document.createElement('canvas');
  c.width = c.height = N * PX;
  const g = c.getContext('2d');
  const W = c.width;
  const rnd = seeded(77);
  g.strokeStyle = g.fillStyle = '#eef1ef';
  g.lineWidth = 7;
  // Interdigitated fingers in the middle, traces fanning out to square pads.
  for (let i = 0; i < 13; i++) {
    const x = 212 + i * 18;
    g.fillRect(x, i % 2 ? 222 : 238, 8, 180);
  }
  g.fillRect(204, 214, 232, 12);
  g.fillRect(204, 414, 232, 12);
  for (let s = 0; s < 4; s++) {
    g.save();
    g.translate(W / 2, W / 2);
    g.rotate((s * Math.PI) / 2);
    for (let i = 0; i < 6; i++) {
      const a = (i - 2.5) * 34;
      const b = (i - 2.5) * 88;
      g.beginPath();
      g.moveTo(a, 112);
      g.lineTo(a, 134);
      g.lineTo(b, 134 + Math.abs(b - a) * 0.55);
      g.lineTo(b, 262);
      g.stroke();
      g.fillRect(b - 21, 256, 42, 42);
      if (rnd() > 0.4) g.clearRect(b - 9, 268, 18, 18);
    }
    g.restore();
  }
  return c;
}

function World({ dark }) {
  const pointer = useStagePointer();
  const xStage = useRef();
  const yStage = useRef();
  const beam = useRef();
  const spot = useRef();
  const light = useRef();
  const lamp = useRef();
  const live = useRef({ i: 0, wait: 0.5, flash: 0, taps: 0, tile: [0, 0], x: 0, z: 0, clear: 0 });

  const chip = useMemo(() => {
    const pattern = drawPattern();
    const c = document.createElement('canvas');
    c.width = c.height = N * PX;
    const g = c.getContext('2d');
    const wipe = () => {
      g.fillStyle = '#56666f';
      g.fillRect(0, 0, c.width, c.height);
      g.strokeStyle = 'rgba(238,241,239,.13)';
      g.lineWidth = 1.5;
      for (let i = 1; i < N; i++) {
        g.strokeRect(i * PX, -2, 0.01, c.height + 4);
        g.strokeRect(-2, i * PX, c.width + 4, 0.01);
      }
    };
    wipe();
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    const expose = (x, y) => {
      g.fillStyle = '#46555d';
      g.fillRect(x * PX, y * PX, PX, PX);
      g.drawImage(pattern, x * PX, y * PX, PX, PX, x * PX, y * PX, PX, PX);
      texture.needsUpdate = true;
    };
    // Start part way through a run, so there is something to see at once.
    for (let i = 0; i < 9; i++) expose(...order(i));
    return { texture, expose, clear: () => (wipe(), (texture.needsUpdate = true)) };
  }, []);
  if (live.current.i === 0) live.current.i = 9;

  useTick((t, dt) => {
    const p = pointer.current;
    const s = live.current;
    const shoot = () => {
      chip.expose(...s.tile);
      s.flash = 1;
    };
    if (p.over) {
      s.tile = [clamp(Math.floor((p.x * 0.8 + 1) * 0.5 * N), 0, N - 1), clamp(Math.floor((1 - (p.y * 0.8 + 1) * 0.5) * N), 0, N - 1)];
      if (p.taps !== s.taps) shoot();
      s.wait = 0.8;
    } else if (!calm) {
      s.wait -= dt;
      if (s.i >= N * N) {
        if (s.wait < 0) {
          chip.clear();
          s.i = 0;
          s.wait = 0.6;
        }
      } else {
        s.tile = order(s.i);
        if (s.wait < 0) {
          shoot();
          s.i++;
          s.wait = s.i === N * N ? 3.5 : 0.85;
        }
      }
    }
    s.taps = p.taps;
    // Quick, slightly mechanical moves.
    s.x = damp(s.x, ((N - 1) / 2 - s.tile[0]) * TILE, 11, dt);
    s.z = damp(s.z, ((N - 1) / 2 - s.tile[1]) * TILE, 11, dt);
    xStage.current.position.x = s.x;
    yStage.current.position.z = s.z;
    s.flash = damp(s.flash, 0, 5, dt);
    const glow = 0.1 + s.flash * 0.75;
    beam.current.opacity = glow * (dark ? 0.75 : 0.85);
    spot.current.opacity = 0.18 + s.flash * 0.8;
    light.current.intensity = s.flash * 5;
    lamp.current.emissiveIntensity = 0.5 + s.flash * 3;
  });

  const white = { color: dark ? '#cfd8d9' : '#f4f6f5', roughness: 0.42, metalness: 0.05 };
  const steel = { color: '#9fb0b7', roughness: 0.3, metalness: 1 };
  const black = { color: dark ? '#39433f' : '#2a3331', roughness: 0.5, metalness: 0.35 };
  const Cyl = ({ r, r2 = r, h, y, m }) => (
    <mesh position-y={y} castShadow receiveShadow>
      <cylinderGeometry args={[r, r2, h, 48]} />
      <meshStandardMaterial {...m} />
    </mesh>
  );
  return (
    <>
      <Key position={[4, 7, 5]} intensity={dark ? 2.1 : 2.1} area={4} />
      <directionalLight position={[-5, 3, -2]} intensity={dark ? 1.4 : 0.4} color="#a9b4c2" />
      <Floor y={-0.12} dark={dark} />
      <Slab size={[3.3, 0.18, 2.9]} r={0.07} position={[0, -0.02, -0.1]}><meshStandardMaterial {...black} /></Slab>
      {/* Column and arm */}
      <Slab size={[0.62, 3.5, 0.34]} r={0.08} position={[0, 1.75, -1.25]}><meshStandardMaterial {...white} /></Slab>
      <Slab size={[0.14, 3.1, 0.05]} r={0.02} position={[-0.14, 1.8, -1.07]}><meshStandardMaterial {...steel} /></Slab>
      <Slab size={[0.14, 3.1, 0.05]} r={0.02} position={[0.14, 1.8, -1.07]}><meshStandardMaterial {...steel} /></Slab>
      <Slab size={[0.56, 0.42, 1.05]} r={0.07} position={[0, 2.05, -0.62]}><meshStandardMaterial {...white} /></Slab>
      {/* Projector */}
      <Slab size={[1.5, 0.56, 1.25]} r={0.13} position={[0, 3.06, -0.35]}><meshStandardMaterial {...white} /></Slab>
      <Slab size={[1.1, 0.03, 0.02]} r={0.008} position={[0, 3.0, 0.28]}>
        <meshStandardMaterial ref={lamp} color="#1c2321" emissive={GLOW} emissiveIntensity={0.5} />
      </Slab>
      {/* Optics: tube, beamsplitter with camera, objective */}
      <Cyl r={0.22} h={0.5} y={2.6} m={black} />
      <Slab size={[0.62, 0.56, 0.62]} r={0.05} position={[0, 2.08, 0]}><meshStandardMaterial {...black} /></Slab>
      <group position={[0.31, 2.08, 0]} rotation-z={-Math.PI / 2}>
        <Cyl r={0.15} h={0.34} y={0.16} m={steel} />
        <Slab size={[0.38, 0.36, 0.38]} r={0.05} position-y={0.48}><meshStandardMaterial {...white} /></Slab>
      </group>
      <Cyl r={0.2} h={0.34} y={1.66} m={steel} />
      <Cyl r={0.2} r2={0.11} h={0.22} y={1.38} m={steel} />
      <Cyl r={0.205} h={0.05} y={1.6} m={{ ...black, color: '#7d98a1' }} />
      {/* Beam */}
      <mesh position-y={0.93}>
        <cylinderGeometry args={[0.07, 0.17, 0.69, 40, 1, true]} />
        <meshBasicMaterial ref={beam} color={GLOW} transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[0, 0.95, 0.1]} color={GLOW} distance={3} />
      <mesh position-y={0.582} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[TILE, TILE]} />
        <meshBasicMaterial ref={spot} color={GLOW} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Two axis stage carrying the chip */}
      <Slab size={[0.16, 0.1, 2.3]} r={0.03} position={[-0.55, 0.11, 0]}><meshStandardMaterial {...steel} /></Slab>
      <Slab size={[0.16, 0.1, 2.3]} r={0.03} position={[0.55, 0.11, 0]}><meshStandardMaterial {...steel} /></Slab>
      <group ref={yStage}>
        <Slab size={[2.3, 0.12, 1.5]} r={0.04} position-y={0.22}><meshStandardMaterial {...black} /></Slab>
        <Slab size={[2.2, 0.07, 0.14]} r={0.02} position={[0, 0.31, -0.45]}><meshStandardMaterial {...steel} /></Slab>
        <Slab size={[2.2, 0.07, 0.14]} r={0.02} position={[0, 0.31, 0.45]}><meshStandardMaterial {...steel} /></Slab>
        <group ref={xStage}>
          <Slab size={[1.9, 0.14, 1.75]} r={0.05} position-y={0.42}><meshStandardMaterial {...white} /></Slab>
          <Slab size={[1.6, 0.06, 1.6]} r={0.015} position-y={0.52}><meshStandardMaterial color="#5e6d75" metalness={0.8} roughness={0.25} /></Slab>
          <mesh position-y={0.555} rotation-x={-Math.PI / 2} receiveShadow>
            <planeGeometry args={[N * TILE, N * TILE]} />
            <meshStandardMaterial map={chip.texture} metalness={0.3} roughness={0.34} />
          </mesh>
        </group>
      </group>
    </>
  );
}

/** Serpentine order, like a real step pattern. */
function order(i) {
  const y = Math.floor(i / N);
  const x = i % N;
  return [y % 2 ? N - 1 - x : x, y];
}

const view = { from: [4.4, 4.2, 7.4], at: [0, 1.5, -0.1], width: 4.8, height: 5.5 };
export default function Stepper() {
  const dark = useDark();
  return (
    <Stage dark={dark} view={view} label="A small lithography stepper exposing a circuit pattern onto a chip, one tile at a time">
      <World dark={dark} />
    </Stage>
  );
}
