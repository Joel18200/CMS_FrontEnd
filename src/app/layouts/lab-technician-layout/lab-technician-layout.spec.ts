import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LabTechnicianLayout } from './lab-technician-layout';

describe('LabTechnicianLayout', () => {
  let component: LabTechnicianLayout;
  let fixture: ComponentFixture<LabTechnicianLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LabTechnicianLayout]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LabTechnicianLayout);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
