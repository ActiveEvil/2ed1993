import type { Database } from "@/database.types";
import type { OptionGroup } from "@/lib/option-order";
import { assertNoQueryErrors } from "@/lib/query-errors";
import type { SupabaseClient } from "@supabase/supabase-js";

type Client = SupabaseClient<Database>;

export type RequirementKind =
  | "requires_unit"
  | "commander"
  | "transport"
  | "mount"
  | "band_reassignment"
  | "pairing"
  | "attachment"
  | "army_cap"
  | "army_variant"
  | "ally_scope"
  | "substitution"
  | "unit_composition";

export type RequirementMode =
  | "unless_transporting"
  | "must"
  | "may"
  | "leads"
  | "models"
  | "units"
  | "points"
  | "options"
  | "requires"
  | "excludes"
  | "exclusive"
  | "excludes_unit"
  | "excludes_ally"
  | "commanders"
  | "mounted_with"
  | "min_models_when_mounted"
  | "squads"
  | "characters"
  | "rider"
  | "carried"
  | "always";

export type GrantMode =
  "add" | "replace" | "add_or_replace" | "take_any" | "crew";

export type DatafaxGrantMode = "replace" | "add_or_replace";

const CONTEXT = "lib/catalogue";

const loadList = (client: Client, listId: number) =>
  client
    .from("army_lists")
    .select(
      "id, name, slug, source, faction_id, strict_ready, factions(id, name, slug, parent_faction_id)",
    )
    .eq("id", listId)
    .single();

const loadBands = (client: Client, listId: number) =>
  client
    .from("unit_categories")
    .select("id, category, min_percent, max_percent, position")
    .eq("army_list_id", listId)
    .order("position");

const loadEntries = (client: Client, listId: number) =>
  client
    .from("army_list_entries")
    .select(
      "id, unit_category_id, unit_id, entry_group_id, position, allowance_min, allowance_max, points, points_basis_id, transport_scope, mount_scope, requires_rider, squadron_max, mastery_level_max, allowed_as_ally, affiliation_id, affiliation_label, profile_reference_only, unit_categories!inner()",
    )
    .eq("unit_categories.army_list_id", listId)
    .order("position");

const loadEntryOptions = (client: Client, listId: number) =>
  client
    .from("army_list_entry_options")
    .select(
      "id, army_list_entry_id, position, points, points_percent, points_basis_id, optional, alternative, unit_profile_id, unit_option_id, weapon_id, armour_id, wargear_card_id, granted_unit_id, wargear_category_id, to_unit_profile_id, replaces_weapon_id, replaces_armour_id, quantity, models_max, applies_to, army_list_entries!inner(unit_categories!inner())",
    )
    .eq("army_list_entries.unit_categories.army_list_id", listId)
    .order("position");

const loadRequirements = (client: Client, listId: number) =>
  client
    .from("army_list_requirements")
    .select(
      "id, army_list_id, kind, mode, position, count, label, entry_id, set_id, unit_category_id, entry_option_id, unit_option_id, wargear_item_id, ally_id, subject_profile_id, target_entry_id, target_set_id, target_category_id, target_profile_id, target_wargear_item_id, target_unit_id, target_ally_id, target_unit_option_id, target_entry_option_id, target_datafax_weapon_id, variant_id, under_variant",
    )
    .eq("army_list_id", listId)
    .order("position")
    .overrideTypes<
      Array<{ kind: RequirementKind; mode: RequirementMode | null }>
    >();

const loadAllowanceSets = (client: Client, listId: number) =>
  client
    .from("army_list_allowance_sets")
    .select("id, name, singular, position, shares_allowance")
    .eq("army_list_id", listId)
    .order("position");

const loadAllowanceSetEntries = (client: Client, listId: number) =>
  client
    .from("army_list_allowance_set_entries")
    .select(
      "set_id, army_list_entry_id, position, count_as, army_list_allowance_sets!inner()",
    )
    .eq("army_list_allowance_sets.army_list_id", listId)
    .order("position");

