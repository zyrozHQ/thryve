/**
 * Deliberately no `completedAt` here — this backend field is a real `Date`,
 * and this app's iOS `JSONDecoder` has never needed (and isn't configured
 * for) ISO8601 date decoding; nothing in the Completion Summary UI spec
 * (`docs/spec/idea.md`) actually needs a displayed timestamp, so it's kept
 * server-side only rather than introducing that decoding question for a
 * field nothing renders. `selfieUrl` is always `null` until Story 06-04
 * (blocked — no Cloudflare R2 credentials yet) actually populates it.
 */
export class CompletionSummaryResponseDto {
  exerciseCount!: number;
  selfieUrl!: string | null;

  static from(exerciseCount: number, selfieUrl: string | null): CompletionSummaryResponseDto {
    const dto = new CompletionSummaryResponseDto();
    dto.exerciseCount = exerciseCount;
    dto.selfieUrl = selfieUrl;
    return dto;
  }
}
