import { CHOICE_CLASS } from "@/components/Controls";
import { EYEBROW_CLASS } from "@/components/TitleBand";
import { clsx } from "clsx";

export type ChoiceFaction = {
  name: string;
  lists: { id: number; name: string; published: string | null }[];
};

// LB-306
export const ArmyListChoice: React.FC<{
  factions: ChoiceFaction[];
  name: string;
  idPrefix: string;
  picked: number | null;
  onPick: (id: number) => void;
  required: boolean;
  headAs: "h2" | "h4";
}> = ({
  factions,
  name,
  idPrefix,
  picked,
  onPick,
  required,
  headAs: Head,
}): React.JSX.Element => (
  <div className="grid md:grid-cols-3 gap-x-8 gap-y-6">
    {factions.map((faction) => (
      <div key={faction.name} className="flex flex-col gap-2">
        <Head className="font-title text-xl uppercase tracking-wide">
          {faction.name}
        </Head>
        {faction.lists.map((list) => (
          <div key={list.id} className="flex items-start gap-2">
            <input
              type="radio"
              name={name}
              id={`${idPrefix}-${list.id}`}
              value={list.id}
              required={required}
              checked={picked === list.id}
              onChange={() => onPick(list.id)}
              className={clsx(CHOICE_CLASS, "mt-2.5")}
            />
            <label
              htmlFor={`${idPrefix}-${list.id}`}
              className="flex flex-col justify-center gap-1 min-h-11"
            >
              <span className="font-subtitle text-lg leading-tight">
                {list.name}
              </span>
              {list.published && (
                <span className={EYEBROW_CLASS}>{list.published}</span>
              )}
            </label>
          </div>
        ))}
      </div>
    ))}
  </div>
);
