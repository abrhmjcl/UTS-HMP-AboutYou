import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BranchesMapPage } from './branches-map.page';

describe('BranchesMapPage', () => {
  let component: BranchesMapPage;
  let fixture: ComponentFixture<BranchesMapPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(BranchesMapPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
