import { useState, useRef, WheelEvent, PointerEvent } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { FWD_EX1_EX2, FWD_EX2_MEM, FWD_MEM_WB, hex } from '../core/isa';
import { StageSlot } from '../core/simulator';
import { useSimulatorStore } from '../store/useSimulatorStore';

const STAGE_META = [
  { key: 'if', label: 'IF', sub: 'Fetch', x: 16, w: 184, color: 'var(--stage-if)', regLabel: 'IF/ID', regBits: '45b', regX: 206 },
  { key: 'id', label: 'ID', sub: 'Decode', x: 224, w: 196, color: 'var(--stage-id)', regLabel: 'ID/EX1', regBits: '147b', regX: 426 },
  { key: 'ex1', label: 'EX1', sub: 'Execute 1', x: 444, w: 196, color: 'var(--stage-ex1)', regLabel: 'EX1/EX2', regBits: '131b', regX: 646 },
  { key: 'ex2', label: 'EX2', sub: 'Execute 2', x: 664, w: 196, color: 'var(--stage-ex2)', regLabel: 'EX2/MEM', regBits: '43b', regX: 866 },
  { key: 'mem', label: 'MEM', sub: 'Memory', x: 884, w: 196, color: 'var(--stage-mem)', regLabel: 'MEM/WB', regBits: '71b', regX: 1086 },
  { key: 'wb', label: 'WB', sub: 'WriteBack', x: 1104, w: 188, color: 'var(--stage-wb)', regLabel: '', regBits: '', regX: 0 },
] as const;

const PRED_LABELS = ['00 SNT', '01 WNT', '10 WT', '11 ST'];

function slotBorderColor(slot: StageSlot, defaultColor: string): string {
  if (slot.status === 'flush') return 'var(--sig-flush)';
  if (slot.status === 'stall' || slot.status === 'bubble') return 'var(--sig-stall)';
  if (slot.status === 'swap-p0' || slot.status === 'swap-p1') return 'var(--sig-fwd)';
  if (slot.status === 'uop1' || slot.status === 'uop2') return 'var(--stage-ex2)';
  if (slot.status === 'halt') return 'var(--stage-wb)';
  if (!slot.valid) return 'var(--border-subtle)';
  return defaultColor;
}

function eventStyle(kind: string): { bg: string; color: string; border: string } {
  switch (kind) {
    case 'fwd': return { bg: 'rgba(251, 191, 36, 0.14)', color: 'var(--sig-fwd)', border: 'rgba(251, 191, 36, 0.45)' };
    case 'stall': return { bg: 'rgba(249, 115, 22, 0.14)', color: 'var(--sig-stall)', border: 'rgba(249, 115, 22, 0.45)' };
    case 'flush': return { bg: 'rgba(239, 68, 68, 0.14)', color: 'var(--sig-flush)', border: 'rgba(239, 68, 68, 0.45)' };
    case 'mem-arb': return { bg: 'rgba(45, 212, 191, 0.14)', color: 'var(--stage-mem)', border: 'rgba(45, 212, 191, 0.45)' };
    case 'swap': return { bg: 'rgba(245, 158, 11, 0.14)', color: 'var(--stage-ex1)', border: 'rgba(245, 158, 11, 0.45)' };
    case 'int': return { bg: 'rgba(251, 113, 133, 0.14)', color: 'var(--stage-ex2)', border: 'rgba(251, 113, 133, 0.45)' };
    case 'halt': return { bg: 'rgba(74, 222, 128, 0.16)', color: 'var(--stage-wb)', border: 'rgba(74, 222, 128, 0.45)' };
    case 'io': return { bg: 'rgba(167, 139, 250, 0.14)', color: 'var(--stage-id)', border: 'rgba(167, 139, 250, 0.45)' };
    default: return { bg: 'rgba(56, 189, 248, 0.12)', color: 'var(--stage-if)', border: 'rgba(56, 189, 248, 0.4)' };
  }
}

