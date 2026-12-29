import { useState, useRef, useEffect } from 'react';
import { DEMO_PROGRAMS } from '../core/demos';
import { formatHex, formatMif } from '../core/assembler';
import { generateVcd } from '../core/vcd';
import { useSimulatorStore } from '../store/useSimulatorStore';
import { downloadTextFile } from '../utils/download';

export function TopBar() {
  const {
    demoId,
    selectDemo,
    assembled,
    trace,
    cycleIndex,
    mode,
    setMode,
    isPlaying,
    togglePlay,
    stepBack,
    stepForward,
    reset,
    runToEnd,
    jumpToCycle,
    speed,
    setSpeed,
    dynamicPredict,
    toggleDynamicPredict,
    inspectorOpen,
    setInspectorOpen,
    waveformOpen,
    setWaveformOpen,
    theme,
    toggleTheme,
  } = useSimulatorStore();

  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const maxCycle = Math.max(0, trace.snapshots.length - 1);
  const currentDemo = DEMO_PROGRAMS.find((d) => d.id === demoId);
  const snap = trace.snapshots[cycleIndex];

  const handleExport = (kind: 'vcd' | 'hex' | 'mif') => {
    const stem = currentDemo?.id ?? 'f26_program';
    if (kind === 'vcd') {
      downloadTextFile(`${stem}.vcd`, generateVcd(trace, stem), 'text/plain;charset=utf-8');
    } else if (kind === 'hex') {
      downloadTextFile(`${stem}.hex`, formatHex(assembled.memory), 'text/plain;charset=ascii');
    } else {
      downloadTextFile(`${stem}.mif`, formatMif(assembled.memory), 'text/plain;charset=ascii');
    }
    setExportOpen(false);
  };

  return (
    <header
      className="flex items-center justify-between gap-4 px-4 h-12 shrink-0 border-b select-none"
      style={{ backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)' }}
    >
      {/* Left: Identity + Demo */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <span className="text-[13.5px] font-semibold tracking-tight whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
          F26 CPU
        </span>
        <span className="h-4 w-px" style={{ backgroundColor: 'var(--border-strong)' }} />
        <select
          value={demoId}
          onChange={(e) => selectDemo(e.target.value)}
          aria-label="Demo program"
          className="h-7 px-2 rounded-md text-[12px] font-medium outline-none cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {DEMO_PROGRAMS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.shortName}
            </option>
          ))}
        </select>
      </div>

      {/* Center: Playback Transport + Scrubber */}
      <div className="flex items-center gap-3 flex-1 justify-center min-w-0">
        <div
          className="flex items-center rounded-md p-0.5 shrink-0"
          style={{ backgroundColor: 'var(--bg-elevated)' }}
        >
          <button
            onClick={() => setMode('step')}
            className="px-2.5 h-6 rounded-[4px] text-[11.5px] font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: mode === 'step' ? 'var(--bg-panel)' : 'transparent',
              color: mode === 'step' ? 'var(--text-primary)' : 'var(--text-muted)',
              boxShadow: mode === 'step' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            Step
          </button>
          <button
            onClick={() => setMode('auto')}
            className="px-2.5 h-6 rounded-[4px] text-[11.5px] font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: mode === 'auto' ? 'var(--bg-panel)' : 'transparent',
              color: mode === 'auto' ? 'var(--text-primary)' : 'var(--text-muted)',
              boxShadow: mode === 'auto' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            Auto
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={reset}
            title="Reset (R)"
            className="h-7 px-2 rounded-md text-[11.5px] font-medium cursor-pointer transition-colors"
            style={{ color: 'var(--text-muted)' }}
          >
            Reset
          </button>
          <button
            onClick={stepBack}
            disabled={cycleIndex === 0}
            title="Previous cycle (←)"
            className="h-7 px-2 rounded-md text-[11.5px] font-medium cursor-pointer disabled:opacity-30"
            style={{ color: 'var(--text-primary)', backgroundColor: 'var(--bg-elevated)' }}
          >
            Prev
          </button>
          <button
            onClick={togglePlay}
            title="Run / Pause (Space)"
            className="h-7 px-3.5 rounded-md text-[12px] font-semibold cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)',
            }}
          >
            {isPlaying ? 'Pause' : 'Run'}
          </button>
          <button
            onClick={stepForward}
            disabled={cycleIndex >= maxCycle}
            title="Next cycle (→)"
            className="h-7 px-2 rounded-md text-[11.5px] font-medium cursor-pointer disabled:opacity-30"
            style={{ color: 'var(--text-primary)', backgroundColor: 'var(--bg-elevated)' }}
          >
            Next
          </button>
          <button
            onClick={runToEnd}
            disabled={cycleIndex >= maxCycle}
            title="Jump to end"
            className="h-7 px-2 rounded-md text-[11.5px] font-medium cursor-pointer disabled:opacity-30"
            style={{ color: 'var(--text-muted)' }}
          >
            End
          </button>
        </div>

        <div className="hidden md:flex items-center gap-2 flex-1 max-w-[260px] min-w-[120px]">
          <input
            type="range"
            min={0}
            max={maxCycle}
            value={cycleIndex}
            onChange={(e) => jumpToCycle(Number(e.target.value))}
            className="w-full cursor-pointer h-1"
            style={{ accentColor: 'var(--accent-active)' }}
            aria-label="Cycle scrubber"
          />
          <span className="text-[11px] font-mono whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
            {cycleIndex}/{maxCycle}
          </span>
        </div>

        <button
          onClick={() => {
            const speeds = [0.5, 1, 2, 4];
            const idx = speeds.indexOf(speed);
            setSpeed(speeds[(idx + 1) % speeds.length]);
          }}
          title="Cycle playback speed"
          className="hidden sm:inline-flex items-center justify-center h-7 px-2 rounded-md text-[11px] font-mono cursor-pointer shrink-0 whitespace-nowrap"
          style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
        >
          {speed}×
        </button>
      </div>

      {/* Right: Mode & Drawers */}
      <div className="flex items-center gap-1.5 shrink-0">
        {snap?.halted && (
          <span className="text-[10.5px] font-mono font-semibold px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--sig-wb-bg)', color: 'var(--sig-wb)' }}>
            HALT
          </span>
        )}
        <button
          onClick={toggleDynamicPredict}
          className="h-7 px-2 rounded-md text-[11.5px] font-medium cursor-pointer transition-colors whitespace-nowrap"
          style={{
            backgroundColor: dynamicPredict ? 'var(--sig-data-bg)' : 'transparent',
            color: dynamicPredict ? 'var(--sig-data)' : 'var(--text-muted)',
          }}
          title="Toggle Static vs 2-bit Dynamic Branch Predictor"
        >
          {dynamicPredict ? 'Dynamic 2b' : 'Static'}
        </button>

        <button
          onClick={() => setWaveformOpen(!waveformOpen)}
          className="h-7 px-2 rounded-md text-[11.5px] font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor: waveformOpen ? 'var(--bg-elevated)' : 'transparent',
            color: waveformOpen ? 'var(--text-primary)' : 'var(--text-muted)',
          }}
        >
          Waveform
        </button>

        <button
          onClick={() => setInspectorOpen(!inspectorOpen)}
          className="h-7 px-2 rounded-md text-[11.5px] font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor: inspectorOpen ? 'var(--bg-elevated)' : 'transparent',
            color: inspectorOpen ? 'var(--text-primary)' : 'var(--text-muted)',
          }}
        >
          Inspector
        </button>

        <div className="relative" ref={exportRef}>
          <button
            onClick={() => setExportOpen((v) => !v)}
            className="h-7 px-2 rounded-md text-[11.5px] font-medium cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            Export ▾
          </button>
          {exportOpen && (
            <div
              className="absolute right-0 mt-1.5 w-36 rounded-md border shadow-md py-1 z-50"
              style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-strong)' }}
            >
              {(['vcd', 'hex', 'mif'] as const).map((ext) => (
                <button
                  key={ext}
                  onClick={() => handleExport(ext)}
                  className="w-full text-left px-3 py-1.5 text-[12px] cursor-pointer flex justify-between hover:opacity-75"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>{ext === 'vcd' ? 'Waveform' : ext === 'hex' ? 'HEX Image' : 'Quartus MIF'}</span>
                  <span className="font-mono text-[11px]" style={{ color: 'var(--text-dim)' }}>.{ext}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={toggleTheme}
          className="h-7 px-2 rounded-md text-[11.5px] font-medium cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
        >
          {theme === 'light' ? 'Dark' : 'Light'}
        </button>
      </div>
    </header>
  );
}
