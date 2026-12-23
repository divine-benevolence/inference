---
title: Who builds what
dek: The same few names appear on several floors. Knowing who sells what explains why their tools are shaped the way they are.
hero: who
quiz:
  - q: NVIDIA gives TensorRT-LLM and Dynamo away. What does it gain?
    a: "Software that makes its chips look better, and is easiest to use on them. The chips are the product."
  - q: Why do cloud companies design their own chips?
    a: "They buy in enormous volume, know their own workloads, and would like to keep the margin. The chip does not need to be the best, only cheaper for them to run."
  - q: Name one tool in the stack that belongs to a foundation, and say why it matters.
    a: "PyTorch and vLLM are both hosted by the PyTorch Foundation, and llm-d by the CNCF. No single vendor can close them or steer them alone."
ten: |
  Some companies make ovens. Some write recipe books. Some run restaurants. A few do all three.

  A company that sells ovens may give you the recipe book for free, because then you will want its oven. That is not a trick. But it helps to know it when they tell you which oven is best.
try: "Look at one thing you own, such as a pair of shoes. Who designed it, who made it, who sold it? Was it one company or three?"
src: [customchips, lpx, tpu8, mi455, vllm-readme, sglang-readme, tgi-readme, llmd, executorch-readme, openvino, mlx]
---
A filled dot means the company does serious public work on that floor. It is an editor’s judgement and leaves out a great deal. It is meant for orientation, not for ranking.

## The chip makers

**NVIDIA** covers every floor. CUDA and its libraries, TensorRT-LLM, Dynamo and hosted endpoints all lead back to selling accelerators. Its software is usually first and best on its own chips and rarely runs elsewhere. In 2026 it added the Groq 3 LPX racks to its range.

**AMD** relies on open software. ROCm, Composable Kernel and direct contributions to vLLM and SGLang do the work, rather than an engine of its own. If you use AMD, your engine will almost certainly be one of those two.

**Intel** has OpenVINO and strong CPU libraries, and is most relevant on laptops and in overflow capacity on ordinary servers.

**Qualcomm** and **Apple** own the phone. Apple’s MLX is open and very pleasant on a Mac, while the Neural Engine is reached through Core ML.

## The clouds

**Google** designs TPUs, maintains XLA and JAX, and supplies LiteRT for phones. **Amazon** has Trainium and its Neuron software. **Microsoft** has Maia for its own use, and maintains ONNX Runtime for everyone. All three also rent out NVIDIA hardware in large amounts.

A cloud’s own chip can be good value. The price is that your kernels, and perhaps your number formats, will not move with you.

## The engine builders

**vLLM** came from UC Berkeley and is now a PyTorch Foundation project with over 2,000 contributors, among them Red Hat, NVIDIA, AMD and Intel. **SGLang** has a similar origin in the LMSYS community. **llama.cpp** began as one person’s weekend project and is still remarkably independent in spirit.

**Meta** created PyTorch and ExecuTorch. **Hugging Face** hosts most of the world’s open weights and defined safetensors. It stepped back from its own engine, TGI, and points users to others.

**Red Hat** is behind much of the work on LLM Compressor, vLLM and llm-d.

## The token sellers

**Together, Fireworks, Baseten** and others run open models for you and compete on speed and price. Much of their advantage is private kernels, private drafts for speculative decoding, and full chips.

**Cerebras** and Groq’s cloud sell speed itself, from unusual hardware. They are worth testing if your product is an agent that thinks for a long time.

The makers of the largest closed models run stacks of their own that they rarely describe.

## Three questions for any vendor

1. **What do you sell?** Free software is shaped by the thing that is not free.
2. **Can I leave?** An OpenAI-style API and safetensors weights are easy to move. A compiled engine file and a private format are not.
3. **What did you measure against?** Look for the date and version of the competitor in the footnote. It is often last year’s.
