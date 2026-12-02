import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EntrancesWidgetComponent } from './entrances-widget.component';

describe('EntrancesWidgetComponent', () => {
  let component: EntrancesWidgetComponent;
  let fixture: ComponentFixture<EntrancesWidgetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EntrancesWidgetComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EntrancesWidgetComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
