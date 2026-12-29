import { FWD_EX1_EX2, FWD_EX2_MEM, FWD_MEM_WB } from './isa';
import { CycleSnapshot } from './simulator';

export const SCHEMA_WIDTH = 4721;
export const SCHEMA_HEIGHT = 2269;

export const SCHEMA_NODES = {
  PC: 'FqD44dLSRwrR0PAQZ-z5-1',
  IF_ID: 'FqD44dLSRwrR0PAQZ-z5-11',
  RF: 'FqD44dLSRwrR0PAQZ-z5-18',
  CONTROL: 'FqD44dLSRwrR0PAQZ-z5-289',
  HDU: 'FqD44dLSRwrR0PAQZ-z5-253',
  ID_EX1: 'FqD44dLSRwrR0PAQZ-z5-10',
  ALU: 'FqD44dLSRwrR0PAQZ-z5-37',
  CCR: 'FqD44dLSRwrR0PAQZ-z5-4',
  EX1_EX2: 'FqD44dLSRwrR0PAQZ-z5-17',
  SP: 'FqD44dLSRwrR0PAQZ-z5-152',
  MEMORY: 'FqD44dLSRwrR0PAQZ-z5-3',
  EX2_MEM: 'FqD44dLSRwrR0PAQZ-z5-67',
  OUT_REG: 'FqD44dLSRwrR0PAQZ-z5-216',
  MEM_WB: 'FqD44dLSRwrR0PAQZ-z5-78',
  FWD_UNIT: 'FqD44dLSRwrR0PAQZ-z5-278',
  PREDICTOR: 'FqD44dLSRwrR0PAQZ-z5-558',
  SWAP_P0: 'FqD44dLSRwrR0PAQZ-z5-536',
  SWAP_P1: 'FqD44dLSRwrR0PAQZ-z5-711',
  HW_IDLE: 'FqD44dLSRwrR0PAQZ-z5-546',
  HW_DRAIN: 'FqD44dLSRwrR0PAQZ-z5-549',
  HW_PUSH: 'FqD44dLSRwrR0PAQZ-z5-554',
  HW_LOAD: 'FqD44dLSRwrR0PAQZ-z5-556',
  HW_WAIT_MEM: 'FqD44dLSRwrR0PAQZ-z5-714',
  PRED_0: 'FqD44dLSRwrR0PAQZ-z5-635',
  PRED_1: 'FqD44dLSRwrR0PAQZ-z5-637',
  PRED_2: 'FqD44dLSRwrR0PAQZ-z5-651',
  PRED_3: 'FqD44dLSRwrR0PAQZ-z5-650',
} as const;

