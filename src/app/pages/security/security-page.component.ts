import { Component } from '@angular/core';
import { NavbarComponent } from '@shared/components/navbar/navbar.component';
import { FooterComponent } from '@shared/components/footer/footer.component';
import { TranslatePipe } from '@ngx-translate/core';
import { SecurityWidgetComponent } from '@features/security/components/security-widget/security-widget.component';
import { SecurityScheduleComponent } from '@features/security/components/security-schedule/security-schedule.component';
import { SecurityHistoryComponent } from '@features/security/components/security-history/security-history.component';

/**
 * Komponent strony zarządzania bezpieczeństwem domu.
 */
@Component({
  selector: 'app-security',
  imports: [
    NavbarComponent,
    FooterComponent,
    TranslatePipe,
    SecurityWidgetComponent,
    SecurityScheduleComponent,
    SecurityHistoryComponent,
  ],
  standalone: true,
  templateUrl: './security-page.component.html',
  styles: ``,
})
export class SecurityPageComponent {}
