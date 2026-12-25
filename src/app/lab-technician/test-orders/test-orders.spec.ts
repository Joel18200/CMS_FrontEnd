import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TestOrders } from './test-orders';

describe('TestOrders', () => {
  let component: TestOrders;
  let fixture: ComponentFixture<TestOrders>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestOrders]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TestOrders);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
