export const DATA_W = 32;
export const ADDR_W = 12;
export const RAM_DEPTH = 4096;
export const MAX_ADDR = RAM_DEPTH - 1;
export const SP_INIT = 0xfff;
export const VEC_RESET = 0x000;
export const VEC_HW_INT = 0x001;
export const VEC_SW_INT0 = 0x002;
export const VEC_SW_INT1 = 0x003;

export const BOOT_RUN = 0;
export const BOOT_ADDR = 1;
export const BOOT_WAIT_Q = 2;
export type BootState = typeof BOOT_RUN | typeof BOOT_ADDR | typeof BOOT_WAIT_Q;

export const BOOT_LABELS: Record<BootState, string> = {
  [BOOT_RUN]: 'BOOT_RUN',
  [BOOT_ADDR]: 'BOOT_ADDR',
  [BOOT_WAIT_Q]: 'BOOT_WAIT_Q',
};

export const OP_NOP = 0b000000;
export const OP_SETC = 0b001000;
export const OP_HLT = 0b001001;
export const OP_SWAP = 0b001010;
export const OP_LDD = 0b010001;
export const OP_IN = 0b010010;
export const OP_POP = 0b010101;
export const OP_STD = 0b011001;
export const OP_OUT = 0b011010;
export const OP_PUSH = 0b011101;
export const OP_JZ = 0b100000;
export const OP_JN = 0b100001;
export const OP_JC = 0b100010;
export const OP_JMP = 0b100011;
export const OP_CALL = 0b100111;
export const OP_RET = 0b101000;
export const OP_RTI = 0b101001;
export const OP_INT = 0b101010;
export const OP_ALU_R = 0b110000;
export const OP_ALU_I = 0b111000;

export const FN_ADD = 0b111000;
export const FN_SUB = 0b111001;
export const FN_CMP = 0b110001;
export const FN_AND = 0b101010;
export const FN_NOT = 0b101011;
export const FN_INC = 0b111100;
export const FN_MOV_LDM = 0b001101;
export const FN_SHL = 0b111110;
export const FN_SHR = 0b101111;

export const ALU_ADD = 0b0000;
export const ALU_SUB = 0b0001;
export const ALU_AND = 0b0010;
export const ALU_NOT = 0b0011;
export const ALU_INC = 0b0100;
export const ALU_PASS_B = 0b0101;
export const ALU_SHL = 0b0110;
export const ALU_SHR = 0b0111;
export const ALU_SETC = 0b1001;
export const ALU_PASS_A = 0b1101;

export const ALU_OP_NAMES: Record<number, string> = {
  [ALU_ADD]: 'ADD',
  [ALU_SUB]: 'SUB',
  [ALU_AND]: 'AND',
  [ALU_NOT]: 'NOT',
  [ALU_INC]: 'INC',
  [ALU_PASS_B]: 'PASS_B',
  [ALU_SHL]: 'SHL',
  [ALU_SHR]: 'SHR',
  [ALU_SETC]: 'SETC',
  [ALU_PASS_A]: 'PASS_A',
};

export const CCR_NONE = 0b00;
export const CCR_C_ONLY = 0b01;
export const CCR_ZN = 0b10;
export const CCR_ZNC = 0b11;

export const JMP_Z = 0b00;
export const JMP_N = 0b01;
export const JMP_C = 0b10;
export const JMP_UNCOND = 0b11;

export const MADDR_ALU = 0b00;
export const MADDR_SP = 0b01;
export const MADDR_INT = 0b10;

export const MDATA_R2 = 0b00;
export const MDATA_PC2 = 0b01;
export const MDATA_INT = 0b10;

export const INT_NONE = 0b00;
export const INT_HW = 0b01;
export const INT_SW0 = 0b10;
export const INT_SW1 = 0b11;

export const INT_OP_NAMES: Record<number, string> = {
  [INT_NONE]: 'NONE',
  [INT_HW]: 'HW',
  [INT_SW0]: 'SW0',
  [INT_SW1]: 'SW1',
};

export const FWD_RF = 0;
export const FWD_EX1_EX2 = 1;
export const FWD_EX2_MEM = 2;
export const FWD_MEM_WB = 3;

