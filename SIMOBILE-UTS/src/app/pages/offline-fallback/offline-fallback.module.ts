import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';

import { OfflineFallbackPageRoutingModule } from './offline-fallback-routing.module';
import { OfflineFallbackPage } from './offline-fallback.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    OfflineFallbackPageRoutingModule
  ],
  declarations: [OfflineFallbackPage]
})
export class OfflineFallbackPageModule {}
