/**
 * Deliberately no `completedAt` here — this backend field is a real `Date`,
 * and this app's iOS `JSONDecoder` has never needed (and isn't configured
 * for) ISO8601 date decoding; nothing in the Completion Summary UI spec
 * (`docs/spec/idea.md`) actually needs a displayed timestamp, so it's kept
 * server-side only rather than introducing that decoding question for a
 * field nothing renders. `selfieUrl` is `null` unless Story 06-04's
 * `POST .../today/selfie` was called earlier in the session.
 */
export class CompletionSummaryResponseDto {
  exerciseCount!: number;
  /** Story 20-01 — how many of `exerciseCount` were skipped rather than done. */
  skippedCount!: number;
  selfieUrl!: string | null;

  static from(exerciseCount: number, selfieUrl: string | null, skippedCount = 0): CompletionSummaryResponseDto {
    const dto = new CompletionSummaryResponseDto();
    dto.exerciseCount = exerciseCount;
    dto.skippedCount = skippedCount;
    dto.selfieUrl = selfieUrl;
    return dto;
  }
}
