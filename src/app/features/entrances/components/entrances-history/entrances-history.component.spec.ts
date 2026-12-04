import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EntrancesHistoryComponent } from './entrances-history.component';

describe('EntrancesHistoryComponent', () => {
  let component: EntrancesHistoryComponent;
  let fixture: ComponentFixture<EntrancesHistoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EntrancesHistoryComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EntrancesHistoryComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
