---
title: The Interchange
dek: Twenty-eight tools, seven floors. Each line shows how much of the stack one tool covers. Pick your chip and your file, and see who is left.
wide: true
bodyclass: no-terms
scripts: [/assets/js/interchange.js]
ten: |
  Think of a map of train lines. Each line goes past some stations and not others. Here every line is a computer program and every station is a job that needs doing.

  No single line stops everywhere. To get from your question to the chip and back, you change trains. This map helps you see which lines meet.
try: "Draw the jobs needed to make a pizza as seven dots in a row: grow, grind, mix, bake, box, carry, eat. Now draw a line for each person or shop that does some of them. Who covers the most dots?"
src: [pypi, vllm-readme, sglang-readme, dynamo-readme, llmd, executorch-readme, litert-readme, tgi-readme]
---
<div id="ix" class="wide"></div>
<script type="application/json" id="ix-data">{"tools": {{ site.data.tools | jsonify }}, "pulse": {{ site.data.pulse | jsonify }} }</script>
<noscript><p>This map needs JavaScript. The same tools are described in the chapters on engines, runtimes, compilers and serving.</p></noscript>

## How to read it

A tool that touches many floors is easy to start with and hard to take apart. llama.cpp brings its own kernels, runtime, engine and server, which is why it installs in a minute. A tool with one dot does one job and expects neighbours on both sides.

Three confusions disappear once you look at the floors:

- **vLLM and Dynamo do not compete.** One is an engine, the other directs many engines.
- **Triton is two things.** A model server on floor 5, and a language for writing kernels on floor 2. They share nothing but the name.
- **TensorRT and TensorRT-LLM are different products.** The first compiles a fixed graph. The second is an engine for language models that, since version 1.0, is built on PyTorch.

A line crossing a floor means the tool does meaningful work there, not that it does all of it. “Runs on” means documented support, and depth varies: the first chip listed usually gets new features first.

## How fresh is it?

Versions were read from PyPI on {{ site.data.pulse.checked }}. A young project may ship every week, so treat the date as more useful than the number.

<div class="tw" markdown="1">

| Package | Version | Released |
|---|---|---|
{% for p in site.data.pulse.pkg %}| `{{ p[0] }}` | {{ p[1].v }} | {{ p[1].d }} |
{% endfor %}

</div>