export const FWD_NAMES: Record<number, string> = {
  [FWD_RF]: 'RF',
  [FWD_EX1_EX2]: 'EX1/EX2',
  [FWD_EX2_MEM]: 'EX2/MEM',
  [FWD_MEM_WB]: 'MEM/WB',
};

export const HW_IDLE = 0;
export const HW_DRAIN = 1;
export const HW_PUSH = 2;
export const HW_LOAD = 3;
export const HW_WAIT_MEM = 4;

export const HW_STATE_NAMES: Record<number, string> = {
  [HW_IDLE]: 'IDLE',
  [HW_DRAIN]: 'DRAIN',
  [HW_PUSH]: 'PUSH',
  [HW_LOAD]: 'LOAD',
  [HW_WAIT_MEM]: 'WAIT_MEM',
};

export const PCSEL_ZERO = 0;
export const PCSEL_Q = 1;
export const PCSEL_EX2 = 2;
export const PCSEL_SEQ = 3;

export const PCSEL_NAMES: Record<number, string> = {
  [PCSEL_ZERO]: 'ZERO',
  [PCSEL_Q]: 'RAM_Q',
  [PCSEL_EX2]: 'EX2_TGT',
  [PCSEL_SEQ]: 'PC_SEQ',
};

export type InstructionCategory = 'control' | 'alu' | 'memory' | 'stack' | 'branch' | 'io';

export interface IsaSpec {
  mnemonic: string;
  opcode: number;
  funct: number;
  wordCount: 1 | 2;
  syntax: string;
  snippet: string;
  summary: string;
  flags: string;
  category: InstructionCategory;
}

