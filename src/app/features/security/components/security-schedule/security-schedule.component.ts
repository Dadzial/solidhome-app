import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { SECURITY_NAMES_TRANSLATIONS } from '@features/security/services/security-control/security-control.service';
import { SecurityScheduleService } from '@features/security/services/security-schedule/security-schedule.service';
import { TimeUnitsFormatService } from '@features/settings/services/time-units-format/time-units-format.service';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorOverlayComponent } from '@shared/components/error-overlay/error-overlay.component';
import { TimeFormatPipe } from '@shared/pipes/time-format/time-format-pipe';
import { SvgIconComponent } from 'angular-svg-icon';

/**
 * Komponent zarządzania harmonogramem bezpieczeństwa w systemie SolidHome.
 *
 * Umożliwia przeglądanie zdefiniowanych reguł czasowych, dodawanie nowych reguł z wyborem
 * nazwy, dni tygodnia, przedziału godzinowego (suwak podwójny) i przypisanych czujników,
 * a także włączanie/wyłączanie oraz usuwanie istniejących reguł.
 *
 * ### Zasady działania:
 * - Pobiera listę reguł z API za pośrednictwem `SecurityScheduleService` w cyklu życia `ngOnInit`.
 * - Udostępnia sygnały stanu (`schedule`, `errorMessage`, `empty`) bezpośrednio do szablonu HTML.
 * - Formularz dodawania reguły (`enableAddSchedule`) waliduje obecność nazwy, dni tygodnia i czujników (`canSave`).
 */
@Component({
  selector: 'app-security-schedule',
  imports: [TranslatePipe, SvgIconComponent, ErrorOverlayComponent, TimeFormatPipe],
  standalone: true,
  templateUrl: './security-schedule.component.html',
  styles: ``,
})
export class SecurityScheduleComponent implements OnInit {
  /** Serwis zarządzający regułami harmonogramu bezpieczeństwa w systemie. */
  public securityScheduleService = inject(SecurityScheduleService);

  /** Serwis obsługujący format czasu w aplikacji. */
  public timeFormatService = inject(TimeUnitsFormatService);

  /** Sygnał określający dostępność fizycznej płytki sterownika. */
  public readonly isBoardOnline = this.securityScheduleService.hardwareStatusService.isBoardOnline;

  /** Klucz błędu translacji i18n otrzymany z serwisu harmonogramu. */
  public readonly errorMessage = this.securityScheduleService.errorMessage;

  /** Flaga wymuszająca ukrycie lokalnej nakładki błędu. */
  public hideError = input<boolean>(false);

  /** Sygnał przechowujący listę reguł harmonogramu. */
  public readonly schedule = this.securityScheduleService.schedule;

  /** Sygnał obliczeniowy informujący, czy lista reguł harmonogramu jest pusta. */
  public readonly empty = this.securityScheduleService.empty;

  /** Flaga sterująca widocznością formularza dodawania nowej reguły. */
  public enableAddSchedule = signal(false);

  /** Sygnał przechowujący wprowadzoną nazwę nowej reguły w formularzu. */
  public ruleName = signal('');

  /** Sygnał przechowujący indeksy wybranych dni tygodnia (0 = poniedziałek, ..., 6 = niedziela). */
  public selectedDays = signal<number[]>([]);

  /** Sygnał przechowujący listę wybranych czujników dla nowej reguły. */
  public selectedSensors = signal<string[]>(Object.keys(SECURITY_NAMES_TRANSLATIONS).slice(0, 1));

  /** Godzina włączenia w formacie dziesiętnym (0-24, krok 0.25h). */
  public start = signal(23);

  /** Godzina wyłączenia w formacie dziesiętnym (0-24, krok 0.25h). */
  public end = signal(6);

  /**
   * Sygnał obliczeniowy sprawdzający, czy formularz nowej reguły spełnia minimalne kryteria zapisu.
   */
  public canSave = computed(
    () =>
      this.ruleName().trim().length > 0 &&
      this.selectedDays().length > 0 &&
      this.selectedSensors().length > 0,
  );

  /**
   * Sygnał obliczeniowy formatujący łączny czas trwania reguły.
   */
  public duration = computed(() => {
    const d =
      this.end() >= this.start() ? this.end() - this.start() : 24 - this.start() + this.end();
    const h = Math.floor(d);
    const m = Math.round((d % 1) * 60);
    return m ? `${h}h ${m}m` : `${h}h`;
  });

  /** Klucze translacji i18n dla poszczególnych dni tygodnia. */
  public readonly weekDayKeys = [
    'common.weekdays.mon',
    'common.weekdays.tue',
    'common.weekdays.wed',
    'common.weekdays.thu',
    'common.weekdays.fri',
    'common.weekdays.sat',
    'common.weekdays.sun',
  ] as const;

  /** Słownik mapujący identyfikatory czujników na klucze translacji i18n. */
  public readonly sensorTranslations: Record<string, string | undefined> =
    SECURITY_NAMES_TRANSLATIONS;

  /** Dostępne opcje wyboru czujników z kluczami translacji i18n. */
  public readonly sensorOptions = Object.entries(SECURITY_NAMES_TRANSLATIONS).map(
    ([value, labelKey]) => ({
      value,
      labelKey,
    }),
  );

  /**
   * Inicjalizuje komponent i pobiera listę reguł harmonogramu z backendu.
   *
   * @returns {void}
   */
  public ngOnInit(): void {
    this.securityScheduleService.loadRules();
  }

  /**
   * Formatuje wartość liczbową godziny (np. 23.5) do ciągu "HH:MM".
   *
   * @param {number} val Wartość godziny w systemie dziesiętnym.
   * @returns {string} Sformatowana godzina w formacie "HH:MM".
   */
  public format(val: number): string {
    const h = Math.floor(val).toString().padStart(2, '0');
    const m = Math.round((val % 1) * 60)
      .toString()
      .padStart(2, '0');
    return `${h}:${m}`;
  }

  /**
   * Przełącza widoczność formularza dodawania nowej reguły.
   *
   * @returns {void}
   */
  public toggleAddSchedule(): void {
    const nextState = !this.enableAddSchedule();
    if (!nextState) {
      this.resetForm();
    }
    this.enableAddSchedule.set(nextState);
  }

  /**
   * Przełącza zaznaczenie pojedynczego dnia tygodnia.
   *
   * @param {number} index Indeks dnia tygodnia (0-6).
   * @returns {void}
   */
  public toggleDay(index: number): void {
    this.selectedDays.update((days) =>
      days.includes(index) ? days.filter((d) => d !== index) : [...days, index],
    );
  }

  /**
   * Sprawdza, czy dany dzień tygodnia jest zaznaczony.
   *
   * @param {number} index Indeks dnia tygodnia (0-6).
   * @returns {boolean}
   */
  public isDaySelected(index: number): boolean {
    return this.selectedDays().includes(index);
  }

  /**
   * Przełącza wybór czujnika w formularzu reguły.
   *
   * @param {string} sensorValue Identyfikator czujnika.
   * @returns {void}
   */
  public toggleSensor(sensorValue: string): void {
    this.selectedSensors.update((sensors) => {
      if (sensors.includes(sensorValue)) {
        return sensors.length > 1 ? sensors.filter((s) => s !== sensorValue) : sensors;
      }
      return [...sensors, sensorValue];
    });
  }

  /**
   * Sprawdza, czy dany czujnik jest zaznaczony w formularzu reguły.
   *
   * @param {string} sensorValue Identyfikator czujnika.
   * @returns {boolean}
   */
  public isSensorSelected(sensorValue: string): boolean {
    return this.selectedSensors().includes(sensorValue);
  }

  /**
   * Zapisuje nową regułę w API na podstawie wprowadzonych danych formularza.
   *
   * @returns {void}
   */
  public saveRule(): void {
    if (!this.canSave()) {
      return;
    }

    this.securityScheduleService
      .createRule({
        name: this.ruleName().trim(),
        days: this.selectedDays(),
        startTime: this.format(this.start()),
        endTime: this.format(this.end()),
        sensors: this.selectedSensors(),
      })
      .subscribe({
        next: () => {
          this.resetForm();
          this.enableAddSchedule.set(false);
        },
        error: (err) => {
          console.error('Failed to save security rule', err);
        },
      });
  }

  /**
   * Resetuje wartości pól formularza dodawania nowej reguły.
   *
   * @returns {void}
   */
  public resetForm(): void {
    this.ruleName.set('');
    this.selectedDays.set([]);
    this.selectedSensors.set(Object.keys(SECURITY_NAMES_TRANSLATIONS).slice(0, 1));
    this.start.set(23);
    this.end.set(6);
  }

  /**
   * Przełącza stan aktywności wybranej reguły harmonogramu.
   *
   * @param {string} id Identyfikator reguły.
   * @param {boolean} [active] Opcjonalny docelowy stan aktywności.
   * @returns {void}
   */
  public toggleRuleActive(id: string, active?: boolean): void {
    if (!this.isBoardOnline()) {
      return;
    }
    this.securityScheduleService.toggleRuleActive(id, active);
  }

  /**
   * Usuwa wybraną regułę harmonogramu.
   *
   * @param {string} id Identyfikator reguły do usunięcia.
   * @returns {void}
   */
  public deleteRule(id: string): void {
    this.securityScheduleService.deleteRule(id);
  }

  /**
   * Ponawia pobranie reguł harmonogramu po wystąpieniu błędu.
   *
   * @returns {void}
   */
  public onRetry(): void {
    this.securityScheduleService.loadRules();
  }
}
