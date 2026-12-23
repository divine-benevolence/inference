---
title: Edge and embedded
dek: No queue, no batch, no network. One user, a battery, and a memory budget that may be smaller than this page.
quiz:
  - q: Why is batching nearly useless on a phone?
    a: "There is only one person. The usual way of sharing each read of the weights is gone, so smaller weights are the main lever left."
  - q: Your phone runs a model at 20 tokens a second in a demo and 9 after three minutes. What happened?
    a: "It got hot and slowed itself down. Always measure for several minutes."
  - q: Why do NPU compilers insist on fixed shapes?
    a: "Memory is planned completely before the model runs. Without a fixed shape there is nothing to plan."
ten: |
  Big computer brains live in giant buildings far away. But sometimes you want a small one that lives in your watch, your toy or your doorbell.

  It has to be tiny. It cannot use much battery. It cannot get hot. The good part is that it works on a mountain with no internet, and what you say never leaves your pocket.
try: "Pack for a week using only your school bag. What did you leave out? What did you fold smaller? That is what people do to a model before it goes on a phone."
src: [executorch-readme, litert-readme, mlx, llamacpp, tflm, vela, drpai, thor, m5]
---
## Why bother

There are four good reasons to run a model on the device: privacy, no waiting for a network, no bill for each question, and working where there is no signal. If none applies, a server will be easier and better.

## Speed in one division

With one user, the [arithmetic of decode](prefill_and_decode.md) becomes very simple.

<div class="eq">tokens per second ≤ memory bandwidth / model size<small>A 4B model at 4.5 bits is 2.25 GB. A phone reading 77 GB/s can make at most 34 tokens a second.</small></div>

<div class="lab" data-lab="pocket"></div>

Note how close the laptop and phone are. An ordinary laptop’s memory is only a little faster. Apple’s larger chips stand out because they use a much wider memory bus.

## Four sizes of small

**Laptops and desktops.** llama.cpp, Ollama and LM Studio on anything. MLX on Apple silicon. OpenVINO on Intel laptops with an NPU. A 4-bit model that fits in about 70% of memory is comfortable.

**Phones.** The usual path is ExecuTorch from PyTorch, or LiteRT from Google, handing work to the phone’s NPU. ExecuTorch ships in Instagram and WhatsApp. LiteRT is the new name for TensorFlow Lite, and LiteRT-LM adds the token loop. Core ML is the public way to Apple’s Neural Engine. Qualcomm’s own SDK gives the most control on Snapdragon. Both platforms also offer a built-in system model, which costs your app nothing to download.

**Robots, cars and cameras.** NVIDIA’s Jetson runs the ordinary CUDA stack at 40 to 130 watts, and Jetson Thor carries 128 GB. Other parts come with their own compilers. Renesas’s RZ/V uses DRP-AI, a processor that rewires itself between layers, programmed through a version of TVM. NXP’s i.MX parts use its eIQ tools, and several contain Arm’s Ethos-U.

**Microcontrollers.** Kilobytes to a few megabytes. Not chat, but “did someone say the wake word?” or “is this motor vibrating oddly?” LiteRT for Microcontrollers and ExecuTorch both run here. For Arm’s Ethos-U NPU, a compiler called Vela turns a quantized file into commands.

## The usual path

```python
import torch
from executorch.exir import to_edge_transform_and_lower
from executorch.backends.xnnpack.partition.xnnpack_partitioner import XnnpackPartitioner

ep = torch.export.export(model.eval(), (example,))
prog = to_edge_transform_and_lower(ep, partitioner=[XnnpackPartitioner()]).to_executorch()
open("model.pte", "wb").write(prog.buffer)
```

The **partitioner** decides which parts go to which hardware. Swap it to aim at a different chip. Whatever it cannot place stays on the CPU, and as [chapter 7](04_runtimes_and_backends.md) shows, too many leftovers ruin everything.

## What is different down here

**Integers all the way.** Many NPUs have no floating-point unit. Weights, activations and even the activation functions become 8-bit integers and lookup tables. Expect to calibrate carefully, or to train with quantization in mind.

**Fixed shapes.** NPUs plan every byte in advance. A language model is exported twice, once to read a block of, say, 128 tokens and once to write a single one, sharing the same weights.

**Peak memory, not total.** On a microcontroller the largest pair of layers must fit in RAM together. Weights can stay in flash. One wide early layer can sink a design whose total looks fine.

**Heat.** Phones slow down after a minute or two. Report the speed after five.

**Energy.** Reading memory costs far more than arithmetic. Fewer bits and smaller models save battery for the same reason that they save time.

## Before you promise anything

1. Export the architecture with random weights and run it through the vendor’s compiler. Do this before training.
2. Read the list of operations that fell back to the CPU.
3. Time it on the oldest device you must support, after it is warm.
4. Measure the size of the download. People delete large apps.
