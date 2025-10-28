import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Box,
  Typography,
  Button,
  CircularProgress,
} from '@mui/material';
import { Close as CloseIcon, Download as DownloadIcon } from '@mui/icons-material';
import { ref, getDownloadURL } from 'firebase/storage';
import { storage } from '../../../app/firebase';
import { generateQrDataUrl } from '../../../services/qrs';
import { generateQrPayload } from '../../../qr/parser';

interface QrViewerDialogProps {
  open: boolean;
  onClose: () => void;
  pcId: string;
  pcTag: string;
  qrPath?: string;
}

export const QrViewerDialog = ({ open, onClose, pcId, pcTag, qrPath }: QrViewerDialogProps) => {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadQrImage = async () => {
      try {
        setIsLoading(true);
        setError(null);

        if (!qrPath) {
          // Si no existe qrPath en Firestore, generamos el QR en el cliente al vuelo
          const content = generateQrPayload('pc', pcId);
          const dataUrl = await generateQrDataUrl(content);
          setQrUrl(dataUrl);
          setIsLoading(false);
          return;
        }

        const url = await getDownloadURL(ref(storage, qrPath));
        setQrUrl(url);
      } catch (err) {
        console.error('Error al cargar el QR:', err);
        setError('No se pudo cargar el código QR');
      } finally {
        setIsLoading(false);
      }
    };

    console.debug('QrViewerDialog open=', open, 'qrPath=', qrPath);
    // Llamamos siempre al loader cuando el diálogo se abre. El loader internamente
    // maneja el caso en que no existe `qrPath` y marcará el error y quitará el spinner.
    if (open) {
      loadQrImage();
    }

    return () => {
      setQrUrl(null);
      setError(null);
    };
  }, [open, qrPath]);

  const handleDownload = async () => {
    if (!qrUrl) return;

    try {
      const response = await fetch(qrUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `qr-${pcTag || pcId}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error al descargar el QR:', err);
      setError('No se pudo descargar el código QR');
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle sx={{ m: 0, p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Evitar anidar etiquetas de encabezado: DialogTitle puede renderizar un <h2>,
            por eso obligamos a Typography a renderizar un contenedor no semántico. */}
        <Typography component="div" variant="h6">
          Código QR - {pcTag || `PC ${pcId}`}
        </Typography>
        <IconButton
          aria-label="cerrar"
          onClick={onClose}
          size="small"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            p: 2,
          }}
        >
          {isLoading ? (
            <CircularProgress />
          ) : error ? (
            <Typography color="error" align="center">
              {error}
            </Typography>
          ) : qrUrl ? (
            <>
              <Box
                component="img"
                src={qrUrl}
                alt={`QR de ${pcTag || pcId}`}
                sx={{
                  width: '100%',
                  maxWidth: 300,
                  height: 'auto',
                  borderRadius: 1,
                }}
              />
              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={handleDownload}
                fullWidth
              >
                Descargar QR
              </Button>
            </>
          ) : null}
        </Box>
      </DialogContent>
    </Dialog>
  );
};