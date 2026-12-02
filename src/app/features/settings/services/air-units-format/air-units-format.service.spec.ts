import { TestBed } from '@angular/core/testing';

import { AirUnitsFormatService } from './air-units-format.service';

describe('AirUnitsFormatService', () => {
  let service: AirUnitsFormatService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AirUnitsFormatService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
