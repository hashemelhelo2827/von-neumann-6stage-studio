import { useState, useRef, useEffect } from 'react';
import { hex } from '../core/isa';
import { CycleSnapshot } from '../core/simulator';
import { generateVcd } from '../core/vcd';
import { useSimulatorStore } from '../store/useSimulatorStore';
import { downloadTextFile } from '../utils/download';

type WaveRowDef = {
  id: string;
  label: string;
  kind: 'bit' | 'bus';
  role: 'bus' | 'bit' | 'warn' | 'err';
  getValue: (s: CycleSnapshot) => number | string;
};

const GROUPS: Array<{ id: string; title: string; rows: WaveRowDef[] }> = [
  {
    id: 'stages',
    title: 'Pipeline',
    rows: [
      { id: 'if', label: 'IF', kind: 'bus', role: 'bus', getValue: (s) => (s.stages.if.valid ? s.stages.if.shortText : '') },
      { id: 'id', label: 'ID', kind: 'bus', role: 'bus', getValue: (s) => (s.stages.id.valid ? s.stages.id.shortText : '') },
      { id: 'ex1', label: 'EX1', kind: 'bus', role: 'bus', getValue: (s) => (s.stages.ex1.valid ? s.stages.ex1.shortText : '') },
      { id: 'ex2', label: 'EX2', kind: 'bus', role: 'bus', getValue: (s) => (s.stages.ex2.valid ? s.stages.ex2.shortText : '') },
      { id: 'mem', label: 'MEM', kind: 'bus', role: 'bus', getValue: (s) => (s.stages.mem.valid ? s.stages.mem.shortText : '') },
      { id: 'wb', label: 'WB', kind: 'bus', role: 'bus', getValue: (s) => (s.stages.wb.valid ? s.stages.wb.shortText : '') },
    ],
  },
  {
    id: 'core',
    title: 'Core',
    rows: [
      { id: 'pc', label: 'pc[11:0]', kind: 'bus', role: 'bus', getValue: (s) => hex(s.pc, 3) },
      { id: 'sp', label: 'sp[11:0]', kind: 'bus', role: 'bus', getValue: (s) => hex(s.sp, 3) },
      { id: 'ccr', label: 'ccr[2:0]', kind: 'bus', role: 'bus', getValue: (s) => `${s.ccr.c}${s.ccr.n}${s.ccr.z}` },
      { id: 'out', label: 'out_port', kind: 'bus', role: 'bus', getValue: (s) => hex(s.outPort, 4) },
      { id: 'gen', label: 'global_en', kind: 'bit', role: 'bit', getValue: (s) => s.globalEn },
    ],
  },
  {
    id: 'hazards',
    title: 'Control',
    rows: [
      { id: 'dreq', label: 'data_req', kind: 'bit', role: 'bit', getValue: (s) => (s.dataReq ? 1 : 0) },
      { id: 'grant', label: 'fetch_gr', kind: 'bit', role: 'bit', getValue: (s) => (s.fetchGranted ? 1 : 0) },
      { id: 'stall', label: 'if_id_hold', kind: 'bit', role: 'warn', getValue: (s) => (s.wires.stallIfId ? 1 : 0) },
      { id: 'flush', label: 'flush_id', kind: 'bit', role: 'err', getValue: (s) => (s.wires.flushId ? 1 : 0) },
      { id: 'mispred', label: 'mispredict', kind: 'bit', role: 'err', getValue: (s) => (s.ex2.mispredict ? 1 : 0) },
      { id: 'wren', label: 'ram_wren', kind: 'bit', role: 'warn', getValue: (s) => (s.ramWren ? 1 : 0) },
    ],
  },
];

function roleColor(role: WaveRowDef['role']): string {
  if (role === 'err') return 'var(--sig-flush)';
  if (role === 'warn') return 'var(--sig-stall)';
  if (role === 'bit') return 'var(--sig-wb)';
  return 'var(--sig-data)';
}

