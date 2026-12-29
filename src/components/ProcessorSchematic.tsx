import { useEffect, useRef, useState, useCallback, WheelEvent, PointerEvent } from 'react';
import { hex } from '../core/isa';
import {
  ALL_SCHEMA_CLASSES,
  CLICKABLE_CELL_TO_BLOCK,
  SCHEMA_HEIGHT,
  SCHEMA_WIDTH,
  computeActiveSchemaClasses,
} from '../core/schemaMap';
import { useSimulatorStore } from '../store/useSimulatorStore';

type CameraPreset = 'datapath' | 'full' | 'fsms';

const PRESET_BOXES: Record<CameraPreset, { x: number; y: number; w: number; h: number }> = {
  datapath: { x: 960, y: 110, w: 3720, h: 1960 },
  full: { x: 0, y: 0, w: SCHEMA_WIDTH, h: SCHEMA_HEIGHT },
  fsms: { x: 0, y: 980, w: 1100, h: 1120 },
};

const STAGE_STRIP_KEYS: Array<{ key: 'if' | 'id' | 'ex1' | 'ex2' | 'mem' | 'wb'; label: string }> = [
  { key: 'if', label: 'IF' },
  { key: 'id', label: 'ID' },
  { key: 'ex1', label: 'EX1' },
  { key: 'ex2', label: 'EX2' },
  { key: 'mem', label: 'MEM' },
  { key: 'wb', label: 'WB' },
];

