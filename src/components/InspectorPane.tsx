import { useMemo, useState } from 'react';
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
      <div
        className="flex items-center gap-1 px-2 h-8 border-b shrink-0"
        style={{ backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)' }}
      >
        {(['state', 'signals', 'memory'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setInspectorTab(tab)}
            className="px-2 h-5.5 rounded-[3px] text-[11.5px] font-medium cursor-pointer"
            style={{
              backgroundColor: inspectorTab === tab ? 'var(--bg-panel)' : 'transparent',
              color: inspectorTab === tab ? 'var(--text-primary)' : 'var(--text-muted)',
              border: inspectorTab === tab ? '1px solid var(--border-subtle)' : '1px solid transparent',
            }}
          >
            {tab === 'state' ? 'State' : tab === 'signals' ? 'Signals' : 'Memory'}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 font-mono text-[11px]">
        {inspectorTab === 'state' && (
          <div className="flex flex-col gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-sans font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                  CCR
                </span>
                <span className="text-[10px]" style={{ color: 'var(--text-dim)' }}>
                  {snap.ccrSource}
                </span>
              </div>
              <div className="grid grid-cols-3 border rounded-[3px] overflow-hidden" style={{ borderColor: 'var(--border-strong)' }}>
                {(['z', 'n', 'c'] as const).map((flag, i) => {
                  const val = snap.ccr[flag];
                  return (
                    <div
                      key={flag}
                      className={`py-1.5 text-center ${i > 0 ? 'border-l' : ''}`}
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: val ? 'var(--accent)' : 'var(--bg-input)',
                        color: val ? 'var(--accent-contrast)' : 'var(--text-muted)',
                      }}
                    >
                      <span className="text-[10px] mr-1 opacity-75">{flag.toUpperCase()}</span>
                      <span className="font-bold">{val}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <table className="w-full border-collapse border rounded-[3px]" style={{ borderColor: 'var(--border-subtle)' }}>
              <tbody>
                <tr className="border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <td className="px-2 py-1" style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-chrome)' }}>PC</td>
                  <td className="px-2 py-1 text-right font-semibold" style={{ color: 'var(--text-primary)' }}>0x{hex(snap.pc, 3)}</td>
                </tr>
                <tr className="border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <td className="px-2 py-1" style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-chrome)' }}>SP</td>
                  <td className="px-2 py-1 text-right font-semibold" style={{ color: 'var(--text-primary)' }}>0x{hex(snap.sp, 3)}</td>
                </tr>
                <tr>
                  <td className="px-2 py-1" style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-chrome)' }}>OUT</td>
                  <td
                    className="px-2 py-1 text-right font-semibold"
                    style={{
                      color: snap.outChanged ? 'var(--sig-wb)' : 'var(--text-primary)',
                      backgroundColor: snap.outChanged ? 'rgba(21, 128, 61, 0.08)' : 'transparent',
                    }}
                  >
                    0x{hex(snap.outPort, 8)}
                  </td>
                </tr>
              </tbody>
            </table>

            <div>
              <div className="text-[10px] font-sans font-semibold uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>
                Registers
              </div>
              <table className="w-full border-collapse border" style={{ borderColor: 'var(--border-subtle)' }}>
                <tbody>
                  {snap.rf.map((val, idx) => {
                    const changed = snap.rfChanged.includes(idx);
                    return (
                      <tr
                        key={idx}
                        className="border-b last:border-b-0"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          backgroundColor: changed ? 'rgba(21, 128, 61, 0.1)' : 'var(--bg-input)',
                        }}
                      >
                        <td className="px-2 py-1 font-semibold" style={{ color: changed ? 'var(--sig-wb)' : 'var(--text-muted)' }}>
                          R{idx}
                        </td>
                        <td className="px-2 py-1 text-right" style={{ color: changed ? 'var(--sig-wb)' : 'var(--text-primary)', fontWeight: changed ? 600 : 400 }}>
                          {hex(val, 8)}
                        </td>
                        <td className="px-2 py-1 text-right w-14 truncate" style={{ color: 'var(--text-dim)' }}>
                          {val | 0}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border p-2 flex flex-col gap-1 text-[10.5px]" style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)' }}>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-dim)' }}>Cycles</span>
                <span>{trace.stats.totalCycles}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-dim)' }}>Stalls / Flushes</span>
                <span>{trace.stats.stallCycles} / {trace.stats.flushCycles}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-dim)' }}>RAM collisions</span>
                <span>{trace.stats.memCollisions}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-dim)' }}>Branch hit / miss</span>
                <span>{trace.stats.branchHits} / {trace.stats.branchMispredicts}</span>
              </div>
            </div>
          </div>
        )}

        {inspectorTab === 'signals' && (
          <div className="flex flex-col gap-2">
            <input
              type="text"
              value={sigQuery}
              onChange={(e) => setSigQuery(e.target.value)}
              placeholder="Filter signals..."
              className="w-full h-6.5 px-2 rounded-[3px] border text-[11px] font-mono outline-none"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
            <table className="w-full border-collapse border" style={{ borderColor: 'var(--border-subtle)' }}>
              <tbody>
                {filteredSignals.map(([name, val]) => {
                  const isActive =
                    val === 1 ||
                    val === true ||
                    (typeof val === 'string' && val !== 'NONE' && val !== 'RF' && val !== 'IDLE' && !val.startsWith('0x000'));
                  return (
                    <tr key={name} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-input)' }}>
                      <td className="px-2 py-0.5 truncate max-w-[130px]" style={{ color: 'var(--text-muted)' }}>
                        {name}
                      </td>
                      <td
                        className="px-2 py-0.5 text-right whitespace-nowrap"
                        style={{
                          color:
                            name.includes('flush') && val === 1
                              ? 'var(--sig-flush)'
                              : name.includes('stall') && val === 1
                              ? 'var(--sig-stall)'
                              : isActive
                              ? 'var(--accent-active)'
                              : 'var(--text-dim)',
                          fontWeight: isActive ? 600 : 400,
                        }}
                      >
                        {String(val)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {inspectorTab === 'memory' && (
          <div className="flex flex-col gap-2">
            <div className="flex gap-1">
              {(['active', 'vectors', 'stack'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setMemView(v)}
                  className="px-2 py-0.5 rounded-[3px] border text-[10.5px] cursor-pointer capitalize"
                  style={{
                    backgroundColor: memView === v ? 'var(--accent)' : 'var(--bg-input)',
                    borderColor: memView === v ? 'var(--accent)' : 'var(--border-subtle)',
                    color: memView === v ? 'var(--accent-contrast)' : 'var(--text-muted)',
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
            <table className="w-full border-collapse border" style={{ borderColor: 'var(--border-subtle)' }}>
              <tbody>
                {memRows.map((addr) => {
                  const isPc = snap.pc === addr;
                  const isSp = (snap.sp & 0xfff) === addr;
                  const justWrote = snap.memWrite?.addr === addr;
                  return (
                    <tr
                      key={addr}
                      className="border-b last:border-b-0"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: justWrote
                          ? 'rgba(15, 118, 110, 0.14)'
                          : isPc || isSp
                          ? 'var(--bg-elevated)'
                          : 'var(--bg-input)',
                      }}
                    >
                      <td className="px-2 py-0.5" style={{ color: isPc ? 'var(--accent-active)' : isSp ? 'var(--sig-flush)' : 'var(--text-muted)' }}>
                        0x{hex(addr, 3)}
                        {isPc && ' PC'}
                        {isSp && ' SP'}
                      </td>
                      <td className="px-2 py-0.5 text-right" style={{ color: memoryAtCycle[addr] !== 0 ? 'var(--text-primary)' : 'var(--text-dim)' }}>
                        {hex(memoryAtCycle[addr], 8)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </aside>
  );
}