export function WaveformPane() {
  const { trace, cycleIndex, jumpToCycle, waveformOpen, demoId, theme } = useSimulatorStore();
  const [cellWidth, setCellWidth] = useState(72);
  const [groupOpen, setGroupOpen] = useState<Record<string, boolean>>({
    stages: true,
    core: true,
    hazards: true,
  });
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const x = cycleIndex * cellWidth;
    if (x < el.scrollLeft + 40 || x > el.scrollLeft + el.clientWidth - cellWidth * 2) {
      el.scrollLeft = Math.max(0, x - el.clientWidth / 2);
    }
  }, [cycleIndex, cellWidth]);

  if (!waveformOpen) return null;

  const snaps = trace.snapshots;
  const totalWidth = Math.max(snaps.length * cellWidth, 400);
  const rowH = 21;

  const exportSvg = () => {
    const visibleRows = GROUPS.filter((g) => groupOpen[g.id]).flatMap((g) => g.rows);
    const labelW = 96;
    const headerH = 22;
    const w = labelW + totalWidth;
    const h = headerH + visibleRows.length * rowH + 8;
    const isDark = theme === 'dark';
    const bg = isDark ? '#181a1f' : '#ffffff';
    const fg = isDark ? '#e2e5ea' : '#14181f';
    const grid = isDark ? '#2e333e' : '#e5e7eb';

    const parts: string[] = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
      `<rect width="${w}" height="${h}" fill="${bg}"/>`,
    ];
    snaps.forEach((s, i) => {
      const x = labelW + i * cellWidth;
      parts.push(`<text x="${x + 4}" y="15" fill="${fg}" font-family="monospace" font-size="10">C${s.cycle}</text>`);
      parts.push(`<line x1="${x}" y1="${headerH}" x2="${x}" y2="${h}" stroke="${grid}" stroke-width="1"/>`);
    });
    visibleRows.forEach((row, ri) => {
      const y = headerH + ri * rowH;
      const stroke = row.role === 'err' ? '#dc2626' : row.role === 'warn' ? '#b45309' : row.role === 'bit' ? '#15803d' : '#1d4ed8';
      parts.push(`<text x="8" y="${y + 14}" fill="${fg}" font-family="monospace" font-size="10">${row.label}</text>`);
      if (row.kind === 'bit') {
        let d = '';
        snaps.forEach((s, i) => {
          const x = labelW + i * cellWidth;
          const v = Number(row.getValue(s));
          const py = v ? y + 4 : y + 17;
          d += i === 0 ? `M${x},${py}` : ` L${x},${py}`;
          d += ` L${x + cellWidth},${py}`;
        });
        parts.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="1.5"/>`);
      } else {
        snaps.forEach((s, i) => {
          const val = String(row.getValue(s));
          if (!val) return;
          const x = labelW + i * cellWidth;
          parts.push(`<rect x="${x + 1}" y="${y + 2}" width="${cellWidth - 2}" height="${rowH - 4}" fill="none" stroke="${stroke}" stroke-width="1"/>`);
          parts.push(`<text x="${x + 4}" y="${y + 14}" fill="${fg}" font-family="monospace" font-size="9">${val.slice(0, 9)}</text>`);
        });
      }
    });
    parts.push('</svg>');
    downloadTextFile(`${demoId}_waveform.svg`, parts.join('\n'), 'image/svg+xml;charset=utf-8');
  };

  return (
    <section
      className="flex flex-col border-t shrink-0 h-48 overflow-hidden select-none"
      style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
    >
      <div
        className="flex items-center justify-between px-3 h-7.5 border-b shrink-0 text-[11px]"
        style={{ backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2.5">
          <span className="font-semibold uppercase tracking-wide text-[10.5px]" style={{ color: 'var(--text-primary)' }}>
            Waveform
          </span>
          <div className="flex items-center gap-1">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                onClick={() => setGroupOpen((prev) => ({ ...prev, [g.id]: !prev[g.id] }))}
                className="px-2 py-0.5 rounded-[3px] text-[10.5px] border cursor-pointer"
                style={{
                  backgroundColor: groupOpen[g.id] ? 'var(--bg-panel)' : 'transparent',
                  borderColor: groupOpen[g.id] ? 'var(--border-strong)' : 'var(--border-subtle)',
                  color: groupOpen[g.id] ? 'var(--text-primary)' : 'var(--text-dim)',
                }}
              >
                {g.title}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 font-mono">
          <button
            onClick={() => setCellWidth((w) => Math.max(28, w - 12))}
            className="h-5.5 w-5.5 rounded-[3px] border text-[11px] cursor-pointer"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            −
          </button>
          <button
            onClick={() => setCellWidth((w) => Math.min(120, w + 12))}
            className="h-5.5 w-5.5 rounded-[3px] border text-[11px] cursor-pointer"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            +
          </button>
          <button
            onClick={() => downloadTextFile(`${demoId}.vcd`, generateVcd(trace, demoId))}
            className="h-5.5 px-2 rounded-[3px] border text-[10.5px] cursor-pointer"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            VCD
          </button>
          <button
            onClick={exportSvg}
            className="h-5.5 px-2 rounded-[3px] border text-[10.5px] cursor-pointer"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            SVG
          </button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden font-mono text-[10.5px]">
        <div
          className="w-24 shrink-0 border-r pt-[21px] overflow-hidden"
          style={{ backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="overflow-y-auto h-full">
            {GROUPS.filter((g) => groupOpen[g.id]).flatMap((g) =>
              g.rows.map((row) => (
                <div
                  key={row.id}
                  className="flex items-center px-2 border-b truncate"
                  style={{ height: rowH, borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                >
                  {row.label}
                </div>
              ))
            )}
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-auto relative" style={{ backgroundColor: 'var(--bg-input)' }}>
          <div style={{ width: totalWidth, position: 'relative' }}>
            <div
              className="sticky top-0 z-10 flex border-b"
              style={{ height: 21, backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)' }}
            >
              {snaps.map((s) => (
                <div
                  key={s.cycle}
                  onClick={() => jumpToCycle(s.cycle)}
                  className="shrink-0 flex items-center px-1 border-r cursor-pointer text-[10px]"
                  style={{
                    width: cellWidth,
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: s.cycle === cycleIndex ? 'var(--bg-elevated)' : 'transparent',
                    color: s.cycle === cycleIndex ? 'var(--accent-active)' : 'var(--text-dim)',
                    fontWeight: s.cycle === cycleIndex ? 700 : 400,
                  }}
                >
                  C{s.cycle}
                </div>
              ))}
            </div>

            <div
              className="pointer-events-none absolute top-[21px] bottom-0 z-20"
              style={{
                left: cycleIndex * cellWidth,
                width: cellWidth,
                borderLeft: '1.5px solid var(--accent-active)',
                borderRight: '1px solid var(--border-strong)',
                backgroundColor: 'rgba(37, 99, 235, 0.06)',
              }}
            />

            {GROUPS.filter((g) => groupOpen[g.id]).flatMap((g) =>
              g.rows.map((row) => (
                <div
                  key={row.id}
                  className="flex border-b relative"
                  style={{ height: rowH, borderColor: 'var(--border-subtle)' }}
                >
                  {row.kind === 'bit' ? (
                    <svg
                      width={totalWidth}
                      height={rowH}
                      className="block"
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        jumpToCycle(Math.floor((e.clientX - rect.left) / cellWidth));
                      }}
                    >
                      <path
                        d={snaps
                          .map((s, i) => {
                            const x = i * cellWidth;
                            const v = Number(row.getValue(s));
                            const y = v ? 4 : 17;
                            return `${i === 0 ? 'M' : 'L'}${x},${y} L${x + cellWidth},${y}`;
                          })
                          .join(' ')}
                        fill="none"
                        stroke={roleColor(row.role)}
                        strokeWidth={1.5}
                        style={{ cursor: 'pointer' }}
                      />
                    </svg>
                  ) : (
                    snaps.map((s) => {
                      const val = String(row.getValue(s));
                      return (
                        <div
                          key={s.cycle}
                          onClick={() => jumpToCycle(s.cycle)}
                          className="shrink-0 flex items-center px-0.5 border-r cursor-pointer overflow-hidden"
                          style={{ width: cellWidth, borderColor: 'var(--border-subtle)' }}
                        >
                          {val && (
                            <span
                              className="w-full h-[15px] px-1 flex items-center text-[9.5px] truncate border"
                              style={{
                                backgroundColor: 'var(--bg-panel)',
                                borderColor: 'var(--border-strong)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              {val}
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