const ALLOWANCE_RULE_COLUMNS =
  "id, unit_category_id, army_list_entry_id, set_id, count, min_count, per_count, deduction, per_entry_id, per_category_id, per_set_id, per_rule_id, at_least_one, note, qualifier, label";

const loadBandAllowanceRules = (client: Client, listId: number) =>
  client
    .from("army_list_allowance_rules")
    .select(
      `${ALLOWANCE_RULE_COLUMNS}, unit_categories!army_list_allowance_rules_unit_category_id_fkey!inner()`,
    )
    .eq("unit_categories.army_list_id", listId);

const loadEntryAllowanceRules = (client: Client, listId: number) =>
  client
    .from("army_list_allowance_rules")
    .select(
      `${ALLOWANCE_RULE_COLUMNS}, army_list_entries!army_list_allowance_rules_army_list_entry_id_fkey!inner(unit_categories!inner())`,
    )
    .eq("army_list_entries.unit_categories.army_list_id", listId);

const loadSetAllowanceRules = (client: Client, listId: number) =>
  client
    .from("army_list_allowance_rules")
    .select(
      `${ALLOWANCE_RULE_COLUMNS}, army_list_allowance_sets!army_list_allowance_rules_set_id_fkey!inner()`,
    )
    .eq("army_list_allowance_sets.army_list_id", listId);

const loadAffiliations = (client: Client, listId: number) =>
  client
    .from("affiliations")
    .select("id, name, label, position")
    .eq("army_list_id", listId)
    .order("position");

const loadSections = (client: Client, listId: number) =>
  client
    .from("wargear_categories")
    .select(
      "id, category, position, limit_scope, limit_max, limit_min, combination_counts_as_one, distinct_items",
    )
    .eq("army_list_id", listId)
    .order("position");

const loadItems = (client: Client, listId: number) =>
  client
    .from("wargear_items")
    .select(
      "id, wargear_category_id, position, points, restriction, weapon_id, armour_id, unit_id, special_rule_id, affiliation_id, wargear_categories!inner()",
    )
    .eq("wargear_categories.army_list_id", listId)
    .order("position");

const loadItemComponents = (client: Client, listId: number) =>
  client
    .from("wargear_item_components")
    .select(
      "id, wargear_item_id, position, quantity, weapon_id, armour_id, wargear_card_id, wargear_items!inner(wargear_categories!inner())",
    )
    .eq("wargear_items.wargear_categories.army_list_id", listId)
    .order("position");

const loadItemEligibility = (client: Client, listId: number) =>
  client
    .from("wargear_item_eligibility")
    .select(
      "wargear_item_id, unit_id, unit_type_id, excluded, position, wargear_items!inner(wargear_categories!inner())",
    )
    .eq("wargear_items.wargear_categories.army_list_id", listId)
    .order("position");

const loadAllies = (client: Client, listId: number) =>
  client
    .from("army_list_allies")
    .select("id, ally_faction_id, ally_army_list_id, display, mode, position")
    .eq("army_list_id", listId)
    .order("position");

const loadArmour = (client: Client) =>
  client.from("armour").select("id, name, bars_bike, bars_jump_pack");

const loadPointsBases = (client: Client) =>
  client.from("points_bases").select("id, name").order("position");

const loadUnits = (client: Client, unitIds: number[]) =>
  client
    .from("units")
    .select(
      "id, name, source, unit_type_id, named_character, datafaxes(id, points, motive_type_id, vehicle_card_availability_id, datafax_locations(id, name, position, damage_chart_id)), unit_profiles(id, name, position, alternative, models_min, models_max, ld, strategy_rating, mastery_level, wargear_cards_max, points, default_alternative, unit_profile_weapons(id, weapon_id, quantity, alternative, position), unit_profile_armour(armour_id, alternative, position, save_override), unit_profile_wargear_cards(wargear_card_id, position, counts_towards_limit), unit_profile_vehicle_cards(vehicle_card_id, position))",
    )
    .in("id", unitIds)
    .order("position", { referencedTable: "unit_profiles" })
    .order("position", { referencedTable: "datafaxes.datafax_locations" });

