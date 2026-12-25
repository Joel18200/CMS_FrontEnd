import { TestBed } from '@angular/core/testing';

import { LabOrder } from './lab-order';

describe('LabOrder', () => {
  let service: LabOrder;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LabOrder);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
