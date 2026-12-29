import {
  ALL_MNEMONICS,
  FN_ADD,
  FN_AND,
  FN_CMP,
  FN_INC,
  FN_MOV_LDM,
  FN_NOT,
  FN_SHL,
  FN_SHR,
  FN_SUB,
  MAX_ADDR,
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
  RAM_DEPTH,
  TWO_WORD_MNEMONICS,
  hex,
} from './isa';

export interface AssemblerDiagnostic {
  line: number;
  startColumn: number;
  endColumn: number;
  message: string;
  severity: 'error' | 'warning';
}

export interface ListingEntry {
  addr: number;
  word: number;
  sourceLine: number;
  desc: string;
  isPayload: boolean;
}

export interface AssembleResult {
  ok: boolean;
  memory: Uint32Array;
  listing: ListingEntry[];
  labels: Record<string, number>;
  addrToLine: Record<number, number>;
  lineToAddr: Record<number, number>;
  diagnostics: AssemblerDiagnostic[];
}

class AssemblerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AssemblerError';
  }
}

const REG_RE = /^[Rr]([0-7])$/;
const MEM_OP_RE = /^(.+?)\(\s*([Rr][0-7])\s*\)$/;
const LABEL_DEF_RE = /^([A-Za-z_][A-Za-z0-9_]*)\s*:(.*)$/;
const HEX_LITERAL_RE = /^[+-]?(?:0[xX])?[0-9A-Fa-f]+$/;

function stripComment(line: string): string {
  let cut = line.length;
  for (const marker of ['#', ';', '//']) {
    const idx = line.indexOf(marker);
    if (idx !== -1 && idx < cut) {
      cut = idx;
    }
  }
  return line.slice(0, cut).trim();
}

function encodeWord1(
  opcode: number,
  ra = 0,
  rb = 0,
  rdst = 0,
  misc = 0,
  funct = 0
): number {
  return (
    (((opcode & 0x3f) << 26) |
      ((ra & 0x1f) << 21) |
      ((rb & 0x1f) << 16) |
      ((rdst & 0x1f) << 11) |
      ((misc & 0x1f) << 6) |
      (funct & 0x3f)) >>>
    0
  );
}

function parseReg(token: string, lineNo: number): number {
  const m = REG_RE.exec(token.trim());
  if (!m) {
    throw new AssemblerError(`Line ${lineNo}: Invalid register '${token}' (expected R0..R7)`);
  }
  return Number(m[1]);
}

function parseHexBigInt(token: string, lineNo: number): { value: bigint; digits: number; neg: boolean } {
  const s = token.trim();
  if (!HEX_LITERAL_RE.test(s)) {
    throw new AssemblerError(`Line ${lineNo}: Invalid hexadecimal literal '${token}'`);
  }
  const neg = s.startsWith('-');
  let body = s[0] === '+' || s[0] === '-' ? s.slice(1) : s;
  if (body.toLowerCase().startsWith('0x')) {
    body = body.slice(2);
  }
  let value = BigInt('0x' + body);
  if (neg) {
    value = -value;
  }
  return { value, digits: body.length, neg };
}

function parseSignedImm32(token: string, lineNo: number): number {
  const { value, digits, neg } = parseHexBigInt(token, lineNo);
  if (neg) {
    if (value < -(1n << 31n)) {
      throw new AssemblerError(`Line ${lineNo}: Signed immediate '${token}' out of 32-bit range`);
    }
    return Number(value & 0xffffffffn) >>> 0;
  }
  if (value > 0xffffffffn) {
    throw new AssemblerError(`Line ${lineNo}: Immediate '${token}' exceeds 32 bits`);
  }
  // 16-bit hex constant (<= 4 hex digits) with bit 15 set sign-extends to 32 bits.
  if (digits <= 4 && (value & 0x8000n) !== 0n) {
    return Number((value | 0xffff0000n) & 0xffffffffn) >>> 0;
  }
  return Number(value & 0xffffffffn) >>> 0;
}

function parseUnsignedImm32(token: string, lineNo: number): number {
  const { value, neg } = parseHexBigInt(token, lineNo);
  if (neg || value < 0n || value > 0xffffffffn) {
    throw new AssemblerError(`Line ${lineNo}: Unsigned immediate '${token}' must be in 0..FFFFFFFF`);
  }
  return Number(value & 0xffffffffn) >>> 0;
}

