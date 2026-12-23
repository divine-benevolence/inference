---
title: Runtimes and backends
dek: One line of code says “multiply these”. Something has to decide which of a dozen ways to do it, on which chip.
hero: dispatch
quiz:
  - q: What is the difference between a runtime and an engine?
    a: "A runtime executes one graph once. An engine calls it again and again, choosing requests and managing the cache between calls."
  - q: Your phone model has one operation that the NPU cannot run. Why might the whole model become three times slower?
    a: "If that operation appears many times, the graph is cut into many pieces, and each cut means copying data between processors."
  - q: What does an execution provider do in ONNX Runtime?
    a: "It tells the runtime which parts of the graph it can handle, compiles those for its hardware, and leaves the rest to others."
ten: |
  You tell a taxi driver, “Take me to the zoo.” You do not say when to turn the wheel. The driver knows the roads, and in another city a different driver knows different roads.

  A runtime is the driver. You say what sum you want. It knows the roads inside this particular chip.
try: "Write instructions for drawing a house, in five steps. Give the same five steps to two people. Compare the drawings. Which decisions did they make that you never mentioned?"
src: [ort, openvino, pt2, executorch-readme, onnx, llamacpp]
---
## What a runtime does

Take a model’s graph: a list of operations and what feeds into what. A **runtime** puts them in order, finds memory for each result, frees it when nobody needs it any more, and calls the right **kernel** for each step. The set of kernels for one kind of hardware is a **backend**.

When you write `W @ x` in PyTorch, a dispatcher looks at where the tensors live and what type they are. From there the same line can end in very different machinery, as the drawing shows.

## The main families

**CUDA.** NVIDIA’s driver, language and libraries: cuBLAS and cuDNN for common kernels, NCCL for talking between GPUs. Most inference code is written here first.

**ROCm and HIP.** AMD’s equivalent. HIP copies CUDA’s style so closely that code is mostly translated by a script. What does not translate is tuning. A kernel shaped for one chip’s caches is rarely best on another’s.

**CPU libraries.** oneDNN for x86 and KleidiAI for Arm. Recent server CPUs have matrix units of their own (AMX, SME2), and are respectable for small models or for overflow.

**Metal, Vulkan, WebGPU.** The routes to Apple GPUs, to almost any GPU, and to GPUs through a browser. llama.cpp uses the first two. WebGPU now runs small models inside a web page.

## ONNX Runtime

Sometimes the program that trained the model should not be the program that ships it. **ONNX** is a neutral file for the graph, and **ONNX Runtime** runs it from C++, C#, Java, JavaScript or Python.

Its central idea is the **execution provider**. Each provider (TensorRT, OpenVINO, QNN, Core ML, DirectML, plain CPU) is asked in order which parts of the graph it can take. The first to claim a piece gets it.

```python
import onnxruntime as ort
s = ort.InferenceSession("model.onnx",
        providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
out = s.run(None, {"input": x})
```

It is a strong choice for classifiers, embeddings, speech and vision, and for applications not written in Python. For large language models its GenAI package adds the token loop, but new architectures reach vLLM and llama.cpp sooner.

## TensorRT and OpenVINO

Both compile a graph ahead of time for their maker’s hardware. **TensorRT** picks and fuses kernels by timing them on your actual GPU, which is why its builds are slow and tied to that GPU type. **OpenVINO** does the same service for Intel CPUs, GPUs and laptop NPUs. For a fixed vision model, either usually beats running PyTorch directly.

## When the graph breaks into pieces

NPUs are fast at the operations they were built for and cannot run anything else. The runtime cuts the graph wherever support ends and sends the odd piece to the CPU. Each cut means waiting, copying and often changing number formats.

<div class="lab" data-lab="partition"></div>

Notice that one unsupported operation used once near the end is nearly harmless. The same operation used after every layer is a disaster. Before you fine-tune a model for a device, run the untrained shape of it through the device’s compiler and read the report. Replacing HardSwish with ReLU costs a little accuracy in training and can be the largest speed-up of the whole project.

## Three habits

- **Print what was used.** Every runtime can log which provider or kernel ran each node. Silent fallback to the CPU is the most common cause of “the accelerator is slow”.
- **Warm up.** The first calls compile kernels and allocate memory. Leave them out of your timing.
- **Pin versions.** Driver, runtime, compiler and model file make a set. Upgrade them together and test once.
