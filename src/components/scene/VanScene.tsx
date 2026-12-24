import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ESPRINTER_L2H2_SPECS, mm } from '../../data/vanSpecs';
import { CameraPreset, useVanStore } from '../../store/useVanStore';
import { ESprinterShell } from './ESprinterShell';
import { InteriorComponents } from './InteriorComponents';
import { DimensionGuides } from './DimensionGuides';
import { getFloorHeightM, getFloorHeightMm } from './CargoFloor';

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

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const cr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + cr, y);
  ctx.lineTo(x + w - cr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + cr);
  ctx.lineTo(x + w, y + h - cr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
  ctx.lineTo(x + cr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - cr);
  ctx.lineTo(x, y + cr);
  ctx.quadraticCurveTo(x, y, x + cr, y);
  ctx.closePath();
}

function formatFilenameTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(
    date.getHours(),
  )}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function triggerPngDownload(canvas: HTMLCanvasElement, filename: string) {
  const downloadUrl = (url: string, revoke: boolean) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (revoke) {
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  if (typeof canvas.toBlob === 'function') {
    canvas.toBlob((blob) => {
      if (blob) {
        downloadUrl(URL.createObjectURL(blob), true);
      } else {
        downloadUrl(canvas.toDataURL('image/png'), false);
      }
    }, 'image/png');
  } else {
    downloadUrl(canvas.toDataURL('image/png'), false);
  }
}

function ScreenshotCapture() {
  const { gl, scene, camera } = useThree();
  const screenshotRequestCount = useVanStore((s) => s.screenshotRequestCount);
  const lastHandledRef = useRef(useVanStore.getState().screenshotRequestCount);

  useEffect(() => {
    if (screenshotRequestCount === lastHandledRef.current) return;
    lastHandledRef.current = screenshotRequestCount;

    const state = useVanStore.getState();

    // Render synchronously so we always capture the fresh current frame
    gl.render(scene, camera);

    const srcCanvas = gl.domElement;
    const width = srcCanvas.width;
    const height = srcCanvas.height;
    if (width === 0 || height === 0) return;

    const outCanvas = document.createElement('canvas');
    outCanvas.width = width;
    outCanvas.height = height;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(srcCanvas, 0, 0, width, height);

    // Composite crisp dimension callout pills when Dims are enabled
    if (state.showDimensions) {
      const specs = ESPRINTER_L2H2_SPECS[state.floorVariant];
      const floorMm = getFloorHeightMm(
        state.showFloor,
        state.subfloorThickness,
        state.floorMaterial,
      );
      const floorY = mm(floorMm);
      const effectiveHeightMm = specs.interiorHeight - floorMm;
      const L = mm(specs.cargoLength);
      const halfLen = L / 2;
      const W = mm(specs.maxWidth);
      const halfW = W / 2;
      const H = mm(specs.interiorHeight);
      const archZ = mm(specs.wheelArch.centerFromBulkhead);

      const dpr = width / Math.max(1, srcCanvas.clientWidth || width);
      const fontSize = Math.round(11 * dpr);
      const padX = Math.round(7 * dpr);
      const padY = Math.round(4 * dpr);
      const radius = Math.round(5 * dpr);

      const labels: { pos: [number, number, number]; text: string; stroke: string }[] = [
        {
          pos: [halfW + 0.28, 0.02, L / 2 - halfLen],
          text: `${specs.cargoLength.toLocaleString()} mm length`,
          stroke: 'rgba(56, 189, 248, 0.55)',
        },
        {
          pos: [0, 0.02, L + 0.26 - halfLen],
          text: `${specs.maxWidth.toLocaleString()} mm width`,
          stroke: 'rgba(56, 189, 248, 0.55)',
        },
        {
          pos: [0, 0.38, archZ - halfLen],
          text: `${specs.wheelArch.betweenWidth.toLocaleString()} mm between arches`,
          stroke: 'rgba(245, 158, 11, 0.6)',
        },
        {
          pos: [-halfW - 0.24, (floorY + H) / 2, L - halfLen],
          text:
            floorMm > 0
              ? `${effectiveHeightMm.toLocaleString()} mm height (−${floorMm} mm floor)`
              : `${specs.interiorHeight.toLocaleString()} mm height`,
          stroke: 'rgba(56, 189, 248, 0.55)',
        },
      ];

      ctx.font = `500 ${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const item of labels) {
        const projected = new THREE.Vector3(...item.pos).project(camera);
        if (projected.z < -1 || projected.z > 1) continue;

        const sx = (projected.x * 0.5 + 0.5) * width;
        const sy = (-projected.y * 0.5 + 0.5) * height;
        const textW = ctx.measureText(item.text).width;
        const pillW = textW + padX * 2;
        const pillH = fontSize + padY * 2;
        const rx = sx - pillW / 2;
        const ry = sy - pillH / 2;

        if (rx + pillW < 0 || rx > width || ry + pillH < 0 || ry > height) continue;

        drawRoundedRectPath(ctx, rx, ry, pillW, pillH, radius);
        ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
        ctx.fill();
        ctx.lineWidth = Math.max(1, dpr);
        ctx.strokeStyle = item.stroke;
        ctx.stroke();

        ctx.fillStyle = '#7dd3fc';
        ctx.fillText(item.text, sx, sy + 0.5 * dpr);
      }
    }

    const timestamp = formatFilenameTimestamp(new Date());
    const filename = `esprinter-l2h2-${state.layoutPreset}-${state.cameraPreset}-${timestamp}.png`;
    triggerPngDownload(outCanvas, filename);
  }, [gl, scene, camera, screenshotRequestCount]);

  return null;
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
      <ScreenshotCapture />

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
