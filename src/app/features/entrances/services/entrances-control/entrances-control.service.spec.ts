import { TestBed } from '@angular/core/testing';

import { EntrancesControlService } from './entrances-control.service';

describe('EntrancesControlService', () => {
  let service: EntrancesControlService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(EntrancesControlService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