export const SCHEMA_WIRES = {
  FWD_EX1_EX2: 'FqD44dLSRwrR0PAQZ-z5-384',
  FWD_EX2_MEM: 'FqD44dLSRwrR0PAQZ-z5-314',
  FWD_MEM_WB: 'FqD44dLSRwrR0PAQZ-z5-301',
  WB_DATA: 'FqD44dLSRwrR0PAQZ-z5-463',
  REG_WRITE: 'FqD44dLSRwrR0PAQZ-z5-105',
  MEM_TO_REG: 'FqD44dLSRwrR0PAQZ-z5-96',
  MEM_READ: 'FqD44dLSRwrR0PAQZ-z5-122',
  MEM_WRITE: 'FqD44dLSRwrR0PAQZ-z5-116',
  M_ADDR_1: 'FqD44dLSRwrR0PAQZ-z5-153',
  M_ADDR_2: 'FqD44dLSRwrR0PAQZ-z5-254',
  ALU_OUT_1: 'FqD44dLSRwrR0PAQZ-z5-53',
  ALU_OUT_2: 'FqD44dLSRwrR0PAQZ-z5-88',
  ALU_OUT_3: 'FqD44dLSRwrR0PAQZ-z5-108',
  ALU_OP: 'FqD44dLSRwrR0PAQZ-z5-68',
  CCR_EN: 'FqD44dLSRwrR0PAQZ-z5-210',
  IN_EN: 'FqD44dLSRwrR0PAQZ-z5-8',
  FLUSH_ID: 'FqD44dLSRwrR0PAQZ-z5-274',
  MISPREDICT_1: 'FqD44dLSRwrR0PAQZ-z5-577',
  MISPREDICT_2: 'FqD44dLSRwrR0PAQZ-z5-619',
  BR_DST: 'FqD44dLSRwrR0PAQZ-z5-231',
  TARGET: 'FqD44dLSRwrR0PAQZ-z5-633',
  PC_EN: 'FqD44dLSRwrR0PAQZ-z5-258',
  LOAD_PC_MEM: 'FqD44dLSRwrR0PAQZ-z5-328',
  READ_DATA_PC: 'FqD44dLSRwrR0PAQZ-z5-227',
  READ_DATA_CCR: 'FqD44dLSRwrR0PAQZ-z5-339',
  IMM: 'FqD44dLSRwrR0PAQZ-z5-494',
  INSTR: 'FqD44dLSRwrR0PAQZ-z5-28',
  OPCODES: 'FqD44dLSRwrR0PAQZ-z5-120',
  PRED_TAKEN_1: 'FqD44dLSRwrR0PAQZ-z5-562',
  PRED_TAKEN_2: 'FqD44dLSRwrR0PAQZ-z5-13',
  IF_BR_DST: 'FqD44dLSRwrR0PAQZ-z5-336',
  UPDATE_EN: 'FqD44dLSRwrR0PAQZ-z5-250',
  BRANCH_TAKEN: 'FqD44dLSRwrR0PAQZ-z5-559',
  SP_OUT: 'FqD44dLSRwrR0PAQZ-z5-361',
  ST_OP: 'FqD44dLSRwrR0PAQZ-z5-442',
  STALL_HALT: 'FqD44dLSRwrR0PAQZ-z5-248',
  INT_OP: 'FqD44dLSRwrR0PAQZ-z5-470',
} as const;

export const CLICKABLE_CELL_TO_BLOCK: Record<string, string> = {
  [SCHEMA_NODES.PC]: 'pc',
  [SCHEMA_NODES.RF]: 'rf',
  [SCHEMA_NODES.CONTROL]: 'control',
  [SCHEMA_NODES.HDU]: 'hdu',
  [SCHEMA_NODES.ALU]: 'alu',
  [SCHEMA_NODES.CCR]: 'ccr',
  [SCHEMA_NODES.SP]: 'sp',
  [SCHEMA_NODES.MEMORY]: 'm10k',
  [SCHEMA_NODES.OUT_REG]: 'out',
  [SCHEMA_NODES.FWD_UNIT]: 'fwd',
  [SCHEMA_NODES.PREDICTOR]: 'predictor',
  [SCHEMA_NODES.MEM_WB]: 'wb',
};

export const BLOCK_TO_CELL: Record<string, string> = Object.fromEntries(
  Object.entries(CLICKABLE_CELL_TO_BLOCK).map(([cellId, block]) => [block, cellId])
);

export const ALL_SCHEMA_CLASSES = [
  'wire-data',
  'wire-fwd',
  'wire-mem',
  'wire-wb',
  'wire-flush',
  'wire-stall',
  'node-active',
  'node-mem',
  'node-wb',
  'node-fwd',
  'node-stall',
  'node-flush',
  'node-fsm',
  'node-selected',
] as const;

