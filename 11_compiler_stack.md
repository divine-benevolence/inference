---
title: The compiler stack
dek: Between your Python and the chip, compilers join operations together so that data stays close to the multipliers.
hero: lowering
quiz:
  - q: Fusing two operations saves no arithmetic. What does it save?
    a: "A trip to memory. The result of the first stays in a register or cache instead of being written out and read back."
  - q: Why does a compiled model sometimes pause for a minute in the middle of the day?
    a: "It met a new input shape and recompiled. Limit the shapes, pad to a few sizes, or mark the changing dimension as dynamic."
  - q: What is the difference between Triton the language and Triton the server?
    a: "The language is for writing GPU kernels in Python. The server hosts models behind an API. They are unrelated projects with the same name."
ten: |
  Suppose a recipe says: get the flour, put it back. Get the flour, add sugar, put it back. Get it again, stir, put it back. Silly! You would get everything out once and do all the steps at the table.

  A compiler reads the recipe first and crosses out all the walking. The cake is the same. The cook is just less tired.
try: "Write down every step to make a sandwich, including each trip to the fridge. Now rewrite it with as few trips as you can. How many did you save?"
src: [pt2, triton-paper, triton-lang, xla, tvm-paper, mlir, iree, cutlass, ck]
---
## The problem is the walking

Run PyTorch in the ordinary way and each operation is a separate kernel. It reads its inputs from the chip’s main memory, calculates, and writes its output back. The next one reads it again. Moving a number from that memory costs far more time and energy than multiplying it.

A **compiler** sees several operations at once and can merge them, so that values pass from one to the next without leaving the core.

<div class="lab" data-lab="fuse"></div>

This is worth dwelling on if you quantize models. Weights stored in 4 bits must be expanded to be multiplied. If the expansion is a separate kernel, it writes the full-size weights to memory and you have lost the whole benefit. A 4-bit format is only as good as the fused kernel that reads it.

## What happens on the way down

**Capture.** Follow the program and record the mathematics, leaving out Python’s loops and prints.

**Optimise the graph.** Fuse operations, remove unused ones, precompute constants, and plan which results can share memory.

**Schedule.** Decide the tile sizes, the order of loops and the layout of data. This is where most speed is won, because it decides what fits in cache.

**Generate.** Emit instructions for one chip.

## The tools

### torch.compile

One line on an existing PyTorch model. It watches the Python bytecode, extracts graphs, and passes them to a compiler called Inductor, which mostly writes Triton kernels.

```python
model = torch.compile(model, mode="max-autotune")
```

If it meets code it cannot follow, it makes a **graph break**, runs that part normally and carries on. A model full of breaks gains little. `TORCH_LOGS=graph_breaks` lists them. vLLM uses the same machinery by default when it starts up, which is part of why start-up takes a while.

### Triton

A language for writing GPU kernels in Python. You describe what happens to one tile of data, and the compiler handles threads, memory levels and alignment. A usable matrix multiply takes a few dozen lines, where hand-written CUDA would need hundreds. It targets NVIDIA, AMD and Intel.

### XLA

Google’s compiler, which prefers to see the entire program with every shape fixed. In return it optimises across all of it. It is the way to TPUs, and what `jax.jit` calls. Its weakness is changing shapes: each new one means compiling again, so TPU code pads its inputs to a handful of sizes.

### TVM and IREE

Two compilers that aim at many targets rather than one. **TVM** searches for good schedules by trying them, and underlies MLC-LLM and WebLLM. **IREE** produces small programs for anything from servers to embedded boards.

### MLIR

Not a compiler but a kit for building them. It lets a program exist at several levels of detail at once, as graph, as loops and as instructions, with rules for stepping from one to the next. XLA, Triton, IREE and many chip makers’ private compilers are built with it. You will meet it in error messages.

### CUTLASS and Composable Kernel

Libraries of parts for people writing the fastest possible kernels, from NVIDIA and AMD. If torch.compile is an automatic gearbox, these are the gears.

## Which one do I need?

| You want to | Use |
|---|---|
| Speed up a PyTorch model today | `torch.compile` |
| Write one unusual operation | Triton |
| Run on TPUs | JAX or PyTorch, through XLA |
| Get the last tenth on one chip | CUTLASS or Composable Kernel |
| Reach an unusual device | TVM, IREE, or its maker’s compiler |
| Serve a well-known language model | Nothing. Your engine has done it already |

## Two costs

**Time to compile.** Seconds to many minutes. Save the cache and ship it with your container, or every new copy will pay again just when you need it quickly.

**Harder debugging.** If a compiled model gives different answers, run it uncompiled first. In vLLM that is `--enforce-eager`. If the problem goes away, you have found your floor.
