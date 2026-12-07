import { TestBed } from '@angular/core/testing';

import { EntrancesScheduleService } from './entrances-schedule.service';

describe('EntrancesScheduleService', () => {
  let service: EntrancesScheduleService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(EntrancesScheduleService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
