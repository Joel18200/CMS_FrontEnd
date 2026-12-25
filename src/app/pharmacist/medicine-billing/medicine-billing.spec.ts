import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MedicineBilling } from './medicine-billing';

describe('MedicineBilling', () => {
  let component: MedicineBilling;
  let fixture: ComponentFixture<MedicineBilling>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MedicineBilling]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MedicineBilling);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
