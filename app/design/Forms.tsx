"use client";

import { DualScheme, Entry, Group } from "./Shared";
import {
  CHOICE_CLASS,
  CHOICE_LABEL_CLASS,
  FIELD_CLASS,
  FIELD_LABEL_CLASS,
  Note,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TEXT_BUTTON_CLASS,
  WARNING_RULE_CLASS,
  WarningStrip,
} from "@/components/Controls";
import { useId } from "react";

const FieldSpecimen: React.FC = (): React.JSX.Element => {
  const id = useId();

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={FIELD_LABEL_CLASS}>
        Email address
      </label>
      <input id={id} type="email" className={FIELD_CLASS} />
    </div>
  );
};

const ChoiceSpecimen: React.FC = (): React.JSX.Element => {
  const id = useId();

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2">
        <input
          id={`${id}-checkbox`}
          type="checkbox"
          defaultChecked
          className={CHOICE_CLASS}
        />
        <label htmlFor={`${id}-checkbox`} className={CHOICE_LABEL_CLASS}>
          Include White Dwarf material
        </label>
      </div>
      <div className="flex items-center gap-2">
        <input
          id={`${id}-radio`}
          type="radio"
          name={id}
          defaultChecked
          className={CHOICE_CLASS}
        />
        <label htmlFor={`${id}-radio`} className={CHOICE_LABEL_CLASS}>
          Codex: Eldar
        </label>
      </div>
    </div>
  );
};

export const Forms: React.FC = (): React.JSX.Element => (
  <Group title="Forms">
    <Entry
      title="Button"
      source="components/Controls.tsx &middot; BUTTON_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS"
      note="44px high with a 4px black border, in Plex as written rather than in capitals. Primary is black and secondary white, in both schemes. While a call waits the button is disabled at 60% opacity and its words change, so Send code reads Sending code. Focus takes the browser's own ring, drawn when the button is reached by keyboard."
    >
      <DualScheme>
        <div className="flex flex-wrap gap-4">
          <button type="button" className={PRIMARY_BUTTON_CLASS}>
            Send code
          </button>
          <button type="button" className={SECONDARY_BUTTON_CLASS}>
            Keep account
          </button>
          <button type="button" disabled className={PRIMARY_BUTTON_CLASS}>
            Sending code
          </button>
        </div>
      </DualScheme>
    </Entry>

    <Entry
      title="Text button"
      source="components/Controls.tsx &middot; TEXT_BUTTON_CLASS"
      note="A button set as an underlined link, for the lesser actions beside a primary button. It keeps the 44px height and the disabled state."
    >
      <DualScheme>
        <div className="flex flex-wrap gap-4">
          <button type="button" className={TEXT_BUTTON_CLASS}>
            Send another code
          </button>
          <button type="button" className={TEXT_BUTTON_CLASS}>
            Change address
          </button>
        </div>
      </DualScheme>
    </Entry>

    <Entry
      title="Field"
      source="components/Controls.tsx &middot; FIELD_CLASS, FIELD_LABEL_CLASS"
      note="The label sits above the field in Plex at 14px, upper case and tracked. The field takes the page's background and ink in a 4px frame, up to 28rem wide, with its text at 18px. Focus draws the light-yellow outline. Unlike the filter field, it stands on the page and not in a black box."
    >
      <DualScheme>
        <FieldSpecimen />
      </DualScheme>
    </Entry>

    <Entry
      title="Checkbox and radio"
      source="components/Controls.tsx &middot; CHOICE_CLASS, CHOICE_LABEL_CLASS"
      note="The browser's own box at 24px with square corners, filled light yellow when chosen, beside its label at 18px on a 44px line. Radio buttons take the same form. In dark the browser draws the box in its dark scheme."
    >
      <DualScheme>
        <ChoiceSpecimen />
      </DualScheme>
    </Entry>

    <Entry
      title="Note"
      source="components/Controls.tsx &middot; Note, NOTE_CLASS"
      note="A status message, announced when it appears. Black on light green in a 4px frame, up to 28rem wide, in both schemes; the pair is the blockquote's on the contrast table. With no text it renders nothing."
    >
      <DualScheme>
        <Note note="That code did not match, or has expired." />
      </DualScheme>
    </Entry>

    <Entry
      title="Warning strip"
      source="components/Controls.tsx &middot; WarningStrip, WARNING_CLASS, WARNING_RULE_CLASS"
      note="A rule the army breaks, in the list editor. Black on dark yellow in a 4px frame, at the body size and the full width of its column, in both schemes. It stands where its subject does: the bar holds one strip for the list, and a band's strips stand under its head. The count, the rule and the units each take a line, the rule at 14px. A unit it names is an underlined link to that unit's block. The bar's strip is announced as it changes."
    >
      <DualScheme>
        <WarningStrip>
          <p>The limit for Drillboss is 1. The army has 2.</p>
          <p className={WARNING_RULE_CLASS}>Up to one per Stormboyz Korps.</p>
          <p>
            <span className="underline underline-offset-4">Drillboss</span>,{" "}
            <span className="underline underline-offset-4">
              Stormboyz Korps
            </span>
            .
          </p>
        </WarningStrip>
      </DualScheme>
    </Entry>
  </Group>
);
