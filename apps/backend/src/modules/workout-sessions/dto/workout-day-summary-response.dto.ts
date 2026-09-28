/** Story 08-02 — one day in the Dashboard's Weekly Calendar Strip. */
export class WorkoutDaySummaryResponseDto {
  date!: string;
  isRestDay!: boolean;
  isLogged!: boolean;

  static from(date: string, isRestDay: boolean, isLogged: boolean): WorkoutDaySummaryResponseDto {
    const dto = new WorkoutDaySummaryResponseDto();
    dto.date = date;
    dto.isRestDay = isRestDay;
    dto.isLogged = isLogged;
    return dto;
  }
}
