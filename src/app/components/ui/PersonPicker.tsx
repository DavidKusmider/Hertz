'use client';

import { useId, useState } from "react";
import Avatar from "../signal/Avatar";
import { UserMetadata } from "@/types/databases.types";

interface PersonPickerProps {
  people: UserMetadata[];
  selected: string[];
  onChange: (ids: string[]) => void;
  /** Several people, or only one. */
  multiple?: boolean;
}

const PersonPicker: React.FC<PersonPickerProps> = ({ people, selected, onChange, multiple }) => {
  const [search, setSearch] = useState('');
  const id = useId();
  const results = people.filter((person) => person.user_pseudo.toLowerCase().includes(search.trim().toLowerCase()));

  const toggle = (personId: string) => {
    if (!multiple) onChange([personId]);
    else onChange(selected.includes(personId) ? selected.filter((other) => other !== personId) : [...selected, personId]);
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">Search people</label>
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
              <span className="min-w-0 flex-1 truncate">{person.user_pseudo}</span>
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
          <li className="p-2 text-muted">{search ? `Nobody is called “${search}”.` : 'Nobody else is here yet.'}</li>
        )}
      </ul>
    </div>
  );
};

export default PersonPicker;
