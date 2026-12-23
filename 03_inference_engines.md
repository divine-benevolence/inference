---
title: Inference engines
dek: The loop that never stops. What an engine does between one token and the next, and how the four main ones differ.
hero: engloop
quiz:
  - q: Name three jobs of an engine that a plain PyTorch loop does not do.
    a: "Admitting and removing requests at every step, managing the cache in shared blocks, and streaming tokens back while other requests run. Structured output and prefix reuse are two more."
  - q: Why is TGI missing from the recommended list?
    a: "Hugging Face has put it in maintenance mode and points new users to vLLM, SGLang, llama.cpp and MLX."
  - q: You have one laptop, one user and a 4-bit file. Which engine?
    a: "llama.cpp, or something built on it such as Ollama. On a Mac, MLX is also a good choice. Datacentre engines earn their complexity from many simultaneous users."
ten: |
  Think of a busy sandwich shop. Someone at the door lets people in. Someone decides whose sandwich to work on. The cook makes one layer for everybody at the same time. Then each person gets their next layer, and anyone with a finished sandwich leaves.

  That circle goes round many times a second. An engine is the person who keeps the circle turning and never lets the cook stand idle.
try: "Run a pretend shop with three friends. One takes orders, one cooks and one serves. Do it with all jobs done by one person, then with three people. Where does the line get stuck?"
src: [vllm-readme, vllm-paper, sglang-readme, sglang-paper, trtllm-readme, llamacpp, tgi-readme, orca]
---
You can run a language model with ten lines of PyTorch. It will serve one person at a time, forget everything between requests, and leave the chip idle whenever Python is thinking. An **engine** is what you get when you fix all of that.

## The loop

Every engine repeats the circle above. The parts that separate a good one from a slow one are mostly not the forward pass.

**Hiding the CPU.** A step on a fast chip can take 5 ms. If choosing the next batch takes 2 ms of Python and the chip waits for it, almost a third of your money is gone. Modern engines plan step *n + 1* while step *n* is still running.

**Structured output.** If the answer must be valid JSON, the engine works out which tokens are legal at each point and masks out the rest. Libraries such as XGrammar and llguidance do this in the shadow of the forward pass, so it costs very little.

**Many adapters, one model.** Different customers’ LoRA adapters can share a base model within the same batch.

**Splitting across chips.** Models too big for one device are cut across layers’ width (tensor parallel), across depth (pipeline parallel) or across experts.

## vLLM

The most widely used open engine. It began as the reference code for PagedAttention and now supports more than 200 model architectures on NVIDIA, AMD, Intel and CPU, with TPU, Gaudi, Ascend and Apple silicon through plugins.

Choose it when you want new models quickly, a wide choice of hardware, and other people who have already met your problem. It offers OpenAI-style, Anthropic-style and gRPC interfaces from the same server.

```bash
vllm serve Qwen/Qwen3-30B-A3B --max-model-len 32768
```

## SGLang

A close rival, reaching version 1.0 in December 2026. Its founding idea was RadixAttention, the tree of shared prefixes from [chapter 3](kv_cache.md), and it has kept its attention on workloads with many related calls: agents, tree search, and generating samples for reinforcement learning. It also serves image and video diffusion models.

```bash
python -m sglang.launch_server --model-path Qwen/Qwen3-30B-A3B --port 30000
```

vLLM and SGLang trade places in benchmarks from month to month and borrow each other’s ideas. If both support your model, test both with your own traffic.

## TensorRT-LLM

NVIDIA’s engine. Older guides describe a slow step where the model is compiled into a fixed file. Since version 1.0 that is gone. It is now a PyTorch program with NVIDIA’s own kernels, and it is often first to use a new NVIDIA chip’s features, such as the FP4 formats on Blackwell.

```bash
trtllm-serve "nvidia/Llama-3.3-70B-Instruct-FP8"
```

Choose it when you run only NVIDIA hardware and will spend time tuning for the last part of the performance.

## llama.cpp

A different animal. Plain C and C++ with few dependencies, its own kernels for CPUs, Apple, NVIDIA, AMD, Intel and Vulkan, and one file per model. It can also split a model between a GPU and ordinary memory, so a machine too small for a model can still run it, slowly.

```bash
llama-server -hf ggml-org/gemma-3-4b-it-GGUF
```

It serves several users if asked, but its home is one person and one machine. Ollama and LM Studio make it friendlier.

## Side by side

<div class="tw w" markdown="1">

| | vLLM | SGLang | TensorRT-LLM | llama.cpp |
|---|---|---|---|---|
| Home ground | Any datacentre | Agents, RL, large clusters | NVIDIA only | One machine, one person |
| Hardware | Widest in the datacentre | NVIDIA, AMD, Intel, TPU, Ascend, Apple | NVIDIA | Nearly everything |
| Files | safetensors | safetensors | safetensors | GGUF |
| Quantized formats | FP8, INT8, INT4, NVFP4, MXFP4, GGUF | FP8, INT4, FP4 | FP8, NVFP4, INT4 | 2 to 8 bits, many mixtures |
| Splits prefill and decode | Yes | Yes | Yes | No |
| Written in | Python, C++ | Python, Rust, C++ | Python, C++ | C, C++ |

</div>

**What about TGI?** Hugging Face’s Text Generation Inference was one of the first good servers. It is in maintenance mode, and its own page now recommends the other engines. Do not start a new project on it.

## Choosing in a minute

1. One user on their own machine: **llama.cpp**, or **MLX** on a Mac.
2. A phone or a device: neither of these. See [chapter 12](10_edge_and_embedded.md).
3. A service with many users: start with **vLLM**.
4. Mostly agents or RL sampling: test **SGLang** beside it.
5. All NVIDIA, large volume, a team to tune it: test **TensorRT-LLM** too.

Changing later is easier than it looks. They all speak the same web API and, llama.cpp apart, read the same files. Write your application against the API and keep the engine replaceable.
