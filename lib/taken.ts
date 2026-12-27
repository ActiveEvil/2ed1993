export type OptionTaken = {
  unitOptionId: number;
  models?: number;
  vehicles?: number;
  levels?: number;
  half?: "a" | "b" | "both";
};

export type ItemTaken = {
  itemId: number;
  holder: "model" | "team" | "crew" | "unit";
  profileId?: number;
  holders: number;
  viaOptionId: number;
};

export type SetTaken = {
  profileId: number;
  alternative: number;
  models: number;
};

export type WeaponPutDown = {
  rowId: number;
  viaOptionId: number;
};

export type DatafaxPick = {
  rowId: number;
  ammunitionId?: number;
  fitted?: "in_place" | "in_addition";
  vehicles?: number;
};

export type WargearCardTaken = {
  cardId: number;
  profileId: number;
  holders?: number;
};

export type VehicleCardTaken = {
  cardId: number;
  vehicles?: number;
  count?: number;
  rows?: { rowId: number; weapons?: number }[];
  locations?: number[];
};

export type UnitTaken = {
  key: string;
  listId: number;
  entryId: number;
  givenName?: string;
  grade?: number;
  models: Record<number, number>;
  vehicles?: number;
  options: OptionTaken[];
  items: ItemTaken[];
  sets?: SetTaken[];
  putDown?: WeaponPutDown[];
  datafaxWeapons: DatafaxPick[];
  split?: boolean;
  attachedTo?: {
    unitKey: string;
    mode: "leads" | "must" | "may";
    half?: "a" | "b";
  };
  mountFor?: string;
  transportFor?: string;
  allyId?: number | null;
  squadron?: number;
  affiliationId?: number;
  wargearCards?: WargearCardTaken[];
  vehicleCards?: VehicleCardTaken[];
};
