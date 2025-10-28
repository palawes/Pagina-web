import { useCallback } from 'react';
import QRCode from 'qrcode';
import { ref, uploadString } from 'firebase/storage';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { storage, db, auth } from '../../app/firebase';
import { generateQrPayload } from './qrParser';

interface QrGeneratorResult {
  qrUrl: string;
  qrPath: string;
}

async function logAudit(action: 'qr_generate' | 'qr_update', pcId: string) {
  try {
    await addDoc(collection(db, 'audits'), {
      action,
      target: { type: 'pc', id: pcId },
      by: auth.currentUser?.uid || null,
      at: serverTimestamp(),
      meta: { src: 'web', userAgent: navigator.userAgent }
    });
  } catch (e) {
    console.warn('audit log failed', e);
  }
}

export const useQrGenerator = () => {
  const generateAndUploadQr = useCallback(async (pcId: string): Promise<QrGeneratorResult> => {
    try {
  // Generamos URL compatible web/móvil usando el esquema LFI://
  const qrContent = generateQrPayload('pc', pcId);
      
      // Generamos el QR como una imagen base64
      const qrDataUrl = await QRCode.toDataURL(qrContent, {
        errorCorrectionLevel: 'H', // Alta corrección de errores para mejor lectura
        margin: 2,
        width: 512, // Tamaño suficiente para buena calidad
        color: {
          dark: '#000000', // Color del QR
          light: '#ffffff' // Color de fondo
        }
      });

      // Preparamos la ruta donde se guardará en Storage
      const qrPath = `qr-codes/${pcId}.png`;
      const qrRef = ref(storage, qrPath);

      // Subimos la imagen base64 a Firebase Storage
      await uploadString(qrRef, qrDataUrl, 'data_url');

      // Registramos la generación en audits
      await logAudit('qr_generate', pcId);

      // Retornamos tanto la URL del QR como su ruta en Storage
      return {
        qrUrl: qrDataUrl,
        qrPath: qrPath
      };
    } catch (error) {
      console.error('Error al generar o subir el QR:', error);
      throw new Error('No se pudo generar el código QR');
    }
  }, []);

  return { generateAndUploadQr };
};