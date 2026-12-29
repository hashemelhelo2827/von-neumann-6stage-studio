import { useEffect } from 'react';
import { TopBar } from './components/TopBar';
import { EditorPane } from './components/EditorPane';
import { ProcessorSchematic } from './components/ProcessorSchematic';
import { InspectorPane } from './components/InspectorPane';
import { WaveformPane } from './components/WaveformPane';
import { FooterBar } from './components/FooterBar';
import { useSimulatorStore } from './store/useSimulatorStore';

export function App() {
  const { isPlaying, speed, stepForward, stepBack, reset, togglePlay, inspectorOpen } =
    useSimulatorStore();

  useEffect(() => {
    if (!isPlaying) return;
    const ms = Math.max(220, Math.round(1200 / speed));
    const id = window.setInterval(() => {
      stepForward();
    }, ms);
    return () => window.clearInterval(id);
  }, [isPlaying, speed, stepForward]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.closest('.monaco-editor'))
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepForward();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBack();
      } else if (e.key === 'r' || e.key === 'R') {
        reset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, stepForward, stepBack, reset]);

  return (
    <div className="flex flex-col w-screen h-screen overflow-hidden">
      <TopBar />
      <main className="flex flex-1 min-h-0 overflow-hidden">
        <div className="w-[300px] lg:w-[330px] shrink-0 h-full overflow-hidden">
          <EditorPane />
        </div>
        <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
          <ProcessorSchematic />
          <WaveformPane />
        </div>
        {inspectorOpen && (
          <div className="w-[248px] xl:w-[272px] shrink-0 h-full overflow-hidden">
            <InspectorPane />
          </div>
        )}
      </main>
      <FooterBar />
    </div>
  );
}
export default App;
