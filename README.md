---
title: Home
permalink: /
---
<section class="board">
<h1>How a model answers</h1>
<p>You press enter, and words begin to appear. Between those two moments your question passes through seven floors of software and hardware. This guide takes you through all of them.</p>
<div class="signs"><a href="{{ '/big_picture.html' | relative_url }}">Take the ride <span aria-hidden="true">↓</span></a><a class="q" href="{{ '/interchange.html' | relative_url }}">See every tool on one map</a></div>
<div class="dep">
{% for p in site.data.nav %}{% if p.line > 0 and p.line < 6 %}<h2>{{ p.part }}</h2>
{% for it in p.pages %}{% assign u = it.url | append: ".html" %}{% assign pg = site.pages | where: "url", u | first %}{% assign w = pg.content | strip_html | number_of_words | divided_by: 210 | plus: 1 %}<a href="{{ it.url | relative_url }}"><b>{{ it.n }}</b><span>{{ it.title }}</span><span>{{ pg.dek | split: ". " | first | remove: "." }}</span><em>{{ w }} min</em></a>
{% endfor %}{% endif %}{% endfor %}
</div>
</section>
<div class="prose" markdown="1">

## Where to begin

**New to all this.** Take [the Big Picture](big_picture.md), then chapters 1 to 4. After those you will know why answers appear one word at a time and why sharing a chip matters.

**You train or quantize models.** Read chapter 2, then [formats](08_model_formats.md), [quantized model to production](06_quantization_to_deployment.md) and [the compiler stack](11_compiler_stack.md).

**You run a service.** Go to [the runbook](12_practical_code_guide.md) first, then [measuring](measuring.md) and [serving](09_serving_and_middleware.md).

**You are choosing hardware.** Read chapter 2 before [chapter 11](05_hardware_landscape.md). Without it the specifications will mislead you.

Each chapter ends with a version for a ten-year-old, and something to try without a computer. Read that part first if a chapter looks hard.

## What you can trust here

Lab results are floors and ceilings worked out from published facts, and their arithmetic is tested. Version numbers come from PyPI. Hardware numbers are the makers’ or the press’s, and where sources disagree the text says so. Speed-ups reported by a project about itself are marked as such.

If you find a mistake, use the feedback button at the foot of any page.

</div>
