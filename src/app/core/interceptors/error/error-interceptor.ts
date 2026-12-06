import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { ApiError } from '@core/models/core.models';

/**
 * Mapa statusów odpowiedzi HTTP na czytelne klucze tłumaczeń `apiErrors.*`.
 * @type {Record<number, string>}
 */
const STATUS_ERROR_MAP: Record<number, string> = {
  0: 'apiErrors.network',
  401: 'apiErrors.unauthorized',
  403: 'apiErrors.forbidden',
  409: 'apiErrors.conflict',
  429: 'apiErrors.rateLimit',
};

/**
 * Interceptor HTTP przechwytujący błędy odpowiedzi serwera i normalizujący je do jednolitego formatu `ApiError`.
 *
 * ### Zasady mapowania:
 * - **Status 0: ** Brak połączenia z serwerem (`apierrors.network`).
 * - **Status 400: ** Treść błędu z odpowiedzi backendu lub domyślny fallback (`apierrors.default`).
 * - **Status 401: ** Błąd uwierzytelnienia (`apierrors.unauthorized`).
 * - **Status 403: ** Brak uprawnień (`apierrors.forbidden`).
 * - **Status 409: ** Konflikt unikalności danych (`apierrors.conflict`).
 * - **Status 429: ** Limit zapytań do API (`apierrors.rateLimit`).
 * - **Pozostałe błędy (np. 500): ** Ogólny błąd serwera (`apierrors.server`).
 *
 * @constant errorInterceptor
 * @param {HttpRequest<unknown>} req Wychodzące żądanie HTTP.
 * @param {HttpHandlerFn} next Następny handler w łańcuchu przetwarzania HTTP.
 * @returns {Observable<HttpEvent<unknown>>} Strumień Observable zdarzeń HTTP ze znormalizowaną obsługą błędów.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const { status, error: body } = err;

      let normalizedError: ApiError;

      if (status === 400) {
        normalizedError =
          typeof body === 'object' && body !== null ? body : { error: 'apiErrors.default' };
      } else {
        const errorKey = STATUS_ERROR_MAP[status] ?? 'apiErrors.server';
        normalizedError = { error: errorKey };
      }

      return throwError(() => normalizedError);
    }),
  );
};
