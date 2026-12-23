---
title: Prefill and decode
dek: Reading a prompt and writing an answer use the same model in opposite ways. One is limited by arithmetic, the other by memory.
hero: twophases
quiz:
  - q: Why does the first token take longer than the second?
    a: "The first needs the whole prompt to be read. The second needs one new token to be processed, using notes kept from the first pass."
  - q: A new chip has twice the arithmetic and the same memory bandwidth. What gets faster?
    a: "Prefill, and decode in very large batches. A single person’s token stream hardly changes."
  - q: Why does shrinking the weights to 4 bits speed up decode even if they are expanded to 16 bits before the multiply?
    a: "The step time is mostly spent moving weights out of memory. Fewer bytes to move means a shorter step. The expansion happens beside the multipliers, where bytes are cheap."
ten: |
  Reading a page and writing a page are different jobs. When you read, your eyes can sweep over many words at once. When you write, you put down one word, then think, then put down the next.

  The computer is the same. It reads your question in one gulp. Then it writes one word at a time, and before every single word it has to look through its whole giant book of numbers.
try: "Time yourself reading a sentence aloud. Then time yourself writing the same sentence by hand. How many times slower was the writing?"
src: [attention, roofline, llama3, splitwise, sarathi]
---
## Two shapes of work

A language model predicts the next token from all the tokens before it. During **prefill**, all of the prompt is known, so every position can be processed in one pass. During **decode**, token 12 cannot start until token 11 exists. So each token needs a pass of its own.

The passes are nearly identical inside. What differs is how much work shares each trip to memory.

## The arithmetic of one step

Take a model with *P* parameters, stored at *b* bytes each. To process one token you need about two operations per parameter, one multiply and one add. To process anything at all, you must read every parameter once.

<div class="eq">time to calculate = 2 · P · tokens / F<br>time to read = P · b / B<small>F is useful operations per second, B is memory bandwidth in bytes per second. The step takes roughly the longer of the two.</small></div>

Put in Llama 3.1 8B at one byte per weight on an H100, which reads 3.35 TB/s and does about 1 PFLOP/s of useful 8-bit work (half of its 1.98 peak):

- Reading the weights: 8.03 GB ÷ 3.35 TB/s = **2.4 ms**.
- Calculating one token: 16 billion operations ÷ 1 PFLOP/s = **0.016 ms**.

The multipliers finish in under 1% of the time and then wait. In decode with one user, you have rented a very expensive memory reader.

Now prefill 2,000 tokens. The read still takes 2.4 ms, because the weights are read once for all of them. The calculation takes 32 ms. The bottleneck has swapped sides.

## The crossing point

Setting the two times equal gives the number of tokens per pass at which a chip is balanced:

<div class="eq">tokens per pass = b · F / (2 · B)<small>The size of the model cancels out. It depends on the chip and on the bytes per weight.</small></div>

For the H100 above it is about 148. In decode, each person contributes one token per pass, so it takes roughly 150 people at once to use the arithmetic you paid for. This is why [batching](batching.md) matters more than any other single technique.

<div class="lab" data-lab="phase"></div>

Raise the context per person and the memory line starts to climb. Each person’s notes must be read too, and with long conversations that reading overtakes the weights. The crossing moves right, or never comes.

## Why this explains so much

**Quantization helps decode more than its accuracy cost suggests.** Halving bytes per weight nearly halves the step for small batches. See [chapter 10](06_quantization_to_deployment.md).

**Speculative decoding works.** Checking five tokens takes about the same time as making one, because the read dominates. See [chapter 5](speculative_decoding.md).

**Datacentres split the two phases.** If prefill wants arithmetic and decode wants bandwidth, they need not share a chip. See [chapter 14](disaggregated_serving.md).

**Chips are being designed for one side.** Parts with huge on-chip memory and modest arithmetic are decode machines. See [chapter 11](05_hardware_landscape.md).

## What the simple model leaves out

Real steps are slower than these floors. Kernels do not reach full bandwidth, sampling and scheduling cost something, and chips that share a model must talk to each other. Attention during prefill also grows with the square of the prompt length, which starts to matter past tens of thousands of tokens.

Mixture-of-experts models bend the formula. Only some of the weights are used for each token, so the read is smaller for one person. But different people need different experts, so the read grows with the batch.

The floors are still worth knowing. If your engine takes 4 ms where the floor is 2.4, it is doing well. If it takes 40, look for a mistake.
