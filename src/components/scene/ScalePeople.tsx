import { RoundedBox } from '@react-three/drei';
import { useVanStore } from '../../store/useVanStore';

export type PeoplePose = 'off' | 'sofa' | 'bed' | 'cab' | 'standing' | 'cooking';

export const PEOPLE_POSE_OPTIONS: { id: PeoplePose; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'sofa', label: 'Sofa' },
  { id: 'bed', label: 'Bed' },
  { id: 'cab', label: 'Cab' },
  { id: 'standing', label: 'Stand' },
  { id: 'cooking', label: 'Cook' },
];

const SILHOUETTE_MAT = {
  color: '#38bdf8',
  roughness: 0.45,
  metalness: 0.05,
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
};

/**
 * Architectural 1:1 scale mannequin silhouette (default adult ≈ 1,750 mm / 5'9").
 * Local origin is on the floor between the feet (standing), beneath the pelvis (seated),
 * or centered under the back (lying). Faces +Z by default.
 */
function PersonSilhouette({
  pose,
  position,
  rotation = [0, 0, 0],
  scale = 1,
}: {
  pose: 'standing' | 'seated' | 'lying' | 'cooking';
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  if (pose === 'lying') {
    // Oriented flat along +Z (head at -Z, feet at +Z)
    return (
      <group position={position} rotation={rotation} scale={scale}>
        {/* Head */}
        <mesh position={[0, 0.11, -0.74]}>
          <sphereGeometry args={[0.105, 14, 14]} />
          <meshStandardMaterial {...SILHOUETTE_MAT} />
        </mesh>
        {/* Torso */}
        <RoundedBox args={[0.38, 0.18, 0.56]} radius={0.07} smoothness={2} position={[0, 0.095, -0.3]}>
          <meshStandardMaterial {...SILHOUETTE_MAT} />
        </RoundedBox>
        {/* Hips */}
        <RoundedBox args={[0.34, 0.16, 0.24]} radius={0.06} smoothness={2} position={[0, 0.085, 0.08]}>
          <meshStandardMaterial {...SILHOUETTE_MAT} />
        </RoundedBox>
        {/* Arms resting along the sides of the torso */}
        {([-0.235, 0.235] as const).map((ax) => (
          <RoundedBox
            key={ax}
            args={[0.09, 0.09, 0.56]}
            radius={0.04}
            smoothness={2}
            position={[ax, 0.085, -0.18]}
          >
            <meshStandardMaterial {...SILHOUETTE_MAT} />
          </RoundedBox>
        ))}
        {/* Legs */}
        {([-0.095, 0.095] as const).map((lx) => (
          <RoundedBox
            key={lx}
            args={[0.13, 0.13, 0.72]}
            radius={0.05}
            smoothness={2}
            position={[lx, 0.07, 0.52]}
          >
            <meshStandardMaterial {...SILHOUETTE_MAT} />
          </RoundedBox>
        ))}
      </group>
    );
  }

  if (pose === 'seated') {
    // Origin at seat surface center; torso rises +Y, thighs extend +Z, shins drop -Y
    return (
      <group position={position} rotation={rotation} scale={scale}>
        {/* Pelvis / hips */}
        <RoundedBox args={[0.36, 0.15, 0.26]} radius={0.06} smoothness={2} position={[0, 0.075, 0]}>
          <meshStandardMaterial {...SILHOUETTE_MAT} />
        </RoundedBox>
        {/* Torso */}
        <RoundedBox args={[0.38, 0.5, 0.2]} radius={0.07} smoothness={2} position={[0, 0.36, -0.02]}>
          <meshStandardMaterial {...SILHOUETTE_MAT} />
        </RoundedBox>
        {/* Head */}
        <mesh position={[0, 0.74, -0.02]}>
          <sphereGeometry args={[0.105, 14, 14]} />
          <meshStandardMaterial {...SILHOUETTE_MAT} />
        </mesh>
        {/* Bent arms resting naturally on the lap / thighs */}
        {([-0.235, 0.235] as const).map((ax) => (
          <group key={ax} position={[ax, 0.56, -0.02]} rotation={[-0.18, 0, 0]}>
            <RoundedBox
              args={[0.088, 0.29, 0.088]}
              radius={0.038}
              smoothness={2}
              position={[0, -0.145, 0]}
            >
              <meshStandardMaterial {...SILHOUETTE_MAT} />
            </RoundedBox>
            <group position={[0, -0.28, 0.01]} rotation={[0.18, 0, 0]}>
              <RoundedBox
                args={[0.076, 0.076, 0.29]}
                radius={0.032}
                smoothness={2}
                position={[-Math.sign(ax) * 0.035, -0.02, 0.13]}
                rotation={[0, -Math.sign(ax) * 0.22, 0]}
              >
                <meshStandardMaterial {...SILHOUETTE_MAT} />
              </RoundedBox>
            </group>
          </group>
        ))}
        {/* Thighs */}
        {([-0.095, 0.095] as const).map((lx) => (
          <group key={lx}>
            <RoundedBox
              args={[0.13, 0.13, 0.42]}
              radius={0.05}
              smoothness={2}
              position={[lx, 0.08, 0.24]}
            >
              <meshStandardMaterial {...SILHOUETTE_MAT} />
            </RoundedBox>
            {/* Shins */}
            <RoundedBox
              args={[0.115, 0.42, 0.115]}
              radius={0.045}
              smoothness={2}
              position={[lx, -0.16, 0.4]}
            >
              <meshStandardMaterial {...SILHOUETTE_MAT} />
            </RoundedBox>
          </group>
        ))}
      </group>
    );
  }

  // Cooking pose (standing slightly leaned toward counter with forearms raised over worktop)
  if (pose === 'cooking') {
    return (
      <group position={position} rotation={rotation} scale={scale}>
        {/* Legs */}
        {([-0.095, 0.095] as const).map((lx) => (
          <RoundedBox
            key={lx}
            args={[0.13, 0.86, 0.13]}
            radius={0.05}
            smoothness={2}
            position={[lx, 0.43, 0]}
          >
            <meshStandardMaterial {...SILHOUETTE_MAT} />
          </RoundedBox>
        ))}
        {/* Torso tilted slightly forward toward the worktop */}
        <RoundedBox
          args={[0.38, 0.56, 0.2]}
          radius={0.07}
          smoothness={2}
          position={[0, 1.14, 0.04]}
          rotation={[0.14, 0, 0]}
        >
          <meshStandardMaterial {...SILHOUETTE_MAT} />
        </RoundedBox>
        {/* Bent arms pivoted cleanly at the shoulder -> elbow -> forearm over counter */}
        {([-0.235, 0.235] as const).map((ax) => (
          <group key={ax} position={[ax, 1.34, 0.05]} rotation={[-0.48, 0, 0]}>
            {/* Upper arm extending down from shoulder */}
            <RoundedBox
              args={[0.09, 0.29, 0.09]}
              radius={0.038}
              smoothness={2}
              position={[0, -0.145, 0]}
            >
              <meshStandardMaterial {...SILHOUETTE_MAT} />
            </RoundedBox>
            {/* Elbow pivot at bottom of upper arm; forearm bends forward over countertop */}
            <group position={[0, -0.27, 0]} rotation={[0.48, 0, 0]}>
              <RoundedBox
                args={[0.078, 0.078, 0.31]}
                radius={0.034}
                smoothness={2}
                position={[-Math.sign(ax) * 0.025, 0, 0.14]}
                rotation={[0, -Math.sign(ax) * 0.18, 0]}
              >
                <meshStandardMaterial {...SILHOUETTE_MAT} />
              </RoundedBox>
            </group>
          </group>
        ))}
        {/* Head looking slightly down toward the worktop */}
        <mesh position={[0, 1.59, 0.1]} rotation={[0.25, 0, 0]}>
          <sphereGeometry args={[0.108, 14, 14]} />
          <meshStandardMaterial {...SILHOUETTE_MAT} />
        </mesh>
      </group>
    );
  }

  // Standing adult (total height ≈ 1.75 m)
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Legs */}
      {([-0.095, 0.095] as const).map((lx) => (
        <RoundedBox
          key={lx}
          args={[0.13, 0.86, 0.13]}
          radius={0.05}
          smoothness={2}
          position={[lx, 0.43, 0]}
        >
          <meshStandardMaterial {...SILHOUETTE_MAT} />
        </RoundedBox>
      ))}
      {/* Torso */}
      <RoundedBox args={[0.38, 0.56, 0.2]} radius={0.07} smoothness={2} position={[0, 1.15, 0]}>
        <meshStandardMaterial {...SILHOUETTE_MAT} />
      </RoundedBox>
      {/* Arms */}
      {([-0.245, 0.245] as const).map((ax) => (
        <RoundedBox
          key={ax}
          args={[0.095, 0.54, 0.095]}
          radius={0.04}
          smoothness={2}
          position={[ax, 1.1, 0]}
        >
          <meshStandardMaterial {...SILHOUETTE_MAT} />
        </RoundedBox>
      ))}
      {/* Head */}
      <mesh position={[0, 1.62, 0]}>
        <sphereGeometry args={[0.108, 14, 14]} />
        <meshStandardMaterial {...SILHOUETTE_MAT} />
      </mesh>
    </group>
  );
}

