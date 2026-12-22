<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# ring-modulator: specification

One concept: **a diode ring is a polarity switch**, U₃ = ±U₁ with the sign of U₂, and switching multiplies.

## Rules

1. **States.** U₂ = s · 1 V, s = ±1. s = +1: D1 and D3 conduct; s = −1: D2 and D4. The diodes are ideal switches driven
   by U₂ alone.
2. **Node voltages**, against T2's centre tap. T1: tap s, ends s ± U₁/2. T2: tap 0, lower end A2 = s · U₁/2, upper end
   A1 = −s · U₁/2. A centre tap lies midway between its ends on both transformers, in every state.
3. **Output.** U₃ = A2 − A1 = s · U₁ (+ at T2's lower terminal).
4. **Diode voltages.** U₂ drops across each conducting diode (in a real circuit also across the source resistance). The
   blocking diodes have ±U₁ − 1 V, so they stay reverse biased while |U₁| < 1 V.
5. **How large U₁ may be.** "The RF power should be at least 10 dB lower than the LO power" (E. Rubiola, *Tutorial on the
   double balanced mixer*, <https://arxiv.org/pdf/physics/0608211>, §1). Into the same resistance the square wave has
   the power U₂² and the sine Û₁² / 2, so the limit is Û₁ = U₂ · √(2 · 10^(−10/10)) = √0.2 V ≈ 0.447 V. On the slider,
   0.4 V (11.0 dB) is inside it and 0.5 V (9.0 dB) is not; beyond it the caption gives the margin and says a real
   circuit's output distorts. The model itself goes on switching ideally.

## Tie-breaks

- Exactly 10 dB is still allowed. Û₁ = 0 has no margin (`null`) and is never too large.
- The others are in `sim.js` and `NOTES.md`.
