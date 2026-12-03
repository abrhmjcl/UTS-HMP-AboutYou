import { Injectable } from '@angular/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { AlertController } from '@ionic/angular/lazy';

export interface CapturedPhoto {
  base64: string;
  dataUrl: string;
}

@Injectable({
  providedIn: 'root',
})
export class PhotoService {
  constructor(private alertCtrl: AlertController) { }

  async getPhoto(source: CameraSource = CameraSource.Prompt): Promise<CapturedPhoto | null> {
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source,
        promptLabelHeader: 'Pilih Sumber Foto',
        promptLabelPhoto: 'Pilih dari Galeri',
        promptLabelPicture: 'Ambil Foto (Kamera)',
        promptLabelCancel: 'Batal',
      });

      if (!photo.base64String) {
        return null;
      }

      const format = photo.format || 'jpeg';
      return {
        base64: photo.base64String,
        dataUrl: `data:image/${format};base64,${photo.base64String}`,
      };
    } catch (error: any) {
      const msg = (error?.message || '').toLowerCase();

      if (msg.includes('cancel')) {
        return null;
      }

      const alert = await this.alertCtrl.create({
        header: 'Izin Kamera / Galeri Ditolak',
        message:
          'Akses kamera atau galeri tidak diizinkan. Aktifkan izin kamera pada pengaturan browser/HP, atau isi kolom URL Gambar secara manual.',
        buttons: ['Mengerti'],
      });
      await alert.present();
      return null;
    }
  }
}