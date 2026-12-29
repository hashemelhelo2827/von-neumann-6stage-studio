import { useState, useRef, useEffect } from 'react';
import { Download, ZoomIn, ZoomOut } from 'lucide-react';
import { hex } from '../core/isa';
import { CycleSnapshot } from '../core/simulator';
import { generateVcd } from '../core/vcd';
import { useSimulatorStore } from '../store/useSimulatorStore';
import { downloadTextFile } from '../utils/download';

type WaveRowDef = {
  id: string;
  label: string;
  kind: 'bit' | 'bus';
  color: string;
  getValue: (s: CycleSnapshot) => number | string;
};

const GROUPS: Array<{ id: string; title: string; rows: WaveRowDef[] }> = [
  {
    id: 'stages',
    title: 'Pipeline',
    rows: [
      { id: 'if', label: 'IF', kind: 'bus', color: '#38BDF8', getValue: (s) => (s.stages.if.valid ? s.stages.if.shortText : '') },
      { id: 'id', label: 'ID', kind: 'bus', color: '#A78BFA', getValue: (s) => (s.stages.id.valid ? s.stages.id.shortText : '') },
      { id: 'ex1', label: 'EX1', kind: 'bus', color: '#F59E0B', getValue: (s) => (s.stages.ex1.valid ? s.stages.ex1.shortText : '') },
      { id: 'ex2', label: 'EX2', kind: 'bus', color: '#FB7185', getValue: (s) => (s.stages.ex2.valid ? s.stages.ex2.shortText : '') },
      { id: 'mem', label: 'MEM', kind: 'bus', color: '#2DD4BF', getValue: (s) => (s.stages.mem.valid ? s.stages.mem.shortText : '') },
      { id: 'wb', label: 'WB', kind: 'bus', color: '#4ADE80', getValue: (s) => (s.stages.wb.valid ? s.stages.wb.shortText : '') },
    ],
  },
  {
    id: 'core',
    title: 'Core',
    rows: [
      { id: 'pc', label: 'pc[11:0]', kind: 'bus', color: '#38BDF8', getValue: (s) => hex(s.pc, 3) },
      { id: 'sp', label: 'sp[11:0]', kind: 'bus', color: '#FB7185', getValue: (s) => hex(s.sp, 3) },
      { id: 'ccr', label: 'ccr[2:0]', kind: 'bus', color: '#F59E0B', getValue: (s) => `${s.ccr.c}${s.ccr.n}${s.ccr.z}` },
      { id: 'out', label: 'out_port', kind: 'bus', color: '#4ADE80', getValue: (s) => hex(s.outPort, 4) },
      { id: 'gen', label: 'global_en', kind: 'bit', color: '#4ADE80', getValue: (s) => s.globalEn },
    ],
  },
  {
    id: 'hazards',
    title: 'Hazards & RAM',
    rows: [
      { id: 'dreq', label: 'data_req', kind: 'bit', color: '#2DD4BF', getValue: (s) => (s.dataReq ? 1 : 0) },
      { id: 'grant', label: 'fetch_gr', kind: 'bit', color: '#38BDF8', getValue: (s) => (s.fetchGranted ? 1 : 0) },
      { id: 'stall', label: 'if_id_hold', kind: 'bit', color: '#F97316', getValue: (s) => (s.wires.stallIfId ? 1 : 0) },
      { id: 'flush', label: 'flush_id', kind: 'bit', color: '#EF4444', getValue: (s) => (s.wires.flushId ? 1 : 0) },
      { id: 'mispred', label: 'mispredict', kind: 'bit', color: '#EF4444', getValue: (s) => (s.ex2.mispredict ? 1 : 0) },
      { id: 'wren', label: 'ram_wren', kind: 'bit', color: '#FB7185', getValue: (s) => (s.ramWren ? 1 : 0) },
    ],
  },
];

