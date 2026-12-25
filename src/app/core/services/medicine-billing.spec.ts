import { TestBed } from '@angular/core/testing';

import { MedicineBilling } from './medicine-billing';

describe('MedicineBilling', () => {
  let service: MedicineBilling;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MedicineBilling);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
