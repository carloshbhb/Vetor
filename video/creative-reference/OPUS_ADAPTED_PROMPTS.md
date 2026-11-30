# Vetor scene prompt recipes (original adaptations)

These are Vetor-authored prompts and directing rules. They do not reproduce source prompt text, proprietary assets, or style-guide files from the reference repositories. Use them as structured creative briefs for the scene director, then validate all factual claims and asset provenance.

## 1. Product hero — premium commercial
**Use:** product opening, reveal, recommendation.
**Prompt:** Create a premium product film in three distinct beats: establish silhouette with a controlled camera reveal; show two verified material or design details using macro framing; finish with a clean hero composition and one concise benefit. Preserve the real product's proportions, branding and color. Never invent ports, components, finishes or included accessories. Prefer verified photography; use parametric 3D only when explicitly labeled illustrative.
**Motion:** slow arc reveal, macro dolly, light sweep. Cut on narration emphasis, not arbitrary BPM.

## 2. Documentary / breaking news
**Use:** current events and explainers.
**Prompt:** Build a factual sequence with a strong first-frame hook, location/context, verified timeline, consequence and source-aware conclusion. Use maps, diagrams and archival visuals only when provenance is known. Separate confirmed facts from uncertainty. No fabricated footage, dates, casualty counts or quotes.
**Motion:** map push, evidence card, restrained parallax, chapter marker.

## 3. Exploded view / teardown
**Use:** technical explanation.
**Prompt:** Show only components supported by manufacturer documentation or verified reference imagery. If component evidence is missing, use an explicitly schematic layer separation and label it illustrative. Never present a parametric archetype as the exact product.
**Motion:** component separation, annotation leader lines, reassembly.

## 4. Comparison / decision
**Use:** versus and buying guides.
**Prompt:** Compare equivalent, sourced attributes in a consistent order. Keep price and availability timestamped. Highlight trade-offs before verdict; do not invent a winner from incomplete data.
**Motion:** split-screen entrance, synchronized metric bars, verdict stamp.

## 5. Hand-drawn explainer
**Use:** hooks, transitions, emphasis.
**Prompt:** Add original imperfect marker strokes, circles, arrows and underline reveals around existing verified content. Strokes must support comprehension, stay within safe zones and never obscure labels, product identity or captions.
**Motion:** stroke-dash reveal, two-pass accent/white line, restrained wobble.

## Scene output contract
Return JSON with: `sceneId`, `narrativeBeat`, `visualIntent`, `primaryTemplate`, `supportTemplates`, `transitionIn`, `postProcessingEffectId`, `handDrawnStyle`, `assetEvidence`, `factualClaims`. Unknown evidence must be `null`; the renderer must not infer it.

## Reference provenance
Patterns reviewed: [awesome-opus5-5-videos](https://github.com/yihui-dev/awesome-opus5-5-videos), [opus-video-prompts](https://github.com/joeseesun/opus-video-prompts), and [ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase). This document is an original adaptation, not a copy or redistribution of those repositories. Review each upstream file's license before any direct reuse.
