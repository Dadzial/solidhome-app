import { Component } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-entrances-history',
  imports: [SvgIconComponent, TranslatePipe],
  templateUrl: './entrances-history.component.html',
  styles: ``,
})
export class EntrancesHistoryComponent {}
