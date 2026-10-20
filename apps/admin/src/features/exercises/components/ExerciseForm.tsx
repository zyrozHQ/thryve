import { useState, type FormEvent, type ReactNode } from 'react';
import { BODY_PART_CATEGORIES, EQUIPMENT_OPTIONS, EXERCISE_TYPES, MUSCLE_OPTIONS } from '@shared-types';
import { ApiError } from '@/core/api/client';
import { useCreateAdminExercise, useUpdateAdminExercise } from '../api';
import type { AdminExercise, ExerciseUpdate } from '../types';

type Draft = Required<ExerciseUpdate>;
type Field = keyof Draft;

const EMPTY_DRAFT: Draft = {
  name: '',
  bodyParts: [],
  equipments: [],
  exerciseType: 'weight_reps',
  targetMuscles: [],
  synergistMuscles: [],
  imageUrl: '',
  videoUrl: '',
  instructions: [],
  tips: [],
  overview: '',
};

/** Story 16-04 — edited as one line per item. */
const LINE_FIELDS = new Set<Field>(['instructions', 'tips']);

function draftOf(exercise?: AdminExercise): Draft {
  if (!exercise) return EMPTY_DRAFT;
  return {
    name: exercise.name,
    bodyParts: exercise.bodyParts,
    equipments: exercise.equipments,
    exerciseType: exercise.exerciseType,
    targetMuscles: exercise.targetMuscles ?? [],
    synergistMuscles: exercise.synergistMuscles ?? [],
    imageUrl: exercise.imageUrl ?? '',
    videoUrl: exercise.videoUrl ?? '',
    instructions: exercise.instructions ?? [],
    tips: exercise.tips ?? [],
    overview: exercise.overview ?? '',
  };
}

function normalized(field: Field, value: Draft[Field]): Draft[Field] {
  if (typeof value === 'string') return value.trim();
  if (LINE_FIELDS.has(field)) return value.map((line) => line.trim()).filter((line) => line !== '');
  return value;
}

/** Only what differs from the saved exercise is sent. */
function changesBetween(saved: Draft, draft: Draft): ExerciseUpdate {
  const changes: Record<string, unknown> = {};
  for (const field of Object.keys(draft) as Field[]) {
    const next = normalized(field, draft[field]);
    if (JSON.stringify(next) !== JSON.stringify(saved[field])) changes[field] = next;
  }
  return changes as ExerciseUpdate;
}

/** A new exercise sends only the fields that have a value. */
function filledFields(draft: Draft): ExerciseUpdate {
  return Object.fromEntries(
    Object.entries(changesBetween(EMPTY_DRAFT, draft)).filter(([, value]) => value !== '' && !(Array.isArray(value) && value.length === 0)),
  ) as ExerciseUpdate;
}

function clientErrors(draft: Draft, creating: boolean): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  if (!draft.name.trim()) errors.name = 'Name is required';
  if (draft.bodyParts.length === 0) errors.bodyParts = 'Pick at least one body part';
  // Equipment is optional for a new exercise, but an existing one keeps at least one.
  if (!creating && draft.equipments.length === 0) errors.equipments = 'Pick at least one piece of equipment';
  return errors;
}

/** Known options plus any value the exercise already has that isn't in the
 * list (a few seeded exercises carry unnamed numeric equipment ids). */
function withCurrent(options: readonly string[], current: string[]): string[] {
  return [...options, ...current.filter((value) => !options.includes(value))];
}

function EditedBadge({ show }: { show: boolean }) {
  return show ? <span className="ml-2 rounded bg-sky-100 px-1.5 py-0.5 text-xs font-medium text-sky-800">Edited</span> : null;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="text-sm text-red-600">
      {message}
    </p>
  ) : null;
}

