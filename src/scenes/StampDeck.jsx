// The projects as a fanned deck of postage stamps. Drag or swipe to leaf through, click one to open it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { NARROW, Stage, Key, useStagePointer, useTick, damp, clamp, calm, useDark } from './kit.jsx';
import { paintPiece } from '../stamps/piece';
import { stampPiece } from '../stamps/stamp';
import { deck } from '../stamps/deck';

// The front stamp is 2 x 2.5 units and lies exactly on the plane the camera is framed to (z = 0).
// `.deck-front` in global.css repeats these numbers to place the flat stamp on top of it.
const view = { from: [0, 0, 10], at: [0, 0, 0], width: 8.9, height: 3.5, narrow: { from: [0, 0, 10], at: [0, 0, 0], width: 3.5, height: 3.5 } };

/** Paper with a slight curl. Scaling it along z flattens or deepens the curl. */
function useSheet() {
  return useMemo(() => {
    const g = new THREE.PlaneGeometry(2, 2.5, 16, 20);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      p.setZ(i, 0.1 * x * x + 0.05 * (x * 0.5 + y * 0.4) ** 2 - 0.05);
    }
    g.computeVertexNormals();
    return g;
  }, []);
}

/** Where a stamp `d` places from the front rests. */
function pose(d, narrow, out) {
  const s = Math.sign(d);
  const near = Math.min(Math.abs(d), 1);
  const far = Math.max(Math.abs(d) - 1, 0);
  out.x = s * (narrow ? near * 0.78 + far * 0.3 : near * 1.62 + far * 0.5);
  out.y = -near * 0.06 - far * (0.05 + far * 0.02);
  out.z = -near * 0.55 - far * 0.17;
  out.ry = -s * near * 0.2;
  out.rz = -s * (near * 0.055 + far * 0.045);
  out.scale = 1 - near * 0.1;
  out.curl = 0.35 + near * 0.65;
  return out;
}

function Stamps({ textures, items, onDrawn }) {
  const pointer = useStagePointer();
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const narrow = size.width / size.height < NARROW;
  const sheet = useSheet();
  const refs = useRef([]);
  const s = useRef({ down: false, start: 0, lag: 0, lean: 0, drawn: 0, to: {} }).current;

  useTick((t, dt) => {
    const p = pointer.current;
    const n = deck.ids.length;
    const at = deck.ids.indexOf(deck.front);

    // While dragging, the deck follows the pointer; on release it settles on the nearest stamp.
    if (p.down && !s.down) s.start = p.drag;
    const pulled = -((p.drag - s.start) / 2.2) * (narrow ? 1.8 : 3.2);
    if (!p.down && s.down && Math.round(pulled)) {
      deck.step(Math.round(pulled));
      s.lag = pulled - Math.round(pulled);
    }
    s.down = p.down;
    const offset = p.down && !deck.opening ? pulled : 0;
    s.lean = damp(s.lean, clamp((offset - s.lag) * 6, -1, 1), 8, dt);
    s.lag = damp(s.lag, offset, 14, dt);

    items.forEach(({ id }, i) => {
      const m = refs.current[i];
      if (!m) return;
      m.visible = !(deck.handed && deck.opening === id);
      const k = deck.ids.indexOf(id);
      const to = s.to;
      if (k < 0) {
        // Filtered out: slips off the bottom of the page.
        Object.assign(to, { x: m.position.x, y: -4.6, z: -1.6, ry: 0, rz: m.rotation.z, scale: 0.9, curl: 1 });
      } else {
        let d = k - at - s.lag;
        d -= n * Math.ceil(d / n - 0.5); // the deck is a loop: the far end tucks in behind
        if (narrow) d = clamp(d, -3, 3);
        pose(d, narrow, to);
        to.y += calm ? 0 : Math.sin(t * 0.8 + i * 1.3) * 0.018;
        if (id === deck.hover && !p.down) {
          if (k !== at) to.y += 0.22;
          to.curl *= 0.6;
        }
        if (k === at && p.over && !calm) {
          to.ry = p.x * 0.16;
          to.rx = -p.y * 0.1;
        } else to.rx = 0;
        to.ry += s.lean * 0.12;
        if (deck.opening === id) Object.assign(to, { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1, curl: 0.001 });
        else if (deck.opening) Object.assign(to, { x: to.x * 0.8, y: to.y - 0.3, z: to.z - 0.8 });
      }
      const v = calm ? 60 : deck.opening ? 15 : 8;
      m.position.set(damp(m.position.x, to.x, v, dt), damp(m.position.y, to.y, k < 0 ? 5 : v, dt), damp(m.position.z, to.z, v * 1.3, dt));
      m.rotation.set(damp(m.rotation.x, to.rx ?? 0, v, dt), damp(m.rotation.y, to.ry, v, dt), damp(m.rotation.z, to.rz, v, dt));
      const scale = damp(m.scale.x, to.scale, v, dt);
      m.scale.set(scale, scale, damp(m.scale.z, to.curl, v, dt));
    });
    if (s.drawn < 3 && ++s.drawn === 3) onDrawn();
  });

  const over = (id) => (e) => {
    e.stopPropagation();
    if (e.pointerType !== 'mouse') return;
    gl.domElement.style.cursor = 'pointer';
    if (!deck.opening) deck.set({ hover: id });
  };
  const out = (id) => () => {
    gl.domElement.style.cursor = '';
    if (deck.hover === id) deck.set({ hover: null });
  };
  return items.map(({ id }, i) => (
    <mesh
      key={id}
      ref={(m) => (refs.current[i] = m)}
      geometry={sheet}
      position={[0, 0, id === deck.front ? 0 : -0.5 - i * 0.02]}
      castShadow
      receiveShadow
      onPointerOver={over(id)}
      onPointerOut={out(id)}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta < 8) deck.open(id);
      }}
    >
      <meshStandardMaterial map={textures[i]} alphaTest={0.5} alphaToCoverage side={THREE.DoubleSide} roughness={0.85} metalness={0} />
    </mesh>
  ));
}

const canDraw = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
};

/** `items` is a list of StampInfo: { id, name, value }. */
export default function StampDeck({ items }) {
  const dark = useDark();
  const [textures, setTextures] = useState(null);
  useEffect(() => {
    if (!canDraw()) return;
    let made = [];
    let gone = false;
    Promise.all(items.map((info) => paintPiece(stampPiece(info), 900))).then((sheets) => {
      if (gone) return;
      made = sheets.map((c) => {
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      });
      setTextures(made);
    }, console.error);
    return () => {
      gone = true;
      made.forEach((t) => t.dispose());
    };
  }, []);
  // Keep a box on the page: Astro only starts this component once something of it scrolls into view.
  if (!textures) return <div className="stage" aria-hidden="true" />;
  return (
    <Stage dark={dark} view={view} env={[0.5, 0.42]} label="A fanned deck of postage stamps, one for each project. The same projects are listed below.">
      <Key position={[-1.6, 2.6, 9]} intensity={dark ? 1.3 : 1.4} area={6} />
      <mesh position-z={-1.9} receiveShadow>
        <planeGeometry args={[30, 20]} />
        <shadowMaterial opacity={dark ? 0.32 : 0.1} color={dark ? '#000000' : '#1c2321'} />
      </mesh>
      <Stamps textures={textures} items={items} onDrawn={() => deck.set({ ready: true })} />
    </Stage>
  );
}
