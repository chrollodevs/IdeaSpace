import { useEffect } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import MindMapCanvas from './components/Canvas/MindMapCanvas';
import Toolbar from './components/Toolbar/Toolbar';
import { useMindMapStore } from './store/mindMapStore';

export default function App() {
  const theme = useMindMapStore((s) => s.theme);
  const fontFamily = useMindMapStore((s) => s.fontFamily);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-font', fontFamily);
  }, [theme, fontFamily]);

  return (
    <ReactFlowProvider>
      <div className="app-container">
        <Toolbar />
        <div className="canvas-wrapper">
          <MindMapCanvas />
        </div>
      </div>
    </ReactFlowProvider>
  );
}
