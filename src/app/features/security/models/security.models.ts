/**
 * Model pojedynczego czujnika lub elementu systemu bezpieczeństwa używany w widoku aplikacji.
 *
 * @interface SecuritySensor
 * @property id Unikalny identyfikator czujnika (np. `'motion_sensor'`).
 * @property name Czytelna nazwa lub klucz i18n czujnika wyświetlana w widoku.
 * @property active Flaga określająca stan aktywności czujnika (`true` — włączony, `false` — wyłączony).
 * @property motionDetected Flaga określająca wykrycie ruchu (`true` — wykryto ruch, `false` — brak ruchu).
 */
export interface SecuritySensor {
  id: string;
  name: string;
  active: boolean;
  motionDetected: boolean;
}

/**
 * Model danych czujnika bezpieczeństwa zwracany bezpośrednio przez API backendu.
 *
 * @interface SecuritySensorItem
 * @property _id Opcjonalny unikalny identyfikator czujnika w bazie danych MongoDB.
 * @property name Nazwa/klucz czujnika w systemie (np. `'motion_sensor'`).
 * @property state Stan aktywności zwracany przez API: `1` — włączony, `0` — wyłączony.
 * @property motionState Opcjonalny stan detekcji ruchu zwracany przez API: `1` — ruch wykryty, `0` — brak ruchu.
 * @property updatedAt Opcjonalna data i godzina ostatniej zmiany stanu (format ISO 8601).
 */
export interface SecuritySensorItem {
  _id?: string;
  name: string;
  state: 0 | 1;
  motionState?: 0 | 1;
  updatedAt?: string;
}

/**
 * Ładunek danych wysyłany przez SSE przy zmianie stanu czujnika (`security:security_updated`).
 *
 * @interface SecurityUpdatedEvent
 * @property name Nazwa czujnika, którego stan uległ zmianie.
 * @property state Stan aktywności zwracany przez API: `1` — włączony, `0` — wyłączony.
 * @property motionState Opcjonalny stan detekcji ruchu: `1` — ruch wykryty, `0` — brak ruchu.
 */
export interface SecurityUpdatedEvent {
  name: string;
  state: 0 | 1;
  motionState?: 0 | 1;
}

/**
 * Model pojedynczego wpisu historii zmian stanu bezpieczeństwa zwracany przez API.
 *
 * @interface SecurityHistoryItem
 * @property _id Unikalny identyfikator wpisu historii w bazie danych.
 * @property name Nazwa czujnika, którego dotyczy wpis historii.
 * @property state Stan aktywności w momencie zdarzenia: `1` — włączono, `0` — wyłączono.
 * @property createdAt Data i godzina zdarzenia (format ISO 8601).
 * @property userId Dane użytkownika, który zmienił stan — `null` lub brak pola oznacza system.
 */
export interface SecurityHistoryItem {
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
 * Model wpisu historii bezpieczeństwa po przetworzeniu przez serwis — gotowy do wyświetlenia w szablonie.
 *
 * @interface SecurityHistory
 * @property id Unikalny identyfikator wpisu historii (pochodzi z `SecurityHistoryItem._id`).
 * @property name Nazwa czujnika (klucz i18n lub etykieta).
 * @property action Akcja wykonana na czujniku: `'ON'` — włączono, `'OFF'` — wyłączono.
 * @property time Sformatowany czas zdarzenia do wyświetlenia w widoku (np. `'21:15'`).
 * @property user Nazwa użytkownika, który wykonał akcję (lub `'System'`).
 */
export interface SecurityHistory {
  id: string;
  name: string;
  action: 'ON' | 'OFF';
  time: string;
  user: string;
}

/**
 * Odpowiedź serwera po pomyślnym wyczyszczeniu historii zdarzeń bezpieczeństwa.
 *
 * @interface ResetSecurityHistoryResponse
 * @property message Komunikat potwierdzający operację.
 * @property deletedCount Opcjonalna liczba usuniętych wpisów historii.
 */
export interface ResetSecurityHistoryResponse {
  message: string;
  deletedCount?: number;
}

/**
 * Model pojedynczej reguły harmonogramu bezpieczeństwa zwracany bezpośrednio przez API backendu.
 *
 * @interface SecurityScheduleRuleItem
 * @property _id Unikalny identyfikator reguły w bazie danych MongoDB.
 * @property name Czytelna nazwa reguły (np. `'Ochrona nocna'`).
 * @property days Tablica dni tygodnia (`0-6`, gdzie `0 = Poniedziałek`), w których reguła obowiązuje.
 * @property startTime Godzina włączenia w formacie `"HH:MM"`.
 * @property endTime Godzina wyłączenia w formacie `"HH:MM"`.
 * @property sensors Lista identyfikatorów czujników objętych regułą (np. `['motion_sensor']`).
 * @property active Flaga określająca, czy reguła jest obecnie aktywna.
 * @property userId Opcjonalny identyfikator użytkownika, który utworzył regułę.
 * @property createdAt Opcjonalna data utworzenia wpisu (format ISO 8601).
 * @property updatedAt Opcjonalna data ostatniej modyfikacji (format ISO 8601).
 */
export interface SecurityScheduleRuleItem {
  _id: string;
  name: string;
  days: number[];
  startTime: string;
  endTime: string;
  sensors: string[];
  active: boolean;
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Model reguły harmonogramu bezpieczeństwa po przetworzeniu przez serwis — gotowy do wyświetlenia w widoku.
 *
 * @interface SecurityScheduleRule
 * @property id Unikalny identyfikator reguły (odpowiada `_id` z API).
 * @property name Czytelna nazwa reguły harmonogramu.
 * @property days Dni tygodnia (`0-6`), w których reguła jest uruchamiana.
 * @property startTime Czas włączenia w formacie `"HH:MM"`.
 * @property endTime Czas wyłączenia w formacie `"HH:MM"`.
 * @property sensors Wybrane czujniki objęte regułą.
 * @property active Status aktywności reguły.
 * @property createdAt Opcjonalna data utworzenia reguły.
 */
export interface SecurityScheduleRule {
  id: string;
  name: string;
  days: number[];
  startTime: string;
  endTime: string;
  sensors: string[];
  active: boolean;
  createdAt?: string;
}

/**
 * Dane wejściowe przesyłane do API podczas tworzenia nowej reguły harmonogramu bezpieczeństwa.
 *
 * @interface CreateSecurityScheduleRulePayload
 * @property name Nazwa reguły harmonogramu.
 * @property days Tablica wybranych dni tygodnia (`0-6`).
 * @property startTime Czas włączenia (`"HH:MM"`).
 * @property endTime Czas wyłączenia (`"HH:MM"`).
 * @property sensors Lista czujników przypisanych do reguły.
 */
export interface CreateSecurityScheduleRulePayload {
  name: string;
  days: number[];
  startTime: string;
  endTime: string;
  sensors: string[];
}

/**
 * Odpowiedź serwera po pomyślnym usunięciu reguły harmonogramu bezpieczeństwa.
 *
 * @interface DeleteSecurityScheduleRuleResponse
 * @property message Komunikat potwierdzający usunięcie reguły.
 * @property deletedCount Opcjonalna liczba usuniętych dokumentów.
 */
export interface DeleteSecurityScheduleRuleResponse {
  message: string;
  deletedCount?: number;
}
