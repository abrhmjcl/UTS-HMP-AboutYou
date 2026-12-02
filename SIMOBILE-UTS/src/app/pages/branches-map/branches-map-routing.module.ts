import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { BranchesMapPage } from './branches-map.page';

const routes: Routes = [
  {
    path: '',
    component: BranchesMapPage
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class BranchesMapPageRoutingModule {}


