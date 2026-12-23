---
title: Batching and scheduling
dek: Sharing each pass between strangers is what makes inference affordable. Deciding who shares it, forty times a second, is the engine’s real job.
quiz:
  - q: What does continuous batching change, exactly?
    a: "The moment at which membership is decided. A static batch is fixed until its longest answer ends. A continuous one is reconsidered at every step."
  - q: Continuous batching is on, yet answers freeze whenever someone pastes a book. Why?
    a: "The book’s prefill is one very long pass, and everybody’s next token waits for it. Chunked prefill cuts it into pieces."
  - q: Why not set the batch limit as high as possible?
    a: "Each person’s cache must be read each step, so tokens slow down for everyone, and the cache may run out and force preemptions."
ten: |
  A bus that leaves with one passenger costs as much as a full one. So the bus waits a little and takes many people.

  But a normal bus makes everyone wait until the last stop before new people can get on. This bus is cleverer. It stops after every tiny lap. Anyone who is finished hops off, and someone new hops on straight away.
try: "With some friends, share one pencil sharpener. First do it in groups of four, where no new group may start until all four are done. Then let the next person step in as soon as a place is free. Time both."
src: [orca, vllm-paper, sarathi, vllm-opt]
---
## Why share at all

[Chapter 2](prefill_and_decode.md) showed that a decode step spends most of its time reading weights, whoever it is for. If one person is aboard, that read makes one token. With 32 aboard, it makes 32, in almost the same time.

On a B200 the floor for one Llama 3.1 8B step at 8 bits is about 1 ms. The batch decides whether that millisecond is worth one token or a hundred.

## Three policies

**Static batching** gathers a group, runs it to the end, then gathers another. It is how image classifiers are served, and it is fine when every job takes the same time. Answers do not. Short ones finish, and their seats stay empty until the longest is done.

**Continuous batching**, introduced by Orca in 2022, decides again at every step. A finished request leaves at once and a waiting one takes the seat. Every serious engine now does this.

It leaves one problem. A newcomer’s prompt must be read before its first token, and a long prompt means one long pass. Everybody else’s answer freezes while it runs.

**Chunked prefill**, from Sarathi-Serve, slices the long prompt and mixes one slice into each step alongside the decodes. The newcomer’s first token comes slightly later. Nobody freezes.

<div class="lab" data-lab="batch"></div>

Switch between the three with the same arrivals. Then lengthen the longest prompt and compare the last column.

## What the scheduler decides each step

An engine typically has a **token budget** for each step. It fills it in this order:

1. One token for every request already decoding.
2. Slices of prompts already being read.
3. New prompts, if there are free cache blocks.

A small budget keeps tokens smooth and makes new arrivals wait. A large one gets through prompts faster and makes the stream lumpy. In vLLM this is `--max-num-batched-tokens`, and it is the first setting to change when you care about one kind of latency more than the other. `--max-num-seqs` limits how many people may be aboard.

First come, first served is the usual queue. It is fair, and it lets one enormous request hold up twenty small ones. Priorities help when some traffic is a person waiting and some is an overnight job.

## The price of a full bus

Two things stop you from adding people for ever.

**Memory.** Every passenger brings a [cache](kv_cache.md). When blocks run out, somebody’s work is thrown away and redone.

**Speed for each person.** The step grows with the total cache that must be read. Past the crossing point it grows with arithmetic too. The chip’s total output goes up while each person’s stream slows down.

So there is no single best batch size, only a trade between the speed people feel and the cost you pay. [Chapter 15](measuring.md) draws that curve.

<div class="pitfall" markdown="1">
**Testing with one request tells you almost nothing.** An engine can be first at batch size 1 and last at 64. Measure at the number of simultaneous requests you expect, with prompts and answers of realistic length.
</div>