const loadDatafaxWeapons = (client: Client, unitIds: number[]) =>
  client
    .from("datafax_weapons")
    .select(
      "id, datafax_id, weapon_id, name_as_printed, position, quantity, optional, alternative, alternative_max, points, add_points, grant_mode, replaces_datafax_weapon_id, targeter, per_models, built_in_of, linked_group, datafax_weapon_ammunition(id, weapon_profile_id, points, position, weapon_profiles(name)), datafaxes!inner()",
    )
    .in("datafaxes.unit_id", unitIds)
    .order("position")
    .order("position", { referencedTable: "datafax_weapon_ammunition" })
    .overrideTypes<Array<{ grant_mode: DatafaxGrantMode | null }>>();

const loadUnitOptions = (client: Client, unitIds: number[]) =>
  client
    .from("unit_options")
    .select(
      "id, unit_id, name, note, restriction, unit_profile_id, to_unit_profile_id, weapon_id, replaces_weapon_id, armour_id, replaces_armour_id, wargear_card_id, vehicle_card_id, granted_unit_id, models_min, models_max, models_per, whole_unit, quantity, grant_mode, option_group, alternative, optional, position, per_half, affiliation_id, unit_option_categories(wargear_category_id, position), unit_option_replaced_weapons(weapon_id, position)",
    )
    .in("unit_id", unitIds)
    .order("position")
    .overrideTypes<
      Array<{ option_group: OptionGroup; grant_mode: GrantMode | null }>
    >();

const loadWeapons = (client: Client, weaponIds: number[]) =>
  client
    .from("weapons")
    .select("id, name, category_id")
    .in("id", weaponIds)
    .order("id");

const loadSpecialRules = (client: Client, ruleIds: number[]) =>
  client
    .from("unit_special_rules")
    .select("id, name")
    .in("id", ruleIds)
    .order("id");

const loadWargearCards = (client: Client) =>
  client
    .from("wargear_cards")
    .select(
      "id, name, points, rarity, origin, restriction, needs_mastery, needs_terminator_armour, wargear_cards_availabilities(availability_id), wargear_card_printings(copies)",
    )
    .order("id");

const loadCardEligibility = (client: Client) =>
  client
    .from("wargear_card_eligibility")
    .select("wargear_card_id, unit_id, unit_type_id, excluded, position")
    .order("position");

const loadListDecks = (client: Client, listId: number) =>
  client
    .from("army_list_availabilities")
    .select("availability_id")
    .eq("army_list_id", listId);

const loadAvailabilities = (client: Client) =>
  client.from("availabilities").select("id, name, position").order("position");

const loadVehicleCards = (client: Client) =>
  client
    .from("vehicle_cards")
    .select(
      "id, name, points, points_basis_id, origin, needs_vehicle_card_id, narrower_than_deck, vehicle_cards_availabilities(availability_id)",
    )
    .order("id");

const loadVehicleCardEligibility = (client: Client) =>
  client
    .from("vehicle_card_eligibility")
    .select("vehicle_card_id, unit_id, unit_type_id, excluded, position")
    .order("position");

const distinct = (ids: (number | null)[]) =>
  [...new Set(ids)].filter((id): id is number => id !== null);

