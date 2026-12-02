export type CompositionId =
  | 'ComparisonVideo'
  | 'StickmanReviewLandscape'
  | 'InvestigativeStickmanPilot'
  | 'LongReviewVideo'
  | 'ReviewVideo';

/**
 * Ordem fixa de precedência para escolher a composição do render:
 * comparison > stickman-review > investigative-stickman > long > padrão review.
 */
export function resolveCompositionId(data: { type?: string; templateId?: string }): CompositionId {
  if (data.type === 'comparison') return 'ComparisonVideo';
  if (data.templateId === 'stickman-review') return 'StickmanReviewLandscape';
  if (data.templateId === 'investigative-stickman') return 'InvestigativeStickmanPilot';
  if (data.type === 'long') return 'LongReviewVideo';
  return 'ReviewVideo';
}
