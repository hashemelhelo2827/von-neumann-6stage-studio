import { create } from 'zustand';
import { AssembleResult, assembleSource } from '../core/assembler';
import { DEFAULT_DEMO_ID, DEMO_PROGRAMS } from '../core/demos';
import { SimulationTrace, runSimulation } from '../core/simulator';

export type PlayMode = 'step' | 'auto';
export type InspectorTab = 'state' | 'signals' | 'memory';
export type EditorTab = 'asm' | 'listing';
export type ThemeMode = 'dark' | 'light';

interface SimulatorState {
  demoId: string;
  source: string;
  assembled: AssembleResult;
  trace: SimulationTrace;
  cycleIndex: number;
  mode: PlayMode;
  isPlaying: boolean;
  speed: number;
  dynamicPredict: boolean;
  inPort: number;
  hwIntCycle: number | null;
  selectedBlock: string | null;
  followedPc: number | null;
  editorTab: EditorTab;
  inspectorOpen: boolean;
  inspectorTab: InspectorTab;
  waveformOpen: boolean;
  theme: ThemeMode;

  selectDemo: (id: string) => void;
  setSource: (source: string) => void;
  reassemble: () => void;
  stepForward: () => void;
  stepBack: () => void;
  jumpToCycle: (index: number) => void;
  reset: () => void;
  runToEnd: () => void;
  togglePlay: () => void;
  setPlaying: (playing: boolean) => void;
  setMode: (mode: PlayMode) => void;
  setSpeed: (speed: number) => void;
  toggleDynamicPredict: () => void;
  setInPort: (value: number) => void;
  triggerHwInt: () => void;
  clearHwInt: () => void;
  selectBlock: (block: string | null) => void;
  setFollowedPc: (pc: number | null) => void;
  setEditorTab: (tab: EditorTab) => void;
  setInspectorOpen: (open: boolean) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  setWaveformOpen: (open: boolean) => void;
  toggleTheme: () => void;
}

const defaultDemo = DEMO_PROGRAMS.find((d) => d.id === DEFAULT_DEMO_ID) ?? DEMO_PROGRAMS[0];
const initialAssembled = assembleSource(defaultDemo.source);
const initialTrace = runSimulation(initialAssembled.memory, initialAssembled.addrToLine, {
  dynamicPredict: false,
  inPort: defaultDemo.inPort,
  hwIntCycle: defaultDemo.hwIntCycle,
});

function simulateFrom(
  assembled: AssembleResult,
  dynamicPredict: boolean,
  inPort: number,
  hwIntCycle: number | null
): SimulationTrace {
  return runSimulation(assembled.memory, assembled.addrToLine, {
    dynamicPredict,
    inPort,
    hwIntCycle,
  });
}

