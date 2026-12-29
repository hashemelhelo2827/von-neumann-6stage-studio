import { useState, useRef, useEffect } from 'react';
import { DEMO_PROGRAMS } from '../core/demos';
import { formatHex, formatMif } from '../core/assembler';
import { generateVcd } from '../core/vcd';
import { hex } from '../core/isa';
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
    inPort,
    setInPort,
    hwIntCycle,
    triggerHwInt,
    clearHwInt,
    inspectorOpen,
    setInspectorOpen,
    waveformOpen,
    setWaveformOpen,
    theme,
    toggleTheme,
  } = useSimulatorStore();

  const [inDraft, setInDraft] = useState(hex(inPort, 2));
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInDraft(hex(inPort, inPort > 0xff ? 8 : 2));
  }, [inPort]);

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

  const commitInPort = () => {
    const cleaned = inDraft.trim().replace(/^0x/i, '');
    if (/^[0-9a-fA-F]{1,8}$/.test(cleaned)) {
      setInPort(parseInt(cleaned, 16) >>> 0);
    } else {
      setInDraft(hex(inPort, inPort > 0xff ? 8 : 2));
    }
  };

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

  const btnStyle = {
    backgroundColor: 'var(--bg-panel)',
    borderColor: 'var(--border-strong)',
    color: 'var(--text-primary)',
  };

  return (
    <header
      className="flex flex-col shrink-0 border-b select-none"
      style={{ backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)' }}
    >
      <div
        className="flex items-center justify-between gap-3 px-3 h-10 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-baseline gap-2.5 min-w-0 whitespace-nowrap">
          <span className="text-[13px] font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            F26 6-Stage Von Neumann Processor
          </span>
          <span className="hidden lg:inline text-[11px] font-mono" style={{ color: 'var(--text-dim)' }}>
            Cyclone V · 642 ALMs · 84.5 MHz · 4K×32 M10K
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <select
            value={demoId}
            onChange={(e) => selectDemo(e.target.value)}
            aria-label="Demo program"
            className="h-6.5 px-2 rounded-[3px] text-[11.5px] border outline-none cursor-pointer"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            {DEMO_PROGRAMS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.shortName}
              </option>
            ))}
          </select>

          <button
            onClick={toggleDynamicPredict}
            className="h-6.5 px-2 rounded-[3px] text-[11px] font-mono border cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: dynamicPredict ? 'var(--accent)' : 'var(--bg-panel)',
              borderColor: dynamicPredict ? 'var(--accent)' : 'var(--border-strong)',
              color: dynamicPredict ? 'var(--accent-contrast)' : 'var(--text-muted)',
            }}
            title="Toggle Static vs 2-bit Dynamic Branch Predictor"
          >
            {dynamicPredict ? 'Predictor: Dynamic' : 'Predictor: Static'}
          </button>

          <div className="relative" ref={exportRef}>
            <button
              onClick={() => setExportOpen((v) => !v)}
              className="h-6.5 px-2 rounded-[3px] text-[11.5px] border cursor-pointer"
              style={btnStyle}
            >
              Export ▾
            </button>
            {exportOpen && (
              <div
                className="absolute right-0 mt-1 w-36 rounded-[3px] border shadow-sm py-1 z-50"
                style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-strong)' }}
              >
                <button
                  onClick={() => handleExport('vcd')}
                  className="w-full text-left px-3 py-1 text-[11.5px] font-mono cursor-pointer hover:underline flex justify-between"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Waveform</span>
                  <span style={{ color: 'var(--text-dim)' }}>.vcd</span>
                </button>
                <button
                  onClick={() => handleExport('hex')}
                  className="w-full text-left px-3 py-1 text-[11.5px] font-mono cursor-pointer hover:underline flex justify-between"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Image</span>
                  <span style={{ color: 'var(--text-dim)' }}>.hex</span>
                </button>
                <button
                  onClick={() => handleExport('mif')}
                  className="w-full text-left px-3 py-1 text-[11.5px] font-mono cursor-pointer hover:underline flex justify-between"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Quartus</span>
                  <span style={{ color: 'var(--text-dim)' }}>.mif</span>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setWaveformOpen(!waveformOpen)}
            className="h-6.5 px-2 rounded-[3px] text-[11.5px] border cursor-pointer"
            style={{
              backgroundColor: waveformOpen ? 'var(--bg-elevated)' : 'var(--bg-panel)',
              borderColor: 'var(--border-strong)',
              color: waveformOpen ? 'var(--text-primary)' : 'var(--text-dim)',
            }}
          >
            Wave
          </button>

          <button
            onClick={() => setInspectorOpen(!inspectorOpen)}
            className="h-6.5 px-2 rounded-[3px] text-[11.5px] border cursor-pointer"
            style={{
              backgroundColor: inspectorOpen ? 'var(--bg-elevated)' : 'var(--bg-panel)',
              borderColor: 'var(--border-strong)',
              color: inspectorOpen ? 'var(--text-primary)' : 'var(--text-dim)',
            }}
          >
            Inspect
          </button>

          <button
            onClick={toggleTheme}
            className="h-6.5 px-2 rounded-[3px] text-[11.5px] border cursor-pointer"
            style={btnStyle}
          >
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>

          <a
            href="https://github.com/hashemelhelo2827/6-stage-pipelined-VonNeumann-processor"
            target="_blank"
            rel="noreferrer"
            className="h-6.5 px-2 rounded-[3px] text-[11.5px] border flex items-center"
            style={{ ...btnStyle, color: 'var(--text-muted)' }}
          >
            RTL
          </a>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-3 h-9 overflow-x-auto">
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex rounded-[3px] overflow-hidden border" style={{ borderColor: 'var(--border-strong)' }}>
            <button
              onClick={() => setMode('step')}
              className="px-2 h-6 text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: mode === 'step' ? 'var(--accent)' : 'var(--bg-panel)',
                color: mode === 'step' ? 'var(--accent-contrast)' : 'var(--text-muted)',
              }}
            >
              Step
            </button>
            <button
              onClick={() => setMode('auto')}
              className="px-2 h-6 text-[11px] font-medium cursor-pointer border-l"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: mode === 'auto' ? 'var(--accent)' : 'var(--bg-panel)',
                color: mode === 'auto' ? 'var(--accent-contrast)' : 'var(--text-muted)',
              }}
            >
              Auto
            </button>
          </div>

          <button
            onClick={reset}
            title="Reset (R)"
            className="h-6 px-2 rounded-[3px] border text-[11px] cursor-pointer"
            style={btnStyle}
          >
            Reset
          </button>
          <button
            onClick={stepBack}
            disabled={cycleIndex === 0}
            title="Previous Cycle (←)"
            className="h-6 px-2 rounded-[3px] border text-[11px] cursor-pointer disabled:opacity-40"
            style={btnStyle}
          >
            Prev
          </button>
          <button
            onClick={togglePlay}
            title="Play / Pause (Space)"
            className="h-6 px-2.5 rounded-[3px] border text-[11px] font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--accent)',
              borderColor: 'var(--accent)',
              color: 'var(--accent-contrast)',
            }}
          >
            {isPlaying ? 'Pause' : 'Run'}
          </button>
          <button
            onClick={stepForward}
            disabled={cycleIndex >= maxCycle}
            title="Next Cycle (→)"
            className="h-6 px-2 rounded-[3px] border text-[11px] cursor-pointer disabled:opacity-40"
            style={btnStyle}
          >
            Next
          </button>
          <button
            onClick={runToEnd}
            disabled={cycleIndex >= maxCycle}
            title="Run to Halt"
            className="h-6 px-2 rounded-[3px] border text-[11px] cursor-pointer disabled:opacity-40"
            style={btnStyle}
          >
            End
          </button>

          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            aria-label="Playback speed"
            className="h-6 px-1 rounded-[3px] text-[11px] font-mono border outline-none cursor-pointer"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
            <option value={4}>4×</option>
          </select>
        </div>

        <div className="flex items-center gap-2 flex-1 max-w-md min-w-[160px]">
          <span className="text-[11px] font-mono whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
            C{cycleIndex}
            <span style={{ color: 'var(--text-dim)' }}>/{maxCycle}</span>
          </span>
          <input
            type="range"
            min={0}
            max={maxCycle}
            value={cycleIndex}
            onChange={(e) => jumpToCycle(Number(e.target.value))}
            className="w-full cursor-pointer h-1.5"
            style={{ accentColor: 'var(--accent)' }}
            aria-label="Cycle scrubber"
          />
          <span
            className="text-[10.5px] font-mono font-medium whitespace-nowrap"
            style={{
              color: !assembled.ok
                ? 'var(--sig-flush)'
                : snap?.halted
                ? 'var(--sig-wb)'
                : 'var(--text-dim)',
            }}
          >
            {!assembled.ok ? `${assembled.diagnostics.length} ERR` : snap?.halted ? 'HALTED' : 'RUN'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono">
          <label className="flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
            <span>IN</span>
            <input
              type="text"
              value={inDraft}
              onChange={(e) => setInDraft(e.target.value)}
              onBlur={commitInPort}
              onKeyDown={(e) => e.key === 'Enter' && commitInPort()}
              className="w-16 h-6 px-1.5 rounded-[3px] border text-[11px] font-mono outline-none"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
              title="IN_Port hex value"
            />
          </label>

          <div className="flex items-center">
            <button
              onClick={triggerHwInt}
              title={`Trigger HWINT rising edge at cycle ${cycleIndex + 1}`}
              className="h-6 px-2 rounded-[3px] border text-[11px] font-mono cursor-pointer"
              style={{
                backgroundColor: hwIntCycle !== null ? 'var(--bg-elevated)' : 'var(--bg-panel)',
                borderColor: hwIntCycle !== null ? 'var(--sig-flush)' : 'var(--border-strong)',
                color: hwIntCycle !== null ? 'var(--sig-flush)' : 'var(--text-muted)',
              }}
            >
              {hwIntCycle !== null ? `HWINT @C${hwIntCycle}` : 'HWINT'}
            </button>
            {hwIntCycle !== null && (
              <button
                onClick={clearHwInt}
                title="Clear HWINT trigger"
                className="ml-0.5 h-6 px-1.5 rounded-[3px] border text-[11px] cursor-pointer"
                style={btnStyle}
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
