// Live or Die with Your Best Friend, as a small playable scene: the game's own pixel characters on a misty ridge.
// It plays itself until someone presses Play. Rules: liveordie/game.js. Sprites: liveordie/sprites.js.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Stage, Key, NARROW, useStagePointer, useTick, useDrawn, damp, seeded, calm, useDark } from './kit.jsx';
import { createGame, ROCKS } from './liveordie/game.js';
import { SHEET, SPRITES, DRAGON } from './liveordie/sprites.js';

const PX = 0.05; // world size of one sprite pixel
const POOL = 150;
const BEADS = 36;

/** One flat shape per animation frame, standing on its bottom edge, cut from the shared picture. */
function frameShapes() {
  const shapes = {};
  for (const [name, [x, y, w, h, n]] of Object.entries(SPRITES)) {
    shapes[name] = Array.from({ length: n }, (_, i) => {
      const g = new THREE.PlaneGeometry(w * PX, h * PX);
      g.translate(0, (h * PX) / 2, 0);
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++)
        uv.setXY(k, (x + i * w + 0.1 + uv.getX(k) * (w - 0.2)) / SHEET.w, 1 - (y + 0.1 + (1 - uv.getY(k)) * (h - 0.2)) / SHEET.h);
      return g;
    });
  }
  return shapes;
}

/** The dragon's body is one strip that is bent into a wave every frame. */
function dragonBody() {
  const [x, y, w, h] = SPRITES.dragonBody;
  const g = new THREE.PlaneGeometry(w, h, 72, 1);
  const uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++)
    uv.setXY(k, (x + 0.1 + uv.getX(k) * (w - 0.2)) / SHEET.w, 1 - (y + 0.1 + (1 - uv.getY(k)) * (h - 0.2)) / SHEET.h);
  // From here on x is pixels from the nose, y is pixels above the middle of the body.
  g.translate(DRAGON.body[0] + w / 2, 0, 0);
  g.userData.rest = g.attributes.position.array.slice();
  return g;
}
const wave = (px, t) => Math.sin(t * 5 - px * 0.052) * (1.5 + px * 0.034);

function useKit() {
  return useMemo(() => {
    const map = new THREE.TextureLoader().load(SHEET.src);
    map.colorSpace = THREE.SRGBColorSpace;
    map.magFilter = map.minFilter = THREE.NearestFilter;
    map.generateMipmaps = false;
    const paint = (extra) => new THREE.MeshBasicMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false, ...extra });
    return {
      shapes: frameShapes(),
      body: dragonBody(),
      plain: paint(),
      grey: paint({ color: '#b9bfd0' }),
      flash: paint({ color: new THREE.Color(5, 4.2, 4.2) }),
      soft: paint({ transparent: true, alphaTest: 0.05 }),
    };
  }, []);
}

/** Every sprite on the field, redrawn from the game's state each frame with a fixed set of meshes. */
function Cast({ game }) {
  const kit = useKit();
  const pool = useRef();
  const body = useRef();
  const glows = useRef();
  const sword = useRef();
  const ring = useRef();
  const beads = useRef();
  const glow = useDrawn(64, 64, (g) => {
    const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, 'rgba(255,255,255,1)');
    f.addColorStop(0.4, 'rgba(255,255,255,.35)');
    f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f;
    g.fillRect(0, 0, 64, 64);
  });
  const m4 = useMemo(() => new THREE.Matrix4(), []);

  useTick((clock) => {
    const g = game;
    const meshes = pool.current.children;
    const lights = glows.current.children;
    let n = 0;
    let l = 0;
    const put = (name, frame, x, y, z, { face = -1, size = 1, squash = 1, turn = 0, mat = kit.plain, shadow = true } = {}) => {
      const m = meshes[n++];
      if (!m) return;
      const list = kit.shapes[name];
      m.visible = true;
      m.geometry = list[Math.floor(frame) % list.length];
      m.material = mat;
      m.castShadow = shadow;
      m.position.set(x, y, z);
      m.rotation.z = turn;
      m.scale.set((-face * size) / Math.sqrt(squash), size * squash, 1);
    };
    const shine = (x, y, z, size, color, strength) => {
      const m = lights[l++];
      if (!m) return;
      m.visible = true;
      m.position.set(x, y, z);
      m.scale.setScalar(size);
      m.material.color.set(color);
      m.material.opacity = strength;
    };

    for (const p of g.players) {
      // A stiff-legged hop, the way hopping corpses move: up, over, and a little squash on landing.
      const beat = p.step % 1;
      const hop = p.step ? Math.sin(Math.min(1, beat / 0.8) * Math.PI) : 0;
      const land = p.step ? Math.max(0, beat - 0.8) * 0.7 : 0;
      const breathe = p.step ? 0 : Math.sin(clock * 2.4 + p.id * 2) * 0.012;
      const down = g.mode === 'over' && g.fallen === p.id;
      p.tilt = damp(p.tilt ?? 0, down ? 1.45 * p.face : 0, 7, 0.016);
      const frame = p.step ? [0, 1, 2, 3][Math.floor(beat * 4)] : p.cast > 0 ? 1 : 0;
      put(p.id ? 'green' : 'red', frame, p.x - (p.cast > 0 ? p.face * 0.06 : 0), hop * 0.22 * p.size, p.z, {
        face: p.face, size: p.size, squash: 1 - land + breathe, turn: p.tilt, mat: p.hurt > 0.3 && !down ? kit.flash : kit.plain,
      });
      if (p.spell > 0) shine(p.x, 0.8 * p.size, p.z - 0.05, 2.6 * p.size, '#e9c46a', 0.35 + Math.sin(clock * 8) * 0.1);
    }

    for (const e of g.enemies) {
      const biting = e.bite > 0;
      const mat = e.hurt > 0 ? kit.flash : e.kind === 'wolf' && e.prey ? kit.grey : kit.plain;
      const y = e.kind === 'ghost' ? 0.28 + Math.sin(clock * 3 + e.seed) * 0.12 : biting ? Math.sin((e.bite / 0.45) * Math.PI) * 0.18 : 0;
      put(e.kind + (biting ? 'Bite' : ''), biting ? (1 - e.bite / 0.45) * 3.9 : clock * (e.kind === 'ghost' ? 7 : 9) + e.seed, e.x, y, e.z, { face: e.face, size: e.size, mat });
      if (e.elite) shine(e.x, 0.8, e.z - 0.06, 3, '#e5484d', 0.4);
    }

    for (const s of g.shots) {
      put(s.foe ? 'dragonFire' : 'fire', s.t * 14, s.x, s.y - 0.32, s.z, { face: s.dir, size: s.foe ? 1.15 : 0.8, shadow: false });
      shine(s.x, s.y, s.z - 0.04, s.foe ? 2.4 : 1.7, s.foe ? '#ff8a3d' : '#8a5cff', 0.55);
      shine(s.x, 0.03, s.z, s.foe ? 1.6 : 1.1, s.foe ? '#ff8a3d' : '#8a5cff', 0.3);
    }
    for (const o of g.drops) {
      if (o.t > 11 && Math.sin(o.t * 18) > 0.3) continue; // blinks before it goes
      const y = 0.12 + Math.sin(o.t * 3) * 0.07;
      if (o.kind === 'soul') put('soul', o.t * 6, o.x, y, o.z, { size: 0.6, mat: kit.soft });
      else {
        put(o.kind, o.t * 5, o.x, y, o.z, { size: o.kind === 'orb' ? 0.6 : 0.68 });
        shine(o.x, y + 0.4, o.z - 0.05, 1.8, o.kind === 'orb' ? '#7f8cff' : '#e9c46a', 0.5);
      }
    }
    for (const q of g.puffs) if (q.t > 0) shine(q.x, q.y ?? 0.5 * q.size, q.z, q.size * (0.8 + q.t * 3.4), '#dfe8ea', (1 - q.t / 0.5) * 0.7);

    // The dragon: body, legs, jaw and head all ride the same wave.
    const d = g.dragon;
    body.current.visible = !!d;
    if (d) {
      const mat = d.hurt > 0 ? kit.flash : kit.plain;
      const S = PX * 1.04;
      const alt = 1.05 + Math.sin(d.t * 1.7) * 0.12;
      const at = (px) => d.x - d.dir * px * S;
      const pos = kit.body.attributes.position;
      const rest = kit.body.userData.rest;
      for (let k = 0; k < pos.count; k++) pos.array[k * 3 + 1] = rest[k * 3 + 1] + wave(rest[k * 3], d.t);
      pos.needsUpdate = true;
      body.current.material = mat;
      body.current.position.set(d.x, alt, d.z);
      body.current.scale.set(-d.dir * S, S, 1);
      const [hw, hh] = [SPRITES.dragonHead[2], SPRITES.dragonHead[3]];
      const [jw, jh] = [SPRITES.dragonJaw[2], SPRITES.dragonJaw[3]];
      const [aw, ah] = [SPRITES.dragonArm[2], SPRITES.dragonArm[3]];
      const middle = DRAGON.body[1] + SPRITES.dragonBody[3] / 2; // the body's middle line, in picture pixels
      const nod = wave(26, d.t);
      const open = d.mouth > 0 ? 1 : 0.25 + 0.25 * Math.sin(d.t * 4);
      for (const [ax, ay] of DRAGON.arms) {
        const px = ax + aw / 2;
        put('dragonArm', 0, at(px), alt + (middle - ay - ah + wave(px, d.t)) * S, d.z + 0.02, { face: d.dir, size: 1.04, mat, turn: Math.sin(d.t * 5 - ax) * 0.16 });
      }
      put('dragonJaw', 0, at(DRAGON.jaw[0] + jw / 2), alt + (middle - DRAGON.jaw[1] - jh + nod - open * 3.5) * S, d.z + 0.03, { face: d.dir, size: 1.04, mat, turn: d.dir * open * -0.22 });
      put('dragonHead', 0, at(DRAGON.head[0] + hw / 2), alt + (middle - DRAGON.head[1] - hh + nod + open) * S, d.z + 0.04, { face: d.dir, size: 1.04, mat, turn: d.dir * open * 0.07 });
      if (d.mouth > 0) shine(d.x, alt, d.z + 0.05, 2.6, '#ff8a3d', d.mouth);
    }

    const i = g.burner;
    ring.current.visible = !!i && i.on > 0 && i.ring < 1.4;
    if (i && i.on > 0) {
      put('burner', clock * 6, i.x, 0, i.z, { size: 0.8 });
      ring.current.position.set(i.x, 0.03, i.z);
      ring.current.scale.setScalar(0.3 + 1.7 * Math.min(1, i.ring / 0.5));
      ring.current.material.opacity = 0.5 * (1 - i.ring / 1.4);
    }
    const s = g.sword;
    sword.current.visible = !!s && s.swing > 0;
    if (s && s.swing > 0) {
      sword.current.position.set(s.x, 0.6, s.z);
      sword.current.rotation.y = -s.angle;
      const fade = Math.min(1, s.swing * 4, (1.2 - s.swing) * 6);
      sword.current.scale.setScalar(0.55 * fade + 0.001);
    }

    // The rope hangs in a curve when the two are close and pulls straight, and warm, at full length.
    const [a, b] = g.players;
    const sag = Math.max(0, 1 - (g.taut ?? 0.5)) * 0.8;
    for (let k = 0; k < BEADS; k++) {
      const u = k / (BEADS - 1);
      const y = 0.72 * (a.size + (b.size - a.size) * u) - sag * 4 * u * (1 - u) * 0.75;
      m4.makeTranslation(a.x + (b.x - a.x) * u, Math.max(0.05, y), a.z + (b.z - a.z) * u - 0.02);
      beads.current.setMatrixAt(k, m4);
    }
    beads.current.instanceMatrix.needsUpdate = true;
    beads.current.material.color.set('#f3efe2').lerp(WARM, THREE.MathUtils.smoothstep(g.taut ?? 0, 0.86, 1));

    for (; n < meshes.length; n++) meshes[n].visible = false;
    for (; l < lights.length; l++) lights[l].visible = false;
  });

  return (
    <>
      <group ref={pool}>
        {Array.from({ length: POOL }, (_, i) => <mesh key={i} visible={false} frustumCulled={false} />)}
      </group>
      <group ref={glows}>
        {Array.from({ length: POOL }, (_, i) => (
          <mesh key={i} visible={false} renderOrder={2}>
            <planeGeometry />
            <meshBasicMaterial map={glow} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <mesh ref={body} geometry={kit.body} castShadow frustumCulled={false} visible={false} />
      <group ref={sword} visible={false}>
        <mesh geometry={kit.shapes.sword[0]} material={kit.plain} rotation-x={-Math.PI / 2} position={[2.1, 0, 0.58]} castShadow />
      </group>
      <mesh ref={ring} rotation-x={-Math.PI / 2} visible={false} renderOrder={1}>
        <ringGeometry args={[0.93, 1, 64]} />
        <meshBasicMaterial color="#e9c46a" transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <instancedMesh ref={beads} args={[undefined, undefined, BEADS]} castShadow frustumCulled={false}>
        <boxGeometry args={[0.06, 0.06, 0.06]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </>
  );
}
const WARM = new THREE.Color('#ff7a4d');

/** Ink-wash peaks like the pillars of Hunan, in three layers that shift a little with the pointer. */
const HAZE = {
  dark: { sky: ['#10181b', '#24343a', '#58707a'], ridges: ['#4a6069', '#31444b', '#1d2a2f'], moon: '#f1efe4', mist: '88,110,118' },
  light: { sky: ['#c3d0d5', '#dbe3e4', '#eef1ef'], ridges: ['#b3c2c9', '#94a8b1', '#758c97'], moon: '#fffdf6', mist: '238,241,239' },
};
function drawRidge(g, w, h, level, color, mist) {
  const rnd = seeded(41 + level * 97);
  const pillars = Array.from({ length: 34 - level * 6 }, () => ({ c: rnd() * w, r: w * (0.008 + rnd() * (0.012 + level * 0.006)), t: 0.06 + rnd() * rnd() * 0.3, lean: rnd() - 0.5 }));
  // Leave the middle open, so there is distance to look into. Nearer layers open wider.
  for (const p of pillars) p.t *= 0.3 + Math.min(1, Math.abs(p.c / w - 0.5) * (2.8 - level * 0.4)) * 0.95;
  const base = 0.38 + level * 0.025;
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w; x += 2) {
    let y = 0.02 + 0.012 * Math.sin(x * 0.006 + level * 2);
    for (const p of pillars) {
      const u = (x - p.c) / p.r;
      // Steep sides, a domed and slightly lopsided top, and a skirt of rubble at the foot.
      y = Math.max(y, p.t * Math.exp(-(u ** 4) * 0.35) * (1 - 0.12 * u * p.lean - 0.05 * u * u), p.t * 0.45 * Math.exp(-(u * u) * 0.16));
    }
    g.lineTo(x, h * (base - y) - rnd() * 4 - (rnd() > 0.94 ? 5 : 0));
  }
  g.lineTo(w, h);
  const f = g.createLinearGradient(0, h * 0.05, 0, h * (base + 0.03));
  f.addColorStop(0, color);
  f.addColorStop(0.45, color);
  f.addColorStop(1, `rgba(${mist},0)`);
  g.fillStyle = f;
  g.fill();
}
function Mountains({ dark }) {
  const tone = HAZE[dark ? 'dark' : 'light'];
  const pointer = useStagePointer();
  const { camera, size } = useThree();
  const box = useRef();
  const layers = useRef([]);
  const sky = useDrawn(1024, 512, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h * 0.4);
    tone.sky.forEach((c, i) => f.addColorStop(i / 2, c));
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    const [mx, my, r] = [w * 0.69, h * 0.15, h * 0.055];
    const halo = g.createRadialGradient(mx, my, r, mx, my, r * 6);
    halo.addColorStop(0, dark ? 'rgba(241,239,228,.28)' : 'rgba(255,253,246,.8)');
    halo.addColorStop(1, 'rgba(255,253,246,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, h);
    g.fillStyle = tone.moon;
    g.beginPath();
    g.arc(mx, my, r, 0, 7);
    g.fill();
  }, [dark]);
  const ridges = [0, 1, 2].map((i) => useDrawn(2048, 1024, (g, w, h) => drawRidge(g, w, h, i, tone.ridges[i], tone.mist), [dark]));
  // Hung straight in front of the camera, just large enough to fill the view.
  const DIST = 30;
  const tall = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const wide = Math.max(tall * 2, (tall * size.width) / size.height) * 1.06;
  useFrame(() => {
    box.current.position.copy(camera.position);
    box.current.quaternion.copy(camera.quaternion);
  });
  useTick((t, dt) => {
    const x = pointer.current.over ? pointer.current.x : Math.sin(t * 0.12) * 0.5;
    layers.current.forEach((m, i) => (m.position.x = damp(m.position.x, -x * (i + 1) * 0.16, 2.5, dt)));
  });
  return (
    <group ref={box}>
      <mesh position-z={-DIST} renderOrder={-5}>
        <planeGeometry args={[wide, tall * 1.02]} />
        <meshBasicMaterial map={sky} toneMapped={false} depthWrite={false} />
      </mesh>
      {ridges.map((map, i) => (
        <mesh key={i} ref={(m) => m && (layers.current[i] = m)} position-z={-DIST + 1 + i} renderOrder={-4 + i}>
          <planeGeometry args={[wide * 1.04, wide / 2]} />
          <meshBasicMaterial map={map} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** The ridge top: soft ground that fades into the mist, with patches of grass. */
function Ground({ dark }) {
  const map = useDrawn(2048, 1024, (g, w, h) => {
    const rnd = seeded(12);
    g.fillStyle = dark ? '#5f7177' : '#aebdc1';
    g.fillRect(0, 0, w, h);
    g.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      const r = 60 + rnd() * 170;
      const [x, y] = [rnd() * w, rnd() * h];
      const f = g.createRadialGradient(x, y, 0, x, y, r);
      const c = rnd() > 0.5 ? (dark ? '120,142,148' : '208,219,221') : dark ? '58,74,78' : '138,158,165';
      f.addColorStop(0, `rgba(${c},.28)`);
      f.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = f;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 420; i++) {
      const [x, y] = [rnd() * w, rnd() * h];
      g.strokeStyle = dark ? 'rgba(38,52,56,.5)' : 'rgba(74,98,106,.42)';
      g.lineWidth = 2.2;
      for (let k = -1; k < 2; k++) {
        g.beginPath();
        g.moveTo(x + k * 4, y);
        g.lineTo(x + k * 8, y - 12 - rnd() * 9);
        g.stroke();
      }
    }
    // Fade out towards every edge.
    g.globalCompositeOperation = 'destination-in';
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0.05, 'rgba(0,0,0,0)');
    v.addColorStop(0.24, 'rgba(0,0,0,1)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
  }, [dark]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, 1.6]} receiveShadow renderOrder={-1}>
      <planeGeometry args={[30, 15]} />
      <meshStandardMaterial map={map} transparent depthWrite={false} roughness={1} envMapIntensity={0.5} />
    </mesh>
  );
}

function Lantern({ x, z, dark }) {
  const lamp = useRef();
  useTick((t) => (lamp.current.rotation.z = Math.sin(t * 1.3 + x) * 0.07));
  const wood = <meshStandardMaterial color="#39302c" roughness={0.9} />;
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={1.1} castShadow><cylinderGeometry args={[0.035, 0.045, 2.2, 8]} />{wood}</mesh>
      <mesh position={[0.2, 2.12, 0]} castShadow><boxGeometry args={[0.62, 0.05, 0.05]} />{wood}</mesh>
      <group ref={lamp} position={[0.42, 2.1, 0]}>
        <mesh position-y={-0.34} scale={[1, 1.18, 1]} castShadow>
          <sphereGeometry args={[0.19, 20, 14]} />
          <meshStandardMaterial color="#c8483c" emissive="#ff6a3a" emissiveIntensity={dark ? 1.5 : 0.35} roughness={0.7} />
        </mesh>
        <mesh position-y={-0.1}><cylinderGeometry args={[0.09, 0.09, 0.05, 14]} />{wood}</mesh>
        <mesh position-y={-0.58}><cylinderGeometry args={[0.09, 0.09, 0.05, 14]} />{wood}</mesh>
        {dark && <pointLight position={[0, -0.4, 0.35]} color="#ff9a5c" intensity={7} distance={5.5} />}
      </group>
    </group>
  );
}

function World({ dark, game, drag }) {
  const { size, camera } = useThree();
  const narrow = size.width / size.height < NARROW;
  useEffect(() => {
    game.w = narrow ? 2.9 : 6.3;
  }, [game, narrow]);
  // Turns a place on the screen into a place on the ground, for touch and mouse steering.
  useEffect(() => {
    const ray = new THREE.Raycaster();
    const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    drag.current = (x, y) => {
      ray.setFromCamera(new THREE.Vector2(x, y), camera);
      return ray.ray.intersectPlane(ground, new THREE.Vector3());
    };
  }, [camera, drag]);
  useTick((t, dt) => {
    // With reduced motion switched on, nothing moves until the visitor presses Play.
    if (!(calm && game.mode === 'demo')) game.tick(dt);
  });
  return (
    <>
      <Mountains dark={dark} />
      <Key position={[4.5, 8, -5]} intensity={dark ? 2.2 : 2.3} area={9} color={dark ? '#cfe0ea' : '#fff8ec'} />
      <directionalLight position={[-3, 4, 8]} intensity={dark ? 0.5 : 0.7} color="#dfe8ea" />
      <Ground dark={dark} />
      {ROCKS.filter((k) => !narrow || Math.abs(k.x) < 2.9).map((k, i) => (
        <mesh key={i} position={[k.x, k.r * 0.3, k.z]} scale={[k.r * 1.1, k.r * 0.85, k.r * 0.9]} rotation={[0.3, i * 1.9, 0.1]} castShadow receiveShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={dark ? '#56676e' : '#9fb0b7'} roughness={0.95} flatShading />
        </mesh>
      ))}
      <Lantern x={narrow ? -2.7 : -5.6} z={-3.1} dark={dark} />
      {!narrow && <Lantern x={4.6} z={-3.3} dark={dark} />}
      <Cast game={game} />
    </>
  );
}

const view = {
  from: [0, 6.1, 10.6], at: [0, 0.62, -0.25], width: 13.4, height: 6.5,
  narrow: { from: [0, 6.6, 10], at: [0, 0.7, -0.2], width: 6.5, height: 7 },
};

const KEYS = {
  KeyW: [0, 'z', -1], KeyS: [0, 'z', 1], KeyA: [0, 'x', -1], KeyD: [0, 'x', 1],
  ArrowUp: [1, 'z', -1], ArrowDown: [1, 'z', 1], ArrowLeft: [1, 'x', -1], ArrowRight: [1, 'x', 1],
};

export default function LiveOrDie() {
  const dark = useDark();
  const game = useMemo(createGame, []);
  const [hud, setHud] = useState(() => game.hud());
  const box = useRef(null);
  const toGround = useRef(null);
  const held = useRef(new Set());
  const grips = useRef(new Map()); // pointer id: which player it leads
  const playing = hud.mode === 'play';

  useEffect(() => {
    let last = '';
    const sync = () => {
      const now = game.hud();
      const text = JSON.stringify(now);
      if (text !== last) setHud(now);
      last = text;
    };
    const timer = setInterval(sync, 120);
    const away = () => document.hidden && game.pause();
    document.addEventListener('visibilitychange', away);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', away);
    };
  }, [game]);

  const steer = () => {
    for (const p of game.players) p.keys = { x: 0, z: 0 };
    for (const code of held.current) {
      const [who, axis, by] = KEYS[code];
      game.players[who].keys[axis] += by;
    }
  };
  const letGo = () => {
    held.current.clear();
    grips.current.clear();
    game.pause();
    setHud(game.hud());
  };
  const play = () => {
    if (game.mode === 'paused') game.resume();
    else game.start();
    held.current.clear();
    setHud(game.hud());
    box.current.focus({ preventScroll: true });
  };
  const onKey = (e) => {
    if (game.mode !== 'play') return;
    if (e.code === 'Escape') return letGo();
    if (!KEYS[e.code] || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); // the arrow keys would scroll the page
    if (e.type === 'keydown') held.current.add(e.code);
    else held.current.delete(e.code);
    steer();
  };
  const spot = (e) => {
    const r = box.current.getBoundingClientRect();
    return toGround.current?.(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  };
  const grab = (e) => {
    if (game.mode !== 'play' || e.target.closest('button')) return;
    const at = spot(e);
    if (!at) return;
    const taken = [...grips.current.values()];
    const free = game.players.filter((p) => !taken.includes(p.id));
    if (!free.length) return;
    const p = free.reduce((a, b) => (Math.hypot(a.x - at.x, a.z - at.z) <= Math.hypot(b.x - at.x, b.z - at.z) ? a : b));
    grips.current.set(e.pointerId, p.id);
    p.goal = at;
  };
  const lead = (e) => {
    const id = grips.current.get(e.pointerId);
    if (id !== undefined) game.players[id].goal = spot(e);
  };
  const drop = (e) => {
    const id = grips.current.get(e.pointerId);
    if (id !== undefined) game.players[id].goal = null;
    grips.current.delete(e.pointerId);
  };

  const ended = hud.mode === 'over';
  return (
    <div
      ref={box}
      className="lod"
      data-mode={hud.mode}
      tabIndex={playing ? 0 : -1}
      role="group"
      aria-label="Live or Die, a small playable scene. W A S D moves the red corpse, the arrow keys move the green one, Escape pauses."
      onKeyDown={onKey}
      onKeyUp={onKey}
      onBlur={(e) => !box.current.contains(e.relatedTarget) && game.mode === 'play' && letGo()}
      onPointerDown={grab}
      onPointerMove={lead}
      onPointerUp={drop}
      onPointerCancel={drop}
      onPointerLeave={drop}
    >
      <Stage dark={dark} view={view} env={[0.8, 0.45]} label="Two hopping corpses, one in red and one in green, tied together by a rope and throwing fire at wolves, ghosts and a dragon on a misty mountain ridge">
        <World dark={dark} game={game} drag={toGround} />
      </Stage>
      {hud.mode !== 'demo' && (
        <div className="lod-hud">
          {['Red', 'Green'].map((name, i) => (
            <div key={name} className="lod-life" data-who={i}>
              <span>{name}{hud.auto[i] && playing ? ' · auto' : ''}</span>
              <i role="meter" aria-label={`${name} health`} aria-valuenow={hud.hp[i]} aria-valuemin={0} aria-valuemax={100}><b style={{ width: `${hud.hp[i]}%` }} /></i>
            </div>
          ))}
          <div className="lod-score">
            <strong>{hud.score}</strong>
            <span>Level {hud.level}</span>
            <i><b style={{ width: `${hud.exp}%` }} /></i>
          </div>
        </div>
      )}
      {hud.dragon > 0 && <div className="lod-boss"><span>Dragon</span><i><b style={{ width: `${hud.dragon}%` }} /></i></div>}
      <p className="lod-toast" data-on={!!hud.toast && !ended} aria-live="polite">{hud.mode !== 'demo' && !ended ? hud.toast : ''}</p>
      {!playing && (
        <div className="lod-menu">
          {ended && <p><b>{hud.fallen ? 'Green' : 'Red'} fell, so both are lost.</b> You scored {hud.score}.</p>}
          {hud.mode === 'paused' && <p><b>Paused</b></p>}
          <button type="button" className="lod-play" onClick={play}>{ended ? 'Play again' : hud.mode === 'paused' ? 'Resume' : 'Play'}</button>
          {!ended && <p className="lod-how">
            <span className="by-key"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> red <em /> <kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd> green</span>
            <span className="by-touch">Drag a corpse to lead it. Two fingers lead both.</span>
          </p>}
        </div>
      )}
    </div>
  );
}