export const ISA_SPECS: IsaSpec[] = [
  { mnemonic: 'NOP', opcode: OP_NOP, funct: 0, wordCount: 1, syntax: 'NOP', snippet: 'NOP', summary: 'No operation', flags: '—', category: 'control' },
  { mnemonic: 'SETC', opcode: OP_SETC, funct: 0, wordCount: 1, syntax: 'SETC', snippet: 'SETC', summary: 'C ← 1', flags: 'C', category: 'control' },
  { mnemonic: 'HLT', opcode: OP_HLT, funct: 0, wordCount: 1, syntax: 'HLT', snippet: 'HLT', summary: 'Halt when committed in WB', flags: '—', category: 'control' },
  { mnemonic: 'SWAP', opcode: OP_SWAP, funct: 0, wordCount: 1, syntax: 'SWAP Ra, Rb', snippet: 'SWAP ${1:R1}, ${2:R2}', summary: 'Exchange Ra and Rb (2 phases: Ra←Rb, Rb←Ra)', flags: '—', category: 'alu' },
  { mnemonic: 'IN', opcode: OP_IN, funct: 0, wordCount: 1, syntax: 'IN Rd', snippet: 'IN ${1:R1}', summary: 'Rd ← IN_Port (muxed in EX1)', flags: '—', category: 'io' },
  { mnemonic: 'OUT', opcode: OP_OUT, funct: 0, wordCount: 1, syntax: 'OUT Rs', snippet: 'OUT ${1:R0}', summary: 'OUT_Reg ← Rs (latched in MEM)', flags: '—', category: 'io' },
  { mnemonic: 'PUSH', opcode: OP_PUSH, funct: 0, wordCount: 1, syntax: 'PUSH Rs', snippet: 'PUSH ${1:R1}', summary: 'M[SP] ← Rs; SP ← SP − 1', flags: '—', category: 'stack' },
  { mnemonic: 'POP', opcode: OP_POP, funct: 0, wordCount: 1, syntax: 'POP Rd', snippet: 'POP ${1:R1}', summary: 'SP ← SP + 1; Rd ← M[SP]', flags: '—', category: 'stack' },
  { mnemonic: 'LDD', opcode: OP_LDD, funct: 0, wordCount: 2, syntax: 'LDD Rd, offset(Ra)', snippet: 'LDD ${1:R1}, ${2:0}(${3:R2})', summary: 'Rd ← M[Ra + sign_ext(offset)]', flags: '—', category: 'memory' },
  { mnemonic: 'STD', opcode: OP_STD, funct: 0, wordCount: 2, syntax: 'STD Rs, offset(Ra)', snippet: 'STD ${1:R1}, ${2:0}(${3:R2})', summary: 'M[Ra + sign_ext(offset)] ← Rs', flags: '—', category: 'memory' },
  { mnemonic: 'JZ', opcode: OP_JZ, funct: 0, wordCount: 2, syntax: 'JZ target', snippet: 'JZ ${1:label}', summary: 'If Z=1: PC ← target; Z ← 0', flags: 'Z (clr if taken)', category: 'branch' },
  { mnemonic: 'JN', opcode: OP_JN, funct: 0, wordCount: 2, syntax: 'JN target', snippet: 'JN ${1:label}', summary: 'If N=1: PC ← target; N ← 0', flags: 'N (clr if taken)', category: 'branch' },
  { mnemonic: 'JC', opcode: OP_JC, funct: 0, wordCount: 2, syntax: 'JC target', snippet: 'JC ${1:label}', summary: 'If C=1: PC ← target; C ← 0', flags: 'C (clr if taken)', category: 'branch' },
  { mnemonic: 'JMP', opcode: OP_JMP, funct: 0, wordCount: 2, syntax: 'JMP target', snippet: 'JMP ${1:label}', summary: 'PC ← target', flags: '—', category: 'branch' },
  { mnemonic: 'CALL', opcode: OP_CALL, funct: 0, wordCount: 2, syntax: 'CALL target', snippet: 'CALL ${1:sub}', summary: 'M[SP] ← PC+2; SP ← SP−1; PC ← target', flags: '—', category: 'branch' },
  { mnemonic: 'RET', opcode: OP_RET, funct: 0, wordCount: 1, syntax: 'RET', snippet: 'RET', summary: 'SP ← SP+1; PC ← M[SP]', flags: '—', category: 'branch' },
  { mnemonic: 'RTI', opcode: OP_RTI, funct: 0, wordCount: 1, syntax: 'RTI', summary: 'Restore {Z,N,C} and PC from stack', snippet: 'RTI', flags: 'Z, N, C', category: 'branch' },
  { mnemonic: 'INT', opcode: OP_INT, funct: 0, wordCount: 1, syntax: 'INT 0|1', snippet: 'INT ${1|0,1|}', summary: 'Push {Z,N,C,PC+1}; PC ← M[2+idx]', flags: '—', category: 'branch' },
  { mnemonic: 'ADD', opcode: OP_ALU_R, funct: FN_ADD, wordCount: 1, syntax: 'ADD Rd, Ra, Rb', snippet: 'ADD ${1:R3}, ${2:R1}, ${3:R2}', summary: 'Rd ← Ra + Rb', flags: 'Z, N, C', category: 'alu' },
  { mnemonic: 'SUB', opcode: OP_ALU_R, funct: FN_SUB, wordCount: 1, syntax: 'SUB Rd, Ra, Rb', snippet: 'SUB ${1:R3}, ${2:R1}, ${3:R2}', summary: 'Rd ← Ra − Rb (C = unsigned borrow)', flags: 'Z, N, C', category: 'alu' },
  { mnemonic: 'CMP', opcode: OP_ALU_R, funct: FN_CMP, wordCount: 1, syntax: 'CMP Ra, Rb', snippet: 'CMP ${1:R1}, ${2:R2}', summary: 'Update flags from Ra − Rb (no writeback)', flags: 'Z, N, C', category: 'alu' },
  { mnemonic: 'AND', opcode: OP_ALU_R, funct: FN_AND, wordCount: 1, syntax: 'AND Rd, Ra, Rb', snippet: 'AND ${1:R3}, ${2:R1}, ${3:R2}', summary: 'Rd ← Ra & Rb', flags: 'Z, N', category: 'alu' },
  { mnemonic: 'NOT', opcode: OP_ALU_R, funct: FN_NOT, wordCount: 1, syntax: 'NOT Rd', snippet: 'NOT ${1:R1}', summary: 'Rd ← ~Rd', flags: 'Z, N', category: 'alu' },
  { mnemonic: 'INC', opcode: OP_ALU_R, funct: FN_INC, wordCount: 1, syntax: 'INC Rd', snippet: 'INC ${1:R1}', summary: 'Rd ← Rd + 1', flags: 'Z, N, C', category: 'alu' },
  { mnemonic: 'MOV', opcode: OP_ALU_R, funct: FN_MOV_LDM, wordCount: 1, syntax: 'MOV Rd, Rs', snippet: 'MOV ${1:R2}, ${2:R1}', summary: 'Rd ← Rs (PASS_A)', flags: '—', category: 'alu' },
  { mnemonic: 'IADD', opcode: OP_ALU_I, funct: FN_ADD, wordCount: 2, syntax: 'IADD Rd, Ra, imm', snippet: 'IADD ${1:R1}, ${2:R1}, ${3:1}', summary: 'Rd ← Ra + sign_ext(imm)', flags: 'Z, N, C', category: 'alu' },
  { mnemonic: 'LDM', opcode: OP_ALU_I, funct: FN_MOV_LDM, wordCount: 2, syntax: 'LDM Rd, imm', snippet: 'LDM ${1:R1}, ${2:10}', summary: 'Rd ← imm (PASS_B)', flags: '—', category: 'alu' },
  { mnemonic: 'SHL', opcode: OP_ALU_I, funct: FN_SHL, wordCount: 2, syntax: 'SHL Rd, shamt', snippet: 'SHL ${1:R1}, ${2:1}', summary: 'Rd ← Rd << imm[4:0]', flags: 'Z, N, C', category: 'alu' },
  { mnemonic: 'SHR', opcode: OP_ALU_I, funct: FN_SHR, wordCount: 2, syntax: 'SHR Rd, shamt', snippet: 'SHR ${1:R1}, ${2:1}', summary: 'Rd ← Rd >> imm[4:0] (logical)', flags: 'Z, N', category: 'alu' },
];

