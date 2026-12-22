<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# rf-bandplan: sources of the values

The data are in `sim.js` (`CATEGORIES`, `BANDPLAN`), the notes in `strings.js`. They came from the original page as a
simplified EU/HR plan. This file gives the source of each value checked or corrected in the audit of December 2026.
A block that is not listed here is the original's and has not been checked against a source.

## Which rules

- **[A] Amateur bands:** *Pravilnik o amaterskim radijskim komunikacijama*, NN 150/2022 of 21 December 2022, annex 1
  (Dodatak 1), table 1, class A: https://narodne-novine.nn.hr/clanci/sluzbeni/2022_12_150_2313.html . A search in
  December 2026 found no later amendment.
- **[B] Spectrum allocation:** *Pravilnik o namjeni radiofrekvencijskog spektra*, NN 133/2023 of 7 November 2023, the
  footnotes: https://narodne-novine.nn.hr/clanci/sluzbeni/2023_11_133_1818.html . Its allocation table is published as
  images and was not read.
- **[C] HF broadcasting bands:** ITU-R list, Region 1 column, read December 2026:
  https://www.itu.int/en/ITU-R/terrestrial/broadcast/Pages/Bands.aspx
- **[D] 6 GHz RLAN:** Commission Implementing Decision (EU) 2021/1067 of 17 June 2021:
  https://eur-lex.europa.eu/eli/dec_impl/2021/1067/oj/eng
- **[E] 5G awards in Croatia:** HAKOM, 12 August 2021:
  https://hakom.hr/en/hakom-dodijelio-spektar-za-mreze-pokretnih-komunikacija-pete-generacije/9081

## Amateur bands, all from [A]

P primary, S secondary (the annex writes Pex for an exclusive primary allocation).

| id | Range | Status | Changed |
|---|---|---|---|
| `ham630` (block) | 472–479 kHz | S, 1 W EIRP | |
| `ham160` | 1810–2000 kHz | 1810–1850 P, 1850–2000 S | the note said "primary" for all of it |
| `ham80` | 3500–3800 kHz | P | |
| `ham60` | 5351.5–5366.5 kHz | S, 15 W EIRP | |
| `ham40` | 7000–7200 kHz | 7000–7100 P, 7100–7200 S | the note gave no status |
| `ham30` | 10 100–10 150 kHz | S, only A1A and F1B (note 3) | |
| `ham20` | 14 000–14 350 kHz | P | |
| `ham17` | 18 068–18 168 kHz | P | |
| `ham15` | 21 000–21 450 kHz | P | |
| `ham12` | 24 890–24 990 kHz | P | |
| `ham10` | 28 000–29 700 kHz | P | |
| `ham6` | 50–51.9 MHz | 50–50.5 P, 50.5–51.9 S | drawn 50–52 MHz (EU); the note gives the Croatian range |
| `ham2` | 144–146 MHz | P | |
| `ham70` | 430–440 MHz | P | |
| `ham23` | 1240–1300 MHz | S | the block's note now gives the range (the block is 1215–1300, radar) |
| `ham13` | 2300–2450 MHz | S | was 2320–2450 |
| `ham9` | 3400–3410 MHz | S | was 3400–3475 |
| `ham5` | 5650–5850 MHz | S | |
| `ham3` | 10–10.5 GHz | S | |

In [A] but not drawn (the page says so): 135.7–137.8 kHz, 70.0–70.45 MHz, and everything above 10.5 GHz (24–24.25,
47–47.2, 76–81, 122.25–123, 134–141 and 241–250 GHz).

## Other values

| id | Value | Source |
|---|---|---|
| `bc75` | 3950–4000 kHz (was 3900–4000) | [C]: 3900–3950 kHz is not allocated in Region 1 |
| `bc19` | 15 100–15 800 kHz (was 15 100–15 600) | [C]; 15 600–15 800 also in [B], footnote 5.134 |
| `wifi6e`, `bp-wifi6e` | 5945–6425 MHz, 480 MHz wide (was from 5925) | [D] |
| `nr-n258` | note: 26.5–27.5 GHz awarded in 2021 | [E] |
| `ism24` | ISM 2400–2500 MHz; drawn to 2483.5, the RLAN edge | [B], footnote 5.150 |
| `ism58` | 5725–5875 MHz | [B], footnote 5.150 |
| `ism60` | called SRD, not ISM: the ISM band there is 61–61.5 GHz | [B], footnote 5.138 |

## Which technologies a block lists

A technology and a block share spectrum when their ranges overlap by more than an edge; a single frequency counts when
it lies in the block, edges included. Technologies that use several separate bands are one range, so the blocks in
between list them too; the page says so.
