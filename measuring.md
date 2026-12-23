---
title: Measuring speed and cost
dek: “Tokens per second” can mean four things. Pick the one your users feel, and the one your bill is made of.
hero: pareto
quiz:
  - q: A server claims 10,000 tokens a second. What do you ask next?
    a: "In total or for each person? With how many at once? How long were the prompts and answers? Does it count the prompt’s tokens? Which precision? What was the p99 first-token time?"
  - q: Why must a load test send requests at a fixed rate, and not wait for each answer first?
    a: "If the tester waits, a slow server receives fewer requests and looks better than it is. Real people do not queue politely behind your test script."
  - q: Your chip is full 40% of the day. How does cost per token compare with a full one?
    a: "It is 2.5 times higher, because you pay rent for all the hours and make tokens in 40% of them."
ten: |
  If ten children run a race, you could say “the average time was one minute.” But maybe nine ran very fast and one fell over and took five minutes. The average hides the one who fell.

  When we test a computer, we also look for the ones who fell over. We ask: how long did the slowest people wait? Those are the ones who will not come back.
try: "Time how long your kettle or microwave takes, five times. Write down the middle time and the slowest one. Which would you tell a hungry friend?"
src: [aiperf, guidellm, inferencex, amd-perf, tail, tokenomics, vllm-metrics, distserve]
---
## Four numbers

**Time to first token (TTFT).** From pressing enter to seeing something. It includes the queue and the prefill.

**Time between tokens (ITL, or TPOT for the average).** How smooth the stream is. People read around five words a second, so 100 ms is comfortable and 30 ms feels instant. Agents have no such limit. They want everything as fast as possible.

**Throughput.** Tokens per second for the whole machine. This decides your cost.

**Goodput.** Requests per second that met your targets. This decides whether the cost was worth it.

The middle two pull against each other, which is what the curve above shows. Each dot is a batch size for one model on one chip, computed from the floors in [chapter 2](prefill_and_decode.md) with an allowance for overhead. Move left and the chip earns more while each person waits longer. Every point on the line is a legitimate choice. Points below it are waste.

When someone shows you a single figure, ask where on the curve it sits. Public dashboards such as SemiAnalysis’s InferenceX draw the whole line, updated as software changes. Vendors tend to quote the end that flatters them.

## Look at the tail

<div class="lab" data-lab="tails"></div>

Report the median, p95 and p99. The mean falls between two groups of people and describes neither. And tails multiply: a page or an agent that makes 20 calls will meet the slowest 1% about 18% of the time.

## A fair test

1. **Use your own shape.** Take prompt and answer lengths from real logs. If you must invent them, vary them.
2. **Send at a rate.** Let requests arrive at random times at, say, five a second, whether or not earlier ones have finished.
3. **Sweep the rate** from idle to breaking point. The knee is what you are looking for.
4. **Mind the cache.** Repeating one prompt measures your prefix cache. Decide whether that is what you want.
5. **Fix the answer length**, or one model will look faster by saying less.
6. **Warm up, then run for several minutes.**

Two good tools do this against any OpenAI-style server:

```bash
guidellm run \
  --backend kind=openai_http,target=http://localhost:8000 \
  --profile kind=sweep \
  --constraint kind=max_duration,seconds=30 \
  --data kind=synthetic_text,prompt_tokens=1000,output_tokens=250
```

```bash
aiperf profile --model my-model --url http://localhost:8000 \
  --endpoint-type chat --streaming --request-count 200
```

AIPerf replaces NVIDIA’s older genai-perf, which many tutorials still mention.

## What it costs

<div class="eq">$ per million tokens = price per hour / (tokens per second × 3,600 × share of time busy) × 1,000,000</div>

A chip at $4 an hour making 4,000 tokens a second costs $0.28 per million if it is always full. At 40% it costs $0.69.

<div class="lab" data-lab="cost"></div>

This is why renting tokens from a provider is often cheaper than running your own chip, even with the provider’s profit added. They fill the empty hours with other people. Owning wins when your traffic is large and steady, when data may not leave, or when you need a model nobody hosts.

Prompt tokens cost far less to process than answer tokens, and cached ones less still. Price lists reflect this. When you compare options, use your own mix.

## Do not forget the answer

A faster server with worse answers is not faster. Keep a small quality test running next to every speed test, with the same settings. Several “breakthroughs” have turned out to be a changed chat template or a shorter reply.
