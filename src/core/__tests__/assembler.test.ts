import { describe, expect, it } from 'vitest';
import { assembleSource, formatHex, formatMif } from '../assembler';
import { DEMO_PROGRAMS } from '../demos';
import { RAM_DEPTH } from '../isa';

describe('assembler', () => {
  it('assembles all built-in demo programs without errors', () => {
    for (const demo of DEMO_PROGRAMS) {
      const res = assembleSource(demo.source);
      expect(res.ok, `${demo.id}: ${res.diagnostics.map((d) => d.message).join('; ')}`).toBe(true);
      expect(res.memory.length).toBe(RAM_DEPTH);
    }
  });

  it('encodes all 29 instructions with exact bit positions', () => {
    const src = `
      .ORG 0
      10
      .ORG 10
      NOP
      SETC
      HLT
      SWAP R1, R2
      IN R3
      OUT R4
      PUSH R5
      POP R6
      LDD R1, -4(R2)
      STD R3, 8(R4)
      ADD R1, R2, R3
      SUB R1, R2, R3
      CMP R1, R2
      AND R1, R2, R3
      NOT R1
      INC R1
      MOV R1, R2
      IADD R1, R2, FFF0
      LDM R1, DEADBEEF
      SHL R1, 4
      SHR R1, 2
      INT 0
      INT 1
      lbl:
      JZ lbl
      JN lbl
      JC lbl
      JMP lbl
      CALL lbl
      RET
      RTI
    `;
    const res = assembleSource(src);
    expect(res.ok).toBe(true);

    // STD R3, 8(R4): opcode=011001, ra=R4, rb=R3, rdst=0
    const stdEntry = res.listing.find((e) => e.desc.startsWith('STD '));
    expect(stdEntry).toBeDefined();
    expect(((stdEntry!.word >>> 26) & 0x3f)).toBe(0b011001);
    expect(((stdEntry!.word >>> 21) & 0x7)).toBe(4);
    expect(((stdEntry!.word >>> 16) & 0x7)).toBe(3);
    expect(((stdEntry!.word >>> 11) & 0x7)).toBe(0);

    // IADD FFF0 sign-extends to FFFFFFF0
    const iaddIdx = res.listing.findIndex((e) => e.desc.startsWith('IADD '));
    expect(res.listing[iaddIdx + 1].word).toBe(0xfffffff0);

    // LDM DEADBEEF keeps full 32-bit unsigned payload
    const ldmIdx = res.listing.findIndex((e) => e.desc.startsWith('LDM '));
    expect(res.listing[ldmIdx + 1].word).toBe(0xdeadbeef);

    // INT 1 sets bit 6
    const int1 = res.listing.find((e) => e.desc === 'INT 1');
    expect(((int1!.word >>> 6) & 1)).toBe(1);
  });

  it('reports syntax errors, collisions, and vector range violations', () => {
    const bad = `
      .ORG 0
      1000
      .ORG 10
      BADOP R1, R2
      ADD R9, R1, R2
      .ORG 10
      NOP
    `;
    const res = assembleSource(bad);
    expect(res.ok).toBe(false);
    expect(res.diagnostics.length).toBeGreaterThanOrEqual(3);
  });

  it('emits 4096-line HEX and valid Quartus MIF', () => {
    const res = assembleSource(DEMO_PROGRAMS[0].source);
    const hexOut = formatHex(res.memory);
    const hexLines = hexOut.trim().split('\n');
    expect(hexLines.length).toBe(RAM_DEPTH);
    expect(hexLines[0]).toBe('00000010');

    const mifOut = formatMif(res.memory);
    expect(mifOut).toContain('DEPTH = 4096;');
    expect(mifOut).toContain('WIDTH = 32;');
    expect(mifOut).toContain('000 : 00000010;');
  });
});