export function computeActiveSchemaClasses(
  snap: CycleSnapshot,
  dynamicPredict: boolean,
  selectedBlock: string | null
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const add = (id: string, cls: string) => {
    if (!out[id]) out[id] = [];
    if (!out[id].includes(cls)) out[id].push(cls);
  };

  const w = snap.wires;

  if (selectedBlock && BLOCK_TO_CELL[selectedBlock]) {
    add(BLOCK_TO_CELL[selectedBlock], 'node-selected');
  }

  // Fetch & PC
  if (w.fetchActive) {
    add(SCHEMA_NODES.PC, 'node-active');
    if (snap.signals['pc_en'] === 1) add(SCHEMA_WIRES.PC_EN, 'wire-data');
  }
  if (w.ramQToIfId) {
    add(SCHEMA_WIRES.INSTR, 'wire-data');
  }
  if (w.ramQToImm) {
    add(SCHEMA_WIRES.IMM, 'wire-data');
  }
  if (w.ramQToPc) {
    add(SCHEMA_WIRES.READ_DATA_PC, 'wire-mem');
    add(SCHEMA_WIRES.LOAD_PC_MEM, 'wire-mem');
  }

  // Pipeline registers state
  if (w.flushId) add(SCHEMA_NODES.IF_ID, 'node-flush');
  else if (w.stallIfId) add(SCHEMA_NODES.IF_ID, 'node-stall');
  else if (snap.stages.id.valid) add(SCHEMA_NODES.IF_ID, 'node-active');

  if (w.flushE1) add(SCHEMA_NODES.ID_EX1, 'node-flush');
  else if (w.bubbleE1) add(SCHEMA_NODES.ID_EX1, 'node-stall');
  else if (snap.stages.ex1.valid) add(SCHEMA_NODES.ID_EX1, 'node-active');

  if (w.flushE2) add(SCHEMA_NODES.EX1_EX2, 'node-flush');
  else if (snap.stages.ex2.valid) add(SCHEMA_NODES.EX1_EX2, 'node-active');

  if (snap.stages.mem.valid) add(SCHEMA_NODES.EX2_MEM, w.ex2ToRam ? 'node-mem' : 'node-active');
  if (snap.stages.wb.valid) add(SCHEMA_NODES.MEM_WB, w.wbToRf ? 'node-wb' : 'node-active');

  // Decode & control
  if (snap.stages.id.valid) {
    add(SCHEMA_NODES.CONTROL, 'node-active');
    add(SCHEMA_WIRES.OPCODES, 'wire-data');
  }
  if (w.stallIfId || w.flushId || w.swapFwdInhibit || snap.hwState !== 'IDLE') {
    add(SCHEMA_NODES.HDU, w.flushId ? 'node-flush' : 'node-stall');
  }
  if (snap.signals['int_override'] !== 'NONE') {
    add(SCHEMA_WIRES.INT_OP, 'wire-flush');
  }

  // EX1 ALU & CCR
  if (w.aluActive) {
    add(SCHEMA_NODES.ALU, 'node-active');
    add(SCHEMA_WIRES.ALU_OP, 'wire-data');
    add(SCHEMA_WIRES.ALU_OUT_1, 'wire-data');
  }
  if (w.inMuxActive) {
    add(SCHEMA_WIRES.IN_EN, 'wire-data');
  }
  if (w.ccrWrite || w.ccrClear || w.rtiRestore) {
    add(SCHEMA_NODES.CCR, w.rtiRestore ? 'node-mem' : 'node-active');
    add(w.rtiRestore ? SCHEMA_WIRES.READ_DATA_CCR : SCHEMA_WIRES.CCR_EN, w.rtiRestore ? 'wire-mem' : 'wire-data');
  }

  // Forwarding
  const fEx1Ex2 = w.fwdA === FWD_EX1_EX2 || w.fwdB === FWD_EX1_EX2;
  const fEx2Mem = w.fwdA === FWD_EX2_MEM || w.fwdB === FWD_EX2_MEM;
  const fMemWb = w.fwdA === FWD_MEM_WB || w.fwdB === FWD_MEM_WB;
  if (fEx1Ex2 || fEx2Mem || fMemWb) {
    add(SCHEMA_NODES.FWD_UNIT, 'node-fwd');
  }
  if (fEx1Ex2 && !w.swapFwdInhibit) add(SCHEMA_WIRES.FWD_EX1_EX2, 'wire-fwd');
  if (w.swapFwdInhibit) add(SCHEMA_WIRES.FWD_EX1_EX2, 'wire-flush');
  if (fEx2Mem) add(SCHEMA_WIRES.FWD_EX2_MEM, 'wire-fwd');
  if (fMemWb) add(SCHEMA_WIRES.FWD_MEM_WB, 'wire-fwd');

  // EX2 & Memory
  if (w.spUpdate) {
    add(SCHEMA_NODES.SP, 'node-active');
    add(SCHEMA_WIRES.SP_OUT, 'wire-data');
    add(SCHEMA_WIRES.ST_OP, 'wire-data');
  }
  if (w.ex2ToRam) {
    add(SCHEMA_NODES.MEMORY, 'node-mem');
    add(SCHEMA_WIRES.M_ADDR_1, 'wire-mem');
    add(SCHEMA_WIRES.M_ADDR_2, 'wire-mem');
    if (snap.ramWren) add(SCHEMA_WIRES.MEM_WRITE, 'wire-mem');
    else add(SCHEMA_WIRES.MEM_READ, 'wire-mem');
  } else if (w.fetchActive) {
    add(SCHEMA_NODES.MEMORY, 'node-active');
  }
  if (snap.stages.mem.valid) add(SCHEMA_WIRES.ALU_OUT_2, 'wire-data');
  if (snap.stages.wb.valid) add(SCHEMA_WIRES.ALU_OUT_3, 'wire-data');

  // OUT_Reg & WB
  if (w.outWrite) {
    add(SCHEMA_NODES.OUT_REG, 'node-wb');
  }
  if (w.wbToRf) {
    add(SCHEMA_NODES.RF, 'node-wb');
    add(SCHEMA_WIRES.WB_DATA, 'wire-wb');
    add(SCHEMA_WIRES.REG_WRITE, 'wire-wb');
    if (snap.stages.wb.isLoad) add(SCHEMA_WIRES.MEM_TO_REG, 'wire-wb');
  }
  if (snap.halted) {
    add(SCHEMA_WIRES.STALL_HALT, 'wire-flush');
  }

  // Flushes / redirects
  if (w.flushId) add(SCHEMA_WIRES.FLUSH_ID, 'wire-flush');
  if (w.ex2Redirect) {
    add(SCHEMA_WIRES.MISPREDICT_1, 'wire-flush');
    add(SCHEMA_WIRES.MISPREDICT_2, 'wire-flush');
    add(SCHEMA_WIRES.BR_DST, 'wire-flush');
    add(SCHEMA_WIRES.TARGET, 'wire-flush');
  }

  // Dynamic predictor
  if (dynamicPredict) {
    add(SCHEMA_NODES.PREDICTOR, 'node-active');
    const predMap: Record<number, string> = {
      0: SCHEMA_NODES.PRED_0,
      1: SCHEMA_NODES.PRED_1,
      2: SCHEMA_NODES.PRED_2,
      3: SCHEMA_NODES.PRED_3,
    };
    add(predMap[snap.predCounter] ?? SCHEMA_NODES.PRED_1, 'node-fsm');
    if (w.dynRedirect) {
      add(SCHEMA_WIRES.PRED_TAKEN_1, 'wire-data');
      add(SCHEMA_WIRES.PRED_TAKEN_2, 'wire-data');
      add(SCHEMA_WIRES.IF_BR_DST, 'wire-data');
    }
    if (snap.ex2.branchTaken) {
      add(SCHEMA_WIRES.BRANCH_TAKEN, 'wire-data');
    }
  }

  // SWAP FSM bubble
  add(snap.signals['swap_phase'] === 1 ? SCHEMA_NODES.SWAP_P1 : SCHEMA_NODES.SWAP_P0, 'node-fsm');

  // HW INT FSM bubble
  const hwMap: Record<string, string> = {
    IDLE: SCHEMA_NODES.HW_IDLE,
    DRAIN: SCHEMA_NODES.HW_DRAIN,
    PUSH: SCHEMA_NODES.HW_PUSH,
    LOAD: SCHEMA_NODES.HW_LOAD,
    WAIT_MEM: SCHEMA_NODES.HW_WAIT_MEM,
  };
  add(hwMap[snap.hwState] ?? SCHEMA_NODES.HW_IDLE, 'node-fsm');

  return out;
}
