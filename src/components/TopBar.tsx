import { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  FastForward,
  Download,
  PanelRight,
  Activity,
  Sun,
  Moon,
  Zap,
  X,
  Github,
} from 'lucide-react';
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

  return (
    <header
      className="flex flex-col shrink-0 border-b select-none"
      style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
    >
      <div className="flex items-center justify-between gap-3 px-3 h-11 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
            <span className="w-1 h-4 rounded-xs" style={{ background: 'var(--stage-if)' }} />
            <span className="w-1 h-4 rounded-xs" style={{ background: 'var(--stage-id)' }} />
            <span className="w-1 h-4 rounded-xs" style={{ background: 'var(--stage-ex1)' }} />
            <span className="w-1 h-4 rounded-xs" style={{ background: 'var(--stage-ex2)' }} />
            <span className="w-1 h-4 rounded-xs" style={{ background: 'var(--stage-mem)' }} />
            <span className="w-1 h-4 rounded-xs" style={{ background: 'var(--stage-wb)' }} />
          </div>
          <span className="text-sm font-semibold tracking-tight whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
            F26 6-Stage CPU Studio
          </span>
          <span
            className="hidden xl:inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap border"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            642 ALMs · 84.5 MHz · 4K×32 M10K
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={demoId}
            onChange={(e) => selectDemo(e.target.value)}
            aria-label="Demo program"
            className="h-7 px-2 rounded text-xs font-medium border outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {DEMO_PROGRAMS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.shortName}
              </option>
            ))}
          </select>

          <button
            onClick={toggleDynamicPredict}
            title="Switch between Static (default Cyclone V ranking) and 2-bit Dynamic Branch Predictor"
            className="h-7 px-2.5 rounded text-[11px] font-mono font-medium border transition-colors cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: dynamicPredict ? 'rgba(56, 189, 248, 0.14)' : 'var(--bg-elevated)',
              borderColor: dynamicPredict ? 'var(--stage-if)' : 'var(--border-subtle)',
              color: dynamicPredict ? 'var(--stage-if)' : 'var(--text-muted)',
            }}
          >
            {dynamicPredict ? 'PRED: DYN 2b' : 'PRED: STATIC'}
          </button>

          <div className="relative" ref={exportRef}>
            <button
              onClick={() => setExportOpen((v) => !v)}
              className="h-7 px-2.5 rounded text-xs font-medium border flex items-center gap-1.5 cursor-pointer hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>
            {exportOpen && (
              <div
                className="absolute right-0 mt-1 w-40 rounded border shadow-lg py-1 z-50"
                style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-strong)' }}
              >
                <button
                  onClick={() => handleExport('vcd')}
                  className="w-full text-left px-3 py-1.5 text-xs font-mono hover:opacity-80 cursor-pointer flex justify-between"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Waveform</span>
                  <span style={{ color: 'var(--stage-mem)' }}>.vcd</span>
                </button>
                <button
                  onClick={() => handleExport('hex')}
                  className="w-full text-left px-3 py-1.5 text-xs font-mono hover:opacity-80 cursor-pointer flex justify-between"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Memory Image</span>
                  <span style={{ color: 'var(--stage-if)' }}>.hex</span>
                </button>
                <button
                  onClick={() => handleExport('mif')}
                  className="w-full text-left px-3 py-1.5 text-xs font-mono hover:opacity-80 cursor-pointer flex justify-between"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Quartus Init</span>
                  <span style={{ color: 'var(--stage-ex1)' }}>.mif</span>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setWaveformOpen(!waveformOpen)}
            title="Toggle waveform drawer"
            className="h-7 w-7 rounded border flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: waveformOpen ? 'var(--bg-elevated)' : 'transparent',
              borderColor: waveformOpen ? 'var(--stage-mem)' : 'var(--border-subtle)',
              color: waveformOpen ? 'var(--stage-mem)' : 'var(--text-muted)',
            }}
          >
            <Activity className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setInspectorOpen(!inspectorOpen)}
            title="Toggle inspector panel"
            className="h-7 w-7 rounded border flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: inspectorOpen ? 'var(--bg-elevated)' : 'transparent',
              borderColor: inspectorOpen ? 'var(--stage-id)' : 'var(--border-subtle)',
              color: inspectorOpen ? 'var(--stage-id)' : 'var(--text-muted)',
            }}
          >
            <PanelRight className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={toggleTheme}
            title="Toggle dark/light theme"
            className="h-7 w-7 rounded border flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <a
            href="https://github.com/hashemelhelo2827/6-stage-pipelined-VonNeumann-processor"
            target="_blank"
            rel="noreferrer"
            title="VHDL Hardware Repository"
            className="h-7 w-7 rounded border flex items-center justify-center"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <Github className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-3 h-10 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="flex rounded overflow-hidden border text-[11px] font-medium"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <button
              onClick={() => setMode('step')}
              className="px-2.5 h-7 cursor-pointer transition-colors"
              style={{
                backgroundColor: mode === 'step' ? 'var(--stage-if)' : 'var(--bg-input)',
                color: mode === 'step' ? '#0B0F14' : 'var(--text-muted)',
                fontWeight: mode === 'step' ? 600 : 500,
              }}
            >
              Step
            </button>
            <button
              onClick={() => setMode('auto')}
              className="px-2.5 h-7 cursor-pointer transition-colors"
              style={{
                backgroundColor: mode === 'auto' ? 'var(--stage-wb)' : 'var(--bg-input)',
                color: mode === 'auto' ? '#0B0F14' : 'var(--text-muted)',
                fontWeight: mode === 'auto' ? 600 : 500,
              }}
            >
              Auto
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={reset}
              title="Reset (R)"
              className="h-7 w-7 rounded border flex items-center justify-center cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={stepBack}
              disabled={cycleIndex === 0}
              title="Previous Cycle (←)"
              className="h-7 w-7 rounded border flex items-center justify-center cursor-pointer disabled:opacity-35 hover:opacity-80"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={togglePlay}
              title="Play / Pause (Space)"
              className="h-7 px-2.5 rounded border flex items-center gap-1 text-xs font-semibold cursor-pointer hover:opacity-90"
              style={{
                backgroundColor: isPlaying ? 'var(--sig-stall)' : 'var(--stage-wb)',
                borderColor: isPlaying ? 'var(--sig-stall)' : 'var(--stage-wb)',
                color: '#0B0F14',
              }}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Run'}</span>
            </button>
            <button
              onClick={stepForward}
              disabled={cycleIndex >= maxCycle}
              title="Next Cycle (→)"
              className="h-7 w-7 rounded border flex items-center justify-center cursor-pointer disabled:opacity-35 hover:opacity-80"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={runToEnd}
              disabled={cycleIndex >= maxCycle}
              title="Run to Halt"
              className="h-7 w-7 rounded border flex items-center justify-center cursor-pointer disabled:opacity-35 hover:opacity-80"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <FastForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            aria-label="Playback speed"
            className="h-7 px-1.5 rounded text-[11px] font-mono border outline-none cursor-pointer"
            style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
            <option value={4}>4×</option>
          </select>
        </div>

        <div className="flex items-center gap-2.5 flex-1 max-w-md min-w-[180px]">
          <span className="text-[11px] font-mono whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
            C{cycleIndex}
            <span style={{ color: 'var(--text-muted)' }}>/{maxCycle}</span>
          </span>
          <input
            type="range"
            min={0}
            max={maxCycle}
            value={cycleIndex}
            onChange={(e) => jumpToCycle(Number(e.target.value))}
            className="w-full accent-sky-400 cursor-pointer h-1.5"
            aria-label="Cycle scrubber"
          />
          {snap?.halted ? (
            <span
              className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded whitespace-nowrap"
              style={{ backgroundColor: 'rgba(74, 222, 128, 0.16)', color: 'var(--stage-wb)' }}
            >
              HLT
            </span>
          ) : (
            <span
              className="text-[10px] font-mono px-1.5 py-0.5 rounded whitespace-nowrap"
              style={{
                backgroundColor: assembled.ok ? 'rgba(56, 189, 248, 0.12)' : 'rgba(239, 68, 68, 0.16)',
                color: assembled.ok ? 'var(--stage-if)' : 'var(--sig-flush)',
              }}
            >
              {assembled.ok ? 'READY' : `${assembled.diagnostics.length} ERR`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label className="flex items-center gap-1.5 text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
            <span>IN</span>
            <input
              type="text"
              value={inDraft}
              onChange={(e) => setInDraft(e.target.value)}
              onBlur={commitInPort}
              onKeyDown={(e) => e.key === 'Enter' && commitInPort()}
              className="w-16 h-6 px-1.5 rounded border text-[11px] font-mono outline-none"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-strong)',
                color: 'var(--stage-ex1)',
              }}
              title="IN_Port hexadecimal value"
            />
          </label>

          <div className="flex items-center">
            <button
              onClick={triggerHwInt}
              title={`Inject HWINT pulse at cycle ${cycleIndex + 1}`}
              className="h-6 px-2 rounded border text-[11px] font-mono font-medium flex items-center gap-1 cursor-pointer hover:opacity-90"
              style={{
                backgroundColor: hwIntCycle !== null ? 'rgba(251, 113, 133, 0.16)' : 'var(--bg-elevated)',
                borderColor: hwIntCycle !== null ? 'var(--stage-ex2)' : 'var(--border-subtle)',
                color: hwIntCycle !== null ? 'var(--stage-ex2)' : 'var(--text-muted)',
              }}
            >
              <Zap className="w-3 h-3" />
              <span>{hwIntCycle !== null ? `HWINT @C${hwIntCycle}` : 'HWINT'}</span>
            </button>
            {hwIntCycle !== null && (
              <button
                onClick={clearHwInt}
                title="Clear HWINT trigger"
                className="ml-0.5 h-6 w-5 rounded border flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