function parseAddr12(token: string, labels: Record<string, number>, lineNo: number, context: string): number {
  const key = token.trim().toUpperCase();
  let addr: number;
  if (Object.prototype.hasOwnProperty.call(labels, key)) {
    addr = labels[key];
  } else {
    const { value, neg } = parseHexBigInt(token, lineNo);
    if (neg) {
      throw new AssemblerError(`Line ${lineNo}: Negative ${context} '${token}' is illegal`);
    }
    if (value > BigInt(MAX_ADDR)) {
      throw new AssemblerError(
        `Line ${lineNo}: ${context} 0x${value.toString(16).toUpperCase()} exceeds legal range 0..${MAX_ADDR} (0xFFF)`
      );
    }
    addr = Number(value);
  }
  if (addr < 0 || addr > MAX_ADDR) {
    throw new AssemblerError(
      `Line ${lineNo}: ${context} 0x${addr.toString(16).toUpperCase()} (${addr}) exceeds legal range 0..${MAX_ADDR} (0xFFF)`
    );
  }
  return addr;
}

function parseRawWord(token: string, labels: Record<string, number>, addr: number, lineNo: number): number {
  if (addr <= 3) {
    return parseAddr12(token, labels, lineNo, `vector M[${addr}] target`);
  }
  const key = token.trim().toUpperCase();
  if (Object.prototype.hasOwnProperty.call(labels, key)) {
    return labels[key] >>> 0;
  }
  const { value, neg } = parseHexBigInt(token, lineNo);
  if (neg) {
    if (value < -(1n << 31n)) {
      throw new AssemblerError(`Line ${lineNo}: Raw word '${token}' out of 32-bit signed range`);
    }
    return Number(value & 0xffffffffn) >>> 0;
  }
  if (value > 0xffffffffn) {
    throw new AssemblerError(`Line ${lineNo}: Raw word '${token}' exceeds 32 bits`);
  }
  return Number(value & 0xffffffffn) >>> 0;
}

function splitOperands(operandStr: string, lineNo: number): string[] {
  const trimmed = operandStr.trim();
  if (!trimmed) return [];
  const operands = trimmed.split(',').map((t) => t.trim());
  if (operands.includes('')) {
    throw new AssemblerError(`Line ${lineNo}: Empty operand between or beside commas`);
  }
  return operands;
}

function expectOpCount(ops: string[], expected: number, mnemonic: string, lineNo: number): void {
  if (ops.length !== expected) {
    throw new AssemblerError(
      `Line ${lineNo}: '${mnemonic}' expects ${expected} operand(s), got ${ops.length}`
    );
  }
}

function parseMemOperand(token: string, lineNo: number): { offsetWord: number; rBase: number } {
  const m = MEM_OP_RE.exec(token.trim());
  if (!m) {
    throw new AssemblerError(`Line ${lineNo}: Expected 'offset(Rbase)' operand, got '${token}'`);
  }
  return {
    offsetWord: parseSignedImm32(m[1], lineNo),
    rBase: parseReg(m[2], lineNo),
  };
}

