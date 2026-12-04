import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EntrancesScheduleComponent } from './entrances-schedule.component';

describe('EntrancesScheduleComponent', () => {
  let component: EntrancesScheduleComponent;
  let fixture: ComponentFixture<EntrancesScheduleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EntrancesScheduleComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EntrancesScheduleComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
