/**
 * Monta o payload de props das composições Review/Long do Remotion a partir do
 * JSON gravado pelo worker (process-video.mjs).
 *
 * Função pura e separada de renderVideo.ts porque main() executa na importação
 * do módulo — extraída assim, o contrato de propagação (ex.: lemoStyleId) é
 * testável com `node` puro, sem bundler nem Chrome.
 */
export function buildReviewVideoPayload({ rawData, type, timings, manifestoBinding, fps }) {
  return {
    type,
    templateId: typeof rawData.templateId === "string" ? rawData.templateId : undefined,
    visualTemplateId: typeof rawData.visualTemplateId === "string" ? rawData.visualTemplateId : undefined,
    lemoStyleId: typeof rawData.lemoStyleId === "string" ? rawData.lemoStyleId : undefined,
    openingCreativeDirection: rawData.openingCreativeDirection,
    closingCreativeDirection: rawData.closingCreativeDirection,
    title: rawData.title,
    imageUrl: rawData.imageUrl,
    score: rawData.score,
    category: rawData.category,
    hook: rawData.hook,
    hookDuration: timings.hookDuration,
    scenes: manifestoBinding.scenes,
    openingManifestBeats: manifestoBinding.openingManifestBeats,
    closingManifestBeats: manifestoBinding.closingManifestBeats,
    callToAction: rawData.callToAction,
    audioUrl: rawData.audioUrl,
    subtitleEntries: rawData.subtitleEntries,
    reviewUrl: typeof rawData.reviewUrl === "string" ? rawData.reviewUrl : "https://www.vetor.blog/reviews/",
    productImages: rawData.productImages || [rawData.imageUrl],
    productModelUrl: typeof rawData.productModelUrl === "string" ? rawData.productModelUrl : undefined,
    brollVideos: rawData.brollVideos || [],
    musicUrl: typeof rawData.musicUrl === "string" && rawData.musicUrl ? rawData.musicUrl : undefined,
    totalDuration: timings.totalDuration,
    fps,
  };
}
