import { Component } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-entrances-schedule',
  imports: [SvgIconComponent, TranslatePipe],
  templateUrl: './entrances-schedule.component.html',
  styles: ``,
})
export class EntrancesScheduleComponent {}
