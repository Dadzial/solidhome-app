import { TestBed } from '@angular/core/testing';

import { SecurityHistoryService } from './security-history.service';

describe('SecurityHistoryService', () => {
  let service: SecurityHistoryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SecurityHistoryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
