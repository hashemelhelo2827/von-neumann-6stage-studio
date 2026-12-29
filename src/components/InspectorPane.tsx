import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { hex } from '../core/isa';
import { useSimulatorStore } from '../store/useSimulatorStore';

export function InspectorPane() {
  const { trace, cycleIndex, inspectorOpen, inspectorTab, setInspectorTab } = useSimulatorStore();
  const [sigQuery, setSigQuery] = useState('');
  const [memView, setMemView] = useState<'active' | 'vectors' | 'stack'>('active');

  const snap = trace.snapshots[cycleIndex];

  const memoryAtCycle = useMemo(() => {
    const mem = new Uint32Array(trace.initialMemory);
    for (let i = 0; i <= cycleIndex && i < trace.snapshots.length; i++) {
      const wr = trace.snapshots[i].memWrite;
      if (wr) {
        mem[wr.addr] = wr.value;
      }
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

  const filteredSignals = Object.entries(snap.signals).filter(([k]) =>
    k.toLowerCase().includes(sigQuery.trim().toLowerCase())
  );

  return (
    <aside
      className="flex flex-col h-full border-l shrink-0 overflow-hidden"
      style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
    >
      <div className="flex items-center gap-1 px-2 h-9 border-b shrink-0" style={{ borderColor: 'var(--border-subtle)' }}>
        {(['state', 'signals', 'memory'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setInspectorTab(tab)}
            className="px-2.5 h-6 rounded text-xs font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: inspectorTab === tab ? 'var(--bg-elevated)' : 'transparent',
              color: inspectorTab === tab ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            {tab === 'state' ? 'State' : tab === 'signals' ? 'Signals' : 'Memory'}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 font-mono text-xs">
        {inspectorTab === 'state' && (
          <div className="flex flex-col gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  CCR Flags
                </span>
                <span className="text-[10px]" style={{ color: 'var(--text-dim)' }}>
                  src: {snap.ccrSource}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['z', 'n', 'c'] as const).map((flag) => {
                  const val = snap.ccr[flag];
                  return (
                    <div
                      key={flag}
                      className="rounded border py-2 text-center"
                      style={{
                        backgroundColor: val ? 'rgba(245, 158, 11, 0.16)' : 'var(--bg-input)',
                        borderColor: val ? 'var(--stage-ex1)' : 'var(--border-subtle)',
                      }}
                    >
                      <div className="text-[10px]" style={{ color: 'var(--text-dim)' }}>
                        {flag.toUpperCase()}
                      </div>
                      <div
                        className="text-base font-bold leading-tight"
                        style={{ color: val ? 'var(--stage-ex1)' : 'var(--text-muted)' }}
                      >
                        {val}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div className="rounded border p-2" style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)' }}>
                <div className="text-[10px]" style={{ color: 'var(--text-dim)' }}>PC</div>
                <div className="text-sm font-semibold" style={{ color: 'var(--stage-if)' }}>0x{hex(snap.pc, 3)}</div>
              </div>
              <div className="rounded border p-2" style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)' }}>
                <div className="text-[10px]" style={{ color: 'var(--text-dim)' }}>SP</div>
                <div className="text-sm font-semibold" style={{ color: 'var(--stage-ex2)' }}>0x{hex(snap.sp, 3)}</div>
              </div>
              <div className="rounded border p-2 col-span-2 flex items-center justify-between" style={{ backgroundColor: 'var(--bg-input)', borderColor: snap.outChanged ? 'var(--stage-wb)' : 'var(--border-subtle)' }}>
                <div>
                  <div className="text-[10px]" style={{ color: 'var(--text-dim)' }}>OUT_Port</div>
                  <div className="text-sm font-semibold" style={{ color: snap.outChanged ? 'var(--stage-wb)' : 'var(--text-primary)' }}>
                    0x{hex(snap.outPort, 8)}
                  </div>
                </div>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {snap.outPort >>> 0}
                </span>
              </div>
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Register File (R0–R7)
              </div>
              <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-subtle)' }}>
                {snap.rf.map((val, idx) => {
                  const changed = snap.rfChanged.includes(idx);
                  const signed = val | 0;
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-2 py-1 border-b last:border-b-0 text-[11px]"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: changed ? 'rgba(74, 222, 128, 0.14)' : 'var(--bg-input)',
                      }}
                    >
                      <span style={{ color: changed ? 'var(--stage-wb)' : 'var(--text-muted)', fontWeight: changed ? 700 : 500 }}>
                        R{idx}
                      </span>
                      <span style={{ color: changed ? 'var(--stage-wb)' : 'var(--text-primary)' }}>
                        0x{hex(val, 8)}
                      </span>
                      <span className="w-14 text-right truncate" style={{ color: 'var(--text-dim)' }}>
                        {signed}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded border p-2 flex flex-col gap-1 text-[11px]" style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)' }}>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-dim)' }}>RAM Collisions</span>
                <span style={{ color: 'var(--stage-mem)' }}>{trace.stats.memCollisions}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-dim)' }}>Branch Hits / Miss</span>
                <span>
                  <span style={{ color: 'var(--stage-wb)' }}>{trace.stats.branchHits}</span>
                  {' / '}
                  <span style={{ color: 'var(--sig-flush)' }}>{trace.stats.branchMispredicts}</span>
                </span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-dim)' }}>Total Cycles</span>
                <span style={{ color: 'var(--text-primary)' }}>{trace.stats.totalCycles}</span>
              </div>
            </div>
          </div>
        )}

        {inspectorTab === 'signals' && (
          <div className="flex flex-col gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2 top-2" style={{ color: 'var(--text-dim)' }} />
              <input
                type="text"
                value={sigQuery}
                onChange={(e) => setSigQuery(e.target.value)}
                placeholder="Filter signals..."
                className="w-full h-7 pl-7 pr-2 rounded border text-[11px] font-mono outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
            <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-subtle)' }}>
              {filteredSignals.map(([name, val]) => {
                const isHigh = val === 1 || val === true || (typeof val === 'string' && val !== 'NONE' && val !== 'RF' && val !== 'IDLE' && !val.startsWith('0x000'));
                return (
                  <div
                    key={name}
                    className="flex items-center justify-between px-2 py-1 border-b last:border-b-0 text-[11px]"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-input)' }}
                  >
                    <span className="truncate pr-2" style={{ color: 'var(--text-muted)' }}>
                      {name}
                    </span>
                    <span
                      className="font-semibold whitespace-nowrap"
                      style={{
                        color:
                          name.includes('flush') && val === 1
                            ? 'var(--sig-flush)'
                            : name.includes('stall') && val === 1
                            ? 'var(--sig-stall)'
                            : name.includes('fwd') && val !== 'RF'
                            ? 'var(--sig-fwd)'
                            : isHigh
                            ? 'var(--stage-if)'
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
          <div className="flex flex-col gap-2">
            <div className="flex gap-1">
              {(['active', 'vectors', 'stack'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setMemView(v)}
                  className="px-2 py-1 rounded border text-[10.5px] cursor-pointer capitalize"
                  style={{
                    backgroundColor: memView === v ? 'var(--bg-elevated)' : 'var(--bg-input)',
                    borderColor: memView === v ? 'var(--stage-mem)' : 'var(--border-subtle)',
                    color: memView === v ? 'var(--stage-mem)' : 'var(--text-muted)',
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
            <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-subtle)' }}>
              {memRows.map((addr) => {
                const isPc = snap.pc === addr;
                const isSp = (snap.sp & 0xfff) === addr;
                const justWrote = snap.memWrite?.addr === addr;
                return (
                  <div
                    key={addr}
                    className="flex items-center justify-between px-2 py-1 border-b last:border-b-0 text-[11px]"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: justWrote
                        ? 'rgba(45, 212, 191, 0.2)'
                        : isPc
                        ? 'rgba(56, 189, 248, 0.14)'
                        : isSp
                        ? 'rgba(251, 113, 133, 0.14)'
                        : 'var(--bg-input)',
                    }}
                  >
                    <span className="flex items-center gap-1" style={{ color: isPc ? 'var(--stage-if)' : isSp ? 'var(--stage-ex2)' : 'var(--text-muted)' }}>
                      <span>0x{hex(addr, 3)}</span>
                      {isPc && <span className="text-[9px] font-bold">PC</span>}
                      {isSp && <span className="text-[9px] font-bold">SP</span>}
                    </span>
                    <span style={{ color: memoryAtCycle[addr] !== 0 ? 'var(--text-primary)' : 'var(--text-dim)' }}>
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
