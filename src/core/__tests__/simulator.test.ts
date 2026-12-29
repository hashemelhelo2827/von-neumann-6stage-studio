import { describe, expect, it } from 'vitest';
import { assembleSource } from '../assembler';
import { DEMO_PROGRAMS } from '../demos';
import { runSimulation } from '../simulator';
import { generateVcd } from '../vcd';

function runDemo(id: string, overrides?: { dynamicPredict?: boolean; inPort?: number; hwIntCycle?: number | null }) {
  const demo = DEMO_PROGRAMS.find((d) => d.id === id);
  if (!demo) throw new Error(`Missing demo ${id}`);
  const asm = assembleSource(demo.source);
  expect(asm.ok).toBe(true);
  const trace = runSimulation(asm.memory, asm.addrToLine, {
    dynamicPredict: overrides?.dynamicPredict ?? false,
    inPort: overrides?.inPort ?? demo.inPort,
    hwIntCycle: overrides?.hwIntCycle !== undefined ? overrides.hwIntCycle : demo.hwIntCycle,
  });
  return { trace, last: trace.snapshots[trace.snapshots.length - 1] };
}

describe('simulator', () => {
  it('runs basics-alu to exact architectural state', () => {
    const { last, trace } = runDemo('basics-alu', { inPort: 0x15 });
    expect(trace.stats.halted).toBe(true);
    expect(last.rf[0]).toBe(5);
    expect(last.rf[1]).toBe(3);
    expect(last.rf[2]).toBe(8);
    expect(last.rf[3]).toBe(5);
    expect(last.rf[4]).toBe(0xffffffff);
    expect(last.rf[5]).toBe(7);
    expect(last.rf[6]).toBe(0x15);
    expect(last.rf[7]).toBe(0);
    expect(last.outPort).toBe(7);
  });

  it('runs forwarding-mem with single-port RAM collision and SWAP', () => {
    const { last, trace } = runDemo('forwarding-mem', { inPort: 0x2a });
    expect(trace.stats.halted).toBe(true);
    expect(last.rf[0]).toBe(14);
    expect(last.rf[1]).toBe(0x50);
    expect(last.rf[2]).toBe(7);
    expect(last.rf[3]).toBe(7);
    expect(last.rf[4]).toBe(14);
    expect(last.rf[5]).toBe(0x2a);
    expect(last.rf[6]).toBe(0x2a);
    expect(last.rf[7]).toBe(0);
    expect(last.outPort).toBe(14);
    expect(last.sp).toBe(0xfff);
    expect(trace.stats.memCollisions).toBeGreaterThan(0);
  });

  it('runs swap-hazards accurately including back-to-back ADDs and POP->SWAP', () => {
    const { last, trace } = runDemo('swap-hazards');
    expect(trace.stats.halted).toBe(true);
    expect(last.rf[0]).toBe(0x5a);
    expect(last.rf[1]).toBe(0x33);
    expect(last.rf[2]).toBe(0x11);
    expect(last.rf[3]).toBe(0x22);
    expect(last.rf[4]).toBe(0x11);
    expect(last.rf[5]).toBe(0x44);
    expect(last.rf[6]).toBe(0x33);
    expect(last.rf[7]).toBe(0xa5);
    expect(last.outPort).toBe(0x5a);
    expect(last.sp).toBe(0xfff);
  });

  it('runs branch-call demo accurately', () => {
    const { last, trace } = runDemo('branch-call');
    expect(trace.stats.halted).toBe(true);
    expect(last.rf[0]).toBe(0);
    expect(last.rf[6]).toBe(6);
    expect(last.rf[7]).toBe(0);
    expect(last.outPort).toBe(6);
  });

  it('runs sw-interrupts (CALL/RET + INT 0/1 + RTI)', () => {
    const { last, trace } = runDemo('sw-interrupts');
    expect(trace.stats.halted).toBe(true);
    expect(last.rf[1]).toBe(4);
    expect(last.rf[2]).toBe(4);
    expect(last.rf[3]).toBe(7);
    expect(last.rf[4]).toBe(9);
    expect(last.outPort).toBe(9);
    expect(last.sp).toBe(0xfff);
  });

  it('runs hw-interrupt drain, saves/restores CCR via RTI', () => {
    const { last, trace } = runDemo('hw-interrupt', { hwIntCycle: 8 });
    expect(trace.stats.halted).toBe(true);
    expect(last.rf[1]).toBe(1);
    expect(last.rf[2]).toBe(2);
    expect(last.rf[3]).toBe(3);
    expect(last.rf[4]).toBe(4);
    expect(last.rf[5]).toBe(5);
    expect(last.outPort).toBe(4);
    expect(last.sp).toBe(0xfff);
    expect(last.ccr.c).toBe(0);
  });

  it('dynamic predictor matches static result in strictly fewer cycles', () => {
    const stat = runDemo('dynamic-loop', { dynamicPredict: false });
    const dyn = runDemo('dynamic-loop', { dynamicPredict: true });
    expect(stat.trace.stats.halted).toBe(true);
    expect(dyn.trace.stats.halted).toBe(true);
    expect(stat.last.rf[1]).toBe(0xffffffff);
    expect(stat.last.rf[2]).toBe(1);
    expect(stat.last.outPort).toBe(1);
    expect(dyn.last.rf[1]).toBe(0xffffffff);
    expect(dyn.last.rf[2]).toBe(1);
    expect(dyn.last.outPort).toBe(1);
    expect(dyn.trace.stats.totalCycles).toBeLessThan(stat.trace.stats.totalCycles);
  });

  it('exports valid IEEE 1364 VCD', () => {
    const { trace } = runDemo('forwarding-mem');
    const vcd = generateVcd(trace, 'forwarding_mem');
    expect(vcd).toContain('$timescale 10ns $end');
    expect(vcd).toContain('$enddefinitions $end');
    expect(vcd).toContain('#0\n');
    expect(vcd).toContain('1!');
    expect(vcd).toContain('0!');
  });
});
