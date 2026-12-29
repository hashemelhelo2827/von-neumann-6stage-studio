import { FWD_EX1_EX2, FWD_EX2_MEM, FWD_MEM_WB } from './isa';
import { CycleSnapshot } from './simulator';

export const SCHEMA_VIEWBOX = { x: 950, y: 90, w: 3770, h: 2020 };

export const SCHEMA_NODES = {
  PC: 'FqD44dLSRwrR0PAQZ-z5-1',
  PC_ADD1: 'FqD44dLSRwrR0PAQZ-z5-24',
  PC_MUX_1: 'FqD44dLSRwrR0PAQZ-z5-47',
  PC_MUX_2: 'FqD44dLSRwrR0PAQZ-z5-568',
  PC_MUX_3: 'FqD44dLSRwrR0PAQZ-z5-572',
  IF_ID: 'FqD44dLSRwrR0PAQZ-z5-11',
  RF: 'FqD44dLSRwrR0PAQZ-z5-18',
  CONTROL: 'FqD44dLSRwrR0PAQZ-z5-289',
  HDU: 'FqD44dLSRwrR0PAQZ-z5-253',
  ID_EX1: 'FqD44dLSRwrR0PAQZ-z5-10',
  IMM_Q: 'FqD44dLSRwrR0PAQZ-z5-162',
  FWD_MUX_A: 'FqD44dLSRwrR0PAQZ-z5-304',
  FWD_MUX_B: 'FqD44dLSRwrR0PAQZ-z5-478',
  ALU_SRCB_MUX: 'FqD44dLSRwrR0PAQZ-z5-489',
  SWAP_RDST_MUX: 'FqD44dLSRwrR0PAQZ-z5-377',
  ALU: 'FqD44dLSRwrR0PAQZ-z5-37',
  IN_MUX: 'FqD44dLSRwrR0PAQZ-z5-391',
  IN_PORT: 'FqD44dLSRwrR0PAQZ-z5-136',
  CCR: 'FqD44dLSRwrR0PAQZ-z5-4',
  CCR_MUX: 'FqD44dLSRwrR0PAQZ-z5-513',
  EX1_EX2: 'FqD44dLSRwrR0PAQZ-z5-17',
  BRANCH_MUX: 'FqD44dLSRwrR0PAQZ-z5-173',
  E2_BASE_MUX: 'FqD44dLSRwrR0PAQZ-z5-608',
  TARGET_ADD: 'FqD44dLSRwrR0PAQZ-z5-143',
  PC_PLUS_ADD: 'FqD44dLSRwrR0PAQZ-z5-599',
  SP: 'FqD44dLSRwrR0PAQZ-z5-152',
  MDATA_MUX: 'FqD44dLSRwrR0PAQZ-z5-344',
  MADDR_MUX: 'FqD44dLSRwrR0PAQZ-z5-355',
  MISPRED_MUX: 'FqD44dLSRwrR0PAQZ-z5-579',
  RAM_ARB_MUX1: 'FqD44dLSRwrR0PAQZ-z5-190',
  RAM_ARB_MUX2: 'FqD44dLSRwrR0PAQZ-z5-260',
  MEMORY: 'FqD44dLSRwrR0PAQZ-z5-3',
  EX2_MEM: 'FqD44dLSRwrR0PAQZ-z5-67',
  OUT_REG: 'FqD44dLSRwrR0PAQZ-z5-216',
  OUT_PORT: 'FqD44dLSRwrR0PAQZ-z5-212',
  MEM_WB: 'FqD44dLSRwrR0PAQZ-z5-78',
  WB_MUX: 'FqD44dLSRwrR0PAQZ-z5-132',
  FWD_UNIT: 'FqD44dLSRwrR0PAQZ-z5-278',
  PREDICTOR: 'FqD44dLSRwrR0PAQZ-z5-558',
} as const;

export const SCHEMA_WIRES = {
  FWD_EX1_EX2_BUS: 'FqD44dLSRwrR0PAQZ-z5-487',
  FWD_EX1_EX2: 'FqD44dLSRwrR0PAQZ-z5-384',
  FWD_EX1_EX2_A: 'FqD44dLSRwrR0PAQZ-z5-310',

  FWD_EX2_MEM_BUS: 'FqD44dLSRwrR0PAQZ-z5-411',
  FWD_EX2_MEM_UP: 'FqD44dLSRwrR0PAQZ-z5-313',
  FWD_EX2_MEM: 'FqD44dLSRwrR0PAQZ-z5-314',
  FWD_EX2_MEM_A: 'FqD44dLSRwrR0PAQZ-z5-311',

  FWD_MEM_WB_UP: 'FqD44dLSRwrR0PAQZ-z5-485',
  FWD_MEM_WB: 'FqD44dLSRwrR0PAQZ-z5-301',
  FWD_MEM_WB_A: 'FqD44dLSRwrR0PAQZ-z5-312',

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
  'node-selected',
] as const;

type StageKey = 'if' | 'id' | 'ex1' | 'ex2' | 'mem' | 'wb';

export function computeActiveSchemaClasses(
  snap: CycleSnapshot,
  dynamicPredict: boolean,
  selectedBlock: string | null,
  followedPc: number | null = null
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const add = (id: string, cls: string) => {
    if (!out[id]) out[id] = [];
    if (!out[id].includes(cls)) out[id].push(cls);
  };

  const w = snap.wires;
  const match = (key: StageKey) =>
    followedPc === null || (snap.stages[key].valid && snap.stages[key].pc === followedPc);

  if (selectedBlock && BLOCK_TO_CELL[selectedBlock]) {
    add(BLOCK_TO_CELL[selectedBlock], 'node-selected');
  }

  // IF
  if (match('if')) {
    if (w.fetchActive) {
      add(SCHEMA_NODES.PC, 'node-active');
      add(SCHEMA_NODES.PC_MUX_1, 'node-active');
      if (snap.signals['pc_en'] === 1) {
        add(SCHEMA_NODES.PC_ADD1, 'node-active');
        add(SCHEMA_WIRES.PC_EN, 'wire-data');
      }
      if (!w.ex2ToRam) {
        add(SCHEMA_NODES.MEMORY, 'node-active');
        add(SCHEMA_NODES.RAM_ARB_MUX1, 'node-active');
        add(SCHEMA_NODES.RAM_ARB_MUX2, 'node-active');
      }
    }
    if (w.ramQToIfId) add(SCHEMA_WIRES.INSTR, 'wire-data');
    if (w.ramQToImm) {
      add(SCHEMA_NODES.IMM_Q, 'node-active');
      add(SCHEMA_WIRES.IMM, 'wire-data');
    }
  }

  // Pipeline registers
  if (match('if') || match('id')) {
    if (w.flushId && match('if')) add(SCHEMA_NODES.IF_ID, 'node-flush');
    else if (w.stallIfId && match('id')) add(SCHEMA_NODES.IF_ID, 'node-stall');
    else if (snap.stages.id.valid && match('id')) add(SCHEMA_NODES.IF_ID, 'node-active');
  }
  if (match('ex1')) {
    if (w.flushE1) add(SCHEMA_NODES.ID_EX1, 'node-flush');
    else if (w.bubbleE1) add(SCHEMA_NODES.ID_EX1, 'node-stall');
    else if (snap.stages.ex1.valid) add(SCHEMA_NODES.ID_EX1, 'node-active');
  }
  if (match('ex2')) {
    if (w.flushE2) add(SCHEMA_NODES.EX1_EX2, 'node-flush');
    else if (snap.stages.ex2.valid) add(SCHEMA_NODES.EX1_EX2, 'node-active');
  }
  if (match('mem') && snap.stages.mem.valid) {
    add(SCHEMA_NODES.EX2_MEM, w.ex2ToRam ? 'node-mem' : 'node-active');
  }
  if (match('wb') && snap.stages.wb.valid) {
    add(SCHEMA_NODES.MEM_WB, w.wbToRf ? 'node-wb' : 'node-active');
  }

  // ID
  if (match('id')) {
    if (snap.stages.id.valid) {
      add(SCHEMA_NODES.CONTROL, 'node-active');
      add(SCHEMA_WIRES.OPCODES, 'wire-data');
    }
    if (snap.stages.id.status === 'swap-p0' || snap.stages.id.status === 'swap-p1') {
      add(SCHEMA_NODES.SWAP_RDST_MUX, 'node-fwd');
    }
    if (w.stallIfId || w.flushId || w.swapFwdInhibit || snap.hwState !== 'IDLE') {
      add(SCHEMA_NODES.HDU, w.flushId ? 'node-flush' : 'node-stall');
    }
    if (snap.signals['int_override'] !== 'NONE') {
      add(SCHEMA_WIRES.INT_OP, 'wire-flush');
    }
    if (dynamicPredict && w.dynRedirect) {
      add(SCHEMA_NODES.PREDICTOR, 'node-active');
      add(SCHEMA_NODES.PC_MUX_3, 'node-active');
      add(SCHEMA_WIRES.PRED_TAKEN_1, 'wire-data');
      add(SCHEMA_WIRES.PRED_TAKEN_2, 'wire-data');
      add(SCHEMA_WIRES.IF_BR_DST, 'wire-data');
    }
  }

  // EX1 + full forwarding return wire chains
  if (match('ex1')) {
    if (w.aluActive) {
      add(SCHEMA_NODES.ALU, 'node-active');
      add(SCHEMA_NODES.ALU_SRCB_MUX, 'node-active');
      add(SCHEMA_WIRES.ALU_OP, 'wire-data');
      add(SCHEMA_WIRES.ALU_OUT_1, 'wire-data');
    }
    if (w.inMuxActive) {
      add(SCHEMA_NODES.IN_MUX, 'node-active');
      add(SCHEMA_NODES.IN_PORT, 'node-active');
      add(SCHEMA_WIRES.IN_EN, 'wire-data');
    }
    if (w.ccrWrite) {
      add(SCHEMA_NODES.CCR, 'node-active');
      add(SCHEMA_NODES.CCR_MUX, 'node-active');
      add(SCHEMA_WIRES.CCR_EN, 'wire-data');
    }

    const fEx1Ex2 = w.fwdA === FWD_EX1_EX2 || w.fwdB === FWD_EX1_EX2;
    const fEx2Mem = w.fwdA === FWD_EX2_MEM || w.fwdB === FWD_EX2_MEM;
    const fMemWb = w.fwdA === FWD_MEM_WB || w.fwdB === FWD_MEM_WB;
    if (w.fwdA !== 0) add(SCHEMA_NODES.FWD_MUX_A, 'node-fwd');
    if (w.fwdB !== 0) add(SCHEMA_NODES.FWD_MUX_B, 'node-fwd');
    if (fEx1Ex2 || fEx2Mem || fMemWb) {
      add(SCHEMA_NODES.FWD_UNIT, 'node-fwd');
    }
    if (fEx1Ex2 && !w.swapFwdInhibit) {
      add(SCHEMA_WIRES.FWD_EX1_EX2_BUS, 'wire-fwd');
      add(SCHEMA_WIRES.FWD_EX1_EX2, 'wire-fwd');
      add(SCHEMA_WIRES.FWD_EX1_EX2_A, 'wire-fwd');
    }
    if (w.swapFwdInhibit) {
      add(SCHEMA_WIRES.FWD_EX1_EX2_BUS, 'wire-flush');
      add(SCHEMA_WIRES.FWD_EX1_EX2, 'wire-flush');
    }
    if (fEx2Mem) {
      add(SCHEMA_WIRES.FWD_EX2_MEM_BUS, 'wire-fwd');
      add(SCHEMA_WIRES.FWD_EX2_MEM_UP, 'wire-fwd');
      add(SCHEMA_WIRES.FWD_EX2_MEM, 'wire-fwd');
      add(SCHEMA_WIRES.FWD_EX2_MEM_A, 'wire-fwd');
    }
    if (fMemWb) {
      add(SCHEMA_WIRES.FWD_MEM_WB_UP, 'wire-fwd');
      add(SCHEMA_WIRES.FWD_MEM_WB, 'wire-fwd');
      add(SCHEMA_WIRES.FWD_MEM_WB_A, 'wire-fwd');
    }
  }

  // EX2
  if (match('ex2')) {
    if (snap.stages.ex2.valid && (snap.stages.ex2.isBranch || snap.stages.ex2.isLoad || snap.stages.ex2.isStore)) {
      add(SCHEMA_NODES.TARGET_ADD, 'node-active');
      add(SCHEMA_NODES.E2_BASE_MUX, 'node-active');
    }
    if (snap.stages.ex2.valid && snap.stages.ex2.isBranch) {
      add(SCHEMA_NODES.BRANCH_MUX, 'node-active');
      add(SCHEMA_NODES.PC_PLUS_ADD, 'node-active');
    }
    if (w.ccrClear) {
      add(SCHEMA_NODES.CCR, 'node-active');
      add(SCHEMA_NODES.CCR_MUX, 'node-active');
    }
    if (w.spUpdate) {
      add(SCHEMA_NODES.SP, 'node-active');
      add(SCHEMA_WIRES.SP_OUT, 'wire-data');
      add(SCHEMA_WIRES.ST_OP, 'wire-data');
    }
    if (w.ex2ToRam) {
      add(SCHEMA_NODES.MEMORY, 'node-mem');
      add(SCHEMA_NODES.MADDR_MUX, 'node-mem');
      add(SCHEMA_NODES.MDATA_MUX, 'node-mem');
      add(SCHEMA_NODES.RAM_ARB_MUX1, 'node-mem');
      add(SCHEMA_NODES.RAM_ARB_MUX2, 'node-mem');
      add(SCHEMA_WIRES.M_ADDR_1, 'wire-mem');
      add(SCHEMA_WIRES.M_ADDR_2, 'wire-mem');
      add(snap.ramWren ? SCHEMA_WIRES.MEM_WRITE : SCHEMA_WIRES.MEM_READ, 'wire-mem');
    }
    if (w.ex2Redirect) {
      add(SCHEMA_NODES.MISPRED_MUX, 'node-flush');
      add(SCHEMA_NODES.PC_MUX_3, 'node-flush');
      add(SCHEMA_WIRES.MISPREDICT_1, 'wire-flush');
      add(SCHEMA_WIRES.MISPREDICT_2, 'wire-flush');
      add(SCHEMA_WIRES.BR_DST, 'wire-flush');
      add(SCHEMA_WIRES.TARGET, 'wire-flush');
    }
    if (dynamicPredict && snap.ex2.branchTaken) {
      add(SCHEMA_NODES.PREDICTOR, 'node-active');
      add(SCHEMA_WIRES.BRANCH_TAKEN, 'wire-data');
    }
  }

  // MEM
  if (match('mem')) {
    if (snap.stages.mem.valid) {
      add(SCHEMA_WIRES.ALU_OUT_2, 'wire-data');
    }
    if (w.ramQToPc) {
      add(SCHEMA_NODES.PC_MUX_2, 'node-mem');
      add(SCHEMA_WIRES.READ_DATA_PC, 'wire-mem');
      add(SCHEMA_WIRES.LOAD_PC_MEM, 'wire-mem');
    }
    if (w.rtiRestore) {
      add(SCHEMA_NODES.CCR, 'node-mem');
      add(SCHEMA_NODES.CCR_MUX, 'node-mem');
      add(SCHEMA_WIRES.READ_DATA_CCR, 'wire-mem');
    }
    if (w.outWrite) {
      add(SCHEMA_NODES.OUT_REG, 'node-wb');
      add(SCHEMA_NODES.OUT_PORT, 'node-wb');
    }
  }

  // WB
  if (match('wb')) {
    if (snap.stages.wb.valid) {
      add(SCHEMA_WIRES.ALU_OUT_3, 'wire-data');
    }
    if (w.wbToRf) {
      add(SCHEMA_NODES.WB_MUX, 'node-wb');
      add(SCHEMA_NODES.RF, 'node-wb');
      add(SCHEMA_WIRES.WB_DATA, 'wire-wb');
      add(SCHEMA_WIRES.REG_WRITE, 'wire-wb');
      if (snap.stages.wb.isLoad) add(SCHEMA_WIRES.MEM_TO_REG, 'wire-wb');
    }
    if (snap.halted) {
      add(SCHEMA_WIRES.STALL_HALT, 'wire-flush');
    }
  }

  if (followedPc === null && w.flushId) {
    add(SCHEMA_WIRES.FLUSH_ID, 'wire-flush');
  }

  return out;
}
