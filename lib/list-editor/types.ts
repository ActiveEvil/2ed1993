import type { WordedItem } from "@/components/ItemWords";
import { type Catalogue } from "@/lib/catalogue";
import { type OptionGroup } from "@/lib/option-order";
import { type EquipmentOption, type SentenceProfile } from "@/lib/option-scope";
import type { GoneRow } from "@/lib/saved-list";
import { type UnitTaken } from "@/lib/taken";

export type Catalogues = ReadonlyMap<number, Catalogue>;

export type Entry = Catalogue["entries"][number];

export type Section = Catalogue["sections"][number];

export type GoneUnit = Extract<GoneRow, { choiceId?: undefined }>;

export type GoneChoice = Extract<GoneRow, { choiceId: string }>;

export type OfferedGrade = { profileId: number; name: string; price: string };

export type OfferedLine = {
  entryId: number;
  name: string;
  source: string | null;
  allowance: string | null;
  price?: string;
  grades?: OfferedGrade[];
  disabled?: { initials: string; why: string };
  held?: HeldCard[];
  from?: ListSource;
};

export type ListSource = {
  listId: number;
  allyId: number | null;
  loot: boolean;
};

export type OfferedBand = {
  bandId: number;
  name: string;
  lines: OfferedLine[];
};

export type HeldCard = {
  cardId: number;
  card: string;
  unit: string;
  holders: UnitHolder[];
};

export type UnitHolder = { key: string; name: string };

export type ListGroup = {
  listId: number;
  name: string;
  units: UnitTaken[];
  gone: GoneUnit[];
  note: string | null;
};

export type BandGroup = {
  key: string;
  bandId: number | null;
  name: string;
  units: UnitTaken[];
  rides: UnitTaken[];
  gone: GoneUnit[];
  count: number;
  points: number;
  note: string | null;
  lines: OfferedLine[];
  lists: ListGroup[];
};

export type CountField = {
  profileId: number;
  label: string;
  min: number;
  max: number | null;
  value: number;
};

export type CountLine = {
  key: string;
  name: string;
  label: string;
  fewer: boolean;
  more: boolean;
};

export type ItemSlot = {
  itemId: number;
  viaOptionId: number;
  profileId?: number;
};

export type OfferedItem = {
  slot: ItemSlot;
  name: string;
  item: WordedItem;
  needed: string | null;
  price: string | null;
  taken: boolean;
  open: boolean;
};

export type OfferedSection = {
  id: number;
  name: string;
  reason: string | null;
  items: OfferedItem[];
};

export type StartingWeapon = {
  rowId: number;
  name: string;
  carried: boolean;
  open: boolean;
  paired: { price: string | null; fewer: boolean; more: boolean } | null;
};

export type OfferedOption = {
  id: number;
  key: string;
  name: string;
  cost: string | null;
  taken: boolean;
  open: boolean;
  choice: "first" | "member" | null;
  run: "first" | "member" | null;
  byName: boolean;
  option: EquipmentOption;
  reason: string | null;
  previous: EquipmentOption | null;
  members: EquipmentOption[];
  sections: OfferedSection[];
  starting: StartingWeapon[];
  character: { profiles: SentenceProfile[]; unitId: number } | null;
  inPlaceOf: string | null;
  keeps: string | null;
  splits: boolean;
  halves: OfferedHalf[] | null;
};

export type Half = "a" | "b";

export type OfferedHalf = {
  half: Half;
  label: string;
  cost: string | null;
  taken: boolean;
};

export type OfferedLoad = {
  id: number;
  name: string;
  price: string | null;
  taken: boolean;
};

export type OfferedDatafaxRow = {
  rowId: number;
  name: string;
  price: string | null;
  count: number;
  fixed: boolean;
  stepped: boolean;
  open: boolean;
  removable: boolean;
  loads: OfferedLoad[];
  addition: {
    label: string;
    words: string;
    price: string | null;
    taken: boolean;
  } | null;
};

export type OfferedDatafaxGroup = {
  key: string;
  head: string | null;
  reason: string | null;
  rows: OfferedDatafaxRow[];
};

export type DatafaxLine = {
  rowId: number;
  name: string;
  label: string;
  price: string;
  swapped: number;
  stepped: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
};

export type OptionPanel = {
  unitId: number;
  profiles: SentenceProfile[];
  sets: OfferedSets[];
  datafax: OfferedDatafaxGroup[];
  boughtBy: number | null;
  groups: { key: OptionGroup; label: string; options: OfferedOption[] }[];
};

export type TakenLine = {
  optionId: number;
  name: string;
  label: string;
  price: string;
  stepped: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
};

export type SetControl = {
  profileId: number;
  alternative: number;
  name: string;
  single: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
};

export type StartingLine = { key: string; label: string; set?: SetControl };

export type OfferedSet = {
  alternative: number;
  label: string;
  taken: boolean;
  open: boolean;
};

export type OfferedSets = {
  profileId: number;
  name: string;
  sets: OfferedSet[];
};

export type ItemLine = {
  key: string;
  slot: ItemSlot;
  name: string;
  label: string;
  price: string;
  stepped: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
};

export type Profile = Catalogue["units"][number]["unit_profiles"][number];

export type Piece = { kind: "weapon" | "armour"; id: number; text: string };

export type Kit = { weapons: Piece[]; armour: Piece[]; cards: string[] };

export type OfferedRide = {
  kind: "mount" | "transport";
  entryId: number;
  name: string;
  source: string | null;
  price: string;
  rideKey: string | null;
  open: boolean;
  remark: string | null;
  disabled?: OfferedLine["disabled"];
};

export type OnFoot = {
  holder: UnitHolder;
  battlePack: string | null;
  never: boolean;
};
