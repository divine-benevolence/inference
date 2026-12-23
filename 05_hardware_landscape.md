---
title: The hardware landscape
dek: Two numbers explain most of what a chip is good for in inference, how much it can hold and how fast it can read it.
hero: memmap
quiz:
  - q: Why can a chip with only 500 MB of memory be excellent for decoding?
    a: "Its memory sits next to the multipliers and is read at 150 TB/s. Spread a model over hundreds of such chips and every token needs only a tiny, very fast read. The price is that you need hundreds."
  - q: A vendor quotes 15 petaflops of FP4. What should you ask?
    a: "Dense or sparse, peak or measured, and how fast the memory is. Decode will never see that number."
  - q: Why does a chip’s memory size matter even when the model fits?
    a: "What is left after the weights holds conversations. More conversations at once means a bigger batch and cheaper tokens."
ten: |
  Imagine a very fast cook with a tiny door between the kitchen and the pantry. The cook can chop a thousand carrots a minute, but only ten fit through the door. So the cook mostly waits.

  When people compare chips, they like to boast about the chopping. For writing answers, you should ask about the door.
try: "Fill a bucket with water using a cup, then using a spoon. You are just as strong both times. What was the speed limit?"
src: [nv-blackwell, b300-toms, rubin-cut, lpx, mi455, tpu8, customchips, thor, m5, roofline]
---
## Reading the map

The chart above puts size on one axis and bandwidth on the other. The dashed lines show how many times a second a chip can read everything it holds. That is close to the fastest a full chip could decode for one person.

Three neighbourhoods appear. **Datacentre chips with stacked memory (HBM)** sit in the middle: tens to hundreds of gigabytes, read tens of times a second. **SRAM machines** sit at the top left: tiny and astonishingly fast. **Phones, laptops and robots** sit at the bottom: plenty of room, a narrow door.

## The numbers

<div class="tw w" markdown="1">

| Chip | Year | Memory | Bandwidth | FP8, dense | FP4, dense |
|---|---|---|---|---|---|
{% for c in site.data.chips %}| {{ c.name }} | {{ c.yr }} | {{ c.mem }} GB {{ c.kind }} | {{ c.bw }} TB/s | {% if c.fp8 > 0 %}{{ c.fp8 }} PF{% else %}not listed here{% endif %} | {% if c.fp4 > 0 %}{{ c.fp4 }} PF{% elsif c.id == 'h100' %}no FP4 unit{% else %}not listed here{% endif %} |
{% endfor %}

</div>

Handle these with care. They are peaks from makers or the press, and sources disagree. B200 is sold with 180 or 192 GB. B300’s dense FP4 is given as 13.5 or 15 petaflops. Rubin’s bandwidth was announced as 22 TB/s and reported in 2026 as reduced to 19.2. One source lists MI455X at 19.6 TB/s rather than 23.3.

## Who is who

**NVIDIA** has the widest software support, so new formats and models arrive there first. Blackwell added FP4 arithmetic. Rubin moves to HBM4. NVIDIA also now sells a very different part, the Groq 3 LPX rack: 256 chips with 500 MB of on-chip memory each, read at 150 TB/s per chip. It is meant to take over decoding while GPUs do the reading.

**AMD** competes on memory. MI455X carries 432 GB, launched in July 2026, with volume expected to ramp from late 2026 into 2027. Fewer chips per model means less talking between chips.

**Google** splits its eighth TPU generation in two: 8t for training and 8i for inference, the latter with 384 MB of on-chip memory beside 288 GB of HBM. They were announced in April 2026. You rent them; you cannot buy them.

**Amazon** (Trainium3) and **Microsoft** (Maia 200) build chips mainly for their own clouds. **Cerebras** makes a processor the size of a dinner plate, with 44 GB of on-chip memory read at about 21 PB/s.

## How many do I need?

<div class="lab" data-lab="fit"></div>

Add conversations until a second or third chip appears. For long contexts, the notes outweigh the model.

Splitting has a price. After each layer’s halves are computed, the chips must add their results together, and everyone waits for the slowest. Within one box, NVLink or its rivals make this cheap. Across ordinary network cables it is not. That is why racks with 72 chips on one fast fabric exist.

## What sits inside

A modern accelerator is a grid of cores. Each has a **matrix unit**, which multiplies small blocks of numbers in one go, and a slice of fast local memory. A shared cache comes next, then the HBM stacks.

Fewer bits help at each level. An 8-bit multiplier is smaller than a 16-bit one, so more fit on the chip. And twice as many 8-bit numbers pass through the same door. But a matrix unit handles only the formats it was built for. Feed an H100 4-bit weights and it expands them to 8 or 16 bits first: you gain at the door and nothing at the multiplier.

## Buying advice that will not go stale

- **For chat and agents**, compare bandwidth, then memory.
- **For long documents, search and embeddings**, compare arithmetic, because prefill dominates.
- **Compare price per token, not price per hour**, on your own model. See [chapter 15](measuring.md).
- **Ask about software last, and take the answer most seriously.** Is there a tested build of your engine, for your model, in your number format, on this chip, today?