/**
 * Interactive 1:1 scale people silhouettes for Long Twin and Front L-Lounge layouts.
 * Rendered inside the floorY-shifted interior group.
 */
export function ScalePeople({ floorY }: { floorY: number }) {
  const {
    layoutPreset,
    driveSide,
    peoplePose,
    rearFacing,
    showHangingBunk,
    hangingBunkFolded,
  } = useVanStore();

  if (
    peoplePose === 'off' ||
    (layoutPreset !== 'lengthwise-twin' && layoutPreset !== 'front-lounge')
  ) {
    return null;
  }

  const driverSign = driveSide === 'RHD' ? 1 : -1;
  const passengerSign = driveSide === 'RHD' ? -1 : 1;
  const TALL_SCALE = 1.85 / 1.75; // 1.85 m (~6'1") tall adult relative to 1.75 m base silhouette
  const bunkOpen = showHangingBunk && !hangingBunkFolded;
  const isFrontLounge = layoutPreset === 'front-lounge';
  const bunkSideSign: 1 | -1 = isFrontLounge
    ? driveSide === 'RHD'
      ? 1
      : -1
    : driveSide === 'RHD'
      ? -1
      : 1;
  const bunkTopY = 1.16 + 0.046 + 0.09; // bunk frame bottom + frame + mattress = 1.296 m

  if (peoplePose === 'cab') {
    const cabSeatTopY = 0.52 - floorY;
    return (
      <group name="scale-people-cab">
        {/* Driver seat (1.85 m tall adult) */}
        <PersonSilhouette
          pose="seated"
          position={[driverSign * 0.44, cabSeatTopY, -0.58]}
          rotation={[0, rearFacing.driver ? 0 : Math.PI, 0]}
          scale={TALL_SCALE}
        />
        {/* Passenger bench seat */}
        <PersonSilhouette
          pose="seated"
          position={[passengerSign * 0.38, cabSeatTopY, -0.58]}
          rotation={[0, rearFacing.bench ? 0 : Math.PI, 0]}
        />
      </group>
    );
  }

  if (peoplePose === 'standing') {
    return (
      <group name="scale-people-standing">
        <PersonSilhouette
          pose="standing"
          position={isFrontLounge ? [0, 0, 2.35] : [0.16, 0, 0.92]}
          rotation={[0, isFrontLounge ? Math.PI : Math.PI * 0.5, 0]}
          scale={TALL_SCALE}
        />
      </group>
    );
  }

  if (peoplePose === 'cooking') {
    // Face directly into the kitchen galley counter/sink/hob (1.85 m tall adult)
    if (isFrontLounge) {
      const kSide = driveSide === 'RHD' ? -1 : 1;
      return (
        <group name="scale-people-cooking-front">
          <PersonSilhouette
            pose="cooking"
            position={[kSide * 0.06, 0, 2.35]}
            rotation={[0, kSide * (Math.PI / 2), 0]}
            scale={TALL_SCALE}
          />
        </group>
      );
    }
    const galleySide = driveSide === 'RHD' ? 1 : -1;
    return (
      <group name="scale-people-cooking-twin">
        <PersonSilhouette
          pose="cooking"
          position={[galleySide * 0.06, 0, 0.95]}
          rotation={[0, galleySide === 1 ? Math.PI / 2 : -Math.PI / 2, 0]}
          scale={TALL_SCALE}
        />
      </group>
    );
  }

  if (layoutPreset === 'lengthwise-twin') {
    if (peoplePose === 'sofa') {
      return (
        <group name="scale-people-sofa-twin">
          <PersonSilhouette
            pose="seated"
            position={[-0.5, 0.5, 2.1]}
            rotation={[0, Math.PI / 2, 0]}
            scale={TALL_SCALE}
          />
          <PersonSilhouette
            pose="seated"
            position={[0.5, 0.5, 2.5]}
            rotation={[0, -Math.PI / 2, 0]}
          />
        </group>
      );
    }
    // Bed pose (1.85 m + 1.65 m on twin benches/double bed + 1 on hanging bunk when open)
    return (
      <group name="scale-people-bed-twin">
        <PersonSilhouette
          pose="lying"
          position={[-0.38, 0.5, 2.35]}
          rotation={[0, Math.PI, 0]}
          scale={TALL_SCALE}
        />
        <PersonSilhouette
          pose="lying"
          position={[0.38, 0.5, 2.35]}
          rotation={[0, Math.PI, 0]}
          scale={0.94}
        />
        {bunkOpen && (
          <PersonSilhouette
            pose="lying"
            position={[bunkSideSign * 0.49, bunkTopY, 2.4]}
            rotation={[0, Math.PI, 0]}
            scale={0.9}
          />
        )}
      </group>
    );
  }

  // Front L-Lounge
  if (peoplePose === 'sofa') {
    return (
      <group name="scale-people-sofa-front">
        <PersonSilhouette
          pose="seated"
          position={[bunkSideSign * 0.5, 0.54, 1.15]}
          rotation={[0, bunkSideSign === 1 ? -Math.PI / 2 : Math.PI / 2, 0]}
          scale={TALL_SCALE}
        />
        <PersonSilhouette pose="seated" position={[0, 0.54, 0.52]} rotation={[0, 0, 0]} />
      </group>
    );
  }

  // Front L-Lounge bed pose (shifted slightly toward solid wall so feet clear extended kitchen)
  return (
    <group name="scale-people-bed-front">
      <PersonSilhouette
        pose="lying"
        position={[bunkSideSign * 0.42, 0.54, 1.02]}
        scale={TALL_SCALE}
      />
      <PersonSilhouette
        pose="lying"
        position={[-bunkSideSign * 0.16, 0.54, 1.02]}
        scale={0.94}
      />
      {bunkOpen && (
        <PersonSilhouette
          pose="lying"
          position={[bunkSideSign * 0.49, bunkTopY, 1.005]}
          scale={0.9}
        />
      )}
    </group>
  );
}
