import { TestBed } from '@angular/core/testing';

import { LabResult } from './lab-result';

describe('LabResult', () => {
  let service: LabResult;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LabResult);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
