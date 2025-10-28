import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  CircularProgress,
  Box,
  Typography,
  IconButton,
  Tooltip,
} from '@mui/material';
import { RestoreFromTrash, DeleteForever } from '@mui/icons-material';
import { getDeletedComponents, restoreDeletedComponent, permanentlyDeleteDeletedComponent } from '../../../services/components';
import { useAuth } from '../../auth/useAuth';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const DeletedComponentsDialog = ({ open, onClose }: Props) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    setLoading(true);
    getDeletedComponents()
      .then((res) => {
        if (!mounted) return;
        setItems(res || []);
      })
      .catch((err) => {
        console.error('Error cargando eliminados:', err);
      })
      .finally(() => setLoading(false));
    return () => {
      mounted = false;
    };
  }, [open]);

  const handleRestore = async (id: string) => {
    if (!user) return;
    if (!confirm('¿Restaurar este accesorio?')) return;
    try {
      setActionLoading(id);
      await restoreDeletedComponent(id, user.uid, user.email || '');
      // refresh
      const res = await getDeletedComponents();
      setItems(res || []);
    } catch (err) {
      console.error(err);
      alert('Error al restaurar');
    } finally {
      setActionLoading(null);
    }
  };

  const handlePermanentDelete = async (id: string) => {
    if (!user) return;
    if (!confirm('Eliminar permanentemente este registro de eliminación? Esta acción no se puede deshacer.')) return;
    try {
      setActionLoading(id);
      await permanentlyDeleteDeletedComponent(id, user.uid, user.email || '');
      const res = await getDeletedComponents();
      setItems(res || []);
    } catch (err) {
      console.error(err);
      alert('Error al eliminar permanentemente');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Accesorios eliminados</DialogTitle>
      <DialogContent>
        {!user || user.role !== 'admin' ? (
          <Box sx={{ p: 4 }}>
            <Typography>Solo administradores pueden ver o restaurar accesorios eliminados.</Typography>
          </Box>
        ) : loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : items.length === 0 ? (
          <Box sx={{ p: 4 }}>
            <Typography>No hay registros de accesorios eliminados.</Typography>
          </Box>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>PC</TableCell>
                <TableCell>Eliminado por</TableCell>
                <TableCell>Fecha</TableCell>
                <TableCell align="right">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((it) => (
                <TableRow key={it.id}>
                  <TableCell>{it.name}</TableCell>
                  <TableCell>{it.pcId || '-'}</TableCell>
                  <TableCell>{it.deletedBy?.email || '-'}</TableCell>
                  <TableCell>{it.deletedAt ? new Date(it.deletedAt.seconds ? it.deletedAt.seconds * 1000 : it.deletedAt).toLocaleString() : '-'}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="Restaurar">
                      <span>
                        <IconButton disabled={actionLoading !== null} onClick={() => handleRestore(it.id)}>
                          <RestoreFromTrash />
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title="Eliminar permanentemente">
                      <span>
                        <IconButton color="error" disabled={actionLoading !== null} onClick={() => handlePermanentDelete(it.id)}>
                          <DeleteForever />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
};
