import {
  CHOICE_CLASS,
  CHOICE_LABEL_CLASS,
  FIELD_CLASS,
  FIELD_LABEL_CLASS,
} from "@/components/Controls";

const FIELD_GROUP_CLASS = "flex flex-col gap-2 w-full max-w-md";

// LB-302
export const ListFields: React.FC<{
  name: string;
  points: string;
  whiteDwarf: boolean;
  citadelJournal: boolean;
  nameRef?: React.Ref<HTMLInputElement>;
  onName: (name: string) => void;
  onPoints: (points: string) => void;
  onWhiteDwarf: (include: boolean) => void;
  onCitadelJournal: (include: boolean) => void;
}> = ({
  name,
  points,
  whiteDwarf,
  citadelJournal,
  nameRef,
  onName,
  onPoints,
  onWhiteDwarf,
  onCitadelJournal,
}): React.JSX.Element => (
  <>
    <div className={FIELD_GROUP_CLASS}>
      <label htmlFor="name" className={FIELD_LABEL_CLASS}>
        Name
      </label>
      <input
        ref={nameRef}
        id="name"
        name="name"
        type="text"
        required
        value={name}
        onChange={(event) => onName(event.target.value)}
        className={FIELD_CLASS}
      />
    </div>
    <div className={FIELD_GROUP_CLASS}>
      <label htmlFor="points" className={FIELD_LABEL_CLASS}>
        Points limit
      </label>
      <input
        id="points"
        name="points"
        type="number"
        inputMode="numeric"
        required
        min={1}
        step={1}
        value={points}
        onChange={(event) => onPoints(event.target.value)}
        className={FIELD_CLASS}
      />
    </div>
    <div className="flex flex-col">
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="white-dwarf"
          checked={whiteDwarf}
          onChange={(event) => onWhiteDwarf(event.target.checked)}
          className={CHOICE_CLASS}
        />
        <label htmlFor="white-dwarf" className={CHOICE_LABEL_CLASS}>
          Include White Dwarf material
        </label>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="citadel-journal"
          checked={citadelJournal}
          onChange={(event) => onCitadelJournal(event.target.checked)}
          className={CHOICE_CLASS}
        />
        <label htmlFor="citadel-journal" className={CHOICE_LABEL_CLASS}>
          Include Citadel Journal material
        </label>
      </div>
    </div>
  </>
);
