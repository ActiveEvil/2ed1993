import { CHOICE_CLASS } from "@/components/Controls";
import { EYEBROW_CLASS } from "@/components/TitleBand";
import { clsx } from "clsx";

export type ChoiceFaction = {
  name: string;
  lists: { id: number; name: string; published: string | null }[];
};

type Form =
  | { form?: "radio"; name: string; picked: number | null; required: boolean }
  | { form: "button" };

// LB-306 and its Laters
export const ArmyListChoice: React.FC<
  {
    factions: ChoiceFaction[];
    idPrefix: string;
    onPick: (id: number) => void;
    headAs: "h2" | "h4";
  } & Form
> = ({
  factions,
  idPrefix,
  onPick,
  headAs: Head,
  ...form
}): React.JSX.Element => (
  <div className="grid md:grid-cols-3 gap-x-8 gap-y-6">
    {factions.map((faction) => (
      <div key={faction.name} className="flex flex-col gap-2">
        <Head className="font-title text-xl uppercase tracking-wide">
          {faction.name}
        </Head>
        {faction.lists.map((list) =>
          form.form === "button" ? (
            <button
              key={list.id}
              type="button"
              id={`${idPrefix}-${list.id}`}
              onClick={() => onPick(list.id)}
              className="flex flex-col justify-center items-start gap-1 min-h-11 text-left"
            >
              <span className="font-subtitle text-lg leading-tight underline underline-offset-4">
                {list.name}
              </span>
              {list.published && (
                <span className={EYEBROW_CLASS}>{list.published}</span>
              )}
            </button>
          ) : (
            <div key={list.id} className="flex items-start gap-2">
              <input
                type="radio"
                name={form.name}
                id={`${idPrefix}-${list.id}`}
                value={list.id}
                required={form.required}
                checked={form.picked === list.id}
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
          ),
        )}
      </div>
    ))}
  </div>
);