function assembleInstruction(
  mnemonic: string,
  operandStr: string,
  labels: Record<string, number>,
  lineNo: number
): number[] {
  const mn = mnemonic.toUpperCase();
  const ops = splitOperands(operandStr, lineNo);

  switch (mn) {
    case 'NOP':
      expectOpCount(ops, 0, mn, lineNo);
      return [encodeWord1(OP_NOP)];
    case 'SETC':
      expectOpCount(ops, 0, mn, lineNo);
      return [encodeWord1(OP_SETC)];
    case 'HLT':
      expectOpCount(ops, 0, mn, lineNo);
      return [encodeWord1(OP_HLT)];
    case 'RET':
      expectOpCount(ops, 0, mn, lineNo);
      return [encodeWord1(OP_RET)];
    case 'RTI':
      expectOpCount(ops, 0, mn, lineNo);
      return [encodeWord1(OP_RTI)];
    case 'IN':
      expectOpCount(ops, 1, mn, lineNo);
      return [encodeWord1(OP_IN, 0, 0, parseReg(ops[0], lineNo))];
    case 'POP':
      expectOpCount(ops, 1, mn, lineNo);
      return [encodeWord1(OP_POP, 0, 0, parseReg(ops[0], lineNo))];
    case 'OUT':
      expectOpCount(ops, 1, mn, lineNo);
      return [encodeWord1(OP_OUT, 0, parseReg(ops[0], lineNo), 0)];
    case 'PUSH':
      expectOpCount(ops, 1, mn, lineNo);
      return [encodeWord1(OP_PUSH, 0, parseReg(ops[0], lineNo), 0)];
    case 'NOT': {
      expectOpCount(ops, 1, mn, lineNo);
      const rdst = parseReg(ops[0], lineNo);
      return [encodeWord1(OP_ALU_R, rdst, 0, rdst, 0, FN_NOT)];
    }
    case 'INC': {
      expectOpCount(ops, 1, mn, lineNo);
      const rdst = parseReg(ops[0], lineNo);
      return [encodeWord1(OP_ALU_R, rdst, 0, rdst, 0, FN_INC)];
    }
    case 'INT': {
      expectOpCount(ops, 1, mn, lineNo);
      const { value, neg } = parseHexBigInt(ops[0], lineNo);
      if (neg || (value !== 0n && value !== 1n)) {
        throw new AssemblerError(`Line ${lineNo}: INT index must be 0 or 1, got '${ops[0]}'`);
      }
      return [encodeWord1(OP_INT, 0, 0, 0, Number(value))];
    }
    case 'MOV': {
      expectOpCount(ops, 2, mn, lineNo);
      const rdst = parseReg(ops[0], lineNo);
      const rsrc = parseReg(ops[1], lineNo);
      return [encodeWord1(OP_ALU_R, rsrc, 0, rdst, 0, FN_MOV_LDM)];
    }
    case 'SWAP': {
      expectOpCount(ops, 2, mn, lineNo);
      const ra = parseReg(ops[0], lineNo);
      const rb = parseReg(ops[1], lineNo);
      return [encodeWord1(OP_SWAP, ra, rb, ra)];
    }
    case 'CMP': {
      expectOpCount(ops, 2, mn, lineNo);
      const ra = parseReg(ops[0], lineNo);
      const rb = parseReg(ops[1], lineNo);
      return [encodeWord1(OP_ALU_R, ra, rb, 0, 0, FN_CMP)];
    }
    case 'ADD': {
      expectOpCount(ops, 3, mn, lineNo);
      const rdst = parseReg(ops[0], lineNo);
      const ra = parseReg(ops[1], lineNo);
      const rb = parseReg(ops[2], lineNo);
      return [encodeWord1(OP_ALU_R, ra, rb, rdst, 0, FN_ADD)];
    }
    case 'SUB': {
      expectOpCount(ops, 3, mn, lineNo);
      const rdst = parseReg(ops[0], lineNo);
      const ra = parseReg(ops[1], lineNo);
      const rb = parseReg(ops[2], lineNo);
      return [encodeWord1(OP_ALU_R, ra, rb, rdst, 0, FN_SUB)];
    }
    case 'AND': {
      expectOpCount(ops, 3, mn, lineNo);
      const rdst = parseReg(ops[0], lineNo);
      const ra = parseReg(ops[1], lineNo);
      const rb = parseReg(ops[2], lineNo);
      return [encodeWord1(OP_ALU_R, ra, rb, rdst, 0, FN_AND)];
    }
    case 'IADD': {
      expectOpCount(ops, 3, mn, lineNo);
      const rdst = parseReg(ops[0], lineNo);
      const ra = parseReg(ops[1], lineNo);
      const imm = parseSignedImm32(ops[2], lineNo);
      return [encodeWord1(OP_ALU_I, ra, 0, rdst, 0, FN_ADD), imm];
    }
    case 'LDM': {
      expectOpCount(ops, 2, mn, lineNo);
      const rdst = parseReg(ops[0], lineNo);
      const imm = parseUnsignedImm32(ops[1], lineNo);
      return [encodeWord1(OP_ALU_I, 0, 0, rdst, 0, FN_MOV_LDM), imm];
    }
    case 'SHL': {
      expectOpCount(ops, 2, mn, lineNo);
      const rdst = parseReg(ops[0], lineNo);
      const imm = parseUnsignedImm32(ops[1], lineNo);
      return [encodeWord1(OP_ALU_I, rdst, 0, rdst, 0, FN_SHL), imm];
    }
    case 'SHR': {
      expectOpCount(ops, 2, mn, lineNo);
      const rdst = parseReg(ops[0], lineNo);
      const imm = parseUnsignedImm32(ops[1], lineNo);
      return [encodeWord1(OP_ALU_I, rdst, 0, rdst, 0, FN_SHR), imm];
    }
    case 'LDD': {
      expectOpCount(ops, 2, mn, lineNo);
      const rdst = parseReg(ops[0], lineNo);
      const { offsetWord, rBase } = parseMemOperand(ops[1], lineNo);
      return [encodeWord1(OP_LDD, rBase, 0, rdst), offsetWord];
    }
    case 'STD': {
      // ISA convention: STD R_data, offset(R_base) maps R_data->Rb, R_base->Ra.
      expectOpCount(ops, 2, mn, lineNo);
      const rData = parseReg(ops[0], lineNo);
      const { offsetWord, rBase } = parseMemOperand(ops[1], lineNo);
      return [encodeWord1(OP_STD, rBase, rData, 0), offsetWord];
    }
    case 'JZ':
    case 'JN':
    case 'JC':
    case 'JMP':
    case 'CALL': {
      expectOpCount(ops, 1, mn, lineNo);
      const opMap: Record<string, number> = {
        JZ: OP_JZ,
        JN: OP_JN,
        JC: OP_JC,
        JMP: OP_JMP,
        CALL: OP_CALL,
      };
      const target = parseAddr12(ops[0], labels, lineNo, `${mn} target`);
      return [encodeWord1(opMap[mn]), target];
    }
    default:
      throw new AssemblerError(`Line ${lineNo}: Unknown mnemonic '${mnemonic}'`);
  }
}