export async function loadCatalogue(client: Client, listId: number) {
  const [
    list,
    bands,
    entries,
    entryOptions,
    requirements,
    allowanceSets,
    allowanceSetEntries,
    bandAllowanceRules,
    entryAllowanceRules,
    setAllowanceRules,
    affiliations,
    sections,
    items,
    itemComponents,
    itemEligibility,
    allies,
    armour,
    pointsBases,
    cardEligibility,
    listDecks,
    availabilities,
    vehicleCardEligibility,
    wargearCards,
    vehicleCards,
  ] = await Promise.all([
    loadList(client, listId),
    loadBands(client, listId),
    loadEntries(client, listId),
    loadEntryOptions(client, listId),
    loadRequirements(client, listId),
    loadAllowanceSets(client, listId),
    loadAllowanceSetEntries(client, listId),
    loadBandAllowanceRules(client, listId),
    loadEntryAllowanceRules(client, listId),
    loadSetAllowanceRules(client, listId),
    loadAffiliations(client, listId),
    loadSections(client, listId),
    loadItems(client, listId),
    loadItemComponents(client, listId),
    loadItemEligibility(client, listId),
    loadAllies(client, listId),
    loadArmour(client),
    loadPointsBases(client),
    loadCardEligibility(client),
    loadListDecks(client, listId),
    loadAvailabilities(client),
    loadVehicleCardEligibility(client),
    loadWargearCards(client),
    loadVehicleCards(client),
  ]);

  assertNoQueryErrors(
    CONTEXT,
    list.error,
    bands.error,
    entries.error,
    entryOptions.error,
    requirements.error,
    allowanceSets.error,
    allowanceSetEntries.error,
    bandAllowanceRules.error,
    entryAllowanceRules.error,
    setAllowanceRules.error,
    affiliations.error,
    sections.error,
    items.error,
    itemComponents.error,
    itemEligibility.error,
    allies.error,
    armour.error,
    pointsBases.error,
    cardEligibility.error,
    listDecks.error,
    availabilities.error,
    vehicleCardEligibility.error,
    wargearCards.error,
    vehicleCards.error,
  );

  if (!list.data) {
    return null;
  }

  const unitIds = distinct((entries.data ?? []).map((entry) => entry.unit_id));

  const [units, datafaxWeapons, unitOptions] = await Promise.all([
    loadUnits(client, unitIds),
    loadDatafaxWeapons(client, unitIds),
    loadUnitOptions(client, unitIds),
  ]);

  assertNoQueryErrors(
    CONTEXT,
    units.error,
    datafaxWeapons.error,
    unitOptions.error,
  );

  const weaponIds = distinct([
    ...(unitOptions.data ?? []).flatMap((option) => [
      option.weapon_id,
      option.replaces_weapon_id,
      ...option.unit_option_replaced_weapons.map((row) => row.weapon_id),
    ]),
    ...(units.data ?? []).flatMap((unit) =>
      unit.unit_profiles.flatMap((profile) =>
        profile.unit_profile_weapons.map((row) => row.weapon_id),
      ),
    ),
    ...(datafaxWeapons.data ?? []).map((row) => row.weapon_id),
    ...(items.data ?? []).map((item) => item.weapon_id),
    ...(itemComponents.data ?? []).map((component) => component.weapon_id),
  ]);
  const ruleIds = distinct(
    (items.data ?? []).map((item) => item.special_rule_id),
  );

  const [weapons, specialRules] = await Promise.all([
    loadWeapons(client, weaponIds),
    loadSpecialRules(client, ruleIds),
  ]);

  assertNoQueryErrors(CONTEXT, weapons.error, specialRules.error);

  return {
    list: list.data,
    bands: bands.data ?? [],
    entries: entries.data ?? [],
    entryOptions: entryOptions.data ?? [],
    requirements: requirements.data ?? [],
    allowanceSets: allowanceSets.data ?? [],
    allowanceSetEntries: allowanceSetEntries.data ?? [],
    allowanceRules: [
      ...(bandAllowanceRules.data ?? []),
      ...(entryAllowanceRules.data ?? []),
      ...(setAllowanceRules.data ?? []),
    ],
    affiliations: affiliations.data ?? [],
    sections: sections.data ?? [],
    items: items.data ?? [],
    itemComponents: itemComponents.data ?? [],
    itemEligibility: itemEligibility.data ?? [],
    allies: allies.data ?? [],
    units: units.data ?? [],
    datafaxWeapons: datafaxWeapons.data ?? [],
    unitOptions: unitOptions.data ?? [],
    weapons: weapons.data ?? [],
    specialRules: specialRules.data ?? [],
    wargearCards: wargearCards.data ?? [],
    cardEligibility: cardEligibility.data ?? [],
    listDecks: (listDecks.data ?? []).map((row) => row.availability_id),
    availabilities: availabilities.data ?? [],
    vehicleCards: vehicleCards.data ?? [],
    vehicleCardEligibility: vehicleCardEligibility.data ?? [],
    armour: armour.data ?? [],
    pointsBases: pointsBases.data ?? [],
  };
}

