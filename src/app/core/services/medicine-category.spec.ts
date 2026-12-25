import { TestBed } from '@angular/core/testing';

import { MedicineCategory } from './medicine-category';

describe('MedicineCategory', () => {
  let service: MedicineCategory;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MedicineCategory);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
