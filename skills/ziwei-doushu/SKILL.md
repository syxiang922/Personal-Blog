---
name: ziwei-doushu
description: Analyze, explain, summarize, or organize Zi Wei Dou Shu material using palace logic, Sanfang Sizheng, body-use dynamics, and active-pivot reading. Use when the user asks about 紫微斗数, 命盘解读, 宫位联动, 三方四正, 体用态, 命福身迁, 星曜组合, or when raw notes/images/docs need to be refined into a reusable workflow.
---

# Ziwei Doushu

Use this skill to turn raw Zi Wei Dou Shu material into a stable analysis workflow, or to answer chart-reading questions with a consistent frame.

## Workflow

1. Clarify the task shape.
   Common shapes:
   - Explain a concept or method from the source material
   - Analyze a chart or a subset of palaces
   - Refine scattered notes into a structured method
   - Compare multiple interpretive lenses

2. Choose the smallest useful frame.
   Use one of these as the primary lens:
   - `命福身迁` when the question is about life rhythm, inner state, movement, and direction
   - `三方四正` when the question is about palace linkage and domain interaction
   - `体用态` when the question is about energy source, expression, and transfer
   - `活盘/太极点转换` when the question needs a shifted viewpoint such as “以财帛宫为我”
   - `星曜 + 宫位 + 五行` when the question is mostly about concrete interpretation

3. Build the reading order before concluding.
   Default order:
   - Identify the focal palace or focal question
   - State its `体` and `用`
   - Check the opposite palace and the two trine palaces
   - Trace `我生` and `生我` paths when useful
   - Note whether the result is support, drain, conflict, transformation, or delayed resolution
   - Translate the pattern into plain-language life outcomes

4. Keep explanation grounded.
   Prefer “because A acts on B through C” over isolated fortune-telling phrases.
   When a conclusion depends on a chain, name the chain explicitly.

## Reading Rules

Use these rules consistently:

- Never read a star apart from palace context.
- Never read a palace apart from its three-way and opposing links.
- Treat `体` as the structural base, `用` as the active expression, and `态` as the current condition or direction.
- When a pattern looks contradictory, check whether the contradiction is resolved by:
  - five-element balance,
  - external palace support,
  - a pivot shift,
  - timing/layer differences.
- When the user gives incomplete chart data, explain with conditional language instead of pretending certainty.

## Output Style

Adapt the answer to the user:

- For direct chart reading: start with the main pattern, then explain the transmission path.
- For note refinement: compress repetition and preserve only reusable logic.
- For teaching: use short sections, concrete examples, and explicit causal links.
- For mixed raw materials: summarize first, then point to the relevant reference file.

## Reference Map

Read only what is needed:

- `references/core-method.md`
  Use for the reusable method, key concepts, and default analysis sequence.
- `references/source-refinement.md`
  Use when you need the distilled ideas extracted from the provided docx and images.

Original source files are preserved under `assets/source-materials/` for traceability. Treat them as source artifacts, not default context.
