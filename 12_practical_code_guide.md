---
title: The runbook
dek: From nothing to a service you can defend, then what to check when it misbehaves.
quiz:
  - q: You start vLLM for a model with a 128K context and it runs out of memory. What is the quickest fix?
    a: "Set `--max-model-len` to the length you need. The engine must be able to hold at least one request of the maximum length."
  - q: Which two metrics would you put on a wall?
    a: "Requests waiting, and p95 time to first token. The first warns you, the second tells you that people have noticed."
  - q: The model answers well in the official demo and badly on your server. What do you check first?
    a: "The chat template and the sampling settings. Then the precision."
ten: |
  Pilots are very clever, but they still use a checklist before every flight. It is not because they forget how to fly. It is because on a busy day anyone can forget one small thing.

  This page is a checklist for people who look after computer brains. And when something goes wrong, it tells them where to look first, so that nobody panics.
try: "Write a checklist for leaving the house in the morning. Use it for three days. What did you have to add?"
src: [vllm-readme, vllm-opt, vllm-metrics, llamacpp-server, llamacpp-quant, llmcompressor, executorch-readme, ort, sglang-readme, trtllm-readme]
---
The commands were checked against the projects’ own documentation in December 2026. Version numbers are on [the Interchange](interchange.md). Flags change, so pin what you deploy.

## Route 1: a server in five minutes

```bash
uv pip install vllm
```

```bash
vllm serve Qwen/Qwen3-30B-A3B --max-model-len 16384 --api-key secret
```

```bash
curl http://localhost:8000/v1/chat/completions \
  -H "Authorization: Bearer secret" -H "Content-Type: application/json" \
  -d '{"model":"Qwen/Qwen3-30B-A3B","messages":[{"role":"user","content":"Can I bring my cello?"}],"max_tokens":200}'
```

Set `--max-model-len` on purpose. Everything else has reasonable defaults. In particular, older guides tell you to raise `--gpu-memory-utilization`. On NVIDIA and AMD, vLLM now measures free memory itself and uses what it safely can.

## Route 2: on your own machine

```bash
llama-server -hf ggml-org/gemma-3-4b-it-GGUF:Q4_K_M -c 8192
```

It places as many layers on the GPU as will fit and opens a chat page at port 8080. Use `-c` to limit the context, because the cache takes memory here too.

## Route 3: your own fine-tuned model, made smaller

1. Merge any LoRA adapter into the base weights, or serve it separately with `--enable-lora`.
2. Quantize with LLM Compressor, as in [chapter 10](06_quantization_to_deployment.md).
3. Serve the output folder: `vllm serve ./my-model-fp8`. The engine reads the scheme from `config.json`.
4. Compare twenty answers with the original.

## Route 4: into an application, without Python

Export to ONNX and load it with ONNX Runtime from C#, Java, C++ or JavaScript. Or, for a phone, export a `.pte` with ExecuTorch. [Chapter 12](10_edge_and_embedded.md) has the code.

## Route 5: a container

```yaml
services:
  llm:
    image: vllm/vllm-openai:v0.35.0      # pin it
    command: ["Qwen/Qwen3-30B-A3B", "--max-model-len", "16384"]
    volumes: ["./models:/root/.cache/huggingface", "./vllm-cache:/root/.cache/vllm"]
    ports: ["8000:8000"]
    ipc: host
    restart: unless-stopped
    healthcheck: { test: ["CMD", "curl", "-f", "http://localhost:8000/health"], start_period: 10m }
    deploy: { resources: { reservations: { devices: [{ driver: nvidia, count: 1, capabilities: [gpu] }] } } }
```

The two volumes keep downloaded weights and compiled kernels between restarts. Without them each restart starts from nothing. The long `start_period` stops the health check from killing a model that is still loading.

## What to watch

vLLM publishes these at `/metrics`:

| Metric | Worry when |
|---|---|
| `vllm:num_requests_waiting` | It stays above zero |
| `vllm:kv_cache_usage_perc` | It sits near 1 |
| `vllm:num_preemptions` | It rises at all |
| `vllm:time_to_first_token_seconds` | p95 passes your promise |
| `vllm:inter_token_latency_seconds` | p99 is many times the median |
| `vllm:prefix_cache_hits` ÷ `vllm:prefix_cache_queries` | It falls suddenly: somebody changed the prompt |

## When it misbehaves

<div class="lab" data-lab="triage"></div>

## Five settings, in order

Change one at a time and measure in between.

1. **Maximum length.** Lower it to what you need.
2. **Precision.** FP8 if the chip has it.
3. **Token budget per step** (`--max-num-batched-tokens`). Up for throughput, down for smoothness.
4. **People at once** (`--max-num-seqs`). Down if you see preemptions.
5. **Speculative decoding.** Last, and only if the server is not full.

<div class="pitfall" markdown="1">
**Do not put a bare engine on the internet.** These servers are built to be fast, not to face strangers. Put a gateway with TLS, keys and limits in front, and load models only from publishers you trust.
</div>