export function ProcessorSchematic() {
  const { trace, cycleIndex, selectedBlock, selectBlock, dynamicPredict } = useSimulatorStore();
  const snap = trace.snapshots[cycleIndex];

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  if (!snap) return null;

  const w = snap.wires;
  const fwdEx1Ex2 = w.fwdA === FWD_EX1_EX2 || w.fwdB === FWD_EX1_EX2;
  const fwdEx2Mem = w.fwdA === FWD_EX2_MEM || w.fwdB === FWD_EX2_MEM;
  const fwdMemWb = w.fwdA === FWD_MEM_WB || w.fwdB === FWD_MEM_WB;

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((z) => Math.max(0.65, Math.min(2.2, Number((z + delta).toFixed(2)))));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('[data-block]')) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setPan({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const blockProps = (id: string) => ({
    'data-block': id,
    onClick: () => selectBlock(selectedBlock === id ? null : id),
    style: { cursor: 'pointer' },
  });

  const blockStroke = (id: string, active: boolean, activeColor: string) =>
    selectedBlock === id ? '#FFFFFF' : active ? activeColor : 'var(--border-strong)';

  const blockStrokeWidth = (id: string, active: boolean) =>
    selectedBlock === id ? 2.2 : active ? 1.8 : 1;

  return (
    <section
      className="flex flex-col flex-1 min-w-0 min-h-0 relative overflow-hidden canvas-grid"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b shrink-0 z-10" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
          {snap.events.length === 0 ? (
            <span className="text-[11px] font-mono" style={{ color: 'var(--text-dim)' }}>
              Steady pipeline advance
            </span>
          ) : (
            snap.events.map((ev, i) => {
              const s = eventStyle(ev.kind);
              return (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap border"
                  style={{ backgroundColor: s.bg, color: s.color, borderColor: s.border }}
                >
                  {ev.label}
                </span>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
            title="Zoom out"
            className="h-6 w-6 rounded border flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono w-10 text-center" style={{ color: 'var(--text-muted)' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            title="Zoom in"
            className="h-6 w-6 rounded border flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={resetView}
            title="Fit view"
            className="h-6 w-6 rounded border flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            <Maximize2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden p-2">
        <svg
          viewBox="0 0 1308 548"
          className="w-full h-full max-w-[1440px]"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: dragRef.current ? 'none' : 'transform 120ms ease-out',
          }}
        >
          <defs>
            <marker id="arr-idle" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,1 L7,4 L0,7 z" fill="var(--wire-idle)" />
            </marker>
            <marker id="arr-if" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,1 L7,4 L0,7 z" fill="var(--stage-if)" />
            </marker>
            <marker id="arr-id" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,1 L7,4 L0,7 z" fill="var(--stage-id)" />
            </marker>
            <marker id="arr-ex2" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,1 L7,4 L0,7 z" fill="var(--stage-ex2)" />
            </marker>
            <marker id="arr-mem" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,1 L7,4 L0,7 z" fill="var(--stage-mem)" />
            </marker>
            <marker id="arr-wb" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,1 L7,4 L0,7 z" fill="var(--stage-wb)" />
            </marker>
            <marker id="arr-fwd" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,1 L7,4 L0,7 z" fill="var(--sig-fwd)" />
            </marker>
            <marker id="arr-flush" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,1 L7,4 L0,7 z" fill="var(--sig-flush)" />
            </marker>
          </defs>

          {/* Stage Columns & Header Cards */}
          {STAGE_META.map((st) => {
            const slot = snap.stages[st.key];
            const bc = slotBorderColor(slot, st.color);
            return (
              <g key={st.key}>
                <rect
                  x={st.x}
                  y={10}
                  width={st.w}
                  height={442}
                  rx={8}
                  fill="var(--bg-panel)"
                  fillOpacity={0.55}
                  stroke="var(--border-subtle)"
                  strokeWidth={1}
                />
                <rect
                  x={st.x + 8}
                  y={18}
                  width={st.w - 16}
                  height={62}
                  rx={6}
                  fill="var(--bg-elevated)"
                  stroke={bc}
                  strokeWidth={slot.valid || slot.status === 'bubble' ? 1.8 : 1}
                />
                <text x={st.x + 18} y={36} fill={st.color} fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {st.label}
                </text>
                <text x={st.x + st.w - 18} y={36} textAnchor="end" fill="var(--text-dim)" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  {slot.valid ? `0x${hex(slot.pc, 3)}` : st.sub}
                </text>
                <text
                  x={st.x + st.w / 2}
                  y={58}
                  textAnchor="middle"
                  fill={slot.status === 'flush' ? 'var(--sig-flush)' : slot.status === 'stall' || slot.status === 'bubble' ? 'var(--sig-stall)' : slot.valid ? 'var(--text-primary)' : 'var(--text-dim)'}
                  fontSize="12"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {slot.shortText}
                </text>
                <text
                  x={st.x + st.w / 2}
                  y={72}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {slot.status === 'flush' ? 'FLUSHED' : slot.status === 'stall' ? 'STALLED' : slot.status === 'bubble' ? 'BUBBLE' : slot.status === 'swap-p0' ? 'PHASE 0: Ra←Rb' : slot.status === 'swap-p1' ? 'PHASE 1: Rb←Ra' : slot.status === 'uop1' ? 'INT µop1 PUSH' : slot.status === 'uop2' ? 'INT µop2 LOAD' : slot.status === 'halt' ? 'HLT' : slot.valid ? 'VALID' : 'EMPTY'}
                </text>

                {/* Pipeline register bar */}
                {st.regLabel && (
                  <g>
                    <rect
                      x={st.regX}
                      y={96}
                      width={12}
                      height={344}
                      rx={3}
                      fill={
                        (st.regLabel === 'IF/ID' && w.flushId) ||
                        (st.regLabel === 'ID/EX1' && w.flushE1) ||
                        (st.regLabel === 'EX1/EX2' && w.flushE2)
                          ? 'rgba(239, 68, 68, 0.35)'
                          : st.regLabel === 'IF/ID' && w.stallIfId
                          ? 'rgba(249, 115, 22, 0.35)'
                          : 'var(--bg-elevated)'
                      }
                      stroke={
                        (st.regLabel === 'IF/ID' && w.flushId) ||
                        (st.regLabel === 'ID/EX1' && w.flushE1) ||
                        (st.regLabel === 'EX1/EX2' && w.flushE2)
                          ? 'var(--sig-flush)'
                          : st.regLabel === 'IF/ID' && w.stallIfId
                          ? 'var(--sig-stall)'
                          : 'var(--border-strong)'
                      }
                      strokeWidth={1.2}
                    />
                    <text
                      x={st.regX + 6}
                      y={270}
                      textAnchor="middle"
                      fill="var(--text-muted)"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                      transform={`rotate(-90 ${st.regX + 6} 270)`}
                    >
                      {st.regLabel} ({st.regBits})
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Primary stage-to-stage static/animated connections */}
          <path d="M 192 222 L 206 222" stroke={w.ramQToIfId ? 'var(--stage-if)' : 'var(--wire-idle)'} strokeWidth={w.ramQToIfId ? 2 : 1.2} className={w.ramQToIfId ? 'wire-pulse' : ''} markerEnd={w.ramQToIfId ? 'url(#arr-if)' : 'url(#arr-idle)'} />
          <path d="M 412 222 L 426 222" stroke={snap.stages.id.valid && !w.stallIfId ? 'var(--stage-id)' : 'var(--wire-idle)'} strokeWidth={1.5} markerEnd={snap.stages.id.valid ? 'url(#arr-id)' : 'url(#arr-idle)'} />
          <path d="M 632 222 L 646 222" stroke={snap.stages.ex1.valid ? 'var(--stage-ex1)' : 'var(--wire-idle)'} strokeWidth={1.5} markerEnd="url(#arr-idle)" />
          <path d="M 852 222 L 866 222" stroke={snap.stages.ex2.valid ? 'var(--stage-ex2)' : 'var(--wire-idle)'} strokeWidth={1.5} markerEnd="url(#arr-idle)" />
          <path d="M 1072 222 L 1086 222" stroke={w.ramQToMemWb ? 'var(--stage-mem)' : 'var(--wire-idle)'} strokeWidth={w.ramQToMemWb ? 2.2 : 1.4} className={w.ramQToMemWb ? 'wire-pulse' : ''} markerEnd={w.ramQToMemWb ? 'url(#arr-mem)' : 'url(#arr-idle)'} />

          {/* IF: PC Mux, PC Reg, Predictor */}
          <g {...blockProps('pc')}>
            <rect x={28} y={110} width={160} height={68} rx={6} fill="var(--bg-input)" stroke={blockStroke('pc', w.fetchActive, 'var(--stage-if)')} strokeWidth={blockStrokeWidth('pc', w.fetchActive)} />
            <text x={38} y={128} fill="var(--stage-if)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">PC MUX (4:1)</text>
            <text x={178} y={128} textAnchor="end" fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">{snap.pcSel}</text>
            <text x={38} y={148} fill="var(--text-muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">next_pc</text>
            <text x={178} y={148} textAnchor="end" fill="var(--text-primary)" fontSize="11.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">0x{hex(snap.nextPc, 3)}</text>
            <text x={38} y={166} fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">pc_en={snap.signals['pc_en']}</text>
            <text x={178} y={166} textAnchor="end" fill={snap.fetchGranted ? 'var(--stage-wb)' : 'var(--sig-stall)'} fontSize="9.5" fontFamily="JetBrains Mono, monospace">grant={snap.fetchGranted ? '1' : '0'}</text>

            <rect x={28} y={196} width={160} height={68} rx={6} fill="var(--bg-input)" stroke={blockStroke('pc', true, 'var(--stage-if)')} strokeWidth={1.4} />
            <text x={38} y={214} fill="var(--stage-if)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">PC_REG</text>
            <text x={178} y={214} textAnchor="end" fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">{snap.bootLabel.replace('BOOT_', '')}</text>
            <text x={108} y={240} textAnchor="middle" fill="var(--text-primary)" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">0x{hex(snap.pc, 3)}</text>
            <text x={108} y={255} textAnchor="middle" fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">12-bit internal PC</text>
          </g>

          <g {...blockProps('predictor')}>
            <rect x={28} y={288} width={160} height={74} rx={6} fill="var(--bg-input)" stroke={blockStroke('predictor', dynamicPredict, 'var(--stage-if)')} strokeWidth={blockStrokeWidth('predictor', dynamicPredict)} />
            <text x={38} y={306} fill={dynamicPredict ? 'var(--stage-if)' : 'var(--text-muted)'} fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">PREDICTOR</text>
            <text x={178} y={306} textAnchor="end" fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">{dynamicPredict ? 'DYN 2b' : 'STATIC'}</text>
            {dynamicPredict ? (
              <>
                <text x={108} y={331} textAnchor="middle" fill="var(--stage-if)" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono, monospace">{PRED_LABELS[snap.predCounter]}</text>
                <text x={108} y={349} textAnchor="middle" fill={snap.dynIdRedirect ? 'var(--stage-wb)' : 'var(--text-dim)'} fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                  {snap.dynIdRedirect ? 'ID REDIRECT' : '2-bit saturating'}
                </text>
              </>
            ) : (
              <>
                <text x={108} y={331} textAnchor="middle" fill="var(--text-muted)" fontSize="12" fontWeight="600" fontFamily="JetBrains Mono, monospace">Always NT</text>
                <text x={108} y={349} textAnchor="middle" fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">0 ALM · 0 FF</text>
              </>
            )}
          </g>

          {/* IF status chip */}
          <rect x={28} y={382} width={160} height={48} rx={6} fill="var(--bg-input)" stroke="var(--border-subtle)" />
          <text x={38} y={400} fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">RAM q[31:0]</text>
          <text x={38} y={418} fill="var(--stage-mem)" fontSize="11.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">0x{hex(snap.ramQ, 8)}</text>

          {/* ID: Control Unit, Register File, HDU, Word-2 Cargo */}
          <g {...blockProps('control')}>
            <rect x={236} y={110} width={172} height={64} rx={6} fill="var(--bg-input)" stroke={blockStroke('control', snap.stages.id.valid, 'var(--stage-id)')} strokeWidth={blockStrokeWidth('control', snap.stages.id.valid)} />
            <text x={246} y={128} fill="var(--stage-id)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">CONTROL UNIT</text>
            <text x={246} y={147} fill="var(--text-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              {snap.stages.id.valid ? `INT_op=${snap.signals['int_override']}` : 'idle (all 0)'}
            </text>
            <text x={246} y={163} fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              29-instr decoder
            </text>
          </g>

          <g {...blockProps('rf')}>
            <rect x={236} y={188} width={172} height={88} rx={6} fill="var(--bg-input)" stroke={blockStroke('rf', w.wbToRf, 'var(--stage-wb)')} strokeWidth={blockStrokeWidth('rf', w.wbToRf)} />
            <text x={246} y={206} fill="var(--stage-id)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">REGISTER FILE</text>
            <text x={398} y={206} textAnchor="end" fill={w.wbToRf ? 'var(--stage-wb)' : 'var(--text-dim)'} fontSize="9" fontFamily="JetBrains Mono, monospace">
              {w.wbToRf ? `WR R${snap.wb.rdst}` : 'FALL ↓'}
            </text>
            {[0, 1, 2, 3].map((r) => (
              <g key={r}>
                <text x={246} y={224 + r * 13} fill={snap.rfChanged.includes(r) ? 'var(--stage-wb)' : 'var(--text-dim)'} fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                  R{r}:{hex(snap.rf[r], snap.rf[r] > 0xff ? 4 : 2)}
                </text>
                <text x={324} y={224 + r * 13} fill={snap.rfChanged.includes(r + 4) ? 'var(--stage-wb)' : 'var(--text-dim)'} fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                  R{r + 4}:{hex(snap.rf[r + 4], snap.rf[r + 4] > 0xff ? 4 : 2)}
                </text>
              </g>
            ))}
          </g>

          <g {...blockProps('hdu')}>
            <rect x={236} y={290} width={172} height={80} rx={6} fill="var(--bg-input)" stroke={blockStroke('hdu', w.stallIfId || w.flushId || w.swapFwdInhibit, 'var(--sig-stall)')} strokeWidth={blockStrokeWidth('hdu', w.stallIfId || w.flushId || w.swapFwdInhibit)} />
            <text x={246} y={308} fill="var(--sig-stall)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">HDU / INT FSM</text>
            <text x={398} y={308} textAnchor="end" fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">{snap.hwState}</text>
            <text x={246} y={327} fill={w.stallIfId ? 'var(--sig-stall)' : 'var(--text-muted)'} fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              if_id_en={snap.signals['if_id_en']}  bub={snap.signals['bubble_e1']}
            </text>
            <text x={246} y={343} fill={w.flushId ? 'var(--sig-flush)' : 'var(--text-muted)'} fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              flush={snap.signals['flush_id']}/{snap.signals['flush_e1']}/{snap.signals['flush_e2']}
            </text>
            <text x={246} y={359} fill={w.swapFwdInhibit ? 'var(--sig-fwd)' : 'var(--text-dim)'} fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              swap={snap.signals['swap_phase']}  inh={snap.signals['swap_fwd_inhibit']}
            </text>
          </g>

          <rect x={236} y={384} width={172} height={46} rx={6} fill="var(--bg-input)" stroke={w.ramQToImm ? 'var(--stage-id)' : 'var(--border-subtle)'} strokeWidth={w.ramQToImm ? 1.8 : 1} />
          <text x={246} y={402} fill={w.ramQToImm ? 'var(--stage-id)' : 'var(--text-dim)'} fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">WORD-2 CARGO</text>
          <text x={246} y={419} fill="var(--text-muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">
            {w.ramQToImm ? `q → Imm (0x${hex(snap.ramQ, 4)})` : 'ID/EX1.Imm ← q'}
          </text>

          {/* EX1: Forwarding Muxes, ALU, CCR, IN Mux */}
          <g {...blockProps('fwd')}>
            <rect x={456} y={110} width={172} height={64} rx={6} fill="var(--bg-input)" stroke={blockStroke('fwd', w.fwdA !== 0 || w.fwdB !== 0, 'var(--sig-fwd)')} strokeWidth={blockStrokeWidth('fwd', w.fwdA !== 0 || w.fwdB !== 0)} />
            <text x={466} y={128} fill="var(--sig-fwd)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">FWD MUX (3-TAP)</text>
            <text x={466} y={147} fill={w.fwdA !== 0 ? 'var(--sig-fwd)' : 'var(--text-muted)'} fontSize="10" fontFamily="JetBrains Mono, monospace">
              A: {snap.signals['fwd_a']}
            </text>
            <text x={542} y={147} fill={w.fwdB !== 0 ? 'var(--sig-fwd)' : 'var(--text-muted)'} fontSize="10" fontFamily="JetBrains Mono, monospace">
              B: {snap.signals['fwd_b']}
            </text>
            <text x={466} y={163} fill={w.swapFwdInhibit ? 'var(--sig-flush)' : 'var(--text-dim)'} fontSize="9.2" fontFamily="JetBrains Mono, monospace">
              {w.swapFwdInhibit ? 'EX1/EX2 tap INHIBITED' : 'R0–R7 all forwarded'}
            </text>
          </g>

          <g {...blockProps('alu')}>
            <rect x={456} y={188} width={172} height={106} rx={6} fill="var(--bg-input)" stroke={blockStroke('alu', w.aluActive, 'var(--stage-ex1)')} strokeWidth={blockStrokeWidth('alu', w.aluActive)} />
            <text x={466} y={206} fill="var(--stage-ex1)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">ALU (4-bit op)</text>
            <text x={618} y={206} textAnchor="end" fill={w.aluActive ? 'var(--stage-ex1)' : 'var(--text-dim)'} fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {snap.alu.op}
            </text>
            <text x={466} y={226} fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">A</text>
            <text x={618} y={226} textAnchor="end" fill="var(--text-primary)" fontSize="10" fontFamily="JetBrains Mono, monospace">0x{hex(snap.alu.a, 8)}</text>
            <text x={466} y={243} fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">B</text>
            <text x={618} y={243} textAnchor="end" fill="var(--text-primary)" fontSize="10" fontFamily="JetBrains Mono, monospace">0x{hex(snap.alu.b, 8)}</text>
            <line x1={466} y1={253} x2={618} y2={253} stroke="var(--border-subtle)" />
            <text x={466} y={271} fill="var(--stage-ex1)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">RES</text>
            <text x={618} y={271} textAnchor="end" fill="var(--stage-ex1)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">0x{hex(snap.alu.result, 8)}</text>
            <text x={542} y={287} textAnchor="middle" fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">
              {w.inMuxActive ? 'IN_Port muxed → res' : `Z=${snap.alu.z} N=${snap.alu.n} C=${snap.alu.c}`}
            </text>
          </g>

          <g {...blockProps('ccr')}>
            <rect x={456} y={308} width={172} height={74} rx={6} fill="var(--bg-input)" stroke={blockStroke('ccr', w.ccrWrite || w.ccrClear || w.rtiRestore, 'var(--stage-ex1)')} strokeWidth={blockStrokeWidth('ccr', w.ccrWrite || w.ccrClear || w.rtiRestore)} />
            <text x={466} y={326} fill="var(--stage-ex1)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">CCR &#123;Z,N,C&#125;</text>
            <text x={618} y={326} textAnchor="end" fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">{snap.ccrSource}</text>
            {(['z', 'n', 'c'] as const).map((flag, i) => {
              const val = snap.ccr[flag];
              const x = 472 + i * 50;
              return (
                <g key={flag}>
                  <rect
                    x={x}
                    y={336}
                    width={40}
                    height={36}
                    rx={4}
                    fill={val ? 'rgba(245, 158, 11, 0.22)' : 'var(--bg-elevated)'}
                    stroke={val ? 'var(--stage-ex1)' : 'var(--border-subtle)'}
                    strokeWidth={val ? 1.5 : 1}
                  />
                  <text x={x + 20} y={350} textAnchor="middle" fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    {flag.toUpperCase()}
                  </text>
                  <text x={x + 20} y={366} textAnchor="middle" fill={val ? 'var(--stage-ex1)' : 'var(--text-muted)'} fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {val}
                  </text>
                </g>
              );
            })}
          </g>

          <rect x={456} y={394} width={172} height={36} rx={6} fill="var(--bg-input)" stroke={w.inMuxActive ? 'var(--stage-ex1)' : 'var(--border-subtle)'} strokeWidth={w.inMuxActive ? 1.8 : 1} />
          <text x={466} y={416} fill={w.inMuxActive ? 'var(--stage-ex1)' : 'var(--text-dim)'} fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            IN_Port: 0x{hex(snap.inPort, 4)}
          </text>

          {/* EX2: Target Adder, Branch Unit, Stack Pointer, RAM Bypass */}
          <g {...blockProps('branch')}>
            <rect x={676} y={110} width={172} height={74} rx={6} fill="var(--bg-input)" stroke={blockStroke('branch', w.ex2Redirect, 'var(--sig-flush)')} strokeWidth={blockStrokeWidth('branch', w.ex2Redirect)} />
            <text x={686} y={128} fill="var(--stage-ex2)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">BRANCH UNIT</text>
            <text x={838} y={128} textAnchor="end" fill={snap.ex2.mispredict ? 'var(--sig-flush)' : 'var(--text-dim)'} fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {snap.ex2.mispredict ? 'REDIRECT' : snap.ex2.branchTaken ? 'TAKEN' : '—'}
            </text>
            <text x={686} y={148} fill="var(--text-muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">tgt: 0x{hex(snap.ex2.target, 3)}</text>
            <text x={686} y={166} fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              mispred={snap.signals['e2_mispredict']}  clr={w.ccrClear ? '1' : '0'}
            </text>
          </g>

          <rect x={676} y={196} width={172} height={58} rx={6} fill="var(--bg-input)" stroke="var(--border-strong)" />
          <text x={686} y={214} fill="var(--stage-ex2)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">TARGET ADDER</text>
          <text x={686} y={236} fill="var(--text-primary)" fontSize="11.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            E2: 0x{hex(snap.ex2.addr, 3)}
          </text>

          <g {...blockProps('sp')}>
            <rect x={676} y={268} width={172} height={68} rx={6} fill="var(--bg-input)" stroke={blockStroke('sp', w.spUpdate, 'var(--stage-ex2)')} strokeWidth={blockStrokeWidth('sp', w.spUpdate)} />
            <text x={686} y={286} fill="var(--stage-ex2)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">STACK POINTER</text>
            <text x={838} y={286} textAnchor="end" fill={w.spUpdate ? 'var(--stage-ex2)' : 'var(--text-dim)'} fontSize="9" fontFamily="JetBrains Mono, monospace">
              {w.spUpdate ? 'UPD' : 'HOLD'}
            </text>
            <text x={762} y={311} textAnchor="middle" fill="var(--text-primary)" fontSize="15" fontWeight="700" fontFamily="JetBrains Mono, monospace">0x{hex(snap.sp, 3)}</text>
            <text x={762} y={326} textAnchor="middle" fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">
              next=0x{hex(snap.ex2.spNext & 0xfff, 3)}
            </text>
          </g>

          <rect x={676} y={350} width={172} height={80} rx={6} fill="var(--bg-input)" stroke={w.ex2ToRam ? 'var(--stage-mem)' : 'var(--border-subtle)'} strokeWidth={w.ex2ToRam ? 1.8 : 1} />
          <text x={686} y={368} fill={w.ex2ToRam ? 'var(--stage-mem)' : 'var(--text-muted)'} fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">RAM BYPASS MUX</text>
          <text x={686} y={388} fill="var(--text-primary)" fontSize="10" fontFamily="JetBrains Mono, monospace">addr: 0x{hex(snap.ex2.mAddress, 3)}</text>
          <text x={686} y={405} fill="var(--text-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">data: 0x{hex(snap.ex2.mData, 8)}</text>
          <text x={686} y={421} fill={w.ex2ToRam ? 'var(--stage-mem)' : 'var(--text-dim)'} fontSize="9" fontFamily="JetBrains Mono, monospace">
            {w.ex2ToRam ? 'data_req=1 (WINS PORT)' : 'data_req=0 (IF owns RAM)'}
          </text>

          {/* MEM: Single-Port M10K RAM, OUT_Reg, Response Router */}
          <g {...blockProps('m10k')}>
            <rect x={896} y={110} width={172} height={162} rx={6} fill="var(--bg-input)" stroke={blockStroke('m10k', w.ex2ToRam || snap.ramWren, 'var(--stage-mem)')} strokeWidth={blockStrokeWidth('m10k', w.ex2ToRam || snap.ramWren)} />
            <text x={906} y={130} fill="var(--stage-mem)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">M10K RAM (4K×32)</text>
            <text x={906} y={147} fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">16 blocks · 131,072 bits</text>
            <rect x={906} y={156} width={152} height={22} rx={3} fill={w.ex2ToRam ? 'rgba(45, 212, 191, 0.2)' : 'rgba(56, 189, 248, 0.14)'} />
            <text x={982} y={171} textAnchor="middle" fill={w.ex2ToRam ? 'var(--stage-mem)' : 'var(--stage-if)'} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              OWNER: {w.ex2ToRam ? 'EX2 DATA' : 'IF FETCH'}
            </text>
            <text x={906} y={197} fill="var(--text-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">addr</text>
            <text x={1058} y={197} textAnchor="end" fill="var(--text-primary)" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">0x{hex(snap.ramAddr, 3)}</text>
            <text x={906} y={216} fill="var(--text-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">wren</text>
            <text x={1058} y={216} textAnchor="end" fill={snap.ramWren ? 'var(--stage-ex2)' : 'var(--text-dim)'} fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">{snap.ramWren ? '1 (WR)' : '0 (RD)'}</text>
            <line x1={906} y1={228} x2={1058} y2={228} stroke="var(--border-subtle)" />
            <text x={906} y={246} fill="var(--stage-mem)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">q[31:0]</text>
            <text x={1058} y={246} textAnchor="end" fill="var(--stage-mem)" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">0x{hex(snap.ramQ, 8)}</text>
            <text x={982} y={263} textAnchor="middle" fill="var(--text-dim)" fontSize="8.8" fontFamily="JetBrains Mono, monospace">Single-port Von Neumann</text>
          </g>

          <g {...blockProps('out')}>
            <rect x={896} y={288} width={172} height={74} rx={6} fill="var(--bg-input)" stroke={blockStroke('out', w.outWrite || snap.outChanged, 'var(--stage-wb)')} strokeWidth={blockStrokeWidth('out', w.outWrite || snap.outChanged)} />
            <text x={906} y={306} fill="var(--stage-mem)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">OUT_REG</text>
            <text x={1058} y={306} textAnchor="end" fill={w.outWrite ? 'var(--stage-wb)' : 'var(--text-dim)'} fontSize="9" fontFamily="JetBrains Mono, monospace">
              {w.outWrite ? 'LATCH' : 'HOLD'}
            </text>
            <text x={982} y={334} textAnchor="middle" fill={snap.outChanged ? 'var(--stage-wb)' : 'var(--text-primary)'} fontSize="13.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              0x{hex(snap.outPort, 8)}
            </text>
            <text x={982} y={352} textAnchor="middle" fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              dec: {snap.outPort >>> 0}
            </text>
          </g>

          <rect x={896} y={376} width={172} height={54} rx={6} fill="var(--bg-input)" stroke={w.rtiRestore || snap.signals['load_pc_valid'] === 1 ? 'var(--stage-ex2)' : 'var(--border-subtle)'} />
          <text x={906} y={396} fill="var(--text-muted)" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">RESP QUALIFIERS</text>
          <text x={906} y={416} fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            load_pc={snap.signals['load_pc_valid']}  rti={snap.signals['rti_valid']}
          </text>

          {/* WB: WB Mux, HLT Commit */}
          <g {...blockProps('wb')}>
            <rect x={1116} y={110} width={164} height={96} rx={6} fill="var(--bg-input)" stroke={blockStroke('wb', w.wbToRf, 'var(--stage-wb)')} strokeWidth={blockStrokeWidth('wb', w.wbToRf)} />
            <text x={1126} y={128} fill="var(--stage-wb)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">WB MUX</text>
            <text x={1270} y={128} textAnchor="end" fill={w.wbToRf ? 'var(--stage-wb)' : 'var(--text-dim)'} fontSize="9" fontFamily="JetBrains Mono, monospace">
              {w.wbToRf ? `WE→R${snap.wb.rdst}` : 'IDLE'}
            </text>
            <text x={1198} y={158} textAnchor="middle" fill={w.wbToRf ? 'var(--stage-wb)' : 'var(--text-muted)'} fontSize="12.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              0x{hex(snap.wb.data, 8)}
            </text>
            <text x={1198} y={178} textAnchor="middle" fill="var(--text-dim)" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
              writes RF on falling clk
            </text>
            <text x={1198} y={194} textAnchor="middle" fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">
              MemtoReg select
            </text>
          </g>

          <rect x={1116} y={228} width={164} height={82} rx={6} fill="var(--bg-input)" stroke={snap.halted ? 'var(--stage-wb)' : 'var(--border-subtle)'} strokeWidth={snap.halted ? 2 : 1} />
          <text x={1126} y={248} fill="var(--stage-wb)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">HLT COMMIT</text>
          <text x={1198} y={276} textAnchor="middle" fill={snap.halted ? 'var(--stage-wb)' : 'var(--text-primary)'} fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            Global_EN = {snap.globalEn}
          </text>
          <text x={1198} y={296} textAnchor="middle" fill="var(--text-dim)" fontSize="9" fontFamily="JetBrains Mono, monospace">
            {snap.halted ? 'CPU halted (rst wakes)' : 'Active (ungated clk)'}
          </text>

          <rect x={1116} y={328} width={164} height={102} rx={6} fill="var(--bg-input)" stroke="var(--border-subtle)" />
          <text x={1126} y={346} fill="var(--text-muted)" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">RUN STATS</text>
          <text x={1126} y={366} fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">cycles</text>
          <text x={1270} y={366} textAnchor="end" fill="var(--text-primary)" fontSize="10" fontFamily="JetBrains Mono, monospace">{trace.stats.totalCycles}</text>
          <text x={1126} y={383} fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">stalls</text>
          <text x={1270} y={383} textAnchor="end" fill="var(--sig-stall)" fontSize="10" fontFamily="JetBrains Mono, monospace">{trace.stats.stallCycles}</text>
          <text x={1126} y={400} fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">flushes</text>
          <text x={1270} y={400} textAnchor="end" fill="var(--sig-flush)" fontSize="10" fontFamily="JetBrains Mono, monospace">{trace.stats.flushCycles}</text>
          <text x={1126} y={417} fill="var(--text-dim)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">fwd ops</text>
          <text x={1270} y={417} textAnchor="end" fill="var(--sig-fwd)" fontSize="10" fontFamily="JetBrains Mono, monospace">{trace.stats.forwardingEvents}</text>

          {/* Animated Feedback & Bypass Buses in Bottom Routing Channel (y=456..536) */}

          {/* 1. EX2 -> M10K RAM Bypass (data_req wins port) */}
          <path
            d="M 848 390 L 880 390 L 880 166 L 896 166"
            fill="none"
            stroke={w.ex2ToRam ? 'var(--stage-mem)' : 'var(--wire-idle)'}
            strokeWidth={w.ex2ToRam ? 2.4 : 1}
            opacity={w.ex2ToRam ? 1 : 0.35}
            className={w.ex2ToRam ? 'wire-pulse-fast' : ''}
            markerEnd={w.ex2ToRam ? 'url(#arr-mem)' : 'url(#arr-idle)'}
          />

          {/* 2. IF next_pc -> M10K RAM Address Bus */}
          <path
            d="M 108 110 L 108 92 L 948 92 L 948 110"
            fill="none"
            stroke={w.fetchActive ? 'var(--stage-if)' : 'var(--wire-idle)'}
            strokeWidth={w.fetchActive ? 2.2 : 1}
            opacity={w.fetchActive ? 0.9 : 0.3}
            className={w.fetchActive ? 'wire-pulse' : ''}
            markerEnd={w.fetchActive ? 'url(#arr-if)' : 'url(#arr-idle)'}
          />
          <rect x={428} y={81} width={224} height={14} rx={3} fill="var(--bg-canvas)" fillOpacity={0.9} />
          <text x={540} y={91} textAnchor="middle" fill={w.fetchActive ? 'var(--stage-if)' : 'var(--text-dim)'} fontSize="8.8" fontFamily="JetBrains Mono, monospace">
            next_pc → M10K addr_reg (bypass PC_reg)
          </text>

          {/* 3. EX2 Branch Redirect -> PC Mux */}
          <path
            d="M 762 110 L 762 4 L 62 4 L 62 110"
            fill="none"
            stroke={w.ex2Redirect ? 'var(--sig-flush)' : 'var(--wire-idle)'}
            strokeWidth={w.ex2Redirect ? 2.6 : 0.9}
            opacity={w.ex2Redirect ? 1 : 0.2}
            className={w.ex2Redirect ? 'wire-pulse-fast' : ''}
            markerEnd={w.ex2Redirect ? 'url(#arr-flush)' : undefined}
          />

          {/* 4. Forwarding Arc: EX1/EX2 -> EX1 Fwd Mux (routed cleanly left of ALU/CCR) */}
          <path
            d="M 652 440 L 652 472 L 448 472 L 448 158 L 456 158"
            fill="none"
            stroke={w.swapFwdInhibit ? 'var(--sig-flush)' : fwdEx1Ex2 ? 'var(--sig-fwd)' : 'var(--wire-idle)'}
            strokeWidth={fwdEx1Ex2 || w.swapFwdInhibit ? 2.4 : 1}
            opacity={fwdEx1Ex2 || w.swapFwdInhibit ? 1 : 0.25}
            className={fwdEx1Ex2 && !w.swapFwdInhibit ? 'wire-pulse-fast' : ''}
            strokeDasharray={w.swapFwdInhibit ? '4 4' : undefined}
            markerEnd={fwdEx1Ex2 && !w.swapFwdInhibit ? 'url(#arr-fwd)' : undefined}
          />
          <text x={552} y={485} textAnchor="middle" fill={w.swapFwdInhibit ? 'var(--sig-flush)' : fwdEx1Ex2 ? 'var(--sig-fwd)' : 'var(--text-dim)'} fontSize="9" fontFamily="JetBrains Mono, monospace">
            {w.swapFwdInhibit ? '✕ EX1/EX2 FWD (SWAP P1)' : 'FWD: EX1/EX2'}
          </text>

          {/* 5. Forwarding Arc: EX2/MEM -> EX1 Fwd Mux (routed cleanly left of ALU/CCR) */}
          <path
            d="M 872 440 L 872 498 L 443 498 L 443 142 L 456 142"
            fill="none"
            stroke={fwdEx2Mem ? 'var(--sig-fwd)' : 'var(--wire-idle)'}
            strokeWidth={fwdEx2Mem ? 2.4 : 1}
            opacity={fwdEx2Mem ? 1 : 0.22}
            className={fwdEx2Mem ? 'wire-pulse-fast' : ''}
            markerEnd={fwdEx2Mem ? 'url(#arr-fwd)' : undefined}
          />
          <text x={718} y={511} textAnchor="middle" fill={fwdEx2Mem ? 'var(--sig-fwd)' : 'var(--text-dim)'} fontSize="9" fontFamily="JetBrains Mono, monospace">
            FWD: EX2/MEM
          </text>

          {/* 6. Forwarding + WB Writeback Arc: MEM/WB -> EX1 & RF (routed in outer channel) */}
          <path
            d="M 1198 206 L 1198 214 L 1286 214 L 1286 524 L 228 524 L 228 232 L 236 232"
            fill="none"
            stroke={w.wbToRf ? 'var(--stage-wb)' : 'var(--wire-idle)'}
            strokeWidth={w.wbToRf ? 2.2 : 1}
            opacity={w.wbToRf ? 0.95 : 0.25}
            className={w.wbToRf ? 'wire-pulse' : ''}
            markerEnd={w.wbToRf ? 'url(#arr-wb)' : undefined}
          />
          <text x={960} y={538} textAnchor="middle" fill={w.wbToRf ? 'var(--stage-wb)' : 'var(--text-dim)'} fontSize="9" fontFamily="JetBrains Mono, monospace">
            WB_data → Register File (falling_edge)
          </text>

          <path
            d="M 438 524 L 438 126 L 456 126"
            fill="none"
            stroke={fwdMemWb ? 'var(--sig-fwd)' : 'transparent'}
            strokeWidth={fwdMemWb ? 2.4 : 0}
            className={fwdMemWb ? 'wire-pulse-fast' : ''}
            markerEnd={fwdMemWb ? 'url(#arr-fwd)' : undefined}
          />
          {fwdMemWb && (
            <text x={560} y={538} textAnchor="middle" fill="var(--sig-fwd)" fontSize="9" fontFamily="JetBrains Mono, monospace">
              FWD: MEM/WB
            </text>
          )}

          {/* 7. RAM q -> Word-2 Cargo / PC Mux (routed cleanly outside HDU) */}
          <path
            d="M 982 272 L 982 278 L 882 278 L 882 460 L 322 460 L 322 430"
            fill="none"
            stroke={w.ramQToImm ? 'var(--stage-id)' : 'var(--wire-idle)'}
            strokeWidth={w.ramQToImm ? 2.2 : 0.8}
            opacity={w.ramQToImm ? 1 : 0.18}
            className={w.ramQToImm ? 'wire-pulse' : ''}
            markerEnd={w.ramQToImm ? 'url(#arr-id)' : undefined}
          />
          {w.ramQToPc && (
            <path
              d="M 322 460 L 22 460 L 22 144 L 28 144"
              fill="none"
              stroke="var(--stage-if)"
              strokeWidth={2}
              className="wire-pulse"
              markerEnd="url(#arr-if)"
            />
          )}
        </svg>
      </div>

      <div
        className="flex items-center justify-between gap-3 px-3 py-1 border-t shrink-0 text-[10.5px] font-mono overflow-x-auto"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
      >
        <div className="flex items-center gap-3 whitespace-nowrap">
          <span className="flex items-center gap-1"><i className="w-2.5 h-1 rounded-full inline-block" style={{ background: 'var(--stage-if)' }} />Fetch</span>
          <span className="flex items-center gap-1"><i className="w-2.5 h-1 rounded-full inline-block" style={{ background: 'var(--stage-mem)' }} />EX2→RAM</span>
          <span className="flex items-center gap-1"><i className="w-2.5 h-1 rounded-full inline-block" style={{ background: 'var(--sig-fwd)' }} />Forward</span>
          <span className="flex items-center gap-1"><i className="w-2.5 h-1 rounded-full inline-block" style={{ background: 'var(--sig-stall)' }} />Stall</span>
          <span className="flex items-center gap-1"><i className="w-2.5 h-1 rounded-full inline-block" style={{ background: 'var(--sig-flush)' }} />Flush</span>
          <span className="flex items-center gap-1"><i className="w-2.5 h-1 rounded-full inline-block" style={{ background: 'var(--stage-wb)' }} />WB→RF</span>
        </div>
        <span className="whitespace-nowrap" style={{ color: 'var(--text-dim)' }}>
          Click any unit to inspect · Ctrl+Scroll zoom · Drag pan
        </span>
      </div>
    </section>
  );
}
