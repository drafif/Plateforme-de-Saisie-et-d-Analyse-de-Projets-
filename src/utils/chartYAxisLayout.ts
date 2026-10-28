/**
 * Largeur d’axe Y pour afficher les libellés complets (graphiques horizontaux Recharts).
 */

const CHAR_WIDTH_PX = 5.6;
const Y_AXIS_PADDING_PX = 12;
const Y_AXIS_WIDTH_MIN = 96;
const Y_AXIS_WIDTH_MAX = 360;

export function yAxisWidthForCategoryLabels(
  labels: string[],
  options?: { min?: number; max?: number }
): number {
  const min = options?.min ?? Y_AXIS_WIDTH_MIN;
  const max = options?.max ?? Y_AXIS_WIDTH_MAX;
  if (labels.length === 0) return min;
  const longest = labels.reduce((acc, label) => Math.max(acc, String(label).length), 0);
  const estimated = Math.ceil(longest * CHAR_WIDTH_PX) + Y_AXIS_PADDING_PX;
  return Math.min(max, Math.max(min, estimated));
}
