import { TestBed } from '@angular/core/testing';

import { LabTest } from './lab-test';

describe('LabTest', () => {
  let service: LabTest;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LabTest);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
