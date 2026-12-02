import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';

import { BranchesMapPageRoutingModule } from './branches-map-routing.module';
import { BranchesMapPage } from './branches-map.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    BranchesMapPageRoutingModule
  ],
  declarations: [BranchesMapPage]
})
export class BranchesMapPageModule { }
