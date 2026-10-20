import { BODY_PART_CATEGORIES, EQUIPMENT_OPTIONS, type BodyPartCategory, type EquipmentOption } from '@shared-types';
import type { ExerciseFilters, MissingFilter, MissingMediaCounts } from '../types';

interface Props {
  filters: ExerciseFilters;
  missing: MissingFilter;
  counts?: MissingMediaCounts;
  onFiltersChange: (filters: ExerciseFilters) => void;
  onMissingChange: (missing: MissingFilter) => void;
}

const MISSING_OPTIONS: { value: MissingFilter; label: string; count: (c: MissingMediaCounts) => number }[] = [
  { value: 'all', label: 'All', count: (c) => c.total },
  { value: 'image', label: 'Missing image', count: (c) => c.missingImage },
  { value: 'video', label: 'Missing video', count: (c) => c.missingVideo },
  { value: 'both', label: 'Missing both', count: (c) => c.missingBoth },
];

export function ExerciseFilterBar({ filters, missing, counts, onFiltersChange, onMissingChange }: Props) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search by name"
          placeholder="Search by name"
          value={filters.search}
          onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
          className="w-64 rounded-lg border border-zinc-300 bg-white px-3 py-2"
        />
        <select
          aria-label="Body part"
          value={filters.bodyPart}
          onChange={(e) => onFiltersChange({ ...filters, bodyPart: e.target.value as BodyPartCategory | '' })}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2"
        >
          <option value="">All body parts</option>
          {BODY_PART_CATEGORIES.map((part) => (
            <option key={part} value={part}>
              {part}
            </option>
          ))}
        </select>
        <select
          aria-label="Equipment"
          value={filters.equipment}
          onChange={(e) => onFiltersChange({ ...filters, equipment: e.target.value as EquipmentOption | '' })}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2"
        >
          <option value="">All equipment</option>
          {EQUIPMENT_OPTIONS.map((equipment) => (
            <option key={equipment} value={equipment}>
              {equipment}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={filters.includeHidden}
            onChange={(e) => onFiltersChange({ ...filters, includeHidden: e.target.checked })}
          />
          Show hidden
        </label>
      </div>
      <div className="inline-flex flex-wrap rounded-lg bg-zinc-200 p-1" role="group" aria-label="Missing media">
        {MISSING_OPTIONS.map((option) => {
          const active = option.value === missing;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onMissingChange(option.value)}
              className={`rounded-md px-3 py-1.5 text-sm ${active ? 'bg-white font-medium shadow-sm' : 'text-zinc-600'}`}
            >
              {option.label}{' '}
              <span className="tabular-nums text-zinc-500">{counts ? option.count(counts).toLocaleString('en-US') : '–'}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
