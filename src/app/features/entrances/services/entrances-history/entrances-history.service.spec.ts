import { TestBed } from '@angular/core/testing';

import { EntrancesHistoryService } from './entrances-history.service';

describe('EntrancesHistoryService', () => {
  let service: EntrancesHistoryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(EntrancesHistoryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
