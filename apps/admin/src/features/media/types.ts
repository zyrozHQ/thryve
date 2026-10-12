/** Mirrors the backend's `MediaSuggestionResponseDto` (Story 13-07). */
export interface MediaSuggestion {
  id: string;
  exerciseId: string;
  exerciseName?: string;
  field: 'image' | 'video';
  url: string;
  /** What the exercise has in that field now, if anything. */
  currentUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  checkedAt: string;
}

export interface BatchApproveResult {
  id: string;
  status: 'approved' | 'failed';
  message?: string;
}

/** The 409 the server sends when the exercise already has that field. */
export const FIELD_FILLED_PROBLEM = '/problems/media-field-filled';
