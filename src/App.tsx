import { useEffect } from 'react';
import { VanScene } from './components/scene/VanScene';
import { CameraToolbar } from './components/ui/CameraToolbar';
import { ContextMenu } from './components/ui/ContextMenu';
import { InspectorPanel } from './components/ui/InspectorPanel';
import { LiveActionDock } from './components/ui/LiveActionDock';
import { WorkbenchSidebar } from './components/ui/WorkbenchSidebar';
import { CameraPreset, useVanStore } from './store/useVanStore';

const CAMERA_KEY_MAP: Record<string, CameraPreset> = {
  '1': 'perspective',
  '2': 'top',
  '3': 'left',
  '4': 'right',
  '5': 'rear',
  '6': 'interior',
};

export default function App() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const state = useVanStore.getState();

      if (e.key === 'Escape') {
        if (state.contextMenu) state.closeContextMenu();
        if (state.selectedComponentId) state.selectComponent(null);
        if (state.uiHidden) state.setUiHidden(false);
        return;
      }

      const preset = CAMERA_KEY_MAP[e.key];
      if (preset) {
        state.setCameraPreset(preset);
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'g') {
        state.setShowGrid(!state.showGrid);
      } else if (lower === 'd') {
        state.setShowDimensions(!state.showDimensions);
      } else if (lower === 'h') {
        state.setUiHidden(!state.uiHidden);
      } else if (lower === 'p') {
        state.requestScreenshot();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950">
      <VanScene />
      <CameraToolbar />
      <WorkbenchSidebar />
      <InspectorPanel />
      <LiveActionDock />
      <ContextMenu />
    </main>
  );
}
