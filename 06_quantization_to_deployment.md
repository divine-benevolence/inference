---
title: From quantized model to production
dek: You have made the model smaller. Six steps stand between that file and people using it.
hero: stations
quiz:
  - q: You serve on H100s. Should you choose FP8 or INT4 weights?
    a: "Start with FP8. The chip has native FP8 arithmetic and the loss is usually tiny. Go to 4-bit weights if the model does not fit, or if you serve few people at once and care most about speed for each."
  - q: Why is calibration data needed for activations but not always for weights?
    a: "Weights are in the file, so you can look at them. Activations only exist when text goes through, so you need text like your users’ to see their range."
  - q: Perplexity barely moved. Are you done?
    a: "No. Perplexity averages over easy words. Test the tasks you care about, long documents, and answers that must follow a format."
ten: |
  You have squashed a big suitcase so it fits on the plane. Good. But before you travel you should open it and check that nothing broke.

  Shake it. Open it. Wear one of the shirts. Take a short trip first. Only then go on the long holiday. Making a computer brain smaller is the squashing. The checking takes longer than the squashing, and it is the part that matters.
try: "Draw a picture with 16 colours. Now copy it using only 4. Which parts still look fine? Which part did you wish you had kept an extra colour for?"
src: [gptq, awq, smoothquant, llmint8, llmcompressor, vllm-quant, autoawq, modelopt, lmeval, nv-blackwell]
---
This chapter is about delivery. For how the methods work, see the companion [Quantization guide](https://divine-benevolence.github.io/quantization/).

## Choose the scheme from the chip upwards

The right number format is the one your chip multiplies directly, unless the model will not fit.

| You have | Start with | Then consider |
|---|---|---|
| H100, H200, MI300X | FP8 weights and activations | INT4 weights, 16-bit activations, if memory is short |
| B200, B300, Rubin | FP8 | NVFP4 for weights and activations |
| MI355X, MI455X | FP8 | MXFP4 |
| Older GPUs (A100, L4) | INT8 or INT4 weights | |
| Laptop or desktop | GGUF `Q4_K_M` | `Q5_K_M` or `Q8_0` if there is room |
| Phone or embedded NPU | INT8 throughout, or whatever the vendor’s compiler accepts | INT4 weights |

Shorthand such as **W4A16** means 4-bit weights with 16-bit activations. That kind saves memory and speeds up small batches, but the arithmetic still runs in 16 bits. **W8A8** and **FP8** also make the arithmetic itself faster, which matters for prefill and big batches.

## The methods in one paragraph each

**Plain rounding** is good enough for FP8 on most large models. Try it first, because it takes minutes.

**GPTQ** rounds weights one column at a time and adjusts the rest to cancel the error it has just made. It needs sample text.

**AWQ** finds the channels where activations are large and scales those weights up before rounding, so they lose less.

**SmoothQuant** moves some of the difficulty from spiky activations into the weights, which makes 8-bit activations workable.

**Quantization-aware training** lets the model practise with rounding switched on. It gives the best results at 4 bits and below, and costs a training run.

Two well-known tools have retired. AutoAWQ is officially deprecated and AutoGPTQ has had no release since 2024. If a tutorial starts with either, look for a newer one. Their successors are LLM Compressor, GPTQModel and NVIDIA Model Optimizer.

## The outlier problem

Weights are well behaved. Activations are not: a few channels hold values tens of times larger than the rest. One scale must cover them all, so either the giants are cut off or everyone else is squeezed into two or three levels.

<div class="lab" data-lab="clip"></div>

This is why activations are often left at 16 bits when weights go to 4, and why floating formats like FP8 and NVFP4, whose steps grow with the value, cope better than plain integers.

## Making the file

```python
from transformers import AutoModelForCausalLM, AutoTokenizer
from llmcompressor import oneshot
from llmcompressor.modifiers.quantization import QuantizationModifier

name = "Qwen/Qwen3-30B-A3B"
model, tok = AutoModelForCausalLM.from_pretrained(name), AutoTokenizer.from_pretrained(name)
recipe = QuantizationModifier(targets="Linear", scheme="FP8_BLOCK",
                              ignore=["lm_head", "re:.*mlp.gate$"])
oneshot(model=model, recipe=recipe)
model.save_pretrained("qwen3-fp8"); tok.save_pretrained("qwen3-fp8")
```

Notice the `ignore` list. The final layer and the router of a mixture-of-experts model are small, and unusually sensitive. Leaving them alone costs almost nothing.

For 4 bits, use a `GPTQModifier` or `AWQModifier` with a few hundred samples of text. The samples should look like your traffic: your language, your chat template, your typical length. Calibrating a coding model on encyclopedia articles is a common and avoidable mistake.

## Before anyone uses it

1. **Baseline.** Score the original through the same engine and the same prompts. Published numbers come from another setup.
2. **Look at it.** Read twenty answers yourself. Broken templates are obvious to a person and invisible to an average.
3. **Score it.** Use your own task first, then a public set through `lm-eval`. Include one long-document test and one that must produce valid JSON.
4. **Load-test it.** Use real lengths at the real request rate. See [chapter 15](measuring.md).
5. **Release it to 1%.** Compare complaints, retries and answer lengths. A damaged model often shows itself by rambling.
6. **Keep the old one ready.** Rolling back should take a minute.

<div class="note" markdown="1">
**How much loss is acceptable?** Measure the noise before you judge the change. Run the original twice with different seeds. If the two runs differ by half a point, a half-point drop means nothing, and you need more questions.
</div>
