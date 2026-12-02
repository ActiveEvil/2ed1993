export const formatPoints = (points: number): string =>
  points === 0 ? "Free" : `${points}${points === 1 ? "pt" : "pts"}`;

export const formatAllowance = (
  min: number,
  max: number | null,
): string | null =>
  max === null
    ? min > 0
      ? `${min}+`
      : null
    : max === min
      ? String(min)
      : `${min}–${max}`;