export const ISA_BY_MNEMONIC: Record<string, IsaSpec> = Object.fromEntries(
  ISA_SPECS.map((s) => [s.mnemonic, s])
);

export const ONE_WORD_MNEMONICS = new Set(
  ISA_SPECS.filter((s) => s.wordCount === 1).map((s) => s.mnemonic)
);

export const TWO_WORD_MNEMONICS = new Set(
  ISA_SPECS.filter((s) => s.wordCount === 2).map((s) => s.mnemonic)
);

export const ALL_MNEMONICS = new Set(ISA_SPECS.map((s) => s.mnemonic));

export interface DecodedWord1 {
  opcode: number;
  ra: number;
  rb: number;
  rdst: number;
  misc: number;
  intIdx: number;
  funct: number;
}

export function decodeWord1(word: number): DecodedWord1 {
  const u = word >>> 0;
  return {
    opcode: (u >>> 26) & 0x3f,
    ra: (u >>> 21) & 0x7,
    rb: (u >>> 16) & 0x7,
    rdst: (u >>> 11) & 0x7,
    misc: (u >>> 6) & 0x1f,
    intIdx: (u >>> 6) & 0x1,
    funct: u & 0x3f,
  };
}

export function hex(val: number, width = 8): string {
  return (val >>> 0).toString(16).toUpperCase().padStart(width, '0');
}

