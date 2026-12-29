import {
  ALU_ADD,
  ALU_AND,
  ALU_INC,
  ALU_NOT,
  ALU_OP_NAMES,
  ALU_PASS_A,
  ALU_PASS_B,
  ALU_SETC,
  ALU_SHL,
  ALU_SHR,
  ALU_SUB,
  BOOT_ADDR,
  BOOT_LABELS,
  BOOT_RUN,
  BOOT_WAIT_Q,
  BootState,
  CCR_C_ONLY,
  CCR_NONE,
  CCR_ZN,
  CCR_ZNC,
  FN_ADD,
  FN_AND,
  FN_CMP,
  FN_INC,
  FN_MOV_LDM,
  FN_NOT,
  FN_SHL,
  FN_SHR,
  FN_SUB,
  FWD_EX1_EX2,
  FWD_EX2_MEM,
  FWD_MEM_WB,
  FWD_NAMES,
  FWD_RF,
  HW_DRAIN,
  HW_IDLE,
  HW_LOAD,
  HW_PUSH,
  HW_STATE_NAMES,
  HW_WAIT_MEM,
  INT_HW,
  INT_NONE,
  INT_OP_NAMES,
  INT_SW0,
  INT_SW1,
  JMP_C,
  JMP_N,
  JMP_UNCOND,
  JMP_Z,
  MADDR_ALU,
  MADDR_INT,
  MADDR_SP,
  MDATA_INT,
  MDATA_PC2,
  MDATA_R2,
  OP_ALU_I,
  OP_ALU_R,
  OP_CALL,
  OP_HLT,
  OP_IN,
  OP_INT,
  OP_JC,
  OP_JMP,
  OP_JN,
  OP_JZ,
  OP_LDD,
  OP_NOP,
  OP_OUT,
  OP_POP,
  OP_PUSH,
  OP_RET,
  OP_RTI,
  OP_SETC,
  OP_STD,
  OP_SWAP,
  PCSEL_EX2,
  PCSEL_NAMES,
  PCSEL_Q,
  PCSEL_SEQ,
  PCSEL_ZERO,
  SP_INIT,
  VEC_HW_INT,
  VEC_RESET,
  VEC_SW_INT0,
  VEC_SW_INT1,
  decodeWord1,
  disassembleInstruction,
  disassembleShort,
  hex,
} from './isa';

export interface SimOptions {
  dynamicPredict: boolean;
  inPort: number;
  hwIntCycle: number | null;
  maxCycles?: number;
}

export interface StageSlot {
  valid: boolean;
  pc: number;
  text: string;
  shortText: string;
  sourceLine: number | null;
  status: 'active' | 'empty' | 'stall' | 'bubble' | 'flush' | 'swap-p0' | 'swap-p1' | 'uop1' | 'uop2' | 'halt' | 'boot';
  rdst?: number;
  rsrc1?: number;
  rsrc2?: number;
  predTaken?: boolean;
  isLoad?: boolean;
  isStore?: boolean;
  isBranch?: boolean;
}

export interface MemoryWriteEvent {
  addr: number;
  value: number;
}

export interface CcrState {
  z: 0 | 1;
  n: 0 | 1;
  c: 0 | 1;
}

export interface CycleEvent {
  kind: 'boot' | 'fwd' | 'stall' | 'flush' | 'mem-arb' | 'swap' | 'int' | 'ccr' | 'io' | 'halt' | 'pred';
  label: string;
}

export interface CycleSnapshot {
  cycle: number;
  pc: number;
  nextPc: number;
  pcSel: string;
  sp: number;
  ccr: CcrState;
  ccrSource: string;
  rf: number[];
  rfChanged: number[];
  outPort: number;
  outChanged: boolean;
  inPort: number;
  halted: boolean;
  globalEn: 0 | 1;
  bootSt: BootState;
  bootLabel: string;
  predCounter: number;
  predTakenId: boolean;
  dynIdRedirect: boolean;
  ramQ: number;
  ramAddr: number;
  ramWren: boolean;
  ramWriteValue: number;
  dataReq: boolean;
  fetchGranted: boolean;
  hwintIn: boolean;
  hwState: string;
  memWrite: MemoryWriteEvent | null;
  stages: {
    if: StageSlot;
    id: StageSlot;
    ex1: StageSlot;
    ex2: StageSlot;
    mem: StageSlot;
    wb: StageSlot;
  };
  signals: Record<string, string | number | boolean>;
  wires: {
    fetchActive: boolean;
    ramQToIfId: boolean;
    ramQToImm: boolean;
    ramQToMemWb: boolean;
    ramQToPc: boolean;
    ex2ToRam: boolean;
    ex2Redirect: boolean;
    dynRedirect: boolean;
    fwdA: number;
    fwdB: number;
    swapFwdInhibit: boolean;
    wbToRf: boolean;
    stallIfId: boolean;
    flushId: boolean;
    flushE1: boolean;
    flushE2: boolean;
    bubbleE1: boolean;
    outWrite: boolean;
    rtiRestore: boolean;
    ccrWrite: boolean;
    ccrClear: boolean;
    aluActive: boolean;
    spUpdate: boolean;
    inMuxActive: boolean;
  };
  events: CycleEvent[];
  alu: {
    op: string;
    a: number;
    b: number;
    result: number;
    z: 0 | 1;
    n: 0 | 1;
    c: 0 | 1;
    shamt: number;
  };
  ex2: {
    addr: number;
    mAddress: number;
    mData: number;
    branchTaken: boolean;
    mispredict: boolean;
    target: number;
    spNext: number;
    spMemAddr: number;
  };
  wb: {
    we: boolean;
    rdst: number;
    data: number;
  };
}

export interface SimulationStats {
  totalCycles: number;
  halted: boolean;
  stallCycles: number;
  flushCycles: number;
  memCollisions: number;
  forwardingEvents: number;
  branchMispredicts: number;
  branchHits: number;
}

export interface SimulationTrace {
  initialMemory: Uint32Array;
  snapshots: CycleSnapshot[];
  stats: SimulationStats;
  dynamicPredict: boolean;
}

interface IfIdReg {
  instr: number;
  pc: number;
  v: 0 | 1;
}

interface IdEx1Reg {
  regWrite: 0 | 1;
  memToReg: 0 | 1;
  memRead: 0 | 1;
  memWrite: 0 | 1;
  outEn: 0 | 1;
  loadPcMem: 0 | 1;
  isRti: 0 | 1;
  jumpSel: number;
  brC: 0 | 1;
  memAddrSel: number;
  memDataSel: number;
  stOp: 0 | 1;
  pushCallInt: 0 | 1;
  aluOp: number;
  ccrEn: number;
  inEn: 0 | 1;
  aluSrcB: 0 | 1;
  swapPhase: 0 | 1;
  isSwap: 0 | 1;
  isHlt: 0 | 1;
  pc: number;
  r1: number;
  r2: number;
  imm: number;
  rsrc1: number;
  rsrc2: number;
  rdst: number;
  intOp: number;
  v: 0 | 1;
  predTaken: 0 | 1;
  label: string;
  shortLabel: string;
  word1: number;
}

interface Ex1Ex2Reg {
  regWrite: 0 | 1;
  memToReg: 0 | 1;
  memRead: 0 | 1;
  memWrite: 0 | 1;
  outEn: 0 | 1;
  loadPcMem: 0 | 1;
  isRti: 0 | 1;
  jumpSel: number;
  brC: 0 | 1;
  memAddrSel: number;
  memDataSel: number;
  stOp: 0 | 1;
  pushCallInt: 0 | 1;
  isHlt: 0 | 1;
  pc: number;
  r1Fwd: number;
  r2Fwd: number;
  aluOut: number;
  intOp: number;
  rdst: number;
  v: 0 | 1;
  predTaken: 0 | 1;
  label: string;
  shortLabel: string;
  word1: number;
}

interface Ex2MemReg {
  regWrite: 0 | 1;
  memToReg: 0 | 1;
  memRead: 0 | 1;
  outEn: 0 | 1;
  loadPcMem: 0 | 1;
  isRti: 0 | 1;
  isHlt: 0 | 1;
  aluOut: number;
  rdst: number;
  v: 0 | 1;
  pc: number;
  label: string;
  shortLabel: string;
}

interface MemWbReg {
  regWrite: 0 | 1;
  memToReg: 0 | 1;
  isHlt: 0 | 1;
  readData: number;
  aluOut: number;
  rdst: number;
  v: 0 | 1;
  pc: number;
  label: string;
  shortLabel: string;
}

interface ControlOut {
  aluOp: number;
  ccrEn: number;
  inEn: 0 | 1;
  aluSrcB: 0 | 1;
  isSwap: 0 | 1;
  jumpSel: number;
  brC: 0 | 1;
  memAddrSel: number;
  memDataSel: number;
  stOp: 0 | 1;
  pushCallInt: 0 | 1;
  memRead: 0 | 1;
  memWrite: 0 | 1;
  outEn: 0 | 1;
  loadPcMem: 0 | 1;
  isRti: 0 | 1;
  regWrite: 0 | 1;
  memToReg: 0 | 1;
  isHlt: 0 | 1;
  intOpOut: number;
}

function emptyIdEx1(): IdEx1Reg {
  return {
    regWrite: 0, memToReg: 0, memRead: 0, memWrite: 0, outEn: 0, loadPcMem: 0, isRti: 0,
    jumpSel: 0, brC: 0, memAddrSel: 0, memDataSel: 0, stOp: 0, pushCallInt: 0,
    aluOp: 0, ccrEn: 0, inEn: 0, aluSrcB: 0, swapPhase: 0, isSwap: 0, isHlt: 0,
    pc: 0, r1: 0, r2: 0, imm: 0, rsrc1: 0, rsrc2: 0, rdst: 0, intOp: 0, v: 0, predTaken: 0,
    label: '', shortLabel: '', word1: 0,
  };
}

function emptyEx1Ex2(): Ex1Ex2Reg {
  return {
    regWrite: 0, memToReg: 0, memRead: 0, memWrite: 0, outEn: 0, loadPcMem: 0, isRti: 0,
    jumpSel: 0, brC: 0, memAddrSel: 0, memDataSel: 0, stOp: 0, pushCallInt: 0,
    isHlt: 0, pc: 0, r1Fwd: 0, r2Fwd: 0, aluOut: 0, intOp: 0, rdst: 0, v: 0, predTaken: 0,
    label: '', shortLabel: '', word1: 0,
  };
}

function emptyEx2Mem(): Ex2MemReg {
  return {
    regWrite: 0, memToReg: 0, memRead: 0, outEn: 0, loadPcMem: 0, isRti: 0, isHlt: 0,
    aluOut: 0, rdst: 0, v: 0, pc: 0, label: '', shortLabel: '',
  };
}

function emptyMemWb(): MemWbReg {
  return {
    regWrite: 0, memToReg: 0, isHlt: 0, readData: 0, aluOut: 0, rdst: 0, v: 0,
    pc: 0, label: '', shortLabel: '',
  };
}

function getHduHelpers(opcode: number, funct: number) {
  let w2word: 0 | 1 = 0;
  let isSwInt: 0 | 1 = 0;
  let isRetRti: 0 | 1 = 0;
  let readsRa: 0 | 1 = 0;
  let readsRb: 0 | 1 = 0;

  switch (opcode) {
    case OP_SWAP:
      readsRa = 1;
      readsRb = 1;
      break;
    case OP_LDD:
      w2word = 1;
      readsRa = 1;
      break;
    case OP_STD:
      w2word = 1;
      readsRa = 1;
      readsRb = 1;
      break;
    case OP_OUT:
    case OP_PUSH:
      readsRb = 1;
      break;
    case OP_JZ:
    case OP_JN:
    case OP_JC:
    case OP_JMP:
    case OP_CALL:
      w2word = 1;
      break;
    case OP_RET:
    case OP_RTI:
      isRetRti = 1;
      break;
    case OP_INT:
      isSwInt = 1;
      break;
    case OP_ALU_R:
      readsRa = 1;
      if (funct === FN_ADD || funct === FN_SUB || funct === FN_CMP || funct === FN_AND) {
        readsRb = 1;
      }
      break;
    case OP_ALU_I:
      w2word = 1;
      if (funct !== FN_MOV_LDM) {
        readsRa = 1;
      }
      break;
    default:
      break;
  }

  return { w2word, isSwInt, isRetRti, readsRa, readsRb };
}

function decodeControl(
  idValid: 0 | 1,
  opcode: number,
  funct: number,
  intIdx: number,
  swapPhase: 0 | 1,
  intInjectUop1: 0 | 1,
  intInjectUop2: 0 | 1,
  intOpOverride: number
): ControlOut {
  const c: ControlOut = {
    aluOp: ALU_ADD, ccrEn: CCR_NONE, inEn: 0, aluSrcB: 0, isSwap: 0,
    jumpSel: JMP_Z, brC: 0, memAddrSel: MADDR_ALU, memDataSel: MDATA_R2, stOp: 0, pushCallInt: 0,
    memRead: 0, memWrite: 0, outEn: 0, loadPcMem: 0, isRti: 0,
    regWrite: 0, memToReg: 0, isHlt: 0, intOpOut: INT_NONE,
  };

  if (intInjectUop1) {
    c.memWrite = 1;
    c.stOp = 1;
    c.pushCallInt = 1;
    c.memAddrSel = MADDR_SP;
    c.memDataSel = MDATA_INT;
    c.intOpOut = intOpOverride;
    return c;
  }

  if (intInjectUop2) {
    c.memRead = 1;
    c.loadPcMem = 1;
    c.memAddrSel = MADDR_INT;
    c.intOpOut = intOpOverride;
    return c;
  }

  if (!idValid) return c;

  switch (opcode) {
    case OP_NOP:
      break;
    case OP_SETC:
      c.aluOp = ALU_SETC;
      c.ccrEn = CCR_C_ONLY;
      break;
    case OP_HLT:
      c.isHlt = 1;
      break;
    case OP_SWAP:
      c.isSwap = 1;
      c.regWrite = 1;
      c.aluOp = swapPhase ? ALU_PASS_A : ALU_PASS_B;
      break;
    case OP_LDD:
      c.aluOp = ALU_PASS_B;
      c.aluSrcB = 1;
      c.memRead = 1;
      c.memAddrSel = MADDR_ALU;
      c.regWrite = 1;
      c.memToReg = 1;
      break;
    case OP_IN:
      c.inEn = 1;
      c.regWrite = 1;
      c.memToReg = 0;
      break;
    case OP_POP:
      c.memRead = 1;
      c.memAddrSel = MADDR_SP;
      c.stOp = 1;
      c.pushCallInt = 0;
      c.regWrite = 1;
      c.memToReg = 1;
      break;
    case OP_STD:
      c.aluOp = ALU_PASS_B;
      c.aluSrcB = 1;
      c.memWrite = 1;
      c.memAddrSel = MADDR_ALU;
      c.memDataSel = MDATA_R2;
      break;
    case OP_OUT:
      c.outEn = 1;
      c.aluOp = ALU_PASS_B;
      c.aluSrcB = 0;
      break;
    case OP_PUSH:
      c.memWrite = 1;
      c.memAddrSel = MADDR_SP;
      c.memDataSel = MDATA_R2;
      c.stOp = 1;
      c.pushCallInt = 1;
      break;
    case OP_JZ:
      c.aluOp = ALU_PASS_B;
      c.aluSrcB = 1;
      c.brC = 1;
      c.jumpSel = JMP_Z;
      break;
    case OP_JN:
      c.aluOp = ALU_PASS_B;
      c.aluSrcB = 1;
      c.brC = 1;
      c.jumpSel = JMP_N;
      break;
    case OP_JC:
      c.aluOp = ALU_PASS_B;
      c.aluSrcB = 1;
      c.brC = 1;
      c.jumpSel = JMP_C;
      break;
    case OP_JMP:
      c.aluOp = ALU_PASS_B;
      c.aluSrcB = 1;
      c.brC = 1;
      c.jumpSel = JMP_UNCOND;
      break;
    case OP_CALL:
      c.aluOp = ALU_PASS_B;
      c.aluSrcB = 1;
      c.brC = 1;
      c.jumpSel = JMP_UNCOND;
      c.memWrite = 1;
      c.memAddrSel = MADDR_SP;
      c.memDataSel = MDATA_PC2;
      c.stOp = 1;
      c.pushCallInt = 1;
      break;
    case OP_RET:
      c.memRead = 1;
      c.memAddrSel = MADDR_SP;
      c.stOp = 1;
      c.pushCallInt = 0;
      c.loadPcMem = 1;
      break;
    case OP_RTI:
      c.memRead = 1;
      c.memAddrSel = MADDR_SP;
      c.stOp = 1;
      c.pushCallInt = 0;
      c.loadPcMem = 1;
      c.isRti = 1;
      break;
    case OP_INT:
      c.intOpOut = intIdx ? INT_SW1 : INT_SW0;
      break;
    case OP_ALU_R:
      switch (funct) {
        case FN_ADD: c.aluOp = ALU_ADD; c.ccrEn = CCR_ZNC; c.regWrite = 1; break;
        case FN_SUB: c.aluOp = ALU_SUB; c.ccrEn = CCR_ZNC; c.regWrite = 1; break;
        case FN_CMP: c.aluOp = ALU_SUB; c.ccrEn = CCR_ZNC; c.regWrite = 0; break;
        case FN_AND: c.aluOp = ALU_AND; c.ccrEn = CCR_ZN; c.regWrite = 1; break;
        case FN_NOT: c.aluOp = ALU_NOT; c.ccrEn = CCR_ZN; c.regWrite = 1; break;
        case FN_INC: c.aluOp = ALU_INC; c.ccrEn = CCR_ZNC; c.regWrite = 1; break;
        case FN_MOV_LDM: c.aluOp = ALU_PASS_A; c.ccrEn = CCR_NONE; c.regWrite = 1; break;
        default: break;
      }
      break;
    case OP_ALU_I:
      c.aluSrcB = 1;
      switch (funct) {
        case FN_ADD: c.aluOp = ALU_ADD; c.ccrEn = CCR_ZNC; c.regWrite = 1; break;
        case FN_MOV_LDM: c.aluOp = ALU_PASS_B; c.ccrEn = CCR_NONE; c.regWrite = 1; break;
        case FN_SHL: c.aluOp = ALU_SHL; c.ccrEn = CCR_ZNC; c.regWrite = 1; break;
        case FN_SHR: c.aluOp = ALU_SHR; c.ccrEn = CCR_ZN; c.regWrite = 1; break;
        default: break;
      }
      break;
    default:
      break;
  }

  return c;
}

function evalAlu(aluOp: number, aIn: number, bIn: number, shiftAmount: number) {
  const a = aIn >>> 0;
  const b = bIn >>> 0;
  const shamt = shiftAmount & 0x1f;
  let result = 0;
  let c: 0 | 1 = 0;

  switch (aluOp) {
    case ALU_ADD: {
      const sum = a + b;
      result = sum >>> 0;
      c = sum > 0xffffffff ? 1 : 0;
      break;
    }
    case ALU_SUB: {
      result = (a - b) >>> 0;
      c = a < b ? 1 : 0;
      break;
    }
    case ALU_AND:
      result = (a & b) >>> 0;
      break;
    case ALU_NOT:
      result = (~a) >>> 0;
      break;
    case ALU_INC: {
      const sum = a + 1;
      result = sum >>> 0;
      c = sum > 0xffffffff ? 1 : 0;
      break;
    }
    case ALU_PASS_B:
      result = b;
      break;
    case ALU_PASS_A:
      result = a;
      break;
    case ALU_SHL:
      result = shamt === 0 ? a : (a << shamt) >>> 0;
      c = shamt === 0 ? 0 : (((a >>> (32 - shamt)) & 1) as 0 | 1);
      break;
    case ALU_SHR:
      result = shamt === 0 ? a : (a >>> shamt) >>> 0;
      c = 0;
      break;
    case ALU_SETC:
      result = 0;
      c = 1;
      break;
    default:
      result = 0;
      c = 0;
      break;
  }

  const z: 0 | 1 = result === 0 ? 1 : 0;
  const n: 0 | 1 = ((result >>> 31) & 1) as 0 | 1;
  return { result, z, n, c };
}

export function runSimulation(
  sourceMemory: Uint32Array,
  addrToLine: Record<number, number>,
  options: SimOptions
): SimulationTrace {
  const maxCycles = options.maxCycles ?? 800;
  const dynamicPredict = options.dynamicPredict;
  const inPort = options.inPort >>> 0;
  const hwIntCycle = options.hwIntCycle;

  const initialMemory = new Uint32Array(sourceMemory);
  const ram = new Uint32Array(sourceMemory);

  let pc = VEC_RESET;
  let fetchGranted: 0 | 1 = 0;
  let bootSt: BootState = BOOT_ADDR;
  let sp = SP_INIT;
  let ccrZ: 0 | 1 = 0;
  let ccrN: 0 | 1 = 0;
  let ccrC: 0 | 1 = 0;
  const rf = new Array<number>(8).fill(0);
  let outPort = 0;
  let halted = false;
  let predCounter = 0b01;
  let ramQ = 0;

  let swapPhaseQ: 0 | 1 = 0;
  let swIntStepQ: 0 | 1 = 0;
  let hwintPrevQ: 0 | 1 = 0;
  let intrPendingQ: 0 | 1 = 0;
  let hwStateQ: number = HW_IDLE;

  let ifId: IfIdReg = { instr: 0, pc: 0, v: 0 };
  let e1: IdEx1Reg = emptyIdEx1();
  let e2: Ex1Ex2Reg = emptyEx1Ex2();
  let mem: Ex2MemReg = emptyEx2Mem();
  let wb: MemWbReg = emptyMemWb();

  let prevRfChanged: number[] = [];
  let prevOutChanged = false;
  let ccrSource = 'rst';

  const snapshots: CycleSnapshot[] = [];
  let stallCycles = 0;
  let flushCycles = 0;
  let memCollisions = 0;
  let forwardingEvents = 0;
  let branchMispredicts = 0;
  let branchHits = 0;

  for (let cycle = 0; cycle < maxCycles; cycle++) {
    const hwintIn: 0 | 1 = hwIntCycle !== null && cycle === hwIntCycle ? 1 : 0;
    const globalEn: 0 | 1 = halted ? 0 : 1;

    const wbData = wb.memToReg ? wb.readData : wb.aluOut;
    const wbWe: 0 | 1 = wb.v && wb.regWrite ? 1 : 0;

    const loadPcValid: 0 | 1 = mem.v && mem.memRead && mem.loadPcMem ? 1 : 0;
    const rtiValid: 0 | 1 = mem.v && mem.memRead && mem.isRti ? 1 : 0;

    const dec = decodeWord1(ifId.instr);
    const h = getHduHelpers(dec.opcode, dec.funct);
    const bootRunning: 0 | 1 = bootSt === BOOT_RUN ? 1 : 0;

    // EX2 combinational
    const e2Base = e2.brC ? 0 : e2.r1Fwd;
    const e2Sum = (e2Base + e2.aluOut) >>> 0;
    const e2Addr = e2Sum & 0xfff;

    const condMet: 0 | 1 =
      e2.jumpSel === JMP_Z ? ccrZ :
      e2.jumpSel === JMP_N ? ccrN :
      e2.jumpSel === JMP_C ? ccrC : 1;
    const branchTaken: 0 | 1 = e2.brC && condMet ? 1 : 0;
    const condValid: 0 | 1 = e2.v && e2.brC && e2.jumpSel !== JMP_UNCOND ? 1 : 0;
    const updateEn: 0 | 1 = condValid;
    const predEff: 0 | 1 = dynamicPredict ? e2.predTaken : 0;
    const mispredict: 0 | 1 = e2.v && e2.brC && (predEff ^ branchTaken) ? 1 : 0;

    const clrZ: 0 | 1 = condValid && branchTaken && e2.jumpSel === JMP_Z ? 1 : 0;
    const clrN: 0 | 1 = condValid && branchTaken && e2.jumpSel === JMP_N ? 1 : 0;
    const clrC: 0 | 1 = condValid && branchTaken && e2.jumpSel === JMP_C ? 1 : 0;

    const pcAddend = e2.intOp === INT_HW ? 0 : e2.intOp === INT_SW0 || e2.intOp === INT_SW1 ? 1 : 2;
    const pcAdd = (e2.pc + pcAddend) & 0xfff;
    const ex2Target: number = !dynamicPredict || branchTaken ? e2Addr : pcAdd;

    const spStep = e2.pushCallInt ? -1 : 1;
    const spNext = (sp + spStep) >>> 0;
    const spMemAddr = (e2.pushCallInt ? sp : spNext) & 0xfff;

    const intVecAddr =
      e2.intOp === INT_HW ? VEC_HW_INT :
      e2.intOp === INT_SW0 ? VEC_SW_INT0 :
      e2.intOp === INT_SW1 ? VEC_SW_INT1 : VEC_RESET;

    const ex2MAddress =
      e2.memAddrSel === MADDR_ALU ? e2Addr :
      e2.memAddrSel === MADDR_SP ? spMemAddr : intVecAddr;

    const ex2MData =
      e2.memDataSel === MDATA_R2 ? e2.r2Fwd >>> 0 :
      e2.memDataSel === MDATA_PC2 ? pcAdd >>> 0 :
      (((ccrZ << 31) | (ccrN << 30) | (ccrC << 29) | (pcAdd & 0xfff)) >>> 0);

    const dataReq: 0 | 1 = bootSt === BOOT_RUN && e2.v && (e2.memRead || e2.memWrite) ? 1 : 0;

    // HDU combinational
    const waitMem: 0 | 1 = hwStateQ === HW_WAIT_MEM ? 1 : 0;
    const hwActive: 0 | 1 = hwStateQ === HW_PUSH || hwStateQ === HW_LOAD || hwStateQ === HW_WAIT_MEM ? 1 : 0;
    const hwDraining: 0 | 1 = hwStateQ === HW_DRAIN ? 1 : 0;
    const allPipeEmpty: 0 | 1 = !ifId.v && !e1.v && !e2.v && !mem.v && !wb.v && bootRunning ? 1 : 0;

    const loadVE1: 0 | 1 = e1.v && e1.memToReg ? 1 : 0;
    const loadVE2: 0 | 1 = e2.v && e2.memToReg ? 1 : 0;
    const matchE1: 0 | 1 = (h.readsRa && dec.ra === e1.rdst) || (h.readsRb && dec.rb === e1.rdst) ? 1 : 0;
    const matchE2: 0 | 1 = (h.readsRa && dec.ra === e2.rdst) || (h.readsRb && dec.rb === e2.rdst) ? 1 : 0;
    const loadUseStall: 0 | 1 = ifId.v && !hwActive && ((loadVE1 && matchE1) || (loadVE2 && matchE2)) ? 1 : 0;
    const word2WaitStall: 0 | 1 = ifId.v && h.w2word && !fetchGranted && !hwActive ? 1 : 0;
    const idStall: 0 | 1 = loadUseStall || word2WaitStall ? 1 : 0;

    const loadPcInPipe: 0 | 1 = (e1.v && e1.loadPcMem) || (e2.v && e2.loadPcMem) || (mem.v && mem.loadPcMem) ? 1 : 0;
    const hltInPipe: 0 | 1 = (e1.v && e1.isHlt) || (e2.v && e2.isHlt) || (mem.v && mem.isHlt) || (wb.v && wb.isHlt) ? 1 : 0;
    const loadPcPastEntry: 0 | 1 = (e2.v && e2.loadPcMem) || (mem.v && mem.loadPcMem) ? 1 : 0;
    const hltPastEntry: 0 | 1 = (e2.v && e2.isHlt) || (mem.v && mem.isHlt) || (wb.v && wb.isHlt) ? 1 : 0;

    const swIntActive: 0 | 1 = ifId.v && h.isSwInt && !hwActive && !loadPcInPipe && !hltInPipe && !mispredict ? 1 : 0;
    const swIntHold: 0 | 1 = swIntActive && !swIntStepQ ? 1 : 0;

    const idIsSwap: 0 | 1 = dec.opcode === OP_SWAP ? 1 : 0;
    const idIsHlt: 0 | 1 = dec.opcode === OP_HLT ? 1 : 0;

    const idBlocksYounger: 0 | 1 =
      ifId.v && (h.isRetRti || idIsHlt || (swIntActive && swIntStepQ)) && !idStall ? 1 : 0;

    const flushE2: 0 | 1 = mispredict;
    const flushE1: 0 | 1 = mispredict;
    const flushId: 0 | 1 = mispredict || loadPcInPipe || hltInPipe || hwActive || idBlocksYounger ? 1 : 0;
    const bubbleE1: 0 | 1 = idStall || (hwDraining && !ifId.v) || loadPcPastEntry || hltPastEntry || waitMem ? 1 : 0;

    const swapHold: 0 | 1 = ifId.v && idIsSwap && !swapPhaseQ && !hwActive && !loadPcInPipe && !hltInPipe ? 1 : 0;
    const ifIdEn: 0 | 1 = !(idStall || swapHold || swIntHold) ? 1 : 0;
    const swapFwdInhibit: 0 | 1 = e1.v && e1.isSwap && e1.swapPhase ? 1 : 0;

    const hwUop1: 0 | 1 = hwStateQ === HW_PUSH ? 1 : 0;
    const injectUop1: 0 | 1 = hwUop1 || (swIntActive && !swIntStepQ) ? 1 : 0;
    const injectUop2: 0 | 1 = hwStateQ === HW_LOAD || (swIntActive && swIntStepQ) ? 1 : 0;
    const intOpOverride =
      hwStateQ === HW_PUSH || hwStateQ === HW_LOAD ? INT_HW :
      swIntActive && dec.intIdx ? INT_SW1 :
      swIntActive ? INT_SW0 : INT_NONE;

    const drainConsumeW2: 0 | 1 = hwDraining && ifId.v && h.w2word ? 1 : 0;
    const pcEn: 0 | 1 =
      bootRunning && fetchGranted && ifIdEn && (!hwDraining || drainConsumeW2) &&
      !hwActive && !loadPcInPipe && !hltInPipe ? 1 : 0;

    const ctrl = decodeControl(ifId.v, dec.opcode, dec.funct, dec.intIdx, swapPhaseQ, injectUop1, injectUop2, intOpOverride);
    const idIssueV: 0 | 1 = ifId.v || injectUop1 || injectUop2 ? 1 : 0;
    const idPc = hwUop1 ? pc : ifId.pc;

    // Dynamic predictor
    let predIntent: 0 | 1 = 0;
    let dynIdRedirect: 0 | 1 = 0;
    let predTakenId: 0 | 1 = 0;
    if (dynamicPredict) {
      if (dec.opcode === OP_JMP || dec.opcode === OP_CALL) {
        predIntent = 1;
      } else if (dec.opcode === OP_JZ || dec.opcode === OP_JN || dec.opcode === OP_JC) {
        predIntent = predCounter >= 2 ? 1 : 0;
      }
      dynIdRedirect = ifId.v && fetchGranted && ifIdEn && !flushId && !hwDraining && predIntent ? 1 : 0;
      predTakenId = dynIdRedirect;
    }

    // PC mux
    let pcSel = PCSEL_SEQ;
    if (bootSt === BOOT_ADDR) {
      pcSel = PCSEL_ZERO;
    } else if (bootSt === BOOT_WAIT_Q || loadPcValid) {
      pcSel = PCSEL_Q;
    } else if (mispredict) {
      pcSel = PCSEL_EX2;
    } else if (dynamicPredict && dynIdRedirect) {
      pcSel = PCSEL_Q;
    } else {
      pcSel = PCSEL_SEQ;
    }
    const nextPc: number =
      pcSel === PCSEL_ZERO ? VEC_RESET :
      pcSel === PCSEL_Q ? ramQ & 0xfff :
      pcSel === PCSEL_EX2 ? ex2Target :
      (pc + pcEn) & 0xfff;

    const ifTakeValid: 0 | 1 =
      bootSt === BOOT_RUN && fetchGranted && !hwDraining && !(ifId.v && h.w2word) ? 1 : 0;

    // Memory stage
    const ramAddr = dataReq ? ex2MAddress : nextPc;
    const ramWren: 0 | 1 = dataReq && e2.memWrite && globalEn ? 1 : 0;

    // Forwarding unit (no R0 suppression)
    const canFwdEx2 = e2.v && e2.regWrite && !e2.memToReg && !swapFwdInhibit;
    const canFwdMem = mem.v && mem.regWrite && !mem.memToReg;
    const canFwdWb = wb.v && wb.regWrite;

    const fwdA =
      canFwdEx2 && e2.rdst === e1.rsrc1 ? FWD_EX1_EX2 :
      canFwdMem && mem.rdst === e1.rsrc1 ? FWD_EX2_MEM :
      canFwdWb && wb.rdst === e1.rsrc1 ? FWD_MEM_WB : FWD_RF;

    const fwdB =
      canFwdEx2 && e2.rdst === e1.rsrc2 ? FWD_EX1_EX2 :
      canFwdMem && mem.rdst === e1.rsrc2 ? FWD_EX2_MEM :
      canFwdWb && wb.rdst === e1.rsrc2 ? FWD_MEM_WB : FWD_RF;

    const r1Fwd =
      fwdA === FWD_EX1_EX2 ? e2.aluOut :
      fwdA === FWD_EX2_MEM ? mem.aluOut :
      fwdA === FWD_MEM_WB ? wbData : e1.r1;

    const r2Fwd =
      fwdB === FWD_EX1_EX2 ? e2.aluOut :
      fwdB === FWD_EX2_MEM ? mem.aluOut :
      fwdB === FWD_MEM_WB ? wbData : e1.r2;

    const aluB = e1.aluSrcB ? e1.imm : r2Fwd;
    const aluOutObj = evalAlu(e1.aluOp, r1Fwd, aluB, e1.imm & 0x1f);
    const e1Result = e1.inEn ? inPort : aluOutObj.result;
    const e1RdstEff = e1.isSwap && e1.swapPhase ? e1.rsrc2 : e1.rdst;
    const ex1Valid: 0 | 1 = e1.v && !flushE1 ? 1 : 0;

    // Human-readable instruction strings for pipeline cards
    let idText = '';
    let idShort = '';
    if (injectUop1) {
      idText = hwUop1 ? 'HW INT µop1: PUSH {CCR,PC}' : `INT ${dec.intIdx} µop1: PUSH {CCR,PC+1}`;
      idShort = hwUop1 ? 'HW µ1:PUSH' : `SW${dec.intIdx} µ1`;
    } else if (injectUop2) {
      idText = hwStateQ === HW_LOAD ? 'HW INT µop2: LOAD M[1]' : `INT ${dec.intIdx} µop2: LOAD M[${2 + dec.intIdx}]`;
      idShort = hwStateQ === HW_LOAD ? 'HW µ2:VEC' : `SW${dec.intIdx} µ2`;
    } else if (ifId.v) {
      idText = h.w2word && fetchGranted
        ? disassembleInstruction(ifId.instr, ramQ)
        : disassembleInstruction(ifId.instr);
      idShort = disassembleShort(ifId.instr);
      if (idIsSwap) {
        idShort = swapPhaseQ ? `${idShort} [P1]` : `${idShort} [P0]`;
      }
    }

    const events: CycleEvent[] = [];
    if (halted) {
      events.push({ kind: 'halt', label: 'HALTED (Global_EN=0)' });
    } else {
      if (bootSt === BOOT_ADDR) events.push({ kind: 'boot', label: 'BOOT_ADDR: reading M[0]' });
      if (bootSt === BOOT_WAIT_Q) events.push({ kind: 'boot', label: `BOOT_WAIT_Q: PC ← 0x${hex(ramQ & 0xfff, 3)}` });
      if (dataReq) events.push({ kind: 'mem-arb', label: `RAM: EX2 ${e2.memWrite ? 'WR' : 'RD'} 0x${hex(ex2MAddress, 3)} preempts IF` });
      if (fwdA !== FWD_RF && e1.v) events.push({ kind: 'fwd', label: `FWD A ← ${FWD_NAMES[fwdA]} (R${e1.rsrc1})` });
      if (fwdB !== FWD_RF && e1.v && !e1.aluSrcB) events.push({ kind: 'fwd', label: `FWD B ← ${FWD_NAMES[fwdB]} (R${e1.rsrc2})` });
      if (swapFwdInhibit) events.push({ kind: 'swap', label: 'SWAP P1: EX1/EX2 fwd inhibited' });
      if (loadUseStall) events.push({ kind: 'stall', label: 'Load-Use stall (IF/ID held)' });
      if (word2WaitStall) events.push({ kind: 'stall', label: 'Word-2 wait (port busy)' });
      if (swapHold) events.push({ kind: 'swap', label: 'SWAP P0: Ra←Rb, holding IF/ID' });
      if (mispredict) events.push({ kind: 'flush', label: `EX2 redirect → 0x${hex(ex2Target, 3)} (flush 3)` });
      if (dynIdRedirect) events.push({ kind: 'pred', label: `Pred Taken → 0x${hex(ramQ & 0xfff, 3)}` });
      if (loadPcValid) events.push({ kind: 'int', label: `PC ← M[0x${hex(ramQ & 0xfff, 3)}] (${mem.isRti ? 'RTI' : 'LOAD_PC'})` });
      if (hwDraining) events.push({ kind: 'int', label: 'HW_DRAIN: draining pipeline' });
      if (hwStateQ === HW_PUSH) events.push({ kind: 'int', label: 'HW_PUSH: saving {CCR,PC}' });
      if (hwStateQ === HW_LOAD) events.push({ kind: 'int', label: 'HW_LOAD: fetching M[1]' });
      if (hwintIn) events.push({ kind: 'int', label: 'HWINT_IN rising edge' });
      if (mem.v && mem.outEn) events.push({ kind: 'io', label: `OUT ← 0x${hex(mem.aluOut, 8)}` });
      if (e1.v && e1.inEn) events.push({ kind: 'io', label: `IN → 0x${hex(inPort, 8)}` });
      if (wb.v && wb.isHlt) events.push({ kind: 'halt', label: 'HLT committing in WB' });
    }

    if (!halted) {
      if (loadUseStall || word2WaitStall) stallCycles++;
      if (mispredict) flushCycles++;
      if (dataReq) memCollisions++;
      if (e1.v && (fwdA !== FWD_RF || (fwdB !== FWD_RF && !e1.aluSrcB))) forwardingEvents++;
      if (e2.v && e2.brC && e2.jumpSel !== JMP_UNCOND) {
        if (mispredict) branchMispredicts++;
        else branchHits++;
      }
    }

    const memWriteEv: MemoryWriteEvent | null = ramWren
      ? { addr: ramAddr, value: ex2MData }
      : null;

    const ifSlot: StageSlot =
      bootSt === BOOT_ADDR
        ? { valid: true, pc: 0, text: 'M[0] boot vector', shortText: 'BOOT M[0]', sourceLine: null, status: 'boot' }
        : bootSt === BOOT_WAIT_Q
        ? { valid: true, pc: ramQ & 0xfff, text: `PC ← 0x${hex(ramQ & 0xfff, 3)}`, shortText: `→0x${hex(ramQ & 0xfff, 3)}`, sourceLine: addrToLine[ramQ & 0xfff] ?? null, status: 'boot' }
        : fetchGranted && !hwDraining && !(ifId.v && h.w2word)
        ? {
            valid: true,
            pc,
            text: disassembleInstruction(ramQ),
            shortText: disassembleShort(ramQ),
            sourceLine: addrToLine[pc] ?? null,
            status: flushId ? 'flush' : 'active',
          }
        : ifId.v && h.w2word && fetchGranted
        ? {
            valid: true,
            pc,
            text: `Word 2: 0x${hex(ramQ, 8)}`,
            shortText: `IMM ${hex(ramQ, ramQ > 0xfff ? 8 : 3)}`,
            sourceLine: addrToLine[ifId.pc] ?? null,
            status: 'active',
          }
        : {
            valid: false,
            pc,
            text: dataReq ? 'Port busy (EX2)' : hwDraining ? 'Draining' : 'Idle',
            shortText: dataReq ? 'BUSY' : hwDraining ? 'DRAIN' : 'IDLE',
            sourceLine: null,
            status: dataReq ? 'stall' : 'empty',
          };

    const idSlot: StageSlot = idIssueV
      ? {
          valid: true,
          pc: idPc,
          text: idText,
          shortText: idShort,
          sourceLine: injectUop1 || injectUop2 ? null : (addrToLine[ifId.pc] ?? null),
          status:
            flushId && !idBlocksYounger && !swIntActive && !injectUop1 && !injectUop2 ? 'flush' :
            loadUseStall || word2WaitStall ? 'stall' :
            injectUop1 ? 'uop1' :
            injectUop2 ? 'uop2' :
            idIsSwap ? (swapPhaseQ ? 'swap-p1' : 'swap-p0') :
            idIsHlt ? 'halt' : 'active',
          rdst: dec.rdst,
          rsrc1: dec.ra,
          rsrc2: dec.rb,
          predTaken: predTakenId === 1,
        }
      : { valid: false, pc: ifId.pc, text: '—', shortText: 'BUBBLE', sourceLine: null, status: 'empty' };

    const ex1Slot: StageSlot = e1.v
      ? {
          valid: true,
          pc: e1.pc,
          text: e1.label,
          shortText: e1.shortLabel,
          sourceLine: e1.intOp === INT_HW ? null : (addrToLine[e1.pc] ?? null),
          status: flushE1 ? 'flush' : e1.isSwap ? (e1.swapPhase ? 'swap-p1' : 'swap-p0') : e1.isHlt ? 'halt' : 'active',
          rdst: e1RdstEff,
          rsrc1: e1.rsrc1,
          rsrc2: e1.rsrc2,
          predTaken: e1.predTaken === 1,
          isLoad: e1.memToReg === 1,
          isStore: e1.memWrite === 1,
          isBranch: e1.brC === 1,
        }
      : { valid: false, pc: e1.pc, text: '—', shortText: 'BUBBLE', sourceLine: null, status: bubbleE1 ? 'bubble' : 'empty' };

    const ex2Slot: StageSlot = e2.v
      ? {
          valid: true,
          pc: e2.pc,
          text: e2.label,
          shortText: e2.shortLabel,
          sourceLine: e2.intOp === INT_HW ? null : (addrToLine[e2.pc] ?? null),
          status: flushE2 ? 'flush' : e2.isHlt ? 'halt' : 'active',
          rdst: e2.rdst,
          predTaken: e2.predTaken === 1,
          isLoad: e2.memToReg === 1,
          isStore: e2.memWrite === 1,
          isBranch: e2.brC === 1,
        }
      : { valid: false, pc: e2.pc, text: '—', shortText: 'BUBBLE', sourceLine: null, status: 'empty' };

    const memSlot: StageSlot = mem.v
      ? {
          valid: true,
          pc: mem.pc,
          text: mem.label,
          shortText: mem.shortLabel,
          sourceLine: addrToLine[mem.pc] ?? null,
          status: mem.isHlt ? 'halt' : 'active',
          rdst: mem.rdst,
          isLoad: mem.memToReg === 1,
        }
      : { valid: false, pc: mem.pc, text: '—', shortText: 'BUBBLE', sourceLine: null, status: 'empty' };

    const wbSlot: StageSlot = wb.v
      ? {
          valid: true,
          pc: wb.pc,
          text: wb.label,
          shortText: wb.shortLabel,
          sourceLine: addrToLine[wb.pc] ?? null,
          status: wb.isHlt ? 'halt' : 'active',
          rdst: wb.rdst,
        }
      : { valid: false, pc: wb.pc, text: '—', shortText: 'BUBBLE', sourceLine: null, status: 'empty' };

    const ramQToIfId = Boolean(!halted && bootSt === BOOT_RUN && fetchGranted && !hwDraining && !(ifId.v && h.w2word) && ifIdEn && !flushId);
    const ramQToImm = Boolean(!halted && bootSt === BOOT_RUN && fetchGranted && ifId.v && h.w2word && ifIdEn && !flushE1 && !bubbleE1);
    const ramQToMemWb = Boolean(!halted && mem.v && mem.memRead && mem.regWrite && !mem.loadPcMem);
    const ramQToPc = Boolean(!halted && (bootSt === BOOT_WAIT_Q || loadPcValid || (dynamicPredict && dynIdRedirect)));

    const snapshot: CycleSnapshot = {
      cycle,
      pc,
      nextPc,
      pcSel: PCSEL_NAMES[pcSel],
      sp,
      ccr: { z: ccrZ, n: ccrN, c: ccrC },
      ccrSource,
      rf: rf.slice(),
      rfChanged: prevRfChanged,
      outPort,
      outChanged: prevOutChanged,
      inPort,
      halted,
      globalEn,
      bootSt,
      bootLabel: BOOT_LABELS[bootSt],
      predCounter,
      predTakenId: predTakenId === 1,
      dynIdRedirect: dynIdRedirect === 1,
      ramQ,
      ramAddr,
      ramWren: ramWren === 1,
      ramWriteValue: ex2MData,
      dataReq: dataReq === 1,
      fetchGranted: fetchGranted === 1,
      hwintIn: hwintIn === 1,
      hwState: HW_STATE_NAMES[hwStateQ],
      memWrite: memWriteEv,
      stages: {
        if: ifSlot,
        id: idSlot,
        ex1: ex1Slot,
        ex2: ex2Slot,
        mem: memSlot,
        wb: wbSlot,
      },
      signals: {
        'boot_st': BOOT_LABELS[bootSt],
        'global_en': globalEn,
        'pc_curr': `0x${hex(pc, 3)}`,
        'next_pc': `0x${hex(nextPc, 3)}`,
        'pc_en': pcEn,
        'pc_sel': PCSEL_NAMES[pcSel],
        'fetch_granted': fetchGranted,
        'if_take_valid': ifTakeValid,
        'if_id_en': ifIdEn,
        'flush_id': flushId,
        'flush_e1': flushE1,
        'flush_e2': flushE2,
        'bubble_e1': bubbleE1,
        'load_use_stall': loadUseStall,
        'word2_wait_stall': word2WaitStall,
        'swap_phase': swapPhaseQ,
        'swap_hold': swapHold,
        'swap_fwd_inhibit': swapFwdInhibit,
        'hw_state': HW_STATE_NAMES[hwStateQ],
        'hw_draining': hwDraining,
        'intr_pending': intrPendingQ,
        'hwint_in': hwintIn,
        'sw_int_step': swIntStepQ,
        'int_override': INT_OP_NAMES[intOpOverride],
        'fwd_a': FWD_NAMES[fwdA],
        'fwd_b': FWD_NAMES[fwdB],
        'alu_op': ALU_OP_NAMES[e1.aluOp] ?? hex(e1.aluOp, 1),
        'alu_src_b': e1.aluSrcB,
        'ccr_en': e1.ccrEn.toString(2).padStart(2, '0'),
        'in_en': e1.inEn,
        'e2_branch_taken': branchTaken,
        'e2_mispredict': mispredict,
        'e2_target': `0x${hex(ex2Target, 3)}`,
        'e2_m_address': `0x${hex(ex2MAddress, 3)}`,
        'e2_m_data': `0x${hex(ex2MData, 8)}`,
        'data_req': dataReq,
        'ram_addr': `0x${hex(ramAddr, 3)}`,
        'ram_wren': ramWren,
        'ram_q': `0x${hex(ramQ, 8)}`,
        'load_pc_valid': loadPcValid,
        'rti_valid': rtiValid,
        'mem_out_en': mem.outEn,
        'wb_we': wbWe,
        'wb_data': `0x${hex(wbData, 8)}`,
        'pred_counter': predCounter.toString(2).padStart(2, '0'),
        'dyn_id_redirect': dynIdRedirect,
      },
      wires: {
        fetchActive: !halted && !dataReq,
        ramQToIfId,
        ramQToImm,
        ramQToMemWb,
        ramQToPc,
        ex2ToRam: !halted && dataReq === 1,
        ex2Redirect: !halted && mispredict === 1,
        dynRedirect: !halted && dynIdRedirect === 1,
        fwdA: e1.v ? fwdA : FWD_RF,
        fwdB: e1.v && !e1.aluSrcB ? fwdB : FWD_RF,
        swapFwdInhibit: !halted && swapFwdInhibit === 1,
        wbToRf: !halted && wbWe === 1,
        stallIfId: !halted && ifIdEn === 0,
        flushId: !halted && flushId === 1,
        flushE1: !halted && flushE1 === 1,
        flushE2: !halted && flushE2 === 1,
        bubbleE1: !halted && bubbleE1 === 1,
        outWrite: !halted && mem.v === 1 && mem.outEn === 1,
        rtiRestore: !halted && rtiValid === 1,
        ccrWrite: !halted && ex1Valid === 1 && e1.ccrEn !== 0,
        ccrClear: !halted && (clrZ === 1 || clrN === 1 || clrC === 1),
        aluActive: !halted && e1.v === 1,
        spUpdate: !halted && e2.v === 1 && e2.stOp === 1,
        inMuxActive: !halted && e1.v === 1 && e1.inEn === 1,
      },
      events,
      alu: {
        op: ALU_OP_NAMES[e1.aluOp] ?? 'NOP',
        a: r1Fwd,
        b: aluB,
        result: e1Result,
        z: aluOutObj.z,
        n: aluOutObj.n,
        c: aluOutObj.c,
        shamt: e1.imm & 0x1f,
      },
      ex2: {
        addr: e2Addr,
        mAddress: ex2MAddress,
        mData: ex2MData,
        branchTaken: branchTaken === 1,
        mispredict: mispredict === 1,
        target: ex2Target,
        spNext,
        spMemAddr,
      },
      wb: {
        we: wbWe === 1,
        rdst: wb.rdst,
        data: wbData,
      },
    };

    snapshots.push(snapshot);

    if (halted) {
      break;
    }

    // Rising edge E
    const nextHalted: boolean = wb.v && wb.isHlt ? true : halted;
    prevRfChanged = [];
    prevOutChanged = false;

    if (globalEn) {
      // M10K synchronous RAM
      if (ramWren) {
        ram[ramAddr] = ex2MData;
      }
      const nextRamQ = ram[ramAddr];

      // PC reg
      const nextFetchGranted: 0 | 1 = bootSt !== BOOT_ADDR && !dataReq ? 1 : 0;
      const nextBootSt: BootState =
        bootSt === BOOT_ADDR ? BOOT_WAIT_Q :
        bootSt === BOOT_WAIT_Q ? BOOT_RUN : BOOT_RUN;

      // IF/ID
      let nextIfId: IfIdReg = { ...ifId };
      if (flushId) {
        nextIfId = { instr: 0, pc: ifId.pc, v: 0 };
      } else if (ifIdEn) {
        if (ifTakeValid) {
          nextIfId = { instr: ramQ, pc, v: 1 };
        } else {
          nextIfId = { instr: 0, pc: ifId.pc, v: 0 };
        }
      }

      // ID/EX1
      const nextIdLabel = injectUop1
        ? (hwUop1 ? 'HW µ1: PUSH' : `INT ${dec.intIdx} µ1: PUSH`)
        : injectUop2
        ? (hwStateQ === HW_LOAD ? 'HW µ2: M[1]' : `INT ${dec.intIdx} µ2: M[${2 + dec.intIdx}]`)
        : idText;
      const nextIdShort = injectUop1
        ? (hwUop1 ? 'HW µ1' : `SW${dec.intIdx} µ1`)
        : injectUop2
        ? (hwStateQ === HW_LOAD ? 'HW µ2' : `SW${dec.intIdx} µ2`)
        : idShort;

      const nextE1: IdEx1Reg = {
        ...e1,
        pc: idPc,
        r1: rf[dec.ra],
        r2: rf[dec.rb],
        imm: ramQ,
        rsrc1: dec.ra,
        rsrc2: dec.rb,
        rdst: dec.rdst,
      };
      if (flushE1 || bubbleE1) {
        nextE1.regWrite = 0; nextE1.memToReg = 0;
        nextE1.memRead = 0; nextE1.memWrite = 0; nextE1.outEn = 0; nextE1.loadPcMem = 0; nextE1.isRti = 0;
        nextE1.jumpSel = 0; nextE1.brC = 0; nextE1.memAddrSel = 0; nextE1.memDataSel = 0; nextE1.stOp = 0; nextE1.pushCallInt = 0;
        nextE1.aluOp = 0; nextE1.ccrEn = 0; nextE1.inEn = 0; nextE1.aluSrcB = 0; nextE1.swapPhase = 0; nextE1.isSwap = 0;
        nextE1.isHlt = 0; nextE1.intOp = 0; nextE1.v = 0; nextE1.predTaken = 0;
        nextE1.label = ''; nextE1.shortLabel = ''; nextE1.word1 = 0;
      } else {
        nextE1.regWrite = ctrl.regWrite; nextE1.memToReg = ctrl.memToReg;
        nextE1.memRead = ctrl.memRead; nextE1.memWrite = ctrl.memWrite; nextE1.outEn = ctrl.outEn; nextE1.loadPcMem = ctrl.loadPcMem; nextE1.isRti = ctrl.isRti;
        nextE1.jumpSel = ctrl.jumpSel; nextE1.brC = ctrl.brC; nextE1.memAddrSel = ctrl.memAddrSel; nextE1.memDataSel = ctrl.memDataSel; nextE1.stOp = ctrl.stOp; nextE1.pushCallInt = ctrl.pushCallInt;
        nextE1.aluOp = ctrl.aluOp; nextE1.ccrEn = ctrl.ccrEn; nextE1.inEn = ctrl.inEn; nextE1.aluSrcB = ctrl.aluSrcB; nextE1.swapPhase = swapPhaseQ; nextE1.isSwap = ctrl.isSwap;
        nextE1.isHlt = ctrl.isHlt; nextE1.intOp = ctrl.intOpOut; nextE1.v = idIssueV; nextE1.predTaken = predTakenId;
        nextE1.label = nextIdLabel; nextE1.shortLabel = nextIdShort; nextE1.word1 = ifId.instr;
      }

      // EX1/EX2
      const nextE2: Ex1Ex2Reg = {
        ...e2,
        pc: e1.pc,
        r1Fwd,
        r2Fwd,
        aluOut: e1Result,
        intOp: e1.intOp,
        rdst: e1RdstEff,
      };
      if (flushE2) {
        nextE2.regWrite = 0; nextE2.memToReg = 0;
        nextE2.memRead = 0; nextE2.memWrite = 0; nextE2.outEn = 0; nextE2.loadPcMem = 0; nextE2.isRti = 0;
        nextE2.jumpSel = 0; nextE2.brC = 0; nextE2.memAddrSel = 0; nextE2.memDataSel = 0; nextE2.stOp = 0; nextE2.pushCallInt = 0;
        nextE2.isHlt = 0; nextE2.v = 0; nextE2.predTaken = 0;
        nextE2.label = ''; nextE2.shortLabel = ''; nextE2.word1 = 0;
      } else {
        nextE2.regWrite = e1.regWrite; nextE2.memToReg = e1.memToReg;
        nextE2.memRead = e1.memRead; nextE2.memWrite = e1.memWrite; nextE2.outEn = e1.outEn; nextE2.loadPcMem = e1.loadPcMem; nextE2.isRti = e1.isRti;
        nextE2.jumpSel = e1.jumpSel; nextE2.brC = e1.brC; nextE2.memAddrSel = e1.memAddrSel; nextE2.memDataSel = e1.memDataSel; nextE2.stOp = e1.stOp; nextE2.pushCallInt = e1.pushCallInt;
        nextE2.isHlt = e1.isHlt; nextE2.v = e1.v; nextE2.predTaken = e1.predTaken;
        nextE2.label = e1.label; nextE2.shortLabel = e1.shortLabel; nextE2.word1 = e1.word1;
      }

      // EX2/MEM
      const nextMem: Ex2MemReg = {
        regWrite: e2.regWrite,
        memToReg: e2.memToReg,
        memRead: e2.memRead,
        outEn: e2.outEn,
        loadPcMem: e2.loadPcMem,
        isRti: e2.isRti,
        isHlt: e2.isHlt,
        aluOut: e2.aluOut,
        rdst: e2.rdst,
        v: e2.v,
        pc: e2.pc,
        label: e2.label,
        shortLabel: e2.shortLabel,
      };

      // MEM/WB
      const nextWb: MemWbReg = {
        regWrite: mem.regWrite,
        memToReg: mem.memToReg,
        isHlt: mem.isHlt,
        readData: ramQ,
        aluOut: mem.aluOut,
        rdst: mem.rdst,
        v: mem.v,
        pc: mem.pc,
        label: mem.label,
        shortLabel: mem.shortLabel,
      };

      // CCR update (priority: RTI > EX1 ALU > EX2 clear)
      let nextZ: 0 | 1 = ccrZ;
      let nextN: 0 | 1 = ccrN;
      let nextC: 0 | 1 = ccrC;
      let nextCcrSrc = ccrSource;
      if (rtiValid) {
        nextZ = ((ramQ >>> 31) & 1) as 0 | 1;
        nextN = ((ramQ >>> 30) & 1) as 0 | 1;
        nextC = ((ramQ >>> 29) & 1) as 0 | 1;
        nextCcrSrc = 'RTI';
      } else {
        let touched = false;
        if (ex1Valid && (e1.ccrEn & 2)) {
          nextZ = aluOutObj.z;
          nextN = aluOutObj.n;
          touched = true;
        } else {
          if (clrZ) { nextZ = 0; nextCcrSrc = 'JZ clr'; }
          if (clrN) { nextN = 0; nextCcrSrc = 'JN clr'; }
        }
        if (ex1Valid && (e1.ccrEn & 1)) {
          nextC = aluOutObj.c;
          touched = true;
        } else if (clrC) {
          nextC = 0;
          nextCcrSrc = 'JC clr';
        }
        if (touched) {
          nextCcrSrc = e1.shortLabel || 'EX1';
        }
      }

      // SP update
      const nextSp = e2.v && e2.stOp ? spNext : sp;

      // OUT_Reg update
      let nextOutPort = outPort;
      if (mem.v && mem.outEn) {
        nextOutPort = mem.aluOut >>> 0;
        prevOutChanged = true;
      }

      // Predictor update
      let nextPredCounter = predCounter;
      if (dynamicPredict && updateEn) {
        if (branchTaken && predCounter < 3) nextPredCounter++;
        else if (!branchTaken && predCounter > 0) nextPredCounter--;
      }

      // HDU FSM state update (exact mirror of hazard_detection_unit.vhd)
      const nextHwintPrev: 0 | 1 = hwintIn;
      let nextIntrPending: 0 | 1 = intrPendingQ;
      if (hwStateQ === HW_WAIT_MEM && loadPcValid) {
        nextIntrPending = 0;
      } else if (hwintIn && !hwintPrevQ && hwStateQ === HW_IDLE) {
        nextIntrPending = 1;
      }

      let nextSwapPhase: 0 | 1 = swapPhaseQ;
      let nextSwIntStep: 0 | 1 = swIntStepQ;
      if (mispredict) {
        nextSwapPhase = 0;
        nextSwIntStep = 0;
      } else if (flushId) {
        nextSwapPhase = 0;
        if (swIntActive && !idStall) {
          nextSwIntStep = swIntStepQ ? 0 : 1;
        }
      } else if (ifId.v && idIsSwap && !idStall && !hwActive && !loadPcInPipe && !hltInPipe) {
        nextSwapPhase = swapPhaseQ ? 0 : 1;
      } else if (swIntActive && !idStall) {
        nextSwIntStep = swIntStepQ ? 0 : 1;
      }

      let nextHwState = hwStateQ;
      switch (hwStateQ) {
        case HW_IDLE:
          if (intrPendingQ && bootSt === BOOT_RUN && !hltInPipe) {
            nextHwState = HW_DRAIN;
          }
          break;
        case HW_DRAIN:
          if (allPipeEmpty) {
            nextHwState = HW_PUSH;
          }
          break;
        case HW_PUSH:
          nextHwState = HW_LOAD;
          break;
        case HW_LOAD:
          nextHwState = HW_WAIT_MEM;
          break;
        case HW_WAIT_MEM:
          if (loadPcValid) {
            nextHwState = HW_IDLE;
          }
          break;
        default:
          nextHwState = HW_IDLE;
          break;
      }

      // Commit rising edge
      ramQ = nextRamQ;
      pc = nextPc;
      fetchGranted = nextFetchGranted;
      bootSt = nextBootSt;
      ifId = nextIfId;
      e1 = nextE1;
      e2 = nextE2;
      mem = nextMem;
      wb = nextWb;
      ccrZ = nextZ;
      ccrN = nextN;
      ccrC = nextC;
      ccrSource = nextCcrSrc;
      sp = nextSp;
      outPort = nextOutPort;
      predCounter = nextPredCounter;
      hwintPrevQ = nextHwintPrev;
      intrPendingQ = nextIntrPending;
      swapPhaseQ = nextSwapPhase;
      swIntStepQ = nextSwIntStep;
      hwStateQ = nextHwState;

      // Falling edge E+0.5: Register File writes from newly latched MEM/WB
      if (wb.v && wb.regWrite) {
        const val = (wb.memToReg ? wb.readData : wb.aluOut) >>> 0;
        rf[wb.rdst] = val;
        prevRfChanged = [wb.rdst];
      }
    }

    halted = nextHalted;
  }

  return {
    initialMemory,
    snapshots,
    stats: {
      totalCycles: snapshots.length,
      halted,
      stallCycles,
      flushCycles,
      memCollisions,
      forwardingEvents,
      branchMispredicts,
      branchHits,
    },
    dynamicPredict,
  };
}