interface ParsedItem {
  lineNo: number;
  addr: number;
  kind: 'INSTR' | 'RAW';
  head: string;
  rest: string;
  rawLen: number;
}

export function assembleSource(source: string): AssembleResult {
  const rawLines = source.split(/\r?\n/);
  const parsedItems: ParsedItem[] = [];
  const labels: Record<string, number> = {};
  const diagnostics: AssemblerDiagnostic[] = [];
  let pc = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const lineNo = i + 1;
    const rawLine = rawLines[i];
    let line = stripComment(rawLine);
    if (!line) continue;

    let labelError = false;
    while (true) {
      const lm = LABEL_DEF_RE.exec(line);
      if (!lm) break;
      const labelName = lm[1].toUpperCase();
      if (ALL_MNEMONICS.has(labelName)) {
        diagnostics.push({
          line: lineNo,
          startColumn: 1,
          endColumn: rawLine.length + 1,
          message: `Line ${lineNo}: Label '${labelName}' collides with mnemonic`,
          severity: 'error',
        });
        labelError = true;
        break;
      }
      if (Object.prototype.hasOwnProperty.call(labels, labelName)) {
        diagnostics.push({
          line: lineNo,
          startColumn: 1,
          endColumn: rawLine.length + 1,
          message: `Line ${lineNo}: Duplicate label '${labelName}'`,
          severity: 'error',
        });
        labelError = true;
        break;
      }
      labels[labelName] = pc;
      line = lm[2].trim();
      if (!line) break;
    }

    if (labelError || !line) continue;

    const match = /^(\S+)(?:\s+(.*))?$/.exec(line);
    if (!match) continue;
    const head = match[1];
    const rest = (match[2] ?? '').trim();
    const headU = head.toUpperCase();

    if (headU === '.ORG') {
      if (!rest) {
        diagnostics.push({
          line: lineNo,
          startColumn: 1,
          endColumn: rawLine.length + 1,
          message: `Line ${lineNo}: .ORG requires a hexadecimal address`,
          severity: 'error',
        });
        continue;
      }
      try {
        const { value, neg } = parseHexBigInt(rest, lineNo);
        if (neg || value < 0n || value > BigInt(MAX_ADDR)) {
          throw new AssemblerError(`Line ${lineNo}: .ORG address '${rest}' out of legal range 0..0xFFF`);
        }
        pc = Number(value);
      } catch (err) {
        diagnostics.push({
          line: lineNo,
          startColumn: 1,
          endColumn: rawLine.length + 1,
          message: (err as Error).message,
          severity: 'error',
        });
      }
      continue;
    }

    if (ALL_MNEMONICS.has(headU)) {
      const wordCount = TWO_WORD_MNEMONICS.has(headU) ? 2 : 1;
      if (pc + wordCount > RAM_DEPTH) {
        diagnostics.push({
          line: lineNo,
          startColumn: 1,
          endColumn: rawLine.length + 1,
          message: `Line ${lineNo}: Instruction '${headU}' at 0x${pc.toString(16).toUpperCase().padStart(3, '0')} overflows 4K RAM`,
          severity: 'error',
        });
        continue;
      }
      if (headU === 'CALL' && pc + wordCount > MAX_ADDR) {
        diagnostics.push({
          line: lineNo,
          startColumn: 1,
          endColumn: rawLine.length + 1,
          message: `Line ${lineNo}: CALL return address exceeds 0xFFF`,
          severity: 'error',
        });
        continue;
      }
      parsedItems.push({ lineNo, addr: pc, kind: 'INSTR', head: headU, rest, rawLen: rawLine.length });
      pc += wordCount;
      continue;
    }

    if (rest) {
      diagnostics.push({
        line: lineNo,
        startColumn: 1,
        endColumn: rawLine.length + 1,
        message: `Line ${lineNo}: Unknown mnemonic or unexpected tokens '${line}'`,
        severity: 'error',
      });
      continue;
    }
    if (pc >= RAM_DEPTH) {
      diagnostics.push({
        line: lineNo,
        startColumn: 1,
        endColumn: rawLine.length + 1,
        message: `Line ${lineNo}: Data word at 0x${pc.toString(16).toUpperCase().padStart(3, '0')} overflows 4K RAM`,
        severity: 'error',
      });
      continue;
    }
    parsedItems.push({ lineNo, addr: pc, kind: 'RAW', head, rest: '', rawLen: rawLine.length });
    pc += 1;
  }

  const memory = new Uint32Array(RAM_DEPTH);
  const written = new Map<number, number>();
  const listing: ListingEntry[] = [];
  const addrToLine: Record<number, number> = {};
  const lineToAddr: Record<number, number> = {};

  for (const item of parsedItems) {
    let words: number[];
    let srcDesc: string;
    try {
      if (item.kind === 'INSTR') {
        words = assembleInstruction(item.head, item.rest, labels, item.lineNo);
        srcDesc = `${item.head} ${item.rest}`.trim();
      } else {
        words = [parseRawWord(item.head, labels, item.addr, item.lineNo)];
        srcDesc = `.WORD ${item.head}`;
      }
    } catch (err) {
      diagnostics.push({
        line: item.lineNo,
        startColumn: 1,
        endColumn: item.rawLen + 1,
        message: (err as Error).message,
        severity: 'error',
      });
      continue;
    }

    for (let offset = 0; offset < words.length; offset++) {
      const wAddr = item.addr + offset;
      const word = words[offset] >>> 0;
      if (wAddr <= 3 && word > MAX_ADDR) {
        diagnostics.push({
          line: item.lineNo,
          startColumn: 1,
          endColumn: item.rawLen + 1,
          message: `Line ${item.lineNo}: Encoded vector M[${wAddr}] exceeds 0xFFF`,
          severity: 'error',
        });
        continue;
      }
      if (written.has(wAddr)) {
        diagnostics.push({
          line: item.lineNo,
          startColumn: 1,
          endColumn: item.rawLen + 1,
          message: `Line ${item.lineNo}: Address collision at 0x${wAddr.toString(16).toUpperCase().padStart(3, '0')} (already written by line ${written.get(wAddr)})`,
          severity: 'error',
        });
        continue;
      }
      written.set(wAddr, item.lineNo);
      memory[wAddr] = word;
      if (offset === 0) {
        addrToLine[wAddr] = item.lineNo;
        lineToAddr[item.lineNo] = wAddr;
      }
      listing.push({
        addr: wAddr,
        word,
        sourceLine: item.lineNo,
        desc: offset === 0 ? srcDesc : '(Word 2 payload)',
        isPayload: offset > 0,
      });
    }
  }

  return {
    ok: diagnostics.length === 0,
    memory,
    listing,
    labels,
    addrToLine,
    lineToAddr,
    diagnostics,
  };
}

