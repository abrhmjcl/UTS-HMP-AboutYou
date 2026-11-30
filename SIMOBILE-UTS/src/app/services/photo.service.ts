import { Injectable } from '@angular/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

export interface CapturedPhoto {
  base64: string;
  dataUrl: string;
}

@Injectable({
  providedIn: 'root',
})
export class PhotoService {
  constructor() { }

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
    } catch (error) {
      console.warn('Pengambilan foto dibatalkan atau gagal:', error);
      return null;
    }
  }
}