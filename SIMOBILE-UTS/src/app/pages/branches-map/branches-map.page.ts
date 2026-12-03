import { Component, OnDestroy, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import * as L from 'leaflet';

interface StoreBranch {
  id: number;
  name: string;
  tag: string;
  address: string;
  hours: string;
  phone: string;
  lat: number;
  lng: number;
}

@Component({
  selector: 'app-branches-map',
  templateUrl: './branches-map.page.html',
  styleUrls: ['./branches-map.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class BranchesMapPage implements OnDestroy {
  private map: L.Map | null = null;
  private markers: { [id: number]: L.Marker } = {};
  isOnline: boolean = navigator.onLine;

  private handleOnline = () => {
    this.isOnline = true;
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  };

  private handleOffline = () => {
    this.isOnline = false;
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  };

  branches: StoreBranch[] = [
    {
      id: 1,
      name: 'Toko Sembako Bu Marni - Pusat Ngagel',
      tag: 'Pusat',
      address: 'Jl. Ngagel Jaya Selatan No. 45, Surabaya Timur',
      hours: '06.00 - 21.00 WIB',
      phone: '0812-3456-7890',
      lat: -7.2914,
      lng: 112.7586
    },
    {
      id: 2,
      name: 'Toko Sembako Bu Marni - Cabang Rungkut',
      tag: 'Cabang 2',
      address: 'Jl. Raya Rungkut Madya No. 88 (Dekat UBAYA), Surabaya',
      hours: '07.00 - 21.30 WIB',
      phone: '0813-9876-5432',
      lat: -7.3204,
      lng: 112.7681
    }
  ];

  private storeIcon = L.icon({
    iconUrl:
      'data:image/svg+xml;charset=UTF-8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42">
          <path d="M16 0C7.16 0 0 7.16 0 16c0 12 16 26 16 26s16-14 16-26C32 7.16 24.84 0 16 0z" fill="#1b5e20"/>
          <circle cx="16" cy="16" r="6" fill="#ffffff"/>
        </svg>`
      ),
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -38]
  });

  constructor(private cdr: ChangeDetectorRef) {
    window.addEventListener('online', this.handleOnline);
    window.addEventListener('offline', this.handleOffline);
  }

  ionViewDidEnter(): void {
    this.isOnline = navigator.onLine;
    if (!this.map) {
      this.initMap();
    } else {
      setTimeout(() => {
        this.map?.invalidateSize();
      }, 200);
    }
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  private initMap(): void {
    const mapElement = document.getElementById('branches-leaflet-map');
    if (!mapElement) return;

    this.map = L.map('branches-leaflet-map', {
      center: [-7.3059, 112.7633],
      zoom: 13
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(this.map);

    this.branches.forEach(branch => {
      const marker = L.marker([branch.lat, branch.lng], { icon: this.storeIcon })
        .addTo(this.map!)
        .bindPopup(
          `<strong>${branch.name}</strong><br/>` +
          `${branch.address}<br/>` +
          `<small>Jam Buka: ${branch.hours}</small>`
        );
      this.markers[branch.id] = marker;
    });

    setTimeout(() => {
      this.map?.invalidateSize();
    }, 250);
  }

  focusBranch(branch: StoreBranch): void {
    if (!this.map) return;
    this.map.flyTo([branch.lat, branch.lng], 16);
    const marker = this.markers[branch.id];
    if (marker) {
      marker.openPopup();
    }
  }

  recenterMap(): void {
    if (!this.map) return;
    this.map.flyTo([-7.3059, 112.7633], 13);
  }

  ngOnDestroy(): void {
    window.removeEventListener('online', this.handleOnline);
    window.removeEventListener('offline', this.handleOffline);
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }
}
