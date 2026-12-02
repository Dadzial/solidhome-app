import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SecurityWidgetComponent } from './security-widget.component';

describe('SecurityWidgetComponent', () => {
  let component: SecurityWidgetComponent;
  let fixture: ComponentFixture<SecurityWidgetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SecurityWidgetComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SecurityWidgetComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
