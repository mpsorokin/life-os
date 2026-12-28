import { useState } from 'react';
import {
  lengths,
  statuses,
  toggled,
  withLength,
  type RuleList,
  type Rules,
} from '@/entities/reading/index.ts';
import { flagNames, lengthNames } from '../model/chips.ts';
import type { Option, Options } from '../model/options.ts';
import { category, language, topicName } from '../model/labels.ts';

const FEW = 12; // topics shown before one is looked for
const FLAGS = ['audio', 'favorites', 'rested'] as const;

function Choice({
  title,
  options,
  chosen,
  onPick,
}: {
  title: string;
  options: readonly Option[];
  chosen: readonly string[];
  onPick: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend>{title}</legend>
      <div className="chips">
        {options.map(([value, name]) => (
          <button
            type="button"
            key={value}
            aria-pressed={chosen.includes(value)}
            onClick={() => onPick(value)}
          >
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

// All the rules at once: for the filters and for a shelf
export function RuleFields({
  rules,
  options,
  onChange,
}: {
  rules: Rules;
  options: Options;
  onChange: (rules: Rules) => void;
}) {
  const [topic, setTopic] = useState('');
  const pick = (key: RuleList) => (value: string) =>
    onChange(toggled(rules, key, value));
  // A shelf may ask for what no text has yet.
  const withChosen = (key: 'language' | 'category' | 'level') => {
    const name = { language, category, level: (level: string) => level }[key];
    return [
      ...options[key],
      ...rules[key]
        .filter((value) => !options[key].some(([known]) => known === value))
        .map((value): Option => [value, name(value)]),
    ];
  };
  const wanted = topic.trim().toLowerCase();
  const topics = [
    ...rules.topic.map((value): Option => [value, topicName(value)]),
    ...options.topic
      .filter(
        ([value, name]) =>
          !rules.topic.includes(value) && name.toLowerCase().includes(wanted),
      )
      .slice(0, FEW),
  ];
  return (
    <>
      <Choice
        title="Language"
        options={withChosen('language')}
        chosen={rules.language}
        onPick={pick('language')}
      />
      <Choice
        title="Type"
        options={withChosen('category')}
        chosen={rules.category}
        onPick={pick('category')}
      />
      <Choice
        title="Level"
        options={withChosen('level')}
        chosen={rules.level}
        onPick={pick('level')}
      />
      <Choice
        title="Reading time"
        options={lengths.map((length): Option => [length, lengthNames[length]])}
        chosen={rules.length ? [rules.length] : []}
        onPick={(value) => onChange(withLength(rules, value))}
      />
      <Choice
        title="Status"
        options={statuses.map((status): Option => [status, status])}
        chosen={rules.status}
        onPick={pick('status')}
      />
      <div className="library-topics">
        <Choice
          title="Topics"
          options={topics}
          chosen={rules.topic}
          onPick={pick('topic')}
        />
        {options.topic.length > FEW && (
          <input
            type="search"
            aria-label="Find a topic"
            placeholder={`Find one of ${options.topic.length} topics`}
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            onKeyDown={(event) => {
              // In the form of a shelf Enter would save it.
              if (event.key === 'Enter') event.preventDefault();
            }}
          />
        )}
      </div>
      <fieldset>
        <legend>More</legend>
        {FLAGS.map((flag) => (
          <label key={flag} className="form-check">
            <input
              type="checkbox"
              checked={rules[flag]}
              onChange={(event) =>
                onChange({ ...rules, [flag]: event.target.checked })
              }
            />
            {flagNames[flag]}
          </label>
        ))}
      </fieldset>
    </>
  );
}
