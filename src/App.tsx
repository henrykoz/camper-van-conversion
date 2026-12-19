import { VanScene } from './components/scene/VanScene';
import { CameraToolbar } from './components/ui/CameraToolbar';
import { ContextMenu } from './components/ui/ContextMenu';
import { LeftSidebar } from './components/ui/LeftSidebar';
import { RightSidebar } from './components/ui/RightSidebar';

export default function App() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950">
      <VanScene />
      <CameraToolbar />
      <LeftSidebar />
      <RightSidebar />
      <ContextMenu />

      {/* Subtle Navigation Hint */}
      <div className="pointer-events-none fixed bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border border-slate-800/80 bg-slate-900/75 px-3.5 py-1 text-[11px] text-slate-400 backdrop-blur-md">
        Left-drag to orbit · Right-drag to pan · Scroll to zoom · Right-click item for options
      </div>
    </main>
  );
}
