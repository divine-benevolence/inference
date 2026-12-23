---
title: Serving and middleware
dek: One engine on one machine is a demo. This is what goes around it so that thousands of strangers can rely on it.
hero: routing
quiz:
  - q: Why is round robin a poor way to spread language-model requests?
    a: "Requests differ enormously in cost, so equal counts are not equal work. It also scatters related requests, so each copy reads the same text again."
  - q: Why is GPU utilisation a bad signal for autoscaling?
    a: "It reads close to 100% whenever anything is running. Queue length and cache use tell you whether people are waiting."
  - q: When do you need Kubernetes for this?
    a: "When you run several copies on several machines and want them replaced automatically. For one machine, a container that restarts itself is enough."
ten: |
  One lemonade stand is easy. Now imagine a hundred stands in a city. Someone must tell people which stand has the shortest line. Someone must open more stands on hot days and close them when it rains. Someone must notice when a stand has run out of lemons.

  None of those people make lemonade. But without them, you would stand in the wrong line all day.
try: "Next time you are in a supermarket, pick a queue. Did you choose the shortest line, or the one with the least shopping in it? Which was the better guess?"
src: [kserve, igw, llmd, llmd-v1, dynamo-readme, triton-server, tgi-readme, tail]
---
## Start smaller than you think

One machine, one engine, one container that restarts when it fails. vLLM, SGLang, TensorRT-LLM and llama.cpp all include a web server that speaks the OpenAI style of API. For an internal tool with a few dozen users, that can be the whole architecture.

Add a piece from below only when you can name the problem it solves.

## The first four additions

**A gateway**, when strangers or several teams use it: keys, limits, logs, and one address for many models.

**A second copy**, when a crash or an update must not be noticed.

**Metrics**, always. At least waiting requests, cache use, first-token time and time between tokens.

**Limits**, always. A maximum answer length, a maximum queue, and a deadline. A clear “busy, try again” is better than an answer that arrives after the person has gone.

## Routing by memory

With several copies, something has to choose. Ordinary load balancers count connections. That works for web pages, which all cost about the same. A language request may cost a thousand times more than its neighbour.

Better routers look at two things: how full each copy’s cache is, and whether it already holds the start of this prompt. The drawing above shows the second. With round robin, all three copies store all three documents. With a prefix-aware router, each document lives in one place, and three times as many fit.

The gains can be large when prompts share long beginnings. llm-d’s project reports about three times the throughput and half the first-token time on one such workload with Llama 3.1 70B on four MI300X. If your prompts have nothing in common, expect no gain.

On Kubernetes this idea has a standard form, the **Gateway API Inference Extension**. It lets a normal gateway ask a small “endpoint picker” which copy to use.

## The tools

| Tool | Best when |
|---|---|
| **KServe** | You run Kubernetes and want a model to be a resource with rollouts and autoscaling |
| **llm-d** | You run language models on Kubernetes, on mixed hardware, at a scale where routing and splitting matter |
| **NVIDIA Dynamo** | The same scale, mostly NVIDIA. Works with or without Kubernetes |
| **Ray Serve** | Your service is a Python pipeline of several models |
| **BentoML** | You want to package a model and its code into a service quickly |
| **Triton Inference Server** | You serve many non-language models: vision, speech, ranking |
| **Envoy, or a gateway built on it** | You need the front door |

Both Dynamo and llm-d sit above an engine and do not replace it. Dynamo’s own documentation says that for a single GPU the engine alone is enough.

## Why nobody runs at 95%

It is tempting to fill every chip. Queues punish it.

<div class="lab" data-lab="queue"></div>

One replica at 80% makes people wait four service times on average. Eight replicas at 80% make them wait about a quarter of one. A large shared pool can run hotter than many small private ones. This is most of why big providers are cheap.

## Scaling up is slow

A web server starts in a second. A 70B model must be fetched, loaded and warmed up, which takes minutes. So:

- Scale on **waiting requests** or **cache use**, not on GPU utilisation, which looks full even with one user.
- Start early. If a new copy takes four minutes, you need to act on the trend.
- Keep weights on a local disk and compiled kernels in the image.
- Scale down gently. Stop sending new requests and let the current answers finish.

## Failing politely

Long answers make failure awkward. If a copy dies halfway through, the person has already read half. Most systems start again and accept the cost. Some save the tokens so far and send them to another copy as part of the prompt.

Watch out for retries. When a service is slow, clients time out and ask again, and the work doubles just when there is no room. Allow each request one retry, and drop work whose client has gone.
