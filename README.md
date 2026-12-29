# F26 6-Stage Von Neumann Processor Studio

Interactive browser studio for the CMPS 301 6-stage pipelined Von Neumann processor (Cyclone V `5CSEMA5F31C6` — 642 ALMs, 84.5 MHz Fmax, 16 M10K blocks).

## Features

- **Assembler & Monaco editor**: Full 29-instruction ISA, `.ORG`, labels, hex-by-default literals, live syntax diagnostics, autocomplete snippets, hover docs, and `.hex` / `.mif` export.
- **Cycle-accurate simulator**: Exact single-port M10K arbitration (`EX2` bypass preempts `IF`), half-cycle falling-edge Register File writes, 3-tap forwarding with `SWAP` Phase 1 `EX1/EX2` inhibit, Load-Use/Word-2 stalls, `HW`/`SW` interrupts with `HW_DRAIN`, `HLT` commit in `WB`, and live Static vs. 2-bit Dynamic branch predictor switching.
- **Animated schematic**: Step and Auto playback with animated buses, forwarding arcs, stall/flush states, and click-to-inspect hardware units.
- **Signals, CCR & Waveform**: Live `R0`–`R7`, `PC`, `SP`, `CCR`, searchable internal RTL signals, live RAM explorer, synchronized timing diagram, and IEEE 1364 `.vcd` / `.svg` download.

## Development

```bash
npm install
npm run dev
npm test
npm run build
```

Hardware VHDL repository: [6-stage-pipelined-VonNeumann-processor](https://github.com/hashemelhelo2827/6-stage-pipelined-VonNeumann-processor)
