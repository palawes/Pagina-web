import { Button } from '@mui/material';
import { Download } from '@mui/icons-material';
import { exportDatabase } from '../../../services/export';
import { useState } from 'react';

export const ExportDatabaseButton = () => {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportDatabase();
    } catch (error) {
      console.error('Error al exportar la base de datos:', error);
      // Aquí podrías mostrar un mensaje de error al usuario
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      variant="contained"
      color="primary"
      onClick={handleExport}
      disabled={isExporting}
      startIcon={<Download />}
    >
      {isExporting ? 'Exportando...' : 'Exportar Base de Datos'}
    </Button>
  );
};