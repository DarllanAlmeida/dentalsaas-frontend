import { HttpErrorResponse } from '@angular/common/http';

interface ApiErrorBody {
  message?: string;
  errors?: Record<string, string>;
}

/** Surfaces the backend's field-level validation message when there is one, falling back otherwise. */
export function extractErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }

  const body = error.error as ApiErrorBody | undefined;
  const firstFieldError = body?.errors ? Object.values(body.errors)[0] : undefined;

  return firstFieldError ?? body?.message ?? fallback;
}