export function disassembleInstruction(word1: number, word2?: number): string {
  const d = decodeWord1(word1);
  const w2 = word2 !== undefined ? hex(word2, word2 > 0xfff ? 8 : 3) : '?';
  const w2Short = word2 !== undefined ? (word2 >>> 0).toString(16).toUpperCase() : '?';

  switch (d.opcode) {
    case OP_NOP:
      return 'NOP';
    case OP_SETC:
      return 'SETC';
    case OP_HLT:
      return 'HLT';
    case OP_SWAP:
      return `SWAP R${d.ra}, R${d.rb}`;
    case OP_IN:
      return `IN R${d.rdst}`;
    case OP_OUT:
      return `OUT R${d.rb}`;
    case OP_PUSH:
      return `PUSH R${d.rb}`;
    case OP_POP:
      return `POP R${d.rdst}`;
    case OP_LDD:
      return `LDD R${d.rdst}, ${w2Short}(R${d.ra})`;
    case OP_STD:
      return `STD R${d.rb}, ${w2Short}(R${d.ra})`;
    case OP_JZ:
      return `JZ 0x${w2}`;
    case OP_JN:
      return `JN 0x${w2}`;
    case OP_JC:
      return `JC 0x${w2}`;
    case OP_JMP:
      return `JMP 0x${w2}`;
    case OP_CALL:
      return `CALL 0x${w2}`;
    case OP_RET:
      return 'RET';
    case OP_RTI:
      return 'RTI';
    case OP_INT:
      return `INT ${d.intIdx}`;
    case OP_ALU_R:
      switch (d.funct) {
        case FN_ADD:
          return `ADD R${d.rdst}, R${d.ra}, R${d.rb}`;
        case FN_SUB:
          return `SUB R${d.rdst}, R${d.ra}, R${d.rb}`;
        case FN_CMP:
          return `CMP R${d.ra}, R${d.rb}`;
        case FN_AND:
          return `AND R${d.rdst}, R${d.ra}, R${d.rb}`;
        case FN_NOT:
          return `NOT R${d.rdst}`;
        case FN_INC:
          return `INC R${d.rdst}`;
        case FN_MOV_LDM:
          return `MOV R${d.rdst}, R${d.ra}`;
        default:
          return `ALU_R(${d.funct.toString(16)})`;
      }
    case OP_ALU_I:
      switch (d.funct) {
        case FN_ADD:
          return `IADD R${d.rdst}, R${d.ra}, ${w2Short}`;
        case FN_MOV_LDM:
          return `LDM R${d.rdst}, ${w2Short}`;
        case FN_SHL:
          return `SHL R${d.rdst}, ${w2Short}`;
        case FN_SHR:
          return `SHR R${d.rdst}, ${w2Short}`;
        default:
          return `ALU_I(${d.funct.toString(16)})`;
      }
    default:
      return `WORD 0x${hex(word1, 8)}`;
  }
}

export function disassembleShort(word1: number): string {
  const d = decodeWord1(word1);
  switch (d.opcode) {
    case OP_NOP: return 'NOP';
    case OP_SETC: return 'SETC';
    case OP_HLT: return 'HLT';
    case OP_SWAP: return `SWAP R${d.ra},R${d.rb}`;
    case OP_IN: return `IN R${d.rdst}`;
    case OP_OUT: return `OUT R${d.rb}`;
    case OP_PUSH: return `PUSH R${d.rb}`;
    case OP_POP: return `POP R${d.rdst}`;
    case OP_LDD: return `LDD R${d.rdst},(R${d.ra})`;
    case OP_STD: return `STD R${d.rb},(R${d.ra})`;
    case OP_JZ: return 'JZ';
    case OP_JN: return 'JN';
    case OP_JC: return 'JC';
    case OP_JMP: return 'JMP';
    case OP_CALL: return 'CALL';
    case OP_RET: return 'RET';
    case OP_RTI: return 'RTI';
    case OP_INT: return `INT ${d.intIdx}`;
    case OP_ALU_R:
      switch (d.funct) {
        case FN_ADD: return `ADD R${d.rdst},R${d.ra},R${d.rb}`;
        case FN_SUB: return `SUB R${d.rdst},R${d.ra},R${d.rb}`;
        case FN_CMP: return `CMP R${d.ra},R${d.rb}`;
        case FN_AND: return `AND R${d.rdst},R${d.ra},R${d.rb}`;
        case FN_NOT: return `NOT R${d.rdst}`;
        case FN_INC: return `INC R${d.rdst}`;
        case FN_MOV_LDM: return `MOV R${d.rdst},R${d.ra}`;
        default: return 'ALU_R';
      }
    case OP_ALU_I:
      switch (d.funct) {
        case FN_ADD: return `IADD R${d.rdst},R${d.ra}`;
        case FN_MOV_LDM: return `LDM R${d.rdst}`;
        case FN_SHL: return `SHL R${d.rdst}`;
        case FN_SHR: return `SHR R${d.rdst}`;
        default: return 'ALU_I';
      }
    default:
      return `0x${hex(word1, 8)}`;
  }
}