function CheckboxGroup(props: {
  legend: string;
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
  edited: boolean;
  error?: string;
}) {
  const toggle = (option: string) =>
    props.onChange(props.value.includes(option) ? props.value.filter((v) => v !== option) : [...props.value, option]);
  return (
    <fieldset className="space-y-2">
      {/* The badge sits outside the legend so the group's name stays plain. */}
      <legend className="float-left text-sm font-medium">{props.legend}</legend>
      <EditedBadge show={props.edited} />
      <div className="clear-both" />
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {props.options.map((option) => (
          <label key={option} className="flex items-center gap-1.5 text-sm">
            <input type="checkbox" checked={props.value.includes(option)} onChange={() => toggle(option)} />
            {option}
          </label>
        ))}
      </div>
      <FieldError id={`${props.legend}-error`} message={props.error} />
    </fieldset>
  );
}

function Labeled({ id, label, edited, children }: { id: string; label: string; edited: boolean; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <div>
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <EditedBadge show={edited} />
      </div>
      {children}
    </div>
  );
}

const inputClass = 'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 aria-[invalid=true]:border-red-500';

/** "female-variant" -> "female variant". */
const reasonLabel = (reason: string) => reason.replace(/-/g, ' ');

interface ExerciseFormProps {
  /** Omitted for a new exercise (Story 13-04). */
  exercise?: AdminExercise;
  onCreated?: (created: AdminExercise) => void;
}

