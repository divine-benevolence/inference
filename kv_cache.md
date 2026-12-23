---
title: The KV cache
dek: The model’s notes on everything said so far. They make decoding possible, and they decide how many people fit on a chip.
quiz:
  - q: A 70B model with 8 KV heads of width 128 and 80 layers keeps a 16-bit cache. How much per token?
    a: "2 (key and value) × 80 × 8 × 128 × 2 bytes = 327,680 bytes, or 320 KiB."
  - q: Why does putting today’s date and time at the top of a system prompt hurt?
    a: "Prefix caching matches from the first token. If the first line changes every minute, nothing after it can be reused."
  - q: Does paging the cache make each conversation smaller?
    a: "No. It stops memory being reserved and never used, so more conversations fit."
ten: |
  Imagine you are telling a long story with a friend, taking turns adding one word. Before each word you must remember the whole story. You could start again from the beginning every time. Or you could keep notes.

  The computer keeps notes. Its notes are very big, much bigger than the story. When its notebook is full, no one else can join until somebody leaves.
try: "Play the memory game ‘I went to market and bought…’ with a friend. First play normally. Then let one player write a list. Who gets further, and what does the list cost them?"
src: [vllm-paper, sglang-paper, gqa, mla, llama3, kivi]
---
## What is being kept

In attention, each token asks a question of every earlier token. The question is a **query**. Each earlier token offers a **key**, to be matched against, and a **value**, to be used if it matches.

Keys and values of old tokens never change. So the model saves them. Without the cache, making token 1,000 would mean processing the previous 999 again. With it, only the new token goes through the layers.

## How big is it?

<div class="eq">bytes per token = 2 · layers · KV heads · head width · bytes per number<small>The 2 is for one key and one value.</small></div>

For Llama 3.1 70B: 2 × 80 × 8 × 128 × 2 = 327,680 bytes, or **320 KiB for every token**. A conversation of 8,000 tokens needs 2.6 GB. That is a stack of notes about 80,000 times larger than the text it describes.

<div class="lab" data-lab="kvsize"></div>

At the default settings 34 conversations fit. Switch the weights to 4 bits and watch the space for conversations grow. This is a second, quieter benefit of quantization: it buys room for people.

## Making the notes smaller

**Share keys and values between heads.** Early models gave every attention head its own pair. **Grouped-query attention** lets several query heads share one. Llama 3.1 70B has 64 query heads and only 8 KV heads, an eightfold saving.

**Store a compressed form.** DeepSeek-V2 introduced **multi-head latent attention**, which keeps one small vector per token and rebuilds keys and values from it.

**Remember less.** Sliding-window layers keep only recent tokens. Many newer models mix a few full-attention layers with many cheaper ones.

**Use fewer bits.** An 8-bit cache is widely supported. Research such as KIVI has gone as low as 2 bits. Test long documents before you trust it, because small errors in old notes surface when the model needs to look far back.

The first three are decided when the model is trained. Only the last is yours to choose at deployment.

## Paging: stop reserving what you may not use

Early servers set aside space for the longest possible answer the moment a request arrived. Most answers are short, so most of the memory sat empty. The vLLM paper measured existing systems and found that only 20% to 38% of cache memory held real tokens.

Its fix, **PagedAttention**, borrows from operating systems. Cut the memory into small blocks, hand them out as tokens arrive, and keep a table of which block belongs to whom. Waste shrinks to the unfilled end of each last block.

<div class="lab" data-lab="paging"></div>

Bigger blocks waste more but mean less bookkeeping. Small ones, such as 16 tokens, are common.

## Sharing: never read the same thing twice

Blocks have a second use. If two requests start with the same 3,000 tokens, their first blocks are identical, so one copy can serve both. This is **prefix caching**. SGLang arranges the cache as a tree, which makes shared beginnings easy to find.

<figure class="plate" data-fig="radix"><figcaption>Seven questions’ worth of text, held once. A new question about contract A pays for six tokens and skips 21,000.</figcaption></figure>

It changes how you should write prompts:

- Put what never changes first: instructions, tools, long documents.
- Put what always changes last: the question, the time, the user’s name.
- Keep the order of documents and the formatting of JSON steady. One different token ends the match.

For an agent that sends its whole history at every step, almost all of each prompt is a repeat. A working prefix cache can be the difference between a usable product and an unaffordable one.

## When the notebook is full

An engine out of blocks has three choices. It can make new arrivals wait. It can **preempt**: throw out someone’s notes and recompute them later, which is vLLM’s default. Or it can move blocks to ordinary memory or disk and fetch them back, which tools such as LMCache and Mooncake do across many machines.

Preemption shows up as an answer that freezes in the middle. If your engine’s preemption counter climbs, you are letting too many people aboard.