export const useSimulatorStore = create<SimulatorState>((set, get) => ({
  demoId: defaultDemo.id,
  source: defaultDemo.source,
  assembled: initialAssembled,
  trace: initialTrace,
  cycleIndex: 0,
  mode: 'step',
  isPlaying: false,
  speed: 1,
  dynamicPredict: false,
  inPort: defaultDemo.inPort,
  hwIntCycle: defaultDemo.hwIntCycle,
  selectedBlock: null,
  followedPc: null,
  editorTab: 'asm',
  inspectorOpen: true,
  inspectorTab: 'state',
  waveformOpen: false,
  theme: 'light',

  selectDemo: (id) => {
    const demo = DEMO_PROGRAMS.find((d) => d.id === id);
    if (!demo) return;
    const assembled = assembleSource(demo.source);
    const trace = simulateFrom(assembled, get().dynamicPredict, demo.inPort, demo.hwIntCycle);
    set({
      demoId: demo.id,
      source: demo.source,
      assembled,
      trace,
      cycleIndex: 0,
      isPlaying: false,
      inPort: demo.inPort,
      hwIntCycle: demo.hwIntCycle,
      followedPc: null,
    });
  },

  setSource: (source) => {
    const assembled = assembleSource(source);
    if (assembled.ok) {
      const trace = simulateFrom(assembled, get().dynamicPredict, get().inPort, get().hwIntCycle);
      set({
        source,
        assembled,
        trace,
        cycleIndex: 0,
        isPlaying: false,
      });
    } else {
      set({
        source,
        assembled,
        isPlaying: false,
      });
    }
  },

  reassemble: () => {
    const { source, dynamicPredict, inPort, hwIntCycle } = get();
    const assembled = assembleSource(source);
    if (assembled.ok) {
      const trace = simulateFrom(assembled, dynamicPredict, inPort, hwIntCycle);
      set({ assembled, trace, cycleIndex: 0, isPlaying: false });
    } else {
      set({ assembled, isPlaying: false });
    }
  },

  stepForward: () => {
    const { cycleIndex, trace } = get();
    const maxIdx = Math.max(0, trace.snapshots.length - 1);
    if (cycleIndex < maxIdx) {
      set({ cycleIndex: cycleIndex + 1 });
    } else {
      set({ isPlaying: false });
    }
  },

  stepBack: () => {
    const { cycleIndex } = get();
    if (cycleIndex > 0) {
      set({ cycleIndex: cycleIndex - 1, isPlaying: false });
    }
  },

  jumpToCycle: (index) => {
    const maxIdx = Math.max(0, get().trace.snapshots.length - 1);
    const clamped = Math.max(0, Math.min(maxIdx, index));
    set({ cycleIndex: clamped });
  },

  reset: () => set({ cycleIndex: 0, isPlaying: false }),

  runToEnd: () => {
    const maxIdx = Math.max(0, get().trace.snapshots.length - 1);
    set({ cycleIndex: maxIdx, isPlaying: false });
  },

  togglePlay: () => {
    const { isPlaying, cycleIndex, trace } = get();
    const maxIdx = Math.max(0, trace.snapshots.length - 1);
    if (!isPlaying && cycleIndex >= maxIdx) {
      set({ cycleIndex: 0, isPlaying: true, mode: 'auto' });
    } else {
      set({ isPlaying: !isPlaying, mode: !isPlaying ? 'auto' : get().mode });
    }
  },

  setPlaying: (isPlaying) => set({ isPlaying }),

  setMode: (mode) => {
    if (mode === 'step') {
      set({ mode, isPlaying: false });
    } else {
      const { cycleIndex, trace } = get();
      const maxIdx = Math.max(0, trace.snapshots.length - 1);
      set({
        mode,
        cycleIndex: cycleIndex >= maxIdx ? 0 : cycleIndex,
        isPlaying: true,
      });
    }
  },

  setSpeed: (speed) => set({ speed }),

  toggleDynamicPredict: () => {
    const next = !get().dynamicPredict;
    const { assembled, inPort, hwIntCycle, cycleIndex } = get();
    if (assembled.ok) {
      const trace = simulateFrom(assembled, next, inPort, hwIntCycle);
      const maxIdx = Math.max(0, trace.snapshots.length - 1);
      set({
        dynamicPredict: next,
        trace,
        cycleIndex: Math.min(cycleIndex, maxIdx),
      });
    } else {
      set({ dynamicPredict: next });
    }
  },

  setInPort: (value) => {
    const v = value >>> 0;
    const { assembled, dynamicPredict, hwIntCycle, cycleIndex } = get();
    if (assembled.ok) {
      const trace = simulateFrom(assembled, dynamicPredict, v, hwIntCycle);
      const maxIdx = Math.max(0, trace.snapshots.length - 1);
      set({ inPort: v, trace, cycleIndex: Math.min(cycleIndex, maxIdx) });
    } else {
      set({ inPort: v });
    }
  },

  triggerHwInt: () => {
    const { assembled, dynamicPredict, inPort, cycleIndex } = get();
    const triggerAt = Math.max(2, cycleIndex + 1);
    if (assembled.ok) {
      const trace = simulateFrom(assembled, dynamicPredict, inPort, triggerAt);
      const maxIdx = Math.max(0, trace.snapshots.length - 1);
      set({ hwIntCycle: triggerAt, trace, cycleIndex: Math.min(cycleIndex, maxIdx) });
    } else {
      set({ hwIntCycle: triggerAt });
    }
  },

  clearHwInt: () => {
    const { assembled, dynamicPredict, inPort, cycleIndex } = get();
    if (assembled.ok) {
      const trace = simulateFrom(assembled, dynamicPredict, inPort, null);
      const maxIdx = Math.max(0, trace.snapshots.length - 1);
      set({ hwIntCycle: null, trace, cycleIndex: Math.min(cycleIndex, maxIdx) });
    } else {
      set({ hwIntCycle: null });
    }
  },

  selectBlock: (block) => {
    set({ selectedBlock: block });
    if (block) {
      if (block === 'm10k' || block === 'sp') {
        set({ inspectorOpen: true, inspectorTab: 'memory' });
      } else if (block === 'hdu' || block === 'fwd' || block === 'control' || block === 'predictor') {
        set({ inspectorOpen: true, inspectorTab: 'signals' });
      } else {
        set({ inspectorOpen: true, inspectorTab: 'state' });
      }
    }
  },

  setFollowedPc: (pc) => {
    set((s) => ({
      followedPc: pc !== null && s.followedPc === pc ? null : pc,
    }));
  },

  setEditorTab: (editorTab) => set({ editorTab }),
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  setInspectorTab: (inspectorTab) => set({ inspectorTab, inspectorOpen: true }),
  setWaveformOpen: (waveformOpen) => set({ waveformOpen }),
  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    if (next === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
    set({ theme: next });
  },
}));
