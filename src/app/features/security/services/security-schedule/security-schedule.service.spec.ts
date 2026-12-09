import { TestBed } from '@angular/core/testing';

import { SecurityScheduleService } from './security-schedule.service';

describe('SecurityScheduleService', () => {
  let service: SecurityScheduleService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SecurityScheduleService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
