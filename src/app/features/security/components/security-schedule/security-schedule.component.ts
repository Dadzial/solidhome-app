import { Component } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-security-schedule',
  imports: [SvgIconComponent, TranslatePipe],
  standalone: true,
  templateUrl: './security-schedule.component.html',
  styles: ``,
})
export class SecurityScheduleComponent {}
