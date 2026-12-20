import { useMemo } from 'react';
import * as THREE from 'three';
import { ShellVisibilityMode } from '../../store/useVanStore';

/**
 * Rounded-rectangle slab: the rectangle lies in the Z-Y plane (length along Z,
 * height along Y) and its thickness runs along X (the wall normal), centred on the origin.
 */
function createRoundedRectSlab(
  length: number,
  height: number,
  radius: number,
  depth: number,
): THREE.BufferGeometry {
  const hl = length / 2;
  const hh = height / 2;
  const r = Math.min(radius, hl, hh);
  const s = new THREE.Shape();
  s.moveTo(-hl + r, -hh);
  s.lineTo(hl - r, -hh);
  s.quadraticCurveTo(hl, -hh, hl, -hh + r);
  s.lineTo(hl, hh - r);
  s.quadraticCurveTo(hl, hh, hl - r, hh);
  s.lineTo(-hl + r, hh);
  s.quadraticCurveTo(-hl, hh, -hl, hh - r);
  s.lineTo(-hl, -hh + r);
  s.quadraticCurveTo(-hl, -hh, -hl + r, -hh);

  const geom = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
  geom.rotateY(Math.PI / 2);
  geom.translate(-depth / 2, 0, 0);
  return geom;
}

/** Privacy-tint film: dark smoke with a cool cast, still see-through. */
export const TINTED_GLASS = {
  color: '#1e293b',
  roughness: 0.06,
  metalness: 0.45,
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
  side: THREE.DoubleSide as THREE.Side,
};

/** Same glass stack as the windshield, with a lighter factory-style tint. */
export const SIDE_GLASS = {
  ...TINTED_GLASS,
  color: '#334155',
  opacity: 0.28,
  metalness: 0.25,
};

/** Clear bonded pane — see-through with a faint cool reflection. */
export const CLEAR_GLASS = {
  ...TINTED_GLASS,
  color: '#c5d4e3',
  opacity: 0.14,
  metalness: 0.12,
  roughness: 0.04,
};

interface VanWindowProps {
  position: [number, number, number];
  /** Rotation about Z so the window follows the inward lean of the upper wall */
  angle: number;
  length: number;
  height: number;
  /** Wall thickness — the glass passes through the wall so it is visible inside and out */
  depth: number;
  mode: ShellVisibilityMode;
  /** Cargo openings use clear glass; cab-style uses a light privacy tint. */
  glass?: 'clear' | 'tinted';
  /** Optional bonded sliding-pane opening cutout (e.g. VanPimps 800×270 universal window: 355×151 mm). */
  slider?: {
    length: number;
    height: number;
  };
}

/**
 * Bonded / CR Laurence-style flush van window with black ceramic frit border.
 */
export function VanWindow({
  position,
  angle,
  length,
  height,
  depth,
  mode,
  glass = 'tinted',
  slider,
}: VanWindowProps) {
  const frameGeom = useMemo(
    () => createRoundedRectSlab(length + 0.07, height + 0.07, 0.08, depth + 0.008),
    [length, height, depth],
  );
  const glassGeom = useMemo(
    () => createRoundedRectSlab(length, height, 0.06, depth + 0.018),
    [length, height, depth],
  );
  const sliderFrameGeom = useMemo(() => {
    if (!slider) return null;
    const outer = new THREE.Shape();
    const hl = slider.length / 2 + 0.014;
    const hh = slider.height / 2 + 0.014;
    const r = Math.min(0.025, hl, hh);
    outer.moveTo(-hl + r, -hh);
    outer.lineTo(hl - r, -hh);
    outer.quadraticCurveTo(hl, -hh, hl, -hh + r);
    outer.lineTo(hl, hh - r);
    outer.quadraticCurveTo(hl, hh, hl - r, hh);
    outer.lineTo(-hl + r, hh);
    outer.quadraticCurveTo(-hl, hh, -hl, hh - r);
    outer.lineTo(-hl, -hh + r);
    outer.quadraticCurveTo(-hl, -hh, -hl + r, -hh);

    const hole = new THREE.Path();
    const ihl = slider.length / 2;
    const ihh = slider.height / 2;
    const ir = Math.min(0.018, ihl, ihh);
    hole.moveTo(-ihl + ir, -ihh);
    hole.lineTo(ihl - ir, -ihh);
    hole.quadraticCurveTo(ihl, -ihh, ihl, -ihh + ir);
    hole.lineTo(ihl, ihh - ir);
    hole.quadraticCurveTo(ihl, ihh, ihl - ir, ihh);
    hole.lineTo(-ihl + ir, ihh);
    hole.quadraticCurveTo(-ihl, ihh, -ihl, ihh - ir);
    hole.lineTo(-ihl, -ihh + ir);
    hole.quadraticCurveTo(-ihl, -ihh, -ihl + ir, -ihh);
    outer.holes.push(hole);

    const geom = new THREE.ExtrudeGeometry(outer, {
      depth: depth + 0.026,
      bevelEnabled: false,
      curveSegments: 6,
    });
    geom.rotateY(Math.PI / 2);
    geom.translate(-(depth + 0.026) / 2, 0, 0);
    return geom;
  }, [slider, depth]);

  const xray = mode === 'xray';
  const pane = glass === 'clear' ? CLEAR_GLASS : SIDE_GLASS;
  const sliderOffsetZ = slider ? -length * 0.14 : 0;

  return (
    <group position={position} rotation={[0, 0, angle]}>
      <mesh geometry={frameGeom}>
        <meshStandardMaterial
          color="#0b0f14"
          roughness={0.5}
          transparent={xray}
          opacity={xray ? 0.35 : 1}
          depthWrite={!xray}
        />
      </mesh>
      <mesh geometry={glassGeom} renderOrder={2}>
        {xray ? (
          <meshStandardMaterial {...pane} color="#7dd3fc" opacity={0.18} metalness={0.1} />
        ) : (
          <meshStandardMaterial {...pane} />
        )}
      </mesh>
      {slider && sliderFrameGeom && (
        <group position={[0, 0, sliderOffsetZ]}>
          {/* Sliding opening bezel */}
          <mesh geometry={sliderFrameGeom}>
            <meshStandardMaterial
              color="#0b0f14"
              roughness={0.45}
              metalness={0.2}
              transparent={xray}
              opacity={xray ? 0.45 : 1}
              depthWrite={!xray}
            />
          </mesh>
          {/* Inner vertical slider latch / rail */}
          <mesh position={[0, 0, slider.length / 2 - 0.012]}>
            <boxGeometry args={[depth + 0.032, slider.height, 0.014]} />
            <meshStandardMaterial
              color="#1e293b"
              roughness={0.4}
              metalness={0.35}
              transparent={xray}
              opacity={xray ? 0.45 : 1}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