export type Catalogue = NonNullable<Awaited<ReturnType<typeof loadCatalogue>>>;

export type CatalogueProfile =
  Catalogue["units"][number]["unit_profiles"][number];

export type RowRef = { table: string; id: number };

type Keyed =
  | "entries"
  | "units"
  | "unitOptions"
  | "items"
  | "wargearCards"
  | "vehicleCards"
  | "bands"
  | "weapons"
  | "armour"
  | "pointsBases"
  | "sections"
  | "affiliations"
  | "allowanceSets";

const positions = new WeakMap<Catalogue, Map<Keyed, Map<number, number>>>();

export function byId<Table extends Keyed>(
  catalogue: Catalogue | undefined,
  table: Table,
  id: number | null | undefined,
): Catalogue[Table][number] | undefined {
  if (!catalogue || id === null || id === undefined) {
    return undefined;
  }
  const tables = positions.get(catalogue) ?? new Map();
  positions.set(catalogue, tables);
  const held = tables.get(table);
  const rows = held ?? new Map<number, number>();
  if (!held) {
    catalogue[table].forEach((row, at) => {
      if (!rows.has(row.id)) {
        rows.set(row.id, at);
      }
    });
    tables.set(table, rows);
  }
  const at = rows.get(id);
  return at === undefined ? undefined : catalogue[table][at];
}

export function priceRow(
  catalogue: Catalogue,
  entryId: number,
  unitOptionId: number,
): Catalogue["entryOptions"][number] | undefined {
  return catalogue.entryOptions.find(
    (row) =>
      row.army_list_entry_id === entryId && row.unit_option_id === unitOptionId,
  );
}

export function upgradeTarget(
  catalogue: Catalogue,
  unitOptionId: number,
): Catalogue["entries"][number] | null {
  const option = byId(catalogue, "unitOptions", unitOptionId);
  if (!option || option.to_unit_profile_id === null) {
    return null;
  }
  const ownEntries = catalogue.entries.filter(
    (entry) => entry.unit_id === option.unit_id,
  );
  if (ownEntries.some((entry) => priceRow(catalogue, entry.id, option.id))) {
    return null;
  }
  const profileUnit = catalogue.units.find((unit) =>
    unit.unit_profiles.some(
      (profile) => profile.id === option.to_unit_profile_id,
    ),
  );
  if (!profileUnit || profileUnit.id === option.unit_id) {
    return null;
  }
  return (
    catalogue.entries.find((entry) => entry.unit_id === profileUnit.id) ?? null
  );
}

export const setsOf = (
  profile: Pick<
    CatalogueProfile,
    "unit_profile_weapons" | "unit_profile_armour"
  >,
): number[] => {
  const numbers = new Set([
    ...profile.unit_profile_weapons.map((row) => row.alternative),
    ...profile.unit_profile_armour
      .filter((row) => row.alternative !== 0)
      .map((row) => row.alternative),
  ]);
  return numbers.size > 1 ? [...numbers].sort((a, b) => a - b) : [];
};

export type SetCount = { alternative: number; models: number };

export function setCounts(
  profile: Pick<
    CatalogueProfile,
    | "id"
    | "default_alternative"
    | "unit_profile_weapons"
    | "unit_profile_armour"
  >,
  unit: {
    models: Record<number, number>;
    sets?: { profileId: number; alternative: number; models: number }[];
  },
): SetCount[] {
  const sets = setsOf(profile);
  const chosen: SetCount[] = [];
  let left = unit.models[profile.id] ?? 0;
  for (const taken of unit.sets ?? []) {
    if (
      taken.profileId !== profile.id ||
      taken.alternative === profile.default_alternative ||
      !sets.includes(taken.alternative) ||
      chosen.some((each) => each.alternative === taken.alternative)
    ) {
      continue;
    }
    const count = Math.min(Math.max(Math.round(taken.models), 0), left);
    left -= count;
    if (count > 0) {
      chosen.push({ alternative: taken.alternative, models: count });
    }
  }
  return [
    { alternative: profile.default_alternative, models: left },
    ...chosen,
  ];
}
