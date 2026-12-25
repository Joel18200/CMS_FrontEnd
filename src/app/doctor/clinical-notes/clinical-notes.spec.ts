import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClinicalNotes } from './clinical-notes';

describe('ClinicalNotes', () => {
  let component: ClinicalNotes;
  let fixture: ComponentFixture<ClinicalNotes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClinicalNotes]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ClinicalNotes);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
