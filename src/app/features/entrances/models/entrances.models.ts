/**
 * Model pojedynczego wejścia (bramy/drzwi) używany w widoku aplikacji.
 *
 * @interface Entrance
 * @property id Unikalny identyfikator wejścia (np. `'garage_gate'`).
 * @property name Czytelna nazwa lub klucz i18n wejścia wyświetlana w widoku.
 * @property open Flaga określająca aktualny stan wejścia (`true` — otwarte, `false` — zamknięte).
 * @property type Opcjonalny typ wejścia (`'gate'` — brama, `'door'` — drzwi).
 */
export interface Entrance {
  id: string;
  name: string;
  open: boolean;
  type?: 'gate' | 'door' | string;
}

/**
 * Model danych wejścia zwracany bezpośrednio przez API backendu.
 *
 * @interface EntranceItem
 * @property _id Opcjonalny unikalny identyfikator wejścia w bazie danych MongoDB.
 * @property name Nazwa/klucz wejścia w systemie (np. `'garage_gate'`).
 * @property state Stan wejścia zwracany przez API: `1` — otwarte, `0` — zamknięte.
 * @property updatedAt Opcjonalna data i godzina ostatniej zmiany stanu wejścia (format ISO 8601).
 */
export interface EntranceItem {
  _id?: string;
  name: string;
  state: 0 | 1;
  updatedAt?: string;
}

/**
 * Ładunek danych wysyłany przez SSE przy zmianie stanu wejścia (`entrances:entrance_updated`).
 *
 * @interface EntranceUpdatedEvent
 * @property name Nazwa wejścia, którego stan uległ zmianie.
 * @property state Stan wejścia zwracany przez API: `1` — otwarte, `0` — zamknięte.
 */
export interface EntranceUpdatedEvent {
  name: string;
  state: 0 | 1;
}

/**
 * Model pojedynczego wpisu historii zmian stanu wejścia zwracany przez API.
 *
 * @interface EntranceHistoryItem
 * @property _id Unikalny identyfikator wpisu historii w bazie danych.
 * @property name Nazwa wejścia, którego dotyczy wpis historii.
 * @property state Stan wejścia w momencie zdarzenia: `1` — otwarte, `0` — zamknięte.
 * @property createdAt Data i godzina zdarzenia (format ISO 8601).
 * @property userId Dane użytkownika, który zmienił stan wejścia — `null` lub brak pola oznacza użytkownika nieznanego lub system.
 */
export interface EntranceHistoryItem {
  _id: string;
  name: string;
  state: 0 | 1;
  createdAt: string;
  userId?: {
    _id: string;
    userName: string;
    email: string;
  } | null;
}

/**
 * Model wpisu historii wejść po przetworzeniu przez serwis — gotowy do wyświetlenia w szablonie.
 *
 * @interface EntranceHistory
 * @property id Unikalny identyfikator wpisu historii (pochodzi z `EntranceHistoryItem._id`).
 * @property name Nazwa wejścia (klucz i18n lub etykieta).
 * @property action Akcja wykonana na wejściu: `'OPEN'` — otwarto, `'CLOSE'` — zamknięto.
 * @property time Sformatowany czas zdarzenia do wyświetlenia w widoku (np. `'14:35'`).
 * @property user Nazwa użytkownika, który wykonał akcję (lub wartość domyślna gdy brak danych).
 */
export interface EntranceHistory {
  id: string;
  name: string;
  action: 'OPEN' | 'CLOSE';
  time: string;
  user: string;
}

/**
 * Odpowiedź serwera po pomyślnym wyczyszczeniu historii zmian wejść.
 *
 * @interface ResetEntranceHistoryResponse
 * @property message Komunikat potwierdzający operację (np. `'History reset successfully'`).
 * @property deletedCount Opcjonalna liczba usuniętych wpisów historii.
 */
export interface ResetEntranceHistoryResponse {
  message: string;
  deletedCount?: number;
}

/**
 * Model pojedynczej reguły harmonogramu wejść zwracany bezpośrednio przez API backendu.
 *
 * @interface EntranceScheduleRuleItem
 * @property _id Unikalny identyfikator reguły w bazie danych MongoDB.
 * @property name Czytelna nazwa reguły (np. `'Poranny wyjazd'`).
 * @property days Tablica dni tygodnia (`0-6`, gdzie `0 = Poniedziałek`), w których reguła obowiązuje.
 * @property startTime Godzina otwarcia w formacie `"HH:MM"`.
 * @property endTime Godzina zamknięcia w formacie `"HH:MM"`.
 * @property entrances Lista identyfikatorów wejść objętych regułą (np. `['garage_gate']`).
 * @property active Flaga określająca, czy reguła jest obecnie aktywna.
 * @property userId Opcjonalny identyfikator użytkownika, który utworzył regułę.
 * @property createdAt Opcjonalna data utworzenia wpisu (format ISO 8601).
 * @property updatedAt Opcjonalna data ostatniej modyfikacji (format ISO 8601).
 */
export interface EntranceScheduleRuleItem {
  _id: string;
  name: string;
  days: number[];
  startTime: string;
  endTime: string;
  entrances: string[];
  active: boolean;
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Model reguły harmonogramu wejść po przetworzeniu przez serwis — gotowy do wyświetlenia w widoku.
 *
 * @interface EntranceScheduleRule
 * @property id Unikalny identyfikator reguły (odpowiada `_id` z API).
 * @property name Czytelna nazwa reguły harmonogramu.
 * @property days Dni tygodnia (`0-6`), w których reguła jest uruchamiana.
 * @property startTime Czas otwarcia w formacie `"HH:MM"`.
 * @property endTime Czas zamknięcia w formacie `"HH:MM"`.
 * @property entrances Wybrane wejścia objęte regułą.
 * @property active Status aktywności reguły.
 * @property createdAt Opcjonalna data utworzenia reguły.
 */
export interface EntranceScheduleRule {
  id: string;
  name: string;
  days: number[];
  startTime: string;
  endTime: string;
  entrances: string[];
  active: boolean;
  createdAt?: string;
}

/**
 * Dane wejściowe przesyłane do API podczas tworzenia nowej reguły harmonogramu wejść.
 *
 * @interface CreateEntranceScheduleRulePayload
 * @property name Nazwa reguły harmonogramu.
 * @property days Tablica wybranych dni tygodnia (`0-6`).
 * @property startTime Czas otwarcia (`"HH:MM"`).
 * @property endTime Czas zamknięcia (`"HH:MM"`).
 * @property entrances Lista wejść przypisanych do reguły.
 */
export interface CreateEntranceScheduleRulePayload {
  name: string;
  days: number[];
  startTime: string;
  endTime: string;
  entrances: string[];
}

/**
 * Odpowiedź serwera po pomyślnym usunięciu reguły harmonogramu wejść.
 *
 * @interface DeleteEntranceScheduleRuleResponse
 * @property message Komunikat potwierdzający usunięcie reguły.
 * @property deletedCount Opcjonalna liczba usuniętych dokumentów.
 */
export interface DeleteEntranceScheduleRuleResponse {
  message: string;
  deletedCount?: number;
}
