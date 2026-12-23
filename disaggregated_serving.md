---
title: Splitting prefill from decode
dek: Reading and writing want different machines. Separate them, and you have to carry the notes across.
hero: disagg
quiz:
  - q: What must travel from the prefill machine to the decode machine?
    a: "The KV cache for the prompt, plus the first token and the sampling settings. The weights are already on both."
  - q: Your users send short prompts to a single server. Should you split?
    a: "No. There is little prefill to separate, and you would leave one half idle. Chunked prefill inside one engine is enough."
  - q: Why send the cache layer by layer?
    a: "The first layers are finished long before the last. Sending them while the rest is computed hides most of the transfer time."
ten: |
  In some kitchens one person reads the orders and chops, and another person cooks. Each gets very good at one job, and the chopper never bumps into the cook.

  But the chopped food has to be carried across. If the kitchens are next door, that is easy. If one is across town, you might as well chop it again.
try: "Do a jigsaw with a friend. One of you only sorts pieces and the other only fits them. Sit side by side first, then in different rooms. When does teamwork stop helping?"
src: [distserve, splitwise, mooncake, dynamo-readme, llmd, llmd-v1, lpx, sarathi]
---
## The quarrel

Prefill is long and heavy on arithmetic. Decode is short, regular, and limited by memory. Put them on one chip and they get in each other’s way. A big prompt makes everyone’s stream stutter. Protecting the stream makes new arrivals wait.

[Chunked prefill](batching.md) is a truce: slice the reading and mix it in. Splitting is a divorce. One pool of machines only reads, another only writes, and each can be sized, tuned and even built differently.

## What it buys

**Two dials instead of one.** Is the first token too slow? Add prefill machines. Are streams too slow? Add decode machines.

**No interference.** Decode steps are never interrupted, so the slowest tokens improve far more than the average.

**Different hardware.** Decode can go where bandwidth is cheap. NVIDIA’s Groq 3 LPX racks, with only on-chip memory, are designed as decode partners for its GPUs.

What to count is **goodput**: how many requests a second meet both of your targets, for the first token and for the gap between tokens. DistServe’s paper made this argument in 2024. Raw throughput may hardly move while goodput rises a lot.

## What it costs

The notes must cross the gap, and they are big.

<div class="lab" data-lab="kvmove"></div>

For 8,000 tokens of a 70B model, that is 2.6 GB. At 400 Gb/s it takes about 52 ms, around a fifth of the time the prefill took. At 25 Gb/s it would be faster to start again.

So splitting needs a network that can write directly into another machine’s GPU memory (**RDMA**), or a fast fabric inside one rack. Libraries such as NIXL and Mooncake’s transfer engine move the blocks. Engines send each layer’s notes as soon as it is done, and hide much of the delay.

You also have two pools to keep in balance. If traffic moves from long documents to short chats, half of your machines may have nothing to do.

## A shared notebook

Once notes can travel, they need not live in one place. Mooncake, built for the Kimi service, treats the ordinary memory and disks of the whole cluster as one large cache. A prompt read on Monday by one machine can be used on Tuesday by another.

It is worth it when loading is quicker than computing. For a 70B model that is true of a fast network or a good local disk, and rarely true of remote storage. llm-d’s project reports gains of more than tenfold from adding such layers under heavy reuse, with 250 users on four H100s. That case was chosen to show it. Yours will depend on how much your prompts repeat.

## Should you?

| Situation | Advice |
|---|---|
| One machine | No. Use chunked prefill |
| Short prompts, short answers | No |
| Long prompts, strict limits on both latencies, many machines | Yes, test it |
| Agents with long shared histories | Fix prefix routing first, then consider it |
| Ordinary Ethernet between machines | Not until the network changes |

The order matters. Prefix caching avoids work. Routing makes the cache hit. Splitting only arranges the work that is left. Take them in that order.

If you do, **Dynamo** and **llm-d** both handle it. They run vLLM, SGLang or, in Dynamo’s case, TensorRT-LLM as workers, move the notes, and adjust the pools as traffic changes.
