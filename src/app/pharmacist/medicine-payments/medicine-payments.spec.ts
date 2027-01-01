import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MedicinePayments } from './medicine-payments';

describe('MedicinePayments', () => {
  let component: MedicinePayments;
  let fixture: ComponentFixture<MedicinePayments>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MedicinePayments]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MedicinePayments);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
