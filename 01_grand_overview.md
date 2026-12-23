---
title: Seven floors
dek: A model file cannot answer anyone. This is the software and hardware that lets it, from the web request down to the multiplier.
hero: floors
quiz:
  - q: Your model is fast on one machine and slow on another with the same GPU. Which floors would you look at first?
    a: "Two, three and four. The silicon is the same, so the difference lies in which kernels were compiled for it, how the runtime schedules them, and how many requests the engine puts together."
  - q: Why can the same answer cost ten times more to make at 3 a.m. than at noon?
    a: "At noon the chip is shared by many people, so each full read of the weights makes many tokens. At night it may make one. The rent is the same."
  - q: Is Kubernetes an inference engine?
    a: "No. It starts, stops and connects containers on floors 5 and 6. Something inside the container still has to run the model."
ten: |
  A computer brain is stored in a huge file, like a recipe book with billions of numbers. The book cannot cook. You need a kitchen.

  The kitchen has seven floors. At the top, someone takes your order. In the middle, cooks decide which orders to make together. At the bottom, a machine chops very fast. If dinner is late, you have to find out which floor is slow.
try: "Pick a toy that takes several people to make and post to you. List everyone who touched it, from the person who took the order to the machine that shaped the plastic. How many floors did you find?"
src: [vllm-paper, llama3, roofline, vllm-readme]
---
Training makes a file. For Llama 3.1 70B in 16-bit numbers, that file holds 141 GB and does nothing at all. **Inference** is everything needed to turn it into answers: reading a question, producing words, doing so for thousands of people at once, at a price someone will pay.

People often describe this as “running the model”, as if it were one thing. It is at least seven, usually written by different teams, and most confusion about tools comes from comparing two that live on different floors.

## One request, going down

Suppose someone sends 2,000 tokens of text and wants about 300 back.

**Floor 6, the gateway**, checks the key, the rate limit and the model name. It costs a few milliseconds and no GPU time.

**Floor 5, serving**, picks one of several identical copies of the model. If a copy has already read the same opening text, going there can save most of the work.

**Floor 4, the engine**, turns text into tokens, holds the queue, and decides at every step which requests run together. It also manages the memory where conversations are kept. This is where [vLLM, SGLang, TensorRT-LLM and llama.cpp](03_inference_engines.md) live.

**Floor 3, the runtime**, runs the model’s operations in order and hands out memory for their results.

**Floor 2, compilers and kernels**, supplies the small programs that do each operation. A good kernel and a careless one can differ several times in speed on the same chip.

**Floor 1, the driver**, turns “run this” into commands the hardware accepts.

**Floor 0, silicon**, multiplies and adds.

The result, one score for each word in the vocabulary, comes back up to the engine. The engine picks a token, sends it out, and starts again for the next one.

## Where the time goes

Try this before reading on. It uses only two facts about the chip: how fast it calculates and how fast it reads its own memory.

<div class="lab" data-lab="budget"></div>

At the default settings the first token arrives after about 32 ms, and the other 300 take around 0.74 s. Reading 2,000 tokens is quick. Writing 300 is slow. [Chapter 2](prefill_and_decode.md) explains why, and nearly every technique in this guide attacks one half or the other.

## Which floor is it?

When something goes wrong, find the floor before touching a setting.

| What you see | Look on |
|---|---|
| Rejected or stuck before any model work | 6, gateway |
| One copy drowning while others idle | 5, serving |
| Slow first token, smooth after that | 4, the queue or the cache |
| Slow even for a single user on an empty machine | 2 and 3, kernels and runtime |
| Fluent nonsense | 4, the prompt template; or 2, a bad quantized kernel |
| Crash naming an address or an “Xid” | 1 and 0, driver and chip |

## Tools rarely stay on one floor

llama.cpp brings its own kernels, runtime, engine and web server. That is why it installs in a minute, and why it is harder to swap out one part. NVIDIA Dynamo touches only floor 5 and expects you to bring an engine. Neither is better. They answer different questions.

[The Interchange](interchange.md) draws every tool in this guide against the floors it covers.

<div class="note" markdown="1">
**If you train or quantize models.** Your work ends as a file, and the file is a promise that floor 2 must keep. A clever 3-bit format with no fast kernel will be smaller and slower. Before choosing a format, ask which engine has a kernel for it on which chip. [Chapter 10](06_quantization_to_deployment.md) follows that route from start to finish.
</div>
