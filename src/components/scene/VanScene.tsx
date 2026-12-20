import { useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ESPRINTER_L2H2_SPECS, mm } from '../../data/vanSpecs';
import { CameraPreset, useVanStore } from '../../store/useVanStore';
import { ESprinterShell } from './ESprinterShell';
import { InteriorComponents } from './InteriorComponents';
import { DimensionGuides } from './DimensionGuides';
import { getFloorHeightM } from './CargoFloor';

function getCameraPresets(driveSide: 'LHD' | 'RHD'): Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> {
  // Show the sliding-door side in the default 3/4 front-quarter view
  const doorSideX = driveSide === 'RHD' ? -4.25 : 4.25;
  return {
    perspective: { pos: [doorSideX, 2.3, -3.45], target: [0, 0.85, -0.15] },
    top: { pos: [0, 6.8, -0.25], target: [0, 0.5, -0.25] },
    left: { pos: [-6.1, 1.15, -0.3], target: [0, 0.95, -0.3] },
    right: { pos: [6.1, 1.15, -0.3], target: [0, 0.95, -0.3] },
    rear: { pos: [0, 1.25, 4.7], target: [0, 0.95, 0] },
    interior: { pos: [0.25, 1.35, -1.2], target: [0, 0.85, 1.1] },
  };
}

function CameraRig() {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const cameraPreset = useVanStore((s) => s.cameraPreset);
  const cameraRequestCount = useVanStore((s) => s.cameraRequestCount);
  const driveSide = useVanStore((s) => s.driveSide);

  useEffect(() => {
    const preset = getCameraPresets(driveSide)[cameraPreset];
    if (!preset) return;
    camera.position.set(...preset.pos);
    if (controlsRef.current) {
      controlsRef.current.target.set(...preset.target);
      controlsRef.current.update();
    } else {
      camera.lookAt(...preset.target);
    }
  }, [camera, cameraPreset, cameraRequestCount, driveSide]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={0.6}
      maxDistance={12}
      maxPolarAngle={Math.PI * 0.495}
    />
  );
}

export function VanScene() {
  const floorVariant = useVanStore((s) => s.floorVariant);
  const showGrid = useVanStore((s) => s.showGrid);
  const showFloor = useVanStore((s) => s.showFloor);
  const subfloorThickness = useVanStore((s) => s.subfloorThickness);
  const floorMaterial = useVanStore((s) => s.floorMaterial);
  const selectComponent = useVanStore((s) => s.selectComponent);

  const specs = ESPRINTER_L2H2_SPECS[floorVariant];
  const halfLen = mm(specs.cargoLength) / 2;
  const floorY = getFloorHeightM(showFloor, subfloorThickness, floorMaterial);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [-3.9, 2.25, -2.9], fov: 42, near: 0.05, far: 60 }}
      onPointerMissed={() => selectComponent(null)}
      className="h-full w-full"
    >
      <color attach="background" args={['#0b1120']} />
      <fog attach="fog" args={['#0b1120', 12, 26]} />

      {/* Studio CAD Lighting */}
      <ambientLight intensity={0.65} />
      <hemisphereLight args={['#e2e8f0', '#1e293b', 0.55]} />
      <directionalLight
        position={[5, 8, 4]}
        intensity={1.15}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-4, 4, -4]} intensity={0.4} color="#bae6fd" />

      <CameraRig />

      {/* Center the cargo area around world origin [0, 0, 0] */}
      <group position={[0, 0, -halfLen]}>
        <ESprinterShell />
        <InteriorComponents />
        <DimensionGuides />

        {/* Interior floor 100 mm / 500 mm CAD measurement grid */}
        {showGrid && (
          <Grid
            position={[0, floorY + 0.002, halfLen]}
            args={[mm(specs.maxWidth), mm(specs.cargoLength)]}
            cellSize={0.1}
            cellThickness={0.5}
            cellColor="#475569"
            sectionSize={0.5}
            sectionThickness={1}
            sectionColor="#38bdf8"
            fadeDistance={14}
            infiniteGrid={false}
          />
        )}
      </group>

      {/* Studio ground plane grid & soft contact shadows */}
      <Grid
        position={[0, -0.69, 0]}
        args={[20, 20]}
        cellSize={0.5}
        cellThickness={0.5}
        cellColor="#1e293b"
        sectionSize={2}
        sectionThickness={1}
        sectionColor="#334155"
        fadeDistance={16}
        infiniteGrid
      />
      <ContactShadows
        position={[0, -0.685, 0]}
        opacity={0.45}
        scale={10}
        blur={2.2}
        far={2.5}
      />
    </Canvas>
  );
}