export function formatHex(memory: Uint32Array): string {
  const lines: string[] = new Array(RAM_DEPTH);
  for (let i = 0; i < RAM_DEPTH; i++) {
    lines[i] = hex(memory[i], 8);
  }
  return lines.join('\n') + '\n';
}

export function formatMif(memory: Uint32Array): string {
  const lines: string[] = [
    '-- Generated by F26 6-Stage Von Neumann Processor Studio',
    `DEPTH = ${RAM_DEPTH};`,
    'WIDTH = 32;',
    'ADDRESS_RADIX = HEX;',
    'DATA_RADIX = HEX;',
    'CONTENT',
    'BEGIN',
  ];
  let i = 0;
  while (i < RAM_DEPTH) {
    if (memory[i] === 0) {
      let j = i;
      while (j < RAM_DEPTH && memory[j] === 0) j++;
      if (j - i === 1) {
        lines.push(`    ${hex(i, 3)} : 00000000;`);
      } else {
        lines.push(`    [${hex(i, 3)}..${hex(j - 1, 3)}] : 00000000;`);
      }
      i = j;
    } else {
      lines.push(`    ${hex(i, 3)} : ${hex(memory[i], 8)};`);
      i++;
    }
  }
  lines.push('END;');
  return lines.join('\n') + '\n';
}