export function ProcessorSchematic() {
  const { trace, cycleIndex, selectedBlock, selectBlock, dynamicPredict, theme } = useSimulatorStore();
  const snap = trace.snapshots[cycleIndex];

  const viewportRef = useRef<HTMLDivElement>(null);
  const svgHostRef = useRef<HTMLDivElement>(null);
  const prevClassesRef = useRef<Record<string, string[]>>({});
  const [svgReady, setSvgReady] = useState(false);
  const [svgError, setSvgError] = useState<string | null>(null);
  const [preset, setPreset] = useState<CameraPreset>('datapath');
  const [view, setView] = useState({ x: 0, y: 0, scale: 0.25 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const fitBox = useCallback((boxKey: CameraPreset) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const vw = vp.clientWidth;
    const vh = vp.clientHeight;
    if (vw < 10 || vh < 10) return;
    const box = PRESET_BOXES[boxKey];
    const pad = 20;
    const scale = Math.min((vw - pad * 2) / box.w, (vh - pad * 2) / box.h);
    const x = (vw - box.w * scale) / 2 - box.x * scale;
    const y = (vh - box.h * scale) / 2 - box.y * scale;
    setPreset(boxKey);
    setView({ x, y, scale });
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/schema.drawio.svg')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((raw) => {
        if (cancelled || !svgHostRef.current) return;
        const cleaned = raw
          .replace(/<\?xml[^>]*\?>/i, '')
          .replace(/<!DOCTYPE[^>]*>/i, '');
        svgHostRef.current.innerHTML = cleaned;
        const svgEl = svgHostRef.current.querySelector('svg');
        if (svgEl) {
          svgEl.setAttribute('width', String(SCHEMA_WIDTH));
          svgEl.setAttribute('height', String(SCHEMA_HEIGHT));
          svgEl.style.background = 'transparent';
          for (const cellId of Object.keys(CLICKABLE_CELL_TO_BLOCK)) {
            const node = svgEl.querySelector(`g[data-cell-id="${cellId}"]`);
            if (node) node.classList.add('is-clickable');
          }
        }
        prevClassesRef.current = {};
        setSvgReady(true);
      })
      .catch((err) => {
        if (!cancelled) setSvgError(String(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!svgReady) return;
    fitBox('datapath');
    const vp = viewportRef.current;
    if (!vp) return;
    const ro = new ResizeObserver(() => fitBox(preset));
    ro.observe(vp);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [svgReady]);

  useEffect(() => {
    if (!svgReady || !svgHostRef.current) return;
    const svgEl = svgHostRef.current.querySelector('svg');
    if (svgEl) {
      svgEl.style.colorScheme = theme;
      // Also rewrite inline light-dark() fallback explicitly on the root style attr
      svgEl.setAttribute('style', `background: transparent; background-color: transparent; color-scheme: ${theme};`);
    }
  }, [svgReady, theme]);

  useEffect(() => {
    if (!svgReady || !svgHostRef.current || !snap) return;
    const host = svgHostRef.current;
    const next = computeActiveSchemaClasses(snap, dynamicPredict, selectedBlock);
    const prev = prevClassesRef.current;

    const allIds = new Set([...Object.keys(prev), ...Object.keys(next)]);
    for (const id of allIds) {
      const el = host.querySelector(`g[data-cell-id="${id}"]`);
      if (!el) continue;
      const oldList = prev[id] ?? [];
      const newList = next[id] ?? [];
      for (const cls of oldList) {
        if (!newList.includes(cls)) el.classList.remove(cls);
      }
      for (const cls of newList) {
        if (!oldList.includes(cls)) el.classList.add(cls);
      }
    }
    prevClassesRef.current = next;

    return () => {
      if (!svgHostRef.current) return;
      for (const id of Object.keys(prevClassesRef.current)) {
        const el = svgHostRef.current.querySelector(`g[data-cell-id="${id}"]`);
        if (el) el.classList.remove(...ALL_SCHEMA_CLASSES);
      }
    };
  }, [svgReady, snap, dynamicPredict, selectedBlock]);

  const handleHostClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element | null;
    if (!target) return;
    let cur: Element | null = target;
    while (cur && cur !== e.currentTarget) {
      const cid = cur.getAttribute('data-cell-id');
      if (cid && CLICKABLE_CELL_TO_BLOCK[cid]) {
        const blk = CLICKABLE_CELL_TO_BLOCK[cid];
        selectBlock(selectedBlock === blk ? null : blk);
        return;
      }
      cur = cur.parentElement;
    }
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const vp = viewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
    setView((prev) => {
      const nextScale = Math.max(0.1, Math.min(2.4, prev.scale * factor));
      const worldX = (mx - prev.x) / prev.scale;
      const worldY = (my - prev.y) / prev.scale;
      return {
        scale: nextScale,
        x: mx - worldX * nextScale,
        y: my - worldY * nextScale,
      };
    });
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: view.x, origY: view.y };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setView((prev) => ({
      ...prev,
      x: dragRef.current!.origX + (e.clientX - dragRef.current!.startX),
      y: dragRef.current!.origY + (e.clientY - dragRef.current!.startY),
    }));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const zoomCenter = (factor: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const mx = vp.clientWidth / 2;
    const my = vp.clientHeight / 2;
    setView((prev) => {
      const nextScale = Math.max(0.1, Math.min(2.4, prev.scale * factor));
      const worldX = (mx - prev.x) / prev.scale;
      const worldY = (my - prev.y) / prev.scale;
      return { scale: nextScale, x: mx - worldX * nextScale, y: my - worldY * nextScale };
    });
  };

  if (!snap) return null;

  return (
    <section
      className="flex flex-col flex-1 min-w-0 min-h-0 relative overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Flat status + camera bar */}
      <div
        className="flex items-center justify-between gap-2 px-3 h-8 border-b shrink-0 text-[11px] font-mono"
        style={{ backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 min-w-0 overflow-hidden whitespace-nowrap">
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>C{snap.cycle}</span>
          <span style={{ color: 'var(--border-strong)' }}>|</span>
          {snap.events.length === 0 ? (
            <span style={{ color: 'var(--text-dim)' }}>pipeline advance</span>
          ) : (
            <span className="truncate" style={{ color: 'var(--text-muted)' }}>
              {snap.events.map((e) => e.label).join('  ·  ')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {(['datapath', 'full', 'fsms'] as const).map((key) => (
            <button
              key={key}
              onClick={() => fitBox(key)}
              className="h-6 px-2 rounded-[3px] border text-[10.5px] font-sans font-medium cursor-pointer"
              style={{
                backgroundColor: preset === key ? 'var(--accent)' : 'var(--bg-panel)',
                borderColor: preset === key ? 'var(--accent)' : 'var(--border-strong)',
                color: preset === key ? 'var(--accent-contrast)' : 'var(--text-muted)',
              }}
            >
              {key === 'datapath' ? 'Datapath' : key === 'full' ? 'Full' : 'FSMs'}
            </button>
          ))}
          <span className="mx-1 h-4 w-px" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <button
            onClick={() => zoomCenter(1 / 1.2)}
            className="h-6 w-6 rounded-[3px] border text-xs cursor-pointer"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            title="Zoom out"
          >
            −
          </button>
          <span className="w-9 text-center text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {Math.round(view.scale * 100)}%
          </span>
          <button
            onClick={() => zoomCenter(1.2)}
            className="h-6 w-6 rounded-[3px] border text-xs cursor-pointer"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            title="Zoom in"
          >
            +
          </button>
        </div>
      </div>

      {/* Compact 6-stage pipeline strip (never covers schematic wires) */}
      <div
        className="grid grid-cols-6 border-b shrink-0 font-mono text-[10.5px]"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        {STAGE_STRIP_KEYS.map((st, idx) => {
          const slot = snap.stages[st.key];
          const color =
            slot.status === 'flush'
              ? 'var(--sig-flush)'
              : slot.status === 'stall' || slot.status === 'bubble'
              ? 'var(--sig-stall)'
              : slot.status === 'swap-p0' || slot.status === 'swap-p1'
              ? 'var(--sig-fwd)'
              : slot.status === 'halt'
              ? 'var(--sig-wb)'
              : slot.valid
              ? 'var(--text-primary)'
              : 'var(--text-dim)';
          return (
            <div
              key={st.key}
              className={`px-2 py-1 min-w-0 flex items-center justify-between gap-1 ${idx > 0 ? 'border-l' : ''}`}
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span className="font-semibold shrink-0" style={{ color: 'var(--text-muted)' }}>
                {st.label}
              </span>
              <span className="truncate" style={{ color }} title={slot.text}>
                {slot.valid ? slot.shortText : slot.status === 'bubble' ? 'BUBBLE' : '—'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Pan/zoom schematic viewport */}
      <div
        ref={viewportRef}
        className="flex-1 min-h-0 relative overflow-hidden cursor-grab active:cursor-grabbing select-none"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {svgError && (
          <div className="p-4 text-xs font-mono" style={{ color: 'var(--sig-flush)' }}>
            Failed to load schematic: {svgError}
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: SCHEMA_WIDTH,
            height: SCHEMA_HEIGHT,
            transformOrigin: '0 0',
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            willChange: 'transform',
          }}
        >
          <div ref={svgHostRef} className="schema-host" onClick={handleHostClick} />

          {/* Synchronized live CAD annotation overlay in exact Draw.io coordinates */}
          {svgReady && (
            <svg
              viewBox={`0 0 ${SCHEMA_WIDTH} ${SCHEMA_HEIGHT}`}
              width={SCHEMA_WIDTH}
              height={SCHEMA_HEIGHT}
              style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible' }}
            >
              {/* Live unit value badges anchored directly at Draw.io blocks */}
              <g>
                <rect x={1276} y={1088} width={122} height={42} rx={4} fill="var(--bg-panel)" stroke="var(--sig-data)" strokeWidth={3} />
                <text x={1337} y={1117} textAnchor="middle" fill="var(--sig-data)" fontSize="25" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  0x{hex(snap.pc, 3)}
                </text>
              </g>

              {/* CCR live badge */}
              <g>
                <rect x={2715} y={620} width={190} height={42} rx={4} fill="var(--bg-panel)" stroke="var(--border-strong)" strokeWidth={3} />
                <text x={2810} y={649} textAnchor="middle" fill="var(--text-primary)" fontSize="24" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  Z={snap.ccr.z} N={snap.ccr.n} C={snap.ccr.c}
                </text>
              </g>

              {/* ALU live badge */}
              <g>
                <rect x={2525} y={1324} width={250} height={44} rx={4} fill="var(--bg-panel)" stroke={snap.wires.aluActive ? 'var(--sig-data)' : 'var(--border-subtle)'} strokeWidth={3} />
                <text x={2650} y={1354} textAnchor="middle" fill={snap.wires.aluActive ? 'var(--sig-data)' : 'var(--text-dim)'} fontSize="23" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {snap.alu.op} → {hex(snap.alu.result, 8)}
                </text>
              </g>

              {/* SP live badge */}
              <g>
                <rect x={3075} y={1434} width={148} height={42} rx={4} fill="var(--bg-panel)" stroke={snap.wires.spUpdate ? 'var(--sig-data)' : 'var(--border-strong)'} strokeWidth={3} />
                <text x={3149} y={1463} textAnchor="middle" fill="var(--text-primary)" fontSize="24" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  SP={hex(snap.sp, 3)}
                </text>
              </g>

              {/* Memory port arbitration badge */}
              <g>
                <rect x={2445} y={1902} width={430} height={46} rx={4} fill="var(--bg-panel)" stroke={snap.dataReq ? 'var(--sig-mem)' : 'var(--sig-data)'} strokeWidth={3} />
                <text x={2660} y={1933} textAnchor="middle" fill={snap.dataReq ? 'var(--sig-mem)' : 'var(--sig-data)'} fontSize="24" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {snap.dataReq ? `EX2 ${snap.ramWren ? 'WR' : 'RD'} @0x${hex(snap.ramAddr, 3)}` : `IF RD @0x${hex(snap.ramAddr, 3)}`} · q={hex(snap.ramQ, 8)}
                </text>
              </g>

              {/* OUT Reg live badge */}
              <g>
                <rect x={3808} y={1344} width={186} height={42} rx={4} fill="var(--bg-panel)" stroke={snap.wires.outWrite ? 'var(--sig-wb)' : 'var(--border-strong)'} strokeWidth={3} />
                <text x={3901} y={1373} textAnchor="middle" fill={snap.wires.outWrite ? 'var(--sig-wb)' : 'var(--text-primary)'} fontSize="23" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {hex(snap.outPort, 8)}
                </text>
              </g>

              {/* Active WB writeback badge */}
              {snap.wb.we && (
                <g>
                  <rect x={4270} y={1175} width={285} height={46} rx={4} fill="var(--bg-panel)" stroke="var(--sig-wb)" strokeWidth={3.5} />
                  <text x={4412} y={1206} textAnchor="middle" fill="var(--sig-wb)" fontSize="24" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    R{snap.wb.rdst} ← {hex(snap.wb.data, 8)}
                  </text>
                </g>
              )}
            </svg>
          )}
        </div>
      </div>

      {/* Minimal CAD footer */}
      <div
        className="flex items-center justify-between gap-3 px-3 h-6 border-t shrink-0 text-[10px] font-mono overflow-x-auto whitespace-nowrap"
        style={{ backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)', color: 'var(--text-dim)' }}
      >
        <div className="flex items-center gap-3">
          <span><b style={{ color: 'var(--sig-data)' }}>—</b> Data/Fetch</span>
          <span><b style={{ color: 'var(--sig-fwd)' }}>—</b> Forward</span>
          <span><b style={{ color: 'var(--sig-mem)' }}>—</b> Memory</span>
          <span><b style={{ color: 'var(--sig-wb)' }}>—</b> Writeback</span>
          <span><b style={{ color: 'var(--sig-stall)' }}>—</b> Stall</span>
          <span><b style={{ color: 'var(--sig-flush)' }}>—</b> Flush/Redirect</span>
        </div>
        <span>Scroll zoom · Drag pan · Click unit</span>
      </div>
    </section>
  );
}
