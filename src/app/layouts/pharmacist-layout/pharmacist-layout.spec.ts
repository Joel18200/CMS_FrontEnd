import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PharmacistLayout } from './pharmacist-layout';

describe('PharmacistLayout', () => {
  let component: PharmacistLayout;
  let fixture: ComponentFixture<PharmacistLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PharmacistLayout]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PharmacistLayout);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
