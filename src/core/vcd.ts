import { SimulationTrace } from './simulator';

function toBin(value: number, width: number): string {
  return (value >>> 0).toString(2).padStart(width, '0').slice(-width);
}

export function generateVcd(trace: SimulationTrace, programName = 'f26_program'): string {
  const safeName = programName.replace(/[^A-Za-z0-9_]/g, '_') || 'f26_program';
  const lines: string[] = [
    '$date',
    `   ${new Date().toISOString()}`,
    '$end',
    '$version',
    '   F26 6-Stage Von Neumann Processor Studio',
    '$end',
    '$timescale 10ns $end',
    `$scope module ${safeName} $end`,
    '$var wire 1 ! clk $end',
    '$var wire 1 " global_en $end',
    '$var wire 12 # pc_dbg [11:0] $end',
    '$var wire 12 $ sp_dbg [11:0] $end',
    '$var wire 3 % ccr_dbg [2:0] $end',
    '$var wire 32 & out_port [31:0] $end',
    '$var wire 32 \' r0 [31:0] $end',
    '$var wire 32 ( r1 [31:0] $end',
    '$var wire 32 ) r2 [31:0] $end',
    '$var wire 32 * r3 [31:0] $end',
    '$var wire 32 + r4 [31:0] $end',
    '$var wire 32 , r5 [31:0] $end',
    '$var wire 32 - r6 [31:0] $end',
    '$var wire 32 . r7 [31:0] $end',
    '$var wire 1 / data_req $end',
    '$var wire 1 0 fetch_granted $end',
    '$var wire 1 1 if_id_en $end',
    '$var wire 1 2 flush_id $end',
    '$var wire 1 3 bubble_e1 $end',
    '$var wire 2 4 fwd_a [1:0] $end',
    '$var wire 2 5 fwd_b [1:0] $end',
    '$var wire 1 6 mispredict $end',
    '$var wire 12 7 ram_addr [11:0] $end',
    '$var wire 1 8 ram_wren $end',
    '$var wire 32 9 ram_q [31:0] $end',
    '$var wire 1 : if_v $end',
    '$var wire 1 ; id_v $end',
    '$var wire 1 < ex1_v $end',
    '$var wire 1 = ex2_v $end',
    '$var wire 1 > mem_v $end',
    '$var wire 1 ? wb_v $end',
    '$upscope $end',
    '$enddefinitions $end',
  ];

  const regSyms = ["'", '(', ')', '*', '+', ',', '-', '.'];
  const prev = new Map<string, string>();

  const emit = (sym: string, val: string, isVec: boolean) => {
    if (prev.get(sym) === val) return;
    prev.set(sym, val);
    lines.push(isVec ? `b${val} ${sym}` : `${val}${sym}`);
  };

  for (const snap of trace.snapshots) {
    const tRise = snap.cycle * 10;
    const tFall = tRise + 5;
    lines.push(`#${tRise}`);
    emit('!', '1', false);
    emit('"', String(snap.globalEn), false);
    emit('#', toBin(snap.pc, 12), true);
    emit('$', toBin(snap.sp, 12), true);
    emit('%', `${snap.ccr.c}${snap.ccr.n}${snap.ccr.z}`, true);
    emit('&', toBin(snap.outPort, 32), true);
    for (let i = 0; i < 8; i++) {
      emit(regSyms[i], toBin(snap.rf[i], 32), true);
    }
    emit('/', snap.dataReq ? '1' : '0', false);
    emit('0', snap.fetchGranted ? '1' : '0', false);
    emit('1', snap.wires.stallIfId ? '0' : '1', false);
    emit('2', snap.wires.flushId ? '1' : '0', false);
    emit('3', snap.wires.bubbleE1 ? '1' : '0', false);
    emit('4', toBin(snap.wires.fwdA, 2), true);
    emit('5', toBin(snap.wires.fwdB, 2), true);
    emit('6', snap.ex2.mispredict ? '1' : '0', false);
    emit('7', toBin(snap.ramAddr, 12), true);
    emit('8', snap.ramWren ? '1' : '0', false);
    emit('9', toBin(snap.ramQ, 32), true);
    emit(':', snap.stages.if.valid ? '1' : '0', false);
    emit(';', snap.stages.id.valid ? '1' : '0', false);
    emit('<', snap.stages.ex1.valid ? '1' : '0', false);
    emit('=', snap.stages.ex2.valid ? '1' : '0', false);
    emit('>', snap.stages.mem.valid ? '1' : '0', false);
    emit('?', snap.stages.wb.valid ? '1' : '0', false);

    lines.push(`#${tFall}`);
    emit('!', '0', false);
  }

  lines.push(`#${trace.snapshots.length * 10}`);
  return lines.join('\n') + '\n';
}
