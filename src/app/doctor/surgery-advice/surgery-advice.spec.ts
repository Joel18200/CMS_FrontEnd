import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SurgeryAdvice } from './surgery-advice';

describe('SurgeryAdvice', () => {
  let component: SurgeryAdvice;
  let fixture: ComponentFixture<SurgeryAdvice>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SurgeryAdvice]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SurgeryAdvice);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
