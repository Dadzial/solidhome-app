/**
 * Dane wysyłane do endpointu API w celu aktualizacji profilu użytkownika.
 *
 * Wszystkie pola są opcjonalne — wysyłane są tylko te, które użytkownik chce zmienić.
 *
 * @interface UpdateUserRequest
 * @property email Nowy adres e-mail użytkownika.
 * @property userName Nowa nazwa użytkownika (login).
 * @property currentPassword Aktualne hasło użytkownika — wymagane do weryfikacji tożsamości przy zmianie hasła.
 * @property password Nowe hasło użytkownika w postaci jawnej (szyfrowane po stronie HTTPS).
 */
export interface UpdateUserRequest {
  email?: string;
  userName?: string;
  currentPassword?: string;
  password?: string;
}

/**
 * Odpowiedź serwera po pomyślnej aktualizacji danych użytkownika.
 *
 * @interface UpdateUserResponse
 * @property _id Unikalny identyfikator zaktualizowanego konta w bazie danych.
 * @property userName Zaktualizowana nazwa użytkownika widoczna w systemie.
 */
export interface UpdateUserResponse {
  _id: string;
  userName: string;
}

/**
 * Typ reprezentujący dostępne formaty czasu w aplikacji.
 */
export type TimeFormat = '12h' | '24h';

/**
 * Typ reprezentujący dostępne jednostki temperatury w aplikacji.
 */
export type TemperatureUnit = 'C' | 'F';

/**
 * Typ reprezentujący dostępne jednostki ciśnienia w aplikacji.
 */
export type PressureUnit = 'hPa' | 'mmHg';

/**
 * Typ reprezentujący dostępne jednostki wilgotności w aplikacji.
 */
export type HumidityUnit = '%' | 'g/m³';

/**
 * Typ reprezentujący parametry powietrza obsługiwane przez serwis formatujący jednostki.
 */
export type AirFormatMetric = 'temperature' | 'humidity' | 'pressure';
