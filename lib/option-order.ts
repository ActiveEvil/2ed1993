type Grouped = {
  option_group: OptionGroup;
  alternative: number;
  vehicle_card: unknown;
};

const alternativesTogether = <Option extends { alternative: number }>(
  options: Option[],
): Option[] => {
  const ordered: Option[] = [];

  for (const option of options) {
    if (ordered.includes(option)) {
      continue;
    }

    ordered.push(
      option,
      ...(option.alternative === 0
        ? []
        : options.filter(
            (other) =>
              other !== option && other.alternative === option.alternative,
          )),
    );
  }

  return ordered;
};

export const OPTION_GROUPS = ["wargear", "special", "support"] as const;

export type OptionGroup = (typeof OPTION_GROUPS)[number];

export const optionOrder = <Option extends Grouped>(
  options: Option[],
): Record<OptionGroup, Option[]> => {
  const listed = options.filter((option) => !option.vehicle_card);
  const group = (name: OptionGroup): Option[] =>
    alternativesTogether(
      listed.filter(({ option_group }) => option_group === name),
    );

  return {
    wargear: group("wargear"),
    special: group("special"),
    support: group("support"),
  };
};

export const optionNeighbours = <Option extends { alternative: number }>(
  group: Option[],
  option: Option,
): { previous: Option | null; members: Option[] } => {
  const index = group.indexOf(option);

  return {
    previous: index > 0 ? group[index - 1] : null,
    members:
      option.alternative === 0
        ? [option]
        : group.filter(({ alternative }) => alternative === option.alternative),
  };
};
