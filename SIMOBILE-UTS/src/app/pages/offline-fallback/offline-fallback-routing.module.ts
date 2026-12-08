import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { OfflineFallbackPage } from './offline-fallback.page';

const routes: Routes = [
  {
    path: '',
    component: OfflineFallbackPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class OfflineFallbackPageRoutingModule {}
