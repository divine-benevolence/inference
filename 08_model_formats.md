---
title: Model formats
dek: What is inside the file, why there are so many kinds, and why a perfect-looking file can still talk nonsense.
hero: bytes
quiz:
  - q: Why is a pickle file (.bin, .pt) a security risk?
    a: "Loading it can run any code the author put inside. safetensors holds only a header and numbers, so there is nothing to run."
  - q: You have a GGUF file and want to serve it to 500 people. What should you do?
    a: "Go back to the original safetensors release, or a version quantized for your engine. Converting a compressed file into another compressed file adds errors twice."
  - q: Two tools both write 4-bit weights. Why can one not read the other’s file?
    a: "They may differ in group size, in where scales are kept, in the order of nibbles, and in whether zero is stored. The bit width is the least of it."
ten: |
  A story can be a paper book, a sound recording or a film. The story is the same, but you cannot put a book in a CD player.

  Model files are like that. The numbers inside are nearly the same, but each player wants them packed its own way. If you pack them slightly wrong, the player may still play, and out comes gibberish.
try: "Invent a secret code in which A is 1, B is 2 and so on. Write a word and give it to a friend, but tell them A is 0. What word do they get?"
src: [safetensors, gguf, onnx, executorch-readme, litert-readme, llmcompressor, llamacpp-quant]
---
## Weights, graph, or both

Every format answers one question first: does it store only the numbers, or also what to do with them?

**Weights only.** safetensors holds named arrays. The program must already know the architecture, which is why engines add support model by model.

**Weights and a recipe name.** GGUF adds enough description (“this is a Llama with 80 layers”, plus the tokenizer and chat template) for one program to run it from one file.

**The whole graph.** ONNX, `.pte`, `.tflite` and Core ML files contain the operations themselves. Any runtime that knows those operations can run the model, even one invented yesterday.

## The ones you will meet

<div class="tw w" markdown="1">

| Format | Holds | Opened by | Remember |
|---|---|---|---|
| **safetensors** | Weights | vLLM, SGLang, TensorRT-LLM, PyTorch | The default for sharing. Safe to load, quick to map |
| **GGUF** | Weights, tokenizer, settings | llama.cpp, Ollama, LM Studio | One file. Mixes bit widths layer by layer |
| **ONNX** | Graph and weights | ONNX Runtime, TensorRT, OpenVINO | A bridge between frameworks |
| **torch.export** `.pt2` | Graph and weights | PyTorch, ExecuTorch | The starting point for PyTorch’s own exports |
| **.pte** | Compiled plan and weights | ExecuTorch | Made for one device type |
| **.tflite** | Graph and weights | LiteRT | Phones and microcontrollers |
| **Core ML** `.mlpackage` | Graph and weights | Apple’s frameworks | The door to the Neural Engine |
| **TensorRT engine** | Machine-specific plan | TensorRT | Tied to a GPU type and version. Rebuild, do not share |
| **pickle** `.bin` `.pt` | Any Python object | PyTorch | Can run code when loaded. Avoid from strangers |

</div>

## Why safetensors won

It is a length, a JSON header and then raw numbers. That simplicity gives two things. Nothing in it can execute. And the numbers can be mapped straight from disk into memory without being parsed, so 100 GB loads as fast as the disk can read.

Large models are split into several files, with an index that says which tensor is where.

## Quantized files: the small print

A quantized tensor is never only small integers. It needs scales, sometimes zero points, a rule for which weights share a scale, and an agreed way of packing.

<div class="lab" data-lab="pack"></div>

In safetensors these choices live in `config.json`, under `quantization_config`. The **compressed-tensors** layout, written by LLM Compressor, tries to describe them all in one consistent way. GPTQ and AWQ files from older tools have their own layouts, and engines keep special code for each.

In GGUF the choice is a type for each tensor. Names such as `Q4_K_M` mean: about 4 bits, the “K” family of nested blocks, the medium mixture, where the more sensitive layers get more bits. An **importance matrix**, measured from sample text, helps it decide where rounding hurts least.

<div class="pitfall" markdown="1">
**A file that loads is not a file that works.** If nibbles are swapped or scales are applied along the wrong axis, shapes still match and no error appears. Always compare a few outputs with the original model before you go further.
</div>

## Converting

Go out from the original, once.

```bash
python convert_hf_to_gguf.py ./my-model --outfile my-model.gguf
llama-quantize my-model.gguf my-model-Q4_K_M.gguf Q4_K_M
```

```python
ep = torch.export.export(model, (example,))        # a clean graph
onnx_program = torch.onnx.export(model, (example,), dynamo=True)
onnx_program.save("model.onnx")
```

If export fails, the cause is usually Python that depends on the data, such as an `if` on a tensor’s value. Rewrite that part. If it succeeds, run both versions on the same inputs and look at the largest difference, not the average.