export function ExerciseForm({ exercise, onCreated }: ExerciseFormProps) {
  const creating = !exercise;
  const update = useUpdateAdminExercise(exercise?.id ?? '');
  const create = useCreateAdminExercise();
  const pending = update.isPending || create.isPending;
  const saved = draftOf(exercise);
  const [draft, setDraft] = useState<Draft>(saved);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const edited = (field: Field) => exercise?.editedFields.includes(field) ?? false;
  const set = <F extends Field>(field: F, value: Draft[F]) => {
    setDraft((d) => ({ ...d, [field]: value }));
    setJustSaved(false);
  };
  const changes = changesBetween(saved, draft);
  const dirty = Object.keys(changes).length > 0;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found = clientErrors(draft, creating);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0 || (!creating && !dirty)) return;
    try {
      if (creating) {
        onCreated?.(await create.mutateAsync(filledFields(draft)));
        return;
      }
      await update.mutateAsync(changes);
      setJustSaved(true);
    } catch (error) {
      const fieldErrors = error instanceof ApiError ? error.problem?.errors?.filter((e) => e.field in draft) : undefined;
      if (fieldErrors?.length) {
        setErrors(Object.fromEntries(fieldErrors.map((e) => [e.field, e.message])));
      } else {
        setFormError(error instanceof Error ? error.message : 'Save failed');
      }
    }
  }

  // Story 16-04 — the URL the catalog had before Lyfta's, one click away.
  const previousMedia = (field: 'imageUrl' | 'videoUrl', legacy: string | undefined, noun: string) =>
    legacy && legacy !== draft[field].trim() ? (
      <p className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        Previous {noun}: <span className="break-all">{legacy}</span>
        <button type="button" onClick={() => set(field, legacy)} className="rounded border border-zinc-300 px-2 py-0.5 text-zinc-700">
          Use previous {noun}
        </button>
      </p>
    ) : null;

  const linesField = (field: 'instructions' | 'tips', label: string) => (
    <Labeled id={field} label={label} edited={edited(field)}>
      <textarea
        id={field}
        rows={field === 'instructions' ? 6 : 4}
        value={draft[field].join('\n')}
        onChange={(e) => set(field, e.target.value.split('\n'))}
        className={inputClass}
      />
    </Labeled>
  );

  const urlField = (field: 'imageUrl' | 'videoUrl', label: string) => (
    <Labeled id={field} label={label} edited={edited(field)}>
      <input
        id={field}
        type="url"
        value={draft[field]}
        onChange={(e) => set(field, e.target.value)}
        aria-invalid={errors[field] ? true : undefined}
        aria-describedby={errors[field] ? `${field}-error` : undefined}
        placeholder="https://…"
        className={inputClass}
      />
      <FieldError id={`${field}-error`} message={errors[field]} />
    </Labeled>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-xl bg-white p-6 ring-1 ring-zinc-200">
      <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-500">
        {exercise?.source === 'custom' && <span className="rounded bg-sky-100 px-1.5 py-0.5 text-sky-800">Custom</span>}
        {exercise?.hidden && (
          <span className="rounded bg-zinc-100 px-1.5 py-0.5">
            {exercise.hiddenReason ? `Hidden: ${reasonLabel(exercise.hiddenReason)}` : 'Hidden'}
          </span>
        )}
        {exercise?.lyftaId && <span>Lyfta #{exercise.lyftaId}</span>}
      </div>

      <Labeled id="name" label="Name" edited={edited('name')}>
        <input
          id="name"
          value={draft.name}
          onChange={(e) => set('name', e.target.value)}
          aria-invalid={errors.name ? true : undefined}
          className={inputClass}
        />
        <FieldError id="name-error" message={errors.name} />
      </Labeled>

      <CheckboxGroup
        legend="Body parts"
        options={withCurrent(BODY_PART_CATEGORIES, draft.bodyParts)}
        value={draft.bodyParts}
        onChange={(v) => set('bodyParts', v)}
        edited={edited('bodyParts')}
        error={errors.bodyParts}
      />
      <CheckboxGroup
        legend="Equipment"
        options={withCurrent(EQUIPMENT_OPTIONS, draft.equipments)}
        value={draft.equipments}
        onChange={(v) => set('equipments', v)}
        edited={edited('equipments')}
        error={errors.equipments}
      />

      <Labeled id="exerciseType" label="Exercise type" edited={edited('exerciseType')}>
        <select id="exerciseType" value={draft.exerciseType} onChange={(e) => set('exerciseType', e.target.value)} className={inputClass}>
          {EXERCISE_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </Labeled>

      <div className="grid gap-4 sm:grid-cols-2">
        {(['targetMuscles', 'synergistMuscles'] as const).map((field) => (
          <Labeled key={field} id={field} label={field === 'targetMuscles' ? 'Target muscles' : 'Synergist muscles'} edited={edited(field)}>
            <select
              id={field}
              multiple
              size={8}
              value={draft[field]}
              onChange={(e) => set(field, Array.from(e.target.selectedOptions, (o) => o.value))}
              className={inputClass}
            >
              {withCurrent(MUSCLE_OPTIONS, draft[field]).map((muscle) => (
                <option key={muscle} value={muscle}>
                  {muscle}
                </option>
              ))}
            </select>
          </Labeled>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          {urlField('imageUrl', 'Image URL')}
          {previousMedia('imageUrl', exercise?.legacyImageUrl, 'image')}
          {draft.imageUrl.trim() ? (
            <img src={draft.imageUrl.trim()} alt="Image preview" className="h-40 rounded-lg object-contain ring-1 ring-zinc-200" />
          ) : (
            <p className="text-sm text-zinc-500">No image — the app shows a placeholder.</p>
          )}
        </div>
        <div className="space-y-2">
          {urlField('videoUrl', 'Video URL')}
          {previousMedia('videoUrl', exercise?.legacyVideoUrl, 'video')}
          {draft.videoUrl.trim() ? (
            <video src={draft.videoUrl.trim()} aria-label="Video preview" controls muted className="h-40 rounded-lg ring-1 ring-zinc-200" />
          ) : (
            <p className="text-sm text-zinc-500">No video.</p>
          )}
        </div>
      </div>

      <Labeled id="overview" label="Overview" edited={edited('overview')}>
        <textarea id="overview" rows={3} value={draft.overview} onChange={(e) => set('overview', e.target.value)} className={inputClass} />
      </Labeled>
      {linesField('instructions', 'Instructions (one step per line)')}
      {linesField('tips', 'Tips (one per line)')}

      {formError && (
        <p role="alert" className="text-sm text-red-600">
          {formError}
        </p>
      )}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {pending ? 'Saving…' : creating ? 'Create' : 'Save'}
        </button>
        {justSaved && !dirty && (
          <span role="status" className="text-sm text-emerald-700">
            Saved
          </span>
        )}
        <span className="text-xs text-zinc-500">Media URLs must be https and point straight at an image or MP4 file.</span>
      </div>
    </form>
  );
}
