import { useEffect, useMemo, useState } from 'react';
import { hex } from '../core/isa';
import { useSimulatorStore } from '../store/useSimulatorStore';

export function InspectorPane() {
  const {
    trace,
    cycleIndex,
    inspectorOpen,
    inspectorTab,
    setInspectorTab,
    followedPc,
    setFollowedPc,
    inPort,
    setInPort,
    hwIntCycle,
    triggerHwInt,
    clearHwInt,
  } = useSimulatorStore();

  const [sigQuery, setSigQuery] = useState('');
  const [memView, setMemView] = useState<'active' | 'vectors' | 'stack'>('active');
  const [inDraft, setInDraft] = useState(hex(inPort, 2));

  useEffect(() => {
    setInDraft(hex(inPort, inPort > 0xff ? 8 : 2));
  }, [inPort]);

  const snap = trace.snapshots[cycleIndex];

  const memoryAtCycle = useMemo(() => {
    const mem = new Uint32Array(trace.initialMemory);
    for (let i = 0; i <= cycleIndex && i < trace.snapshots.length; i++) {
      const wr = trace.snapshots[i].memWrite;
      if (wr) mem[wr.addr] = wr.value;
    }
    return mem;
  }, [trace, cycleIndex]);

  const memRows = useMemo(() => {
    const addrs: number[] = [];
    if (memView === 'vectors') {
      for (let a = 0; a < 32; a++) addrs.push(a);
    } else if (memView === 'stack') {
      for (let a = 0xfff; a >= 0xfe0; a--) addrs.push(a);
    } else {
      const set = new Set<number>([0, 1, 2, 3]);
      for (let a = 0; a < memoryAtCycle.length; a++) {
        if (memoryAtCycle[a] !== 0) set.add(a);
      }
      if (snap) {
        set.add(snap.pc);
        set.add(snap.sp & 0xfff);
      }
      addrs.push(...Array.from(set).sort((a, b) => a - b).slice(0, 80));
    }
    return addrs;
  }, [memView, memoryAtCycle, snap]);

  if (!inspectorOpen || !snap) return null;

  const commitInPort = () => {
    const cleaned = inDraft.trim().replace(/^0x/i, '');
    if (/^[0-9a-fA-F]{1,8}$/.test(cleaned)) {
      setInPort(parseInt(cleaned, 16) >>> 0);
    } else {
      setInDraft(hex(inPort, inPort > 0xff ? 8 : 2));
    }
  };

  const filteredSignals = Object.entries(snap.signals).filter(([k]) =>
    k.toLowerCase().includes(sigQuery.trim().toLowerCase())
  );

  return (
    <aside
      className="flex flex-col h-full border-l shrink-0 overflow-hidden"
      style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
    >
      <div
        className="flex items-center gap-4 px-3 h-10 border-b shrink-0"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {(['state', 'signals', 'memory'] as const).map((tab) => {
          const active = inspectorTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setInspectorTab(tab)}
              className="h-full text-[12px] font-medium cursor-pointer border-b-2 transition-colors capitalize"
              style={{
                borderColor: active ? 'var(--accent-active)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 text-[11.5px]">
        {inspectorTab === 'state' && (
          <div className="flex flex-col gap-5">
            {/* Live per-cycle trace summary (click any row to follow) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>This Cycle</span>
                {followedPc !== null ? (
                  <button
                    onClick={() => setFollowedPc(null)}
                    className="text-[10px] font-mono cursor-pointer hover:underline"
                    style={{ color: 'var(--sig-data)' }}
                  >
                    clear 0x{hex(followedPc, 3)}
                  </button>
                ) : (
                  <span className="text-[10px]" style={{ color: 'var(--text-dim)' }}>click to follow</span>
                )}
              </div>
              <div className="flex flex-col gap-1 font-mono text-[10.5px]">
                {([
                  ['IF', snap.stages.if, snap.dataReq ? 'port busy' : `0x${hex(snap.pc, 3)}`],
                  ['ID', snap.stages.id, snap.wires.stallIfId ? 'HOLD' : snap.stages.id.shortText],
                  ['EX1', snap.stages.ex1, `${snap.alu.op} → ${hex(snap.alu.result, snap.alu.result > 0xff ? 4 : 2)}${snap.wires.fwdA || snap.wires.fwdB ? ' FWD' : ''}`],
                  ['EX2', snap.stages.ex2, snap.ex2.mispredict ? `→ 0x${hex(snap.ex2.target, 3)} FLUSH` : snap.dataReq ? `${snap.ramWren ? 'WR' : 'RD'} 0x${hex(snap.ramAddr, 3)}` : snap.stages.ex2.shortText],
                  ['MEM', snap.stages.mem, snap.wires.outWrite ? `OUT=${hex(snap.outPort, 4)}` : snap.stages.mem.shortText],
                  ['WB', snap.stages.wb, snap.wb.we ? `R${snap.wb.rdst} ← ${hex(snap.wb.data, snap.wb.data > 0xff ? 4 : 2)}` : snap.stages.wb.shortText],
                ] as const).map(([label, slot, detail]) => {
                  if (!slot.valid && slot.status !== 'bubble') return null;
                  const isFollowed = followedPc !== null && slot.valid && slot.pc === followedPc;
                  const dimmed = followedPc !== null && !isFollowed;
                  return (
                    <button
                      key={label}
                      type="button"
                      disabled={!slot.valid}
                      onClick={() => slot.valid && setFollowedPc(slot.pc)}
                      className="flex items-center justify-between gap-2 px-2 py-1 rounded-[4px] text-left cursor-pointer disabled:cursor-default transition-opacity"
                      style={{
                        backgroundColor: isFollowed ? 'var(--sig-data-bg)' : 'var(--bg-elevated)',
                        color: isFollowed ? 'var(--sig-data)' : 'var(--text-primary)',
                        opacity: dimmed ? 0.4 : 1,
                      }}
                    >
                      <span className="font-bold w-7 shrink-0 opacity-75">{label}</span>
                      <span className="truncate flex-1">{slot.valid ? detail : 'BUBBLE'}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CCR Flags */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>CCR</span>
                <span className="text-[10.5px] font-mono" style={{ color: 'var(--text-dim)' }}>{snap.ccrSource}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 font-mono">
                {(['z', 'n', 'c'] as const).map((flag) => {
                  const val = snap.ccr[flag];
                  return (
                    <div
                      key={flag}
                      className="rounded-md py-2 text-center transition-colors"
                      style={{
                        backgroundColor: val ? 'var(--sig-data-bg)' : 'var(--bg-elevated)',
                        color: val ? 'var(--sig-data)' : 'var(--text-dim)',
                      }}
                    >
                      <span className="text-[10px] mr-1 opacity-75">{flag.toUpperCase()}</span>
                      <span className="font-bold text-[12.5px]">{val}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* PC / SP / OUT */}
            <div className="flex flex-col gap-1.5 font-mono">
              <div className="flex items-center justify-between py-1 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)' }}>PC</span>
                <span className="font-semibold" style={{ color: 'var(--sig-data)' }}>0x{hex(snap.pc, 3)}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)' }}>SP</span>
                <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>0x{hex(snap.sp, 3)}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)' }}>OUT</span>
                <span className="font-semibold" style={{ color: snap.outChanged ? 'var(--sig-wb)' : 'var(--text-primary)' }}>
                  0x{hex(snap.outPort, 8)}
                </span>
              </div>
            </div>

            {/* Register File */}
            <div>
              <div className="text-[11px] font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>
                Registers
              </div>
              <div className="flex flex-col font-mono">
                {snap.rf.map((val, idx) => {
                  const changed = snap.rfChanged.includes(idx);
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-2 py-1 rounded-[4px] text-[11px]"
                      style={{
                        backgroundColor: changed ? 'var(--sig-wb-bg)' : 'transparent',
                        color: changed ? 'var(--sig-wb)' : 'var(--text-primary)',
                      }}
                    >
                      <span className="font-semibold opacity-75">R{idx}</span>
                      <span className={changed ? 'font-bold' : ''}>{hex(val, 8)}</span>
                      <span className="w-12 text-right opacity-60">{val | 0}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* I/O & Hardware Interrupt */}
            <div>
              <div className="text-[11px] font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>
                I/O & Interrupt
              </div>
              <div className="flex items-center gap-1.5 font-mono">
                <label className="flex items-center gap-1.5 flex-1">
                  <span className="text-[10.5px]" style={{ color: 'var(--text-dim)' }}>IN</span>
                  <input
                    type="text"
                    value={inDraft}
                    onChange={(e) => setInDraft(e.target.value)}
                    onBlur={commitInPort}
                    onKeyDown={(e) => e.key === 'Enter' && commitInPort()}
                    className="w-full h-7 px-2 rounded-md border text-[11px] outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </label>
                <button
                  onClick={triggerHwInt}
                  className="h-7 px-2.5 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: hwIntCycle !== null ? 'var(--sig-flush-bg)' : 'var(--bg-elevated)',
                    color: hwIntCycle !== null ? 'var(--sig-flush)' : 'var(--text-primary)',
                  }}
                >
                  {hwIntCycle !== null ? `INT @C${hwIntCycle}` : 'HWINT'}
                </button>
                {hwIntCycle !== null && (
                  <button
                    onClick={clearHwInt}
                    className="h-7 w-7 rounded-md text-xs cursor-pointer"
                    style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
                    title="Clear interrupt"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {/* Run Summary */}
            <div className="grid grid-cols-2 gap-2 text-[10.5px] font-mono pt-1 border-t" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
              <div>Cycles: <b style={{ color: 'var(--text-primary)' }}>{trace.stats.totalCycles}</b></div>
              <div>Stalls: <b style={{ color: 'var(--text-primary)' }}>{trace.stats.stallCycles}</b></div>
              <div>Flushes: <b style={{ color: 'var(--text-primary)' }}>{trace.stats.flushCycles}</b></div>
              <div>RAM col: <b style={{ color: 'var(--text-primary)' }}>{trace.stats.memCollisions}</b></div>
            </div>
          </div>
        )}

        {inspectorTab === 'signals' && (
          <div className="flex flex-col gap-2.5 font-mono">
            <input
              type="text"
              value={sigQuery}
              onChange={(e) => setSigQuery(e.target.value)}
              placeholder="Filter signals..."
              className="w-full h-7 px-2.5 rounded-md border text-[11.5px] outline-none"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            <div className="flex flex-col">
              {filteredSignals.map(([name, val]) => {
                const isHigh =
                  val === 1 ||
                  val === true ||
                  (typeof val === 'string' && val !== 'NONE' && val !== 'RF' && val !== 'IDLE' && !val.startsWith('0x000'));
                return (
                  <div
                    key={name}
                    className="flex items-center justify-between py-1 px-1.5 border-b text-[11px]"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <span className="truncate pr-2" style={{ color: 'var(--text-muted)' }}>{name}</span>
                    <span
                      className="font-medium whitespace-nowrap"
                      style={{
                        color:
                          name.includes('flush') && val === 1
                            ? 'var(--sig-flush)'
                            : name.includes('stall') && val === 1
                            ? 'var(--sig-stall)'
                            : isHigh
                            ? 'var(--sig-data)'
                            : 'var(--text-dim)',
                      }}
                    >
                      {String(val)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {inspectorTab === 'memory' && (
          <div className="flex flex-col gap-2.5 font-mono">
            <div className="flex gap-1 p-0.5 rounded-md" style={{ backgroundColor: 'var(--bg-elevated)' }}>
              {(['active', 'vectors', 'stack'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setMemView(v)}
                  className="flex-1 py-1 rounded-[4px] text-[10.5px] font-sans font-medium cursor-pointer capitalize"
                  style={{
                    backgroundColor: memView === v ? 'var(--bg-panel)' : 'transparent',
                    color: memView === v ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
            <div className="flex flex-col">
              {memRows.map((addr) => {
                const isPc = snap.pc === addr;
                const isSp = (snap.sp & 0xfff) === addr;
                const justWrote = snap.memWrite?.addr === addr;
                return (
                  <div
                    key={addr}
                    className="flex items-center justify-between px-2 py-1 rounded-[4px] text-[11px]"
                    style={{
                      backgroundColor: justWrote
                        ? 'var(--sig-mem-bg)'
                        : isPc
                        ? 'var(--sig-data-bg)'
                        : isSp
                        ? 'var(--bg-elevated)'
                        : 'transparent',
                      color: justWrote ? 'var(--sig-mem)' : isPc ? 'var(--sig-data)' : 'var(--text-primary)',
                    }}
                  >
                    <span className="opacity-80">
                      0x{hex(addr, 3)}
                      {isPc && ' PC'}
                      {isSp && ' SP'}
                    </span>
                    <span className={memoryAtCycle[addr] === 0 ? 'opacity-40' : 'font-medium'}>
                      {hex(memoryAtCycle[addr], 8)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
