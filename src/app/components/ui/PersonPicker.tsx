'use client';

import { useId, useState } from "react";
import Avatar from "../signal/Avatar";
import { useT } from "@/i18n/client";
import { plain } from "@/utils/text";
import type { Person } from "@/types";

interface PersonPickerProps {
  people: Person[];
  /** When given, the others are marked. */
  friends?: string[];
  selected: string[];
  onChange: (ids: string[]) => void;
  /** Several people, or only one. */
  multiple?: boolean;
}

const PersonPicker: React.FC<PersonPickerProps> = ({ people, friends, selected, onChange, multiple }) => {
  const t = useT();
  const [search, setSearch] = useState('');
  const id = useId();
  const results = people.filter((person) => plain(person.user_pseudo).includes(plain(search.trim())));

  const toggle = (personId: string) => {
    if (!multiple) onChange([personId]);
    else onChange(selected.includes(personId) ? selected.filter((other) => other !== personId) : [...selected, personId]);
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{t("Search people")}</label>
      <input
        id={id}
        type="search"
        autoComplete="off"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="field"
      />
      <ul className="mt-2 h-52 overflow-y-auto">
        {results.map((person) => (
          <li key={person.id}>
            <label className="flex cursor-pointer items-center gap-3 rounded-control p-2 hover:bg-raised">
              <Avatar user={person} />
              <span className="min-w-0 flex-1 truncate">{person.user_pseudo}{person.is_demo && <span className="ml-2 text-sm text-muted">{t("Demo account")}</span>}{friends && !friends.includes(person.id) && <span className="ml-2 text-sm text-muted">{t("Not a friend")}</span>}</span>
              <input
                type={multiple ? 'checkbox' : 'radio'}
                name={`${id}-person`}
                checked={selected.includes(person.id)}
                onChange={() => toggle(person.id)}
                className="h-5 w-5 accent-signal"
              />
            </label>
          </li>
        ))}
        {results.length === 0 && (
          <li className="p-2 text-muted">{search ? t("Nobody is called “{name}”.", { name: search }) : t("Nobody else is here yet.")}</li>
        )}
      </ul>
    </div>
  );
};

export default PersonPicker;
