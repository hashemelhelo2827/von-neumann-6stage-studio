export interface DemoProgram {
  id: string;
  name: string;
  shortName: string;
  tag: string;
  inPort: number;
  hwIntCycle: number | null;
  source: string;
}

export const DEMO_PROGRAMS: DemoProgram[] = [
  {
    id: 'forwarding-mem',
    name: 'Forwarding & Memory Collision',
    shortName: 'Forwarding + RAM',
    tag: 'Default',
    inPort: 0x2a,
    hwIntCycle: null,
    source: `.ORG 0
10
.ORG 10
LDM R1, 50
LDM R0, 7
STD R0, 0(R1)
LDD R2, 0(R1)
ADD R3, R2, R0
PUSH R3
POP R4
SWAP R3, R0
CMP R3, R0
JN success
LDM R7, 1
success:
IN R5
MOV R6, R5
OUT R0
HLT`,
  },
  {
    id: 'basics-alu',
    name: 'ALU, Shifts & Immediate Ops',
    shortName: 'ALU & Shifts',
    tag: 'ISA',
    inPort: 0x15,
    hwIntCycle: null,
    source: `.ORG 0
10
.ORG 10
LDM R0, 5
LDM R1, 3
ADD R2, R0, R1
SUB R3, R2, R1
AND R4, R2, R1
NOT R4
MOV R5, R3
IADD R5, R5, 2
SHL R5, 1
SHR R5, 1
CMP R5, R0
SETC
JC success
LDM R7, 1
success:
IN R6
OUT R5
HLT`,
  },
  {
    id: 'swap-hazards',
    name: 'SWAP Two-Phase FSM & Hazards',
    shortName: 'SWAP Hazards',
    tag: 'Hazard',
    inPort: 0,
    hwIntCycle: null,
    source: `.ORG 0
10
.ORG 10
LDM R1, 11
LDM R2, 22
SWAP R1, R2
MOV R3, R1
MOV R4, R2

; Both ADD results are still in flight when SWAP starts.
ADD R1, R3, R4
ADD R2, R3, R3
SWAP R1, R2
MOV R5, R1
MOV R6, R2

PUSH R4
POP R1
SWAP R1, R2
SWAP R1, R1
LDM R0, A5
LDM R7, 5A
SWAP R0, R7
OUT R0
HLT`,
  },
  {
    id: 'branch-call',
    name: 'Branches, JMP & CALL/RET',
    shortName: 'Branches',
    tag: 'Control',
    inPort: 0,
    hwIntCycle: null,
    source: `.ORG 0
10
.ORG 10
NOP
LDM R0, 0
CMP R0, R0
JZ zero_path
LDM R7, 1
zero_path:
JMP done
LDM R7, 2
done:
LDM R6, 6
OUT R6
HLT`,
  },
  {
    id: 'dynamic-loop',
    name: 'Loop (Static vs Dynamic Predictor)',
    shortName: 'Predictor Loop',
    tag: '2-bit',
    inPort: 0,
    hwIntCycle: null,
    source: `.ORG 0
10
.ORG 10
LDM R1, 3
again:
IADD R1, R1, -1     ; carry for 3, 2, 1; no carry for 0
JC again            ; PC=014: T, T, T, NT
INC R2              ; PC=016: exit exactly once
OUT R2
HLT`,
  },
  {
    id: 'sw-interrupts',
    name: 'CALL/RET & Software INT 0/1',
    shortName: 'SW INT / RTI',
    tag: 'INT',
    inPort: 0,
    hwIntCycle: null,
    source: `.ORG 0
10
.ORG 1
80
.ORG 2
70
.ORG 3
90
.ORG 10
LDM R1, 3
CALL routine
OUT R2
INT 0
OUT R3
INT 1
OUT R4
HLT
routine:
INC R1
MOV R2, R1
RET
.ORG 70
SETC
LDM R3, 7
RTI
.ORG 80
RTI
.ORG 90
LDM R4, 9
RTI`,
  },
  {
    id: 'hw-interrupt',
    name: 'Hardware Interrupt Drain & RTI',
    shortName: 'HW INT',
    tag: 'HWINT',
    inPort: 0,
    hwIntCycle: 8,
    source: `.ORG 0
10
.ORG 1
80
.ORG 10
LDM R1, 1
LDM R2, 2
ADD R3, R1, R2
LDM R4, 4
OUT R4
HLT
.ORG 80
SETC
LDM R5, 5
RTI`,
  },
  {
    id: 'sandbox',
    name: 'Blank Sandbox',
    shortName: 'Sandbox',
    tag: 'Edit',
    inPort: 0,
    hwIntCycle: null,
    source: `.ORG 0
10
.ORG 1
80

.ORG 10
LDM R1, 4
LDM R2, 6
ADD R3, R1, R2
OUT R3
HLT

.ORG 80
RTI`,
  },
];

export const DEFAULT_DEMO_ID = 'forwarding-mem';
