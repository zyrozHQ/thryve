/** `POST /habits/sweep` — the calendar days ("YYYY-MM-DD") this call swept,
 * oldest first; empty when there was nothing left to do. */
export class SweepResponseDto {
  sweptDates!: string[];

  static from(sweptDates: string[]): SweepResponseDto {
    const dto = new SweepResponseDto();
    dto.sweptDates = sweptDates;
    return dto;
  }
}
