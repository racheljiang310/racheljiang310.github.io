// A booster that lands on a moving deck. A small guidance loop steers it; the cursor moves the deck.
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Slab } from './Chip.jsx';
import { Stage, Key, Floor, useDrawn, useStagePointer, useTick, damp, clamp, seeded, calm, useDark } from './kit.jsx';

const DECK = 0.2;
const STAND = 0.34; // height of the engine section above the deck once the legs are down
const FALL = 4.6; // seconds from entering the frame to touchdown
const TOP = 6.2;
const GLOW = '#6ea8ff';

const flameMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: { t: { value: 0 }, power: { value: 0 }, outer: { value: new THREE.Color(GLOW) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform float t, power; uniform vec3 outer;
      void main(){
        float down = 1. - vUv.y;
        float flick = .92 + .08 * sin(down * 26. - t * 38.);
        float a = pow(1. - down, 1.35) * flick * power;
        vec3 c = mix(vec3(1.), outer, smoothstep(.0, .42, down));
        gl_FragColor = vec4(c, a);
      }`,
  });

function World({ dark }) {
  const pointer = useStagePointer();
  const deck = useRef();
  const rocket = useRef();
  const flame = useRef();
  const light = useRef();
  const legs = useRef([]);
  const fins = useRef([]);
  const puffs = useRef();
  const plume = useMemo(flameMaterial, []);
  const s = useRef({ mode: 'fall', k: 0.3, x: 0.9, vx: 0, y: 3, deck: 0, tilt: 0, legs: 0, power: 0, dust: 0, taps: 0, wait: 0, off: 0 }).current;
  const cloud = useMemo(() => {
    const rnd = seeded(5);
    return Array.from({ length: 34 }, () => ({ a: rnd() * 6.28, v: 0.7 + rnd() * 0.9, r: 0.1 + rnd() * 0.16, up: rnd() * 0.25 }));
  }, []);
  const tmp = useMemo(() => new THREE.Object3D(), []);

  const skin = useDrawn(256, 1024, (c, w, h) => {
    c.fillStyle = '#f7f9f8';
    c.fillRect(0, 0, w, h);
    // Soot from the way down, heavier toward the engines.
    const g = c.createLinearGradient(0, h * 0.35, 0, h);
    g.addColorStop(0, 'rgba(94,101,114,0)');
    g.addColorStop(1, 'rgba(70,79,86,.62)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(94,101,114,.35)';
    for (const y of [0.3, 0.62, 0.86]) c.fillRect(0, h * y, w, 3);
  });
  const paint = useDrawn(1024, 768, (c, w, h) => {
    c.fillStyle = '#323d3a';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#dfe6e8';
    c.lineWidth = 12;
    for (const r of [262, 150]) {
      c.beginPath();
      c.arc(w / 2, h / 2, r, 0, 7);
      c.stroke();
    }
    c.lineWidth = 8;
    c.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      c.moveTo(w / 2 + dx * 40, h / 2 + dy * 40);
      c.lineTo(w / 2 + dx * 110, h / 2 + dy * 110);
    }
    c.stroke();
    c.strokeStyle = 'rgba(169,180,194,.55)';
    c.lineWidth = 6;
    c.strokeRect(34, 34, w - 68, h - 68);
  });

  useTick((t, dt) => {
    const p = pointer.current;
    const goal = p.over ? clamp(p.x * 1.7, -1.5, 1.5) : calm ? 0 : Math.sin(t * 0.4) * 0.55;
    s.deck = damp(s.deck, goal, 2.6, dt);
    if (p.taps !== s.taps) {
      s.taps = p.taps;
      if (s.mode === 'landed') Object.assign(s, { mode: 'rise', k: 0 });
    }
    let burn = 0;
    if (s.mode === 'fall') {
      s.k = Math.min(1, s.k + dt / FALL);
      s.y = DECK + STAND + TOP * Math.pow(1 - s.k, 2);
      // Proportional and damping terms on the miss distance, stiffer near the deck.
      const gain = 3 + s.k * 16;
      const push = gain * (s.deck - s.x) - 2 * Math.sqrt(gain) * s.vx;
      s.vx += push * dt;
      s.x += s.vx * dt;
      s.tilt = damp(s.tilt, clamp(-push * 0.045, -0.3, 0.3) * (1 - s.k ** 6), 7, dt);
      burn = s.k > 0.32 ? 0.75 + Math.min(0.25, Math.abs(push) * 0.05) : 0;
      if (s.k === 1) Object.assign(s, { mode: 'landed', wait: 3, off: clamp(s.x - s.deck, -0.4, 0.4), vx: 0 });
    } else if (s.mode === 'landed') {
      s.x = damp(s.x, s.deck + s.off, 30, dt);
      s.y = DECK + STAND;
      s.tilt = damp(s.tilt, 0, 9, dt);
      s.wait -= dt;
      if (s.wait < 0 && !calm) Object.assign(s, { mode: 'rise', k: 0 });
    } else {
      s.k += dt;
      s.y = DECK + STAND + 0.95 * Math.max(0, s.k - 0.35) ** 2.2;
      s.tilt = damp(s.tilt, 0, 4, dt);
      burn = Math.min(1, s.k * 3);
      if (s.y > TOP + 1.2) Object.assign(s, { mode: 'fall', k: 0, x: s.deck + (Math.random() > 0.5 ? 1 : -1) * (0.7 + Math.random() * 0.7), vx: 0 });
    }
    s.power = damp(s.power, burn, 12, dt);
    s.legs = damp(s.legs, s.mode === 'landed' || (s.mode === 'fall' && s.k > 0.68) ? 1 : s.mode === 'rise' && s.k < 0.9 ? 1 : 0, 5, dt);
    deck.current.position.x = s.deck;
    rocket.current.position.set(s.x, s.y, 0);
    rocket.current.rotation.z = s.tilt;
    legs.current.forEach((l) => (l.rotation.x = -0.02 + s.legs * 2.32));
    fins.current.forEach((f, i) => (f.rotation.y = s.tilt * (i % 2 ? 2.4 : -2.4)));
    plume.uniforms.t.value = t;
    plume.uniforms.power.value = s.power;
    flame.current.scale.set(0.9 + s.power * 0.1, 0.35 + s.power * (0.65 + Math.sin(t * 31) * 0.03), 0.9 + s.power * 0.1);
    light.current.intensity = s.power * (dark ? 9 : 4);
    // Exhaust pushed out along the deck when the engine is low.
    const low = clamp(1 - (s.y - DECK - STAND) / 1.3, 0, 1) * s.power;
    s.dust = damp(s.dust, low, low > s.dust ? 6 : 1.6, dt);
    cloud.forEach((c, i) => {
      const life = (t * c.v + i * 0.37) % 1;
      tmp.position.set(s.x + Math.cos(c.a) * (0.15 + life * 1.35), DECK + 0.05 + c.up * life, Math.sin(c.a) * (0.15 + life * 1.0));
      tmp.scale.setScalar(Math.max(0.0001, c.r * s.dust * Math.sin(life * Math.PI) * 1.5));
      tmp.updateMatrix();
      puffs.current.setMatrixAt(i, tmp.matrix);
    });
    puffs.current.instanceMatrix.needsUpdate = true;
  });

  const black = { color: dark ? '#46524e' : '#2a3331', roughness: 0.5, metalness: 0.35 };
  const steel = { color: '#9fb0b7', roughness: 0.3, metalness: 1 };
  return (
    <>
      <Key position={[4, 7, 5]} intensity={dark ? 2.2 : 2.2} area={5} />
      <directionalLight position={[-5, 3, -3]} intensity={dark ? 1.8 : 0.5} color="#a9b4c2" />
      <Floor y={-0.12} dark={dark} />
      <group ref={deck}>
        <Slab size={[3, 0.3, 2.2]} r={0.07} position-y={DECK - 0.15}><meshStandardMaterial {...black} /></Slab>
        <mesh rotation-x={-Math.PI / 2} position-y={DECK + 0.002} receiveShadow>
          <planeGeometry args={[2.86, 2.06]} />
          <meshStandardMaterial map={paint} roughness={0.7} />
        </mesh>
        {[-1.28, 1.28].map((x) => (
          <Slab key={x} size={[0.24, 0.2, 0.36]} r={0.04} position={[x, DECK + 0.1, -0.82]}><meshStandardMaterial color={dark ? '#cfd8d9' : '#f4f6f5'} roughness={0.45} /></Slab>
        ))}
      </group>
      <group ref={rocket}>
        <mesh position-y={1.5} castShadow receiveShadow>
          <cylinderGeometry args={[0.24, 0.24, 2.7, 64, 1, true]} />
          <meshStandardMaterial map={skin} roughness={0.4} metalness={0.05} />
        </mesh>
        <mesh position-y={3.04} castShadow><cylinderGeometry args={[0.24, 0.24, 0.38, 64]} /><meshStandardMaterial {...black} /></mesh>
        <mesh position-y={0.1} castShadow><cylinderGeometry args={[0.245, 0.26, 0.14, 64]} /><meshStandardMaterial {...black} /></mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={i ? [Math.cos(i * 1.571) * 0.13, -0.05, Math.sin(i * 1.571) * 0.13] : [0, -0.05, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.062, 0.16, 24, 1, true]} />
            <meshStandardMaterial {...steel} side={THREE.DoubleSide} />
          </mesh>
        ))}
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation-y={(i * Math.PI) / 2 + Math.PI / 4}>
            {/* Grid fin */}
            <group ref={(el) => el && (fins.current[i] = el)} position={[0, 2.98, 0.4]}>
              {[-0.12, -0.04, 0.04, 0.12].map((x) => (
                <mesh key={x} position-x={x} castShadow><boxGeometry args={[0.014, 0.05, 0.27]} /><meshStandardMaterial {...steel} /></mesh>
              ))}
              {[-0.13, -0.04, 0.05, 0.13].map((z) => (
                <mesh key={z} position-z={z} castShadow><boxGeometry args={[0.254, 0.05, 0.014]} /><meshStandardMaterial {...steel} /></mesh>
              ))}
            </group>
            {/* Leg, folded up along the body until it is needed */}
            <group position={[0, 0.16, 0.25]}>
              <group ref={(el) => el && (legs.current[i] = el)}>
                <Slab size={[0.13, 0.82, 0.05]} r={0.022} position-y={0.41}><meshStandardMaterial {...black} /></Slab>
              </group>
            </group>
          </group>
        ))}
        <group ref={flame} position-y={-0.1}>
          <mesh position-y={-0.62} material={plume}><cylinderGeometry args={[0.15, 0.03, 1.24, 40, 1, true]} /></mesh>
        </group>
        <pointLight ref={light} position={[0, -0.3, 0.3]} color={GLOW} distance={4} />
      </group>
      <instancedMesh ref={puffs} args={[null, null, cloud.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color={dark ? '#a9b4c2' : '#dfe5e9'} transparent opacity={0.5} depthWrite={false} roughness={1} />
      </instancedMesh>
    </>
  );
}

const view = { from: [2.2, 3.4, 10], at: [0, 1.84, 0], width: 4.9, height: 5.4 };
export default function Booster() {
  const dark = useDark();
  return (
    <Stage dark={dark} view={view} label="A small rocket booster landing on a deck that follows the cursor">
      <World dark={dark} />
    </Stage>
  );
}
