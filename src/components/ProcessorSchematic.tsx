import { useEffect, useRef, useState, useCallback, PointerEvent } from 'react';
import { hex } from '../core/isa';
import {
  CLICKABLE_CELL_TO_BLOCK,
  SCHEMA_VIEWBOX,
  computeActiveSchemaClasses,
} from '../core/schemaMap';
import { useSimulatorStore } from '../store/useSimulatorStore';

const STAGES: Array<{ key: 'if' | 'id' | 'ex1' | 'ex2' | 'mem' | 'wb'; label: string }> = [
  { key: 'if', label: 'IF' },
  { key: 'id', label: 'ID' },
  { key: 'ex1', label: 'EX1' },
  { key: 'ex2', label: 'EX2' },
  { key: 'mem', label: 'MEM' },
  { key: 'wb', label: 'WB' },
];

const SCHEMA_STAGE_MARKERS: Array<{ key: 'if' | 'id' | 'ex1' | 'ex2' | 'mem' | 'wb'; label: string; x: number; w: number }> = [
  { key: 'if', label: 'IF', x: 1185, w: 295 },
  { key: 'id', label: 'ID', x: 1685, w: 410 },
  { key: 'ex1', label: 'EX1', x: 2365, w: 420 },
  { key: 'ex2', label: 'EX2', x: 3095, w: 430 },
  { key: 'mem', label: 'MEM', x: 3810, w: 335 },
  { key: 'wb', label: 'WB', x: 4280, w: 335 },
];

const MIN_SCALE = 0.14;
const MAX_SCALE = 1.6;
const MIN_VISIBLE_PX = 120;

