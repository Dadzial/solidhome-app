import { Component } from '@angular/core';
import { NavbarComponent } from '@shared/components/navbar/navbar.component';
import { FooterComponent } from '@shared/components/footer/footer.component';
import { TranslatePipe } from '@ngx-translate/core';
import { EntrancesWidgetComponent } from '@features/entrances/components/entrances-widget/entrances-widget.component';
import { EntrancesScheduleComponent } from '@features/entrances/components/entrances-schedule/entrances-schedule.component';
import { EntrancesHistoryComponent } from '@features/entrances/components/entrances-history/entrances-history.component';

/**
 * Komponent strony sterowania bramami i drzwiami na posesji.
 */
@Component({
  selector: 'app-gates',
  imports: [
    NavbarComponent,
    FooterComponent,
    TranslatePipe,
    EntrancesWidgetComponent,
    EntrancesScheduleComponent,
    EntrancesHistoryComponent,
  ],
  standalone: true,
  templateUrl: './gates-page.component.html',
  styles: ``,
})
export class GatesPageComponent {}
