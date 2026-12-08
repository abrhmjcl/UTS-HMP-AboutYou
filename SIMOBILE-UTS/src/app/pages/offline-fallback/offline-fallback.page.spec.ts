import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OfflineFallbackPage } from './offline-fallback.page';

describe('OfflineFallbackPage', () => {
  let component: OfflineFallbackPage;
  let fixture: ComponentFixture<OfflineFallbackPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(OfflineFallbackPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
