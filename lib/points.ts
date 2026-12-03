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

export const formatCost = (points: number, basis: string | null): string => {
  if (points === 0) {
    return "Free";
  }

  switch (basis) {
    case "Per model upgrade":
      return `+${formatPoints(points)} per model`;
    case "Per model":
      return `${formatPoints(points)} per model`;
    case "Per base":
      return `${formatPoints(points)} per base`;
    case "Per Mastery Level":
      return `+${formatPoints(points)} per Mastery Level`;
    case "Per weapon upgrade":
      return `+${formatPoints(points)} per weapon`;
    case "Per location":
      return `${formatPoints(points)} per location`;
    case "Per cent of vehicle":
      return `+${points}% of the vehicle's points`;
    default:
      return formatPoints(points);
  }
};

export const formatOptionCost = (option: {
  points: number | null;
  points_percent: number | null;
  points_bases: { name: string } | null;
}): string | null =>
  option.points_percent !== null
    ? `+${option.points_percent}% of the unit's points`
    : option.points === null
      ? null
      : formatCost(option.points, option.points_bases?.name ?? null);
