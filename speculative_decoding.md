---
title: Speculative decoding
dek: Let something small guess the next few tokens, and let the big model mark the guesses. The answer is the same. It just arrives sooner.
quiz:
  - q: Does speculative decoding change what the model says?
    a: "Not with exact verification. The accept and resample rule gives the same probabilities as the large model alone. Some engines offer looser acceptance, and those do change it."
  - q: Every guess in a round is wrong. What did you lose?
    a: "The time to make the guesses, and a slightly longer checking pass. You still get one token, because the large model’s own choice replaces the first wrong guess."
  - q: Why does the gain shrink on a busy server?
    a: "Checking guesses uses spare arithmetic. In a full batch there is little to spare, so checking wrong guesses pushes out useful work."
ten: |
  You are writing a letter with a wise but slow grandparent. Your little brother is quick and guesses the next five words. Your grandparent looks at all five at once and says, “Yes, yes, yes, no.”

  You keep the three good words, and grandparent gives you the right fourth one. Then your brother guesses again. The letter is exactly what your grandparent would have written, only finished sooner.
try: "Read a story to someone and stop in the middle of a sentence. Can they guess the next three words? Which words are easy to guess and which are never right?"
src: [spec, spec-chen, medusa, eagle3, dflash, nv-dflash, vllm-spec]
---
## Checking is cheaper than writing

A decode step for one person spends nearly all its time reading weights. Pushing five tokens through that same read costs little more than pushing one. The trouble is that you need to know the five tokens first.

So guess them. A **draft**, something fast and rough, proposes the next few tokens. The large model processes all of them in one pass, which tells it what it would have said at each position. Keep the guesses up to the first one it disagrees with. At that point take the large model’s own token instead, so every round yields at least one.

<div class="lab" data-lab="specstep"></div>

Many tokens in ordinary text are easy: the end of a word, a closing bracket, a name already mentioned. Those are the ones being skipped through.

## Why the answer does not change

If the model always takes its most likely token, checking is simple: does the guess match?

With random sampling, a rule is needed. Say the draft gave a token probability *q* and the large model gives it *p*. Accept with probability min(1, *p*/*q*). On rejection, draw from what is left over, the positive part of *p* − *q*, rescaled to sum to one. The two cases add up to exactly *p*. The output is distributed as if the draft had never existed.

## How many guesses?

If each guess is right with probability *a*, independently, then a round of *k* guesses gives on average:

<div class="eq">tokens per round = (1 − a<sup>k+1</sup>) / (1 − a)<small>With a = 0.7 and k = 5 this is 2.94 tokens for each pass of the large model.</small></div>

Each guess also costs something. If one guess takes 8% as long as a large pass, then four guesses at 70% give a 2.1-fold speed-up. The curve below rises, flattens, then falls.

<div class="lab" data-lab="spec"></div>

## Who does the guessing

| Draft | Idea | Good for |
|---|---|---|
| Copying | Find the last few tokens earlier in the text and propose what followed | Editing code, quoting documents. No extra model |
| A small model | A 1B model drafts for a 70B one | Easy to set up if a small sibling exists |
| Extra heads (Medusa, MTP) | The large model itself predicts several positions ahead | Models shipped with such heads |
| Feature drafters (EAGLE-3) | A tiny network fed with the large model’s inner states | High acceptance, needs training for each model |
| Block drafters (DFlash) | Propose the whole block at once instead of token by token | Long guesses at nearly fixed cost |

The last row is the newest. An ordinary draft gets slower with every token it proposes. DFlash fills in a block in one go, so *k* can be large. Its authors report an average 4.9-fold speed-up over plain decoding, and 2.4 times that of EAGLE-3. NVIDIA, testing on its own hardware, reports about 1.5 times EAGLE-3. The gap between those two figures is a reminder that acceptance depends on the text, the model and the batch.

In vLLM the method is chosen by one JSON option:

```bash
vllm serve <model> --speculative-config '{
  "method": "dflash", "model": "<matching draft>", "num_speculative_tokens": 15 }'
```

## When to leave it off

- **The server is full.** Spare arithmetic is what pays for the trick. Large batches have none.
- **The text is surprising.** Creative writing at high temperature gives poor acceptance. Code and structured output give good acceptance.
- **Memory is tight.** The draft needs weights and a cache of its own.

Good engines measure acceptance as they run. If yours reports it, look there first. Below about 40%, short guesses or none will usually win.