export function ProcessorSchematic() {
  const { trace, cycleIndex, selectedBlock, selectBlock, followedPc, setFollowedPc, dynamicPredict, theme } = useSimulatorStore();
  const snap = trace.snapshots[cycleIndex];

  const viewportRef = useRef<HTMLDivElement>(null);
  const svgHostRef = useRef<HTMLDivElement>(null);
  const prevClassesRef = useRef<Record<string, string[]>>({});
  const [svgReady, setSvgReady] = useState(false);
  const [svgError, setSvgError] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, scale: 0.28 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const didDragRef = useRef(false);

  const clampView = useCallback((x: number, y: number, scale: number) => {
    const safeScale = Number.isFinite(scale)
      ? Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale))
      : 0.28;
    const safeX = Number.isFinite(x) ? x : 0;
    const safeY = Number.isFinite(y) ? y : 0;
    const vp = viewportRef.current;
    if (!vp) {
      return { x: safeX, y: safeY, scale: safeScale };
    }
    const vw = vp.clientWidth;
    const vh = vp.clientHeight;
    if (vw < 10 || vh < 10) {
      return { x: safeX, y: safeY, scale: safeScale };
    }
    const contentW = SCHEMA_VIEWBOX.w * safeScale;
    const contentH = SCHEMA_VIEWBOX.h * safeScale;
    const marginX = Math.min(MIN_VISIBLE_PX, contentW);
    const marginY = Math.min(MIN_VISIBLE_PX, contentH);
    const minX = marginX - contentW;
    const maxX = vw - marginX;
    const minY = marginY - contentH;
    const maxY = vh - marginY;
    return {
      x: Math.max(minX, Math.min(maxX, safeX)),
      y: Math.max(minY, Math.min(maxY, safeY)),
      scale: safeScale,
    };
  }, []);

  const fitDatapath = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const vw = vp.clientWidth;
    const vh = vp.clientHeight;
    if (vw < 10 || vh < 10) return;
    const padX = 20;
    const padTop = 58;
    const padBottom = 42;
    const scale = Math.min((vw - padX * 2) / SCHEMA_VIEWBOX.w, (vh - padTop - padBottom) / SCHEMA_VIEWBOX.h);
    const x = (vw - SCHEMA_VIEWBOX.w * scale) / 2;
    const y = padTop + (vh - padTop - padBottom - SCHEMA_VIEWBOX.h * scale) / 2;
    setView(clampView(x, y, scale));
  }, [clampView]);

  useEffect(() => {
    let cancelled = false;
    fetch('/schema.drawio.svg')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((raw) => {
        if (cancelled || !svgHostRef.current) return;
        svgHostRef.current.innerHTML = raw;
        const svgEl = svgHostRef.current.querySelector('svg');
        if (svgEl) {
          svgEl.setAttribute('viewBox', `${SCHEMA_VIEWBOX.x} ${SCHEMA_VIEWBOX.y} ${SCHEMA_VIEWBOX.w} ${SCHEMA_VIEWBOX.h}`);
          svgEl.setAttribute('width', String(SCHEMA_VIEWBOX.w));
          svgEl.setAttribute('height', String(SCHEMA_VIEWBOX.h));
          svgEl.setAttribute('style', `background: transparent; background-color: transparent; color-scheme: ${theme};`);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!svgReady || !svgHostRef.current) return;
    const svgEl = svgHostRef.current.querySelector('svg');
    if (svgEl) {
      svgEl.setAttribute('style', `background: transparent; background-color: transparent; color-scheme: ${theme};`);
    }
  }, [svgReady, theme]);

  useEffect(() => {
    if (!svgReady) return;
    fitDatapath();
    const vp = viewportRef.current;
    if (!vp) return;
    const ro = new ResizeObserver(() => fitDatapath());
    ro.observe(vp);
    return () => ro.disconnect();
  }, [svgReady, fitDatapath]);

  useEffect(() => {
    if (!svgReady || !svgHostRef.current || !snap) return;
    const host = svgHostRef.current;
    const next = computeActiveSchemaClasses(snap, dynamicPredict, selectedBlock, followedPc);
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
  }, [svgReady, snap, dynamicPredict, selectedBlock, followedPc]);

  const handlePointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  useEffect(() => {
    window.addEventListener('pointerup', handlePointerUp);
    return () => window.removeEventListener('pointerup', handlePointerUp);
  }, [handlePointerUp]);

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: globalThis.WheelEvent) => {
      e.preventDefault();
      const rect = vp.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
      setView((prev) => {
        const nextScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, prev.scale * factor));
        const worldX = (mx - prev.x) / prev.scale;
        const worldY = (my - prev.y) / prev.scale;
        return clampView(mx - worldX * nextScale, my - worldY * nextScale, nextScale);
      });
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [clampView]);

  const handleHostClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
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

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    didDragRef.current = false;
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: view.x, origY: view.y };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      didDragRef.current = true;
    }
    const nextX = drag.origX + dx;
    const nextY = drag.origY + dy;
    setView((prev) => clampView(nextX, nextY, prev.scale));
  };

  const zoomCenter = (factor: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const mx = vp.clientWidth / 2;
    const my = vp.clientHeight / 2;
    setView((prev) => {
      const nextScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, prev.scale * factor));
      const worldX = (mx - prev.x) / prev.scale;
      const worldY = (my - prev.y) / prev.scale;
      return clampView(mx - worldX * nextScale, my - worldY * nextScale, nextScale);
    });
  };

  if (!snap) return null;

  return (
    <section
      className="flex-1 min-w-0 min-h-0 relative overflow-hidden select-none"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Floating minimal stage readout bar */}
      <div className="absolute top-2.5 left-3 right-3 z-20 flex flex-col items-start gap-1.5 pointer-events-none">
        <div
          className="flex items-center gap-0.5 rounded-lg p-1 border shadow-sm pointer-events-auto max-w-full overflow-x-auto"
          style={{
            backgroundColor: theme === 'dark' ? 'rgba(22, 25, 31, 0.9)' : 'rgba(255, 255, 255, 0.94)',
            borderColor: 'var(--border-subtle)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <span className="px-1.5 text-[10.5px] font-mono font-semibold shrink-0" style={{ color: 'var(--text-primary)' }}>
            C{snap.cycle}
          </span>
          {STAGES.map((st) => {
            const slot = snap.stages[st.key];
            const isFollowed = followedPc !== null && slot.valid && slot.pc === followedPc;
            const isDimmed = followedPc !== null && !isFollowed;
            const isFlush = slot.status === 'flush';
            const isStall = slot.status === 'stall' || slot.status === 'bubble';
            const isSwap = slot.status === 'swap-p0' || slot.status === 'swap-p1';
            const isHalt = slot.status === 'halt';
            const bg = isDimmed
              ? 'transparent'
              : isFlush
              ? 'var(--sig-flush-bg)'
              : isStall
              ? 'var(--sig-stall-bg)'
              : isSwap
              ? 'var(--sig-fwd-bg)'
              : isHalt
              ? 'var(--sig-wb-bg)'
              : slot.valid
              ? 'var(--sig-data-bg)'
              : 'transparent';
            const fg = isDimmed
              ? 'var(--text-dim)'
              : isFlush
              ? 'var(--sig-flush)'
              : isStall
              ? 'var(--sig-stall)'
              : isSwap
              ? 'var(--sig-fwd)'
              : isHalt
              ? 'var(--sig-wb)'
              : slot.valid
              ? 'var(--sig-data)'
              : 'var(--text-dim)';
            return (
              <button
                key={st.key}
                type="button"
                disabled={!slot.valid}
                onClick={() => slot.valid && setFollowedPc(slot.pc)}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[10px] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default transition-opacity"
                style={{
                  backgroundColor: bg,
                  opacity: isDimmed ? 0.45 : 1,
                  outline: isFollowed ? `1.5px solid ${fg}` : 'none',
                  outlineOffset: -1,
                }}
                title={slot.valid ? `Follow 0x${hex(slot.pc, 3)} — ${slot.text}` : slot.text}
              >
                <span className="font-semibold opacity-75" style={{ color: fg }}>
                  {st.label}
                </span>
                <span style={{ color: slot.valid ? fg : 'var(--text-dim)' }}>
                  {slot.valid ? slot.shortText : slot.status === 'bubble' ? 'BUB' : '—'}
                </span>
              </button>
            );
          })}
          {followedPc !== null && (
            <button
              type="button"
              onClick={() => setFollowedPc(null)}
              className="ml-1 px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              title="Clear instruction spotlight"
            >
              0x{hex(followedPc, 3)} ×
            </button>
          )}
        </div>

        {snap.events.length > 0 && (
          <div
            className="px-2 py-0.5 rounded-md border font-mono text-[10px] whitespace-nowrap max-w-full truncate pointer-events-auto"
            style={{
              backgroundColor: theme === 'dark' ? 'rgba(22, 25, 31, 0.88)' : 'rgba(255, 255, 255, 0.92)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
              backdropFilter: 'blur(6px)',
            }}
          >
            {snap.events.map((e) => e.label).join('  ·  ')}
          </div>
        )}
      </div>

      {/* Full-bleed pan/zoom schematic canvas */}
      <div
        ref={viewportRef}
        className="w-full h-full relative overflow-hidden cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {svgError && (
          <div className="p-6 pt-16 text-xs font-mono" style={{ color: 'var(--sig-flush)' }}>
            Failed to load schematic: {svgError}
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: SCHEMA_VIEWBOX.w,
            height: SCHEMA_VIEWBOX.h,
            transformOrigin: '0 0',
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          }}
        >
          <div
            ref={svgHostRef}
            className="schema-host"
            onClick={handleHostClick}
            style={{ position: 'absolute', left: 0, top: 0 }}
          />

          {/* Live value tags ONLY on key/active datapath points */}
          {svgReady && (
            <svg
              viewBox={`${SCHEMA_VIEWBOX.x} ${SCHEMA_VIEWBOX.y} ${SCHEMA_VIEWBOX.w} ${SCHEMA_VIEWBOX.h}`}
              width={SCHEMA_VIEWBOX.w}
              height={SCHEMA_VIEWBOX.h}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                pointerEvents: 'none',
                overflow: 'visible',
              }}
            >
              {/* In-schematic stage markers aligned below pipeline registers */}
              {SCHEMA_STAGE_MARKERS.map((m) => {
                const slot = snap.stages[m.key];
                const isFollowed = followedPc !== null && slot.valid && slot.pc === followedPc;
                const dimmed = followedPc !== null && !isFollowed;
                const active = slot.valid && !dimmed;
                const stroke = isFollowed
                  ? 'var(--sig-data)'
                  : slot.status === 'flush' && !dimmed
                  ? 'var(--sig-flush)'
                  : slot.status === 'swap-p0' || slot.status === 'swap-p1'
                  ? 'var(--sig-fwd)'
                  : m.key === 'wb' && snap.wb.we && !dimmed
                  ? 'var(--sig-wb)'
                  : active
                  ? 'var(--border-strong)'
                  : 'var(--border-subtle)';
                return (
                  <g key={m.key} opacity={dimmed ? 0.3 : 1}>
                    <rect
                      x={m.x}
                      y={1665}
                      width={m.w}
                      height={50}
                      rx={6}
                      fill={isFollowed ? 'var(--sig-data-bg)' : 'var(--bg-panel)'}
                      stroke={stroke}
                      strokeWidth={isFollowed ? 4 : 2.5}
                    />
                    <text
                      x={m.x + m.w / 2}
                      y={1698}
                      textAnchor="middle"
                      fill={isFollowed ? 'var(--sig-data)' : active ? 'var(--text-primary)' : 'var(--text-dim)'}
                      fontSize="24"
                      fontWeight={isFollowed ? '700' : '600'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {slot.valid ? `${m.label}: ${slot.shortText}` : `${m.label}: —`}
                    </text>
                  </g>
                );
              })}

              {/* PC */}
              <g>
                <rect x={1272} y={1084} width={130} height={44} rx={6} fill="var(--sig-data-bg)" stroke="var(--sig-data)" strokeWidth={3} />
                <text x={1337} y={1114} textAnchor="middle" fill="var(--sig-data)" fontSize="25" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  0x{hex(snap.pc, 3)}
                </text>
              </g>

              {/* CCR */}
              <g>
                <rect
                  x={2715}
                  y={618}
                  width={190}
                  height={44}
                  rx={6}
                  fill={snap.wires.ccrWrite || snap.wires.ccrClear || snap.wires.rtiRestore ? 'var(--sig-data-bg)' : 'var(--bg-panel)'}
                  stroke={snap.wires.ccrWrite || snap.wires.ccrClear || snap.wires.rtiRestore ? 'var(--sig-data)' : 'var(--border-strong)'}
                  strokeWidth={2.5}
                />
                <text x={2810} y={648} textAnchor="middle" fill="var(--text-primary)" fontSize="24" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  Z={snap.ccr.z} N={snap.ccr.n} C={snap.ccr.c}
                </text>
              </g>

              {/* ALU (only shown when active) */}
              {snap.wires.aluActive && (
                <g>
                  <rect x={2515} y={1326} width={270} height={46} rx={6} fill="var(--sig-data-bg)" stroke="var(--sig-data)" strokeWidth={3} />
                  <text x={2650} y={1357} textAnchor="middle" fill="var(--sig-data)" fontSize="23" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {snap.alu.op} → {hex(snap.alu.result, 8)}
                  </text>
                </g>
              )}

              {/* SP */}
              <g>
                <rect
                  x={3072}
                  y={1436}
                  width={154}
                  height={44}
                  rx={6}
                  fill={snap.wires.spUpdate ? 'var(--sig-data-bg)' : 'var(--bg-panel)'}
                  stroke={snap.wires.spUpdate ? 'var(--sig-data)' : 'var(--border-strong)'}
                  strokeWidth={2.5}
                />
                <text x={3149} y={1466} textAnchor="middle" fill="var(--text-primary)" fontSize="24" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  SP={hex(snap.sp, 3)}
                </text>
              </g>

              {/* Memory access */}
              <g>
                <rect
                  x={2442}
                  y={1902}
                  width={436}
                  height={46}
                  rx={6}
                  fill={snap.dataReq ? 'var(--sig-mem-bg)' : 'var(--sig-data-bg)'}
                  stroke={snap.dataReq ? 'var(--sig-mem)' : 'var(--sig-data)'}
                  strokeWidth={3}
                />
                <text
                  x={2660}
                  y={1933}
                  textAnchor="middle"
                  fill={snap.dataReq ? 'var(--sig-mem)' : 'var(--sig-data)'}
                  fontSize="24"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {snap.dataReq ? `EX2 ${snap.ramWren ? 'WR' : 'RD'} @0x${hex(snap.ramAddr, 3)}` : `IF RD @0x${hex(snap.ramAddr, 3)}`} · {hex(snap.ramQ, 8)}
                </text>
              </g>

              {/* OUT Reg (highlighted on write) */}
              {snap.wires.outWrite && (
                <g>
                  <rect x={3806} y={1346} width={190} height={44} rx={6} fill="var(--sig-wb-bg)" stroke="var(--sig-wb)" strokeWidth={3} />
                  <text x={3901} y={1376} textAnchor="middle" fill="var(--sig-wb)" fontSize="23" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    OUT={hex(snap.outPort, 6)}
                  </text>
                </g>
              )}

              {/* WB writeback (only when writing) */}
              {snap.wb.we && (
                <g>
                  <rect x={4265} y={1175} width={290} height={46} rx={6} fill="var(--sig-wb-bg)" stroke="var(--sig-wb)" strokeWidth={3.5} />
                  <text x={4410} y={1206} textAnchor="middle" fill="var(--sig-wb)" fontSize="24" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    R{snap.wb.rdst} ← {hex(snap.wb.data, 8)}
                  </text>
                </g>
              )}
            </svg>
          )}
        </div>
      </div>

      {/* Floating subtle legend (bottom-left) */}
      <div
        className="absolute bottom-3 left-3 z-20 flex items-center gap-3 px-2.5 py-1 rounded-md border shadow-sm text-[10.5px] font-medium"
        style={{
          backgroundColor: theme === 'dark' ? 'rgba(22, 25, 31, 0.88)' : 'rgba(255, 255, 255, 0.92)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--sig-data)' }} />Active</span>
        <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--sig-fwd)' }} />Forward</span>
        <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--sig-mem)' }} />Memory</span>
        <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--sig-wb)' }} />Writeback</span>
        <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--sig-flush)' }} />Flush</span>
      </div>

      {/* Floating zoom controls (bottom-right) */}
      <div
        className="absolute bottom-3 right-3 z-20 flex items-center rounded-md border shadow-sm overflow-hidden text-[11px] font-mono"
        style={{
          backgroundColor: theme === 'dark' ? 'rgba(22, 25, 31, 0.88)' : 'rgba(255, 255, 255, 0.92)',
          borderColor: 'var(--border-subtle)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <button
          onClick={() => zoomCenter(1 / 1.2)}
          className="h-7 w-7 cursor-pointer hover:opacity-70"
          style={{ color: 'var(--text-primary)' }}
          title="Zoom out"
        >
          −
        </button>
        <button
          onClick={fitDatapath}
          className="h-7 px-2 border-x cursor-pointer hover:opacity-70"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          title="Fit datapath"
        >
          {Math.round(view.scale * 100)}%
        </button>
        <button
          onClick={() => zoomCenter(1.2)}
          className="h-7 w-7 cursor-pointer hover:opacity-70"
          style={{ color: 'var(--text-primary)' }}
          title="Zoom in"
        >
          +
        </button>
      </div>
    </section>
  );
}
