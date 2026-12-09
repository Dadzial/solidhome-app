import { Component } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-security-history',
  imports: [SvgIconComponent, TranslatePipe],
  standalone: true,
  templateUrl: './security-history.component.html',
  styles: ``,
})
export class SecurityHistoryComponent {}