export function WaveformPane() {
  const { trace, cycleIndex, jumpToCycle, waveformOpen, demoId } = useSimulatorStore();
  const [cellWidth, setCellWidth] = useState(70);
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
  const rowH = 22;

  const exportSvg = () => {
    const visibleRows = GROUPS.filter((g) => groupOpen[g.id]).flatMap((g) => g.rows);
    const labelW = 100;
    const headerH = 22;
    const w = labelW + totalWidth;
    const h = headerH + visibleRows.length * rowH + 8;

    const parts: string[] = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
      `<rect width="${w}" height="${h}" fill="#0B0F14"/>`,
    ];
    snaps.forEach((s, i) => {
      const x = labelW + i * cellWidth;
      parts.push(`<text x="${x + 4}" y="15" fill="#8B98A8" font-family="monospace" font-size="10">C${s.cycle}</text>`);
      parts.push(`<line x1="${x}" y1="${headerH}" x2="${x}" y2="${h}" stroke="#1E293B" stroke-width="1"/>`);
    });
    visibleRows.forEach((row, ri) => {
      const y = headerH + ri * rowH;
      parts.push(`<text x="8" y="${y + 15}" fill="#E6EDF3" font-family="monospace" font-size="10">${row.label}</text>`);
      if (row.kind === 'bit') {
        let d = '';
        snaps.forEach((s, i) => {
          const x = labelW + i * cellWidth;
          const v = Number(row.getValue(s));
          const py = v ? y + 4 : y + 18;
          d += i === 0 ? `M${x},${py}` : ` L${x},${py}`;
          d += ` L${x + cellWidth},${py}`;
        });
        parts.push(`<path d="${d}" fill="none" stroke="${row.color}" stroke-width="1.6"/>`);
      } else {
        snaps.forEach((s, i) => {
          const val = String(row.getValue(s));
          if (!val) return;
          const x = labelW + i * cellWidth;
          parts.push(`<rect x="${x + 1}" y="${y + 2}" width="${cellWidth - 2}" height="${rowH - 4}" rx="2" fill="${row.color}22" stroke="${row.color}" stroke-width="0.9"/>`);
          parts.push(`<text x="${x + 4}" y="${y + 14}" fill="${row.color}" font-family="monospace" font-size="9">${val.slice(0, 8)}</text>`);
        });
      }
    });
    parts.push('</svg>');
    downloadTextFile(`${demoId}_waveform.svg`, parts.join('\n'), 'image/svg+xml;charset=utf-8');
  };

  return (
    <section
      className="flex flex-col border-t shrink-0 h-52 overflow-hidden select-none"
      style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
    >
      <div
        className="flex items-center justify-between px-3 h-8 border-b shrink-0 text-xs"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-3">
          <span className="font-semibold text-[11px] uppercase tracking-wider" style={{ color: 'var(--stage-mem)' }}>
            Waveform
          </span>
          <div className="flex items-center gap-1">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                onClick={() => setGroupOpen((prev) => ({ ...prev, [g.id]: !prev[g.id] }))}
                className="px-2 py-0.5 rounded text-[10.5px] font-mono border cursor-pointer"
                style={{
                  backgroundColor: groupOpen[g.id] ? 'var(--bg-elevated)' : 'transparent',
                  borderColor: groupOpen[g.id] ? 'var(--border-strong)' : 'var(--border-subtle)',
                  color: groupOpen[g.id] ? 'var(--text-primary)' : 'var(--text-dim)',
                }}
              >
                {g.title}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCellWidth((w) => Math.max(24, w - 12))}
            title="Zoom out waveform"
            className="h-6 w-6 rounded border flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            <ZoomOut className="w-3 h-3" />
          </button>
          <button
            onClick={() => setCellWidth((w) => Math.min(110, w + 12))}
            title="Zoom in waveform"
            className="h-6 w-6 rounded border flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            <ZoomIn className="w-3 h-3" />
          </button>
          <button
            onClick={() => downloadTextFile(`${demoId}.vcd`, generateVcd(trace, demoId))}
            className="h-6 px-2 rounded border text-[10.5px] font-mono flex items-center gap-1 cursor-pointer hover:opacity-90"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--stage-mem)' }}
          >
            <Download className="w-3 h-3" />
            VCD
          </button>
          <button
            onClick={exportSvg}
            className="h-6 px-2 rounded border text-[10.5px] font-mono flex items-center gap-1 cursor-pointer hover:opacity-90"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            <Download className="w-3 h-3" />
            SVG
          </button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden font-mono text-[10.5px]">
        <div
          className="w-24 shrink-0 border-r overflow-hidden pt-[22px]"
          style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)' }}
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

        <div ref={scrollRef} className="flex-1 overflow-auto relative" style={{ backgroundColor: 'var(--bg-canvas)' }}>
          <div style={{ width: totalWidth, position: 'relative' }}>
            {/* Cycle ruler */}
            <div
              className="sticky top-0 z-10 flex border-b"
              style={{ height: 22, backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              {snaps.map((s) => (
                <div
                  key={s.cycle}
                  onClick={() => jumpToCycle(s.cycle)}
                  className="shrink-0 flex items-center px-1 border-r cursor-pointer text-[10px]"
                  style={{
                    width: cellWidth,
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: s.cycle === cycleIndex ? 'rgba(56, 189, 248, 0.2)' : 'transparent',
                    color: s.cycle === cycleIndex ? 'var(--stage-if)' : 'var(--text-dim)',
                    fontWeight: s.cycle === cycleIndex ? 700 : 400,
                  }}
                >
                  C{s.cycle}
                </div>
              ))}
            </div>

            {/* Active cursor vertical band */}
            <div
              className="pointer-events-none absolute top-[22px] bottom-0 z-20"
              style={{
                left: cycleIndex * cellWidth,
                width: cellWidth,
                borderLeft: '1.5px solid var(--stage-if)',
                borderRight: '1.5px solid rgba(56, 189, 248, 0.3)',
                backgroundColor: 'rgba(56, 189, 248, 0.06)',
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
                    <svg width={totalWidth} height={rowH} className="block" onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const idx = Math.floor((e.clientX - rect.left) / cellWidth);
                      jumpToCycle(idx);
                    }}>
                      <path
                        d={snaps
                          .map((s, i) => {
                            const x = i * cellWidth;
                            const v = Number(row.getValue(s));
                            const y = v ? 4 : 18;
                            return `${i === 0 ? 'M' : 'L'}${x},${y} L${x + cellWidth},${y}`;
                          })
                          .join(' ')}
                        fill="none"
                        stroke={row.color}
                        strokeWidth={1.6}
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
                              className="w-full h-[17px] px-1 rounded-[2px] flex items-center text-[9.5px] truncate border"
                              style={{
                                backgroundColor: `${row.color}1e`,
                                borderColor: `${row.color}66`,
                                color: row.color,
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
