import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormHelperText,
  CircularProgress,
  Checkbox,
  ListItemText,
} from '@mui/material';
import { doc, setDoc, collection, addDoc, query, getDocs, updateDoc } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { useAuth } from '../../auth/useAuth';
import { useQueryClient } from '@tanstack/react-query';
import { useQrGenerator } from './useQrGenerator';
import type { Pc, PcStatus } from '../../../shared/types';
import { logAction } from '../../../services/logs';

// Schema de validación
const pcSchema = z.object({
  tag: z.string().min(1, 'El tag es requerido'),
  status: z.enum(['ok', 'maintenance', 'down'] as const),
  location: z.string().min(1, 'La ubicación es requerida'),
  specs: z.object({
    cpu: z.string().min(1, 'CPU es requerido'),
    ram: z.string().min(1, 'RAM es requerida'),
    storage: z.string().min(1, 'Almacenamiento es requerido'),
    gpu: z.string().optional(),
    os: z.string().min(1, 'Sistema operativo es requerido'),
    model: z.string().min(1, 'Modelo es requerido'),
  }),
});

type PcFormData = z.infer<typeof pcSchema>;

interface PcFormDialogProps {
  open: boolean;
  onClose: () => void;
  pc?: Pc;
  onSuccess: () => void;
}

export const PcFormDialog = ({ open, onClose, pc, onSuccess }: PcFormDialogProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { generateAndUploadQr } = useQrGenerator();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [availableComponents, setAvailableComponents] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedComponentIds, setSelectedComponentIds] = useState<string[]>([]);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<PcFormData>({
    resolver: zodResolver(pcSchema),
    defaultValues: pc
      ? {
          tag: pc.tag,
          status: pc.status,
          location: pc.location,
          specs: (pc as any).specs ?? {
            cpu: (pc as any).cpu ?? '',
            ram: (pc as any).ram ?? (typeof (pc as any).ram_gb === 'number' ? String((pc as any).ram_gb) : ''),
            storage: (pc as any).storage ?? (typeof (pc as any).storage_capacity_gb === 'number' ? `${(pc as any).storage_capacity_gb} GB` : ''),
            gpu: (pc as any).gpu ?? '',
            os: (pc as any).os ?? '',
            model: (pc as any).model ?? (pc as any).brand_model ?? '',
          },
        }
      : {
          tag: '',
          status: 'ok' as PcStatus,
          location: '',
          specs: {
            cpu: '',
            ram: '',
            storage: '',
            gpu: '',
            os: '',
            model: '',
          },
        },
  });

  // Reset form when dialog opens / pc changes
  useEffect(() => {
    if (open && pc) {
      const specs = (pc as any).specs
        ? (pc as any).specs
        : {
            cpu: (pc as any).cpu ?? '',
            ram: (pc as any).ram ?? (typeof (pc as any).ram_gb === 'number' ? String((pc as any).ram_gb) : ''),
            storage: (pc as any).storage ?? (typeof (pc as any).storage_capacity_gb === 'number' ? `${(pc as any).storage_capacity_gb} GB` : ''),
            gpu: (pc as any).gpu ?? '',
            os: (pc as any).os ?? '',
            model: (pc as any).model ?? (pc as any).brand_model ?? '',
          };

      reset({
        tag: pc.tag ?? '',
        status: (pc.status as PcStatus) ?? 'ok',
        location: pc.location ?? '',
        specs,
      });

      // populate selected components from pc.components if present
      if ((pc as any).components && Array.isArray((pc as any).components)) {
        setSelectedComponentIds((pc as any).components.map((c: any) => c.id));
      } else {
        setSelectedComponentIds([]);
      }
      return;
    }

    if (open && !pc) {
      reset({
        tag: '',
        status: 'ok' as PcStatus,
        location: '',
        specs: {
          cpu: '',
          ram: '',
          storage: '',
          gpu: '',
          os: '',
          model: '',
        },
      });
      setSelectedComponentIds([]);
    }
  }, [open, pc, reset]);

  // Load available components when dialog opens
  useEffect(() => {
    if (!open) return;

    const load = async () => {
      try {
        // Cargar todos los componentes
        const q = query(collection(db, 'components'));
        const snapshot = await getDocs(q);
        const list: Array<{ id: string; name: string; pcId?: string | null }> = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          // Mostrar si no está asignado o está asignado al PC actual
          if (!data.pcId || data.pcId === '' || data.pcId === pc?.id) {
            list.push({ id: docSnap.id, name: data.name || 'Sin nombre', pcId: data.pcId });
          }
        });



        setAvailableComponents(list.map((x) => ({ id: x.id, name: x.name })));
      } catch (err) {
        console.error('Error loading components:', err);
      }
    };

    load();
  }, [open, pc]);

  const onSubmit = async (data: PcFormData) => {
    try {
      setIsSubmitting(true);

      // Normalize form specs into flat fields for backward compatibility
      const parseNumber = (s?: string) => {
        if (!s) return undefined;
        const n = parseInt(String(s).replace(/[^0-9]/g, ''), 10);
        return Number.isNaN(n) ? undefined : n;
      };

      const saveData = {
        ...data,
        cpu: data.specs.cpu,
        ram_gb: parseNumber(data.specs.ram),
        storage_capacity_gb: parseNumber(data.specs.storage),
        brand_model: data.specs.model,
        specs: data.specs,
      } as any;

      if (pc) {
        // update existing PC
        await setDoc(doc(db, 'pcs', pc.id), {
          ...saveData,
          updatedAt: new Date(),
        }, { merge: true });

        // log changes
        if (user) {
          const changes: string[] = [];
          if (pc.status !== data.status) changes.push(`estado: ${pc.status} → ${data.status}`);
          if (pc.tag !== data.tag) changes.push(`etiqueta: ${pc.tag} → ${data.tag}`);
          if (pc.location !== data.location) changes.push(`ubicación: ${pc.location || 'sin ubicación'} → ${data.location || 'sin ubicación'}`);
          if (pc.cpu !== data.specs.cpu) changes.push(`CPU: ${pc.cpu || 'no especificado'} → ${data.specs.cpu}`);
          if (String(pc.ram_gb) !== data.specs.ram) changes.push(`RAM: ${pc.ram_gb || 'no especificado'}GB → ${data.specs.ram}`);
          if (String(pc.storage_capacity_gb) !== data.specs.storage.replace(/[^0-9]/g, '')) changes.push(`almacenamiento: ${pc.storage_capacity_gb || 'no especificado'}GB → ${data.specs.storage}`);
          if (pc.brand_model !== data.specs.model) changes.push(`modelo: ${pc.brand_model || 'no especificado'} → ${data.specs.model}`);

          const changesText = changes.length > 0 ? `Cambios: ${changes.join(', ')}` : 'No se detectaron cambios en los campos principales';

          await logAction(user, 'PC_EDIT', `Editó la PC ${data.tag} - ${changesText}`, pc.id, data.tag);
        }

        // update component assignments
        const prevAssigned: string[] = (pc as any).components ? (pc as any).components.map((c: any) => c.id) : [];
        const toAssign = selectedComponentIds.filter((id) => !prevAssigned.includes(id));
        const toUnassign = prevAssigned.filter((id) => !selectedComponentIds.includes(id));

        await Promise.all(toAssign.map(async (compId) => {
          try { await updateDoc(doc(db, 'components', compId), { pcId: pc.id }); } catch (e) { console.error('assign comp error', e); }
        }));
        await Promise.all(toUnassign.map(async (compId) => {
          try { await updateDoc(doc(db, 'components', compId), { pcId: null }); } catch (e) { console.error('unassign comp error', e); }
        }));

        queryClient.invalidateQueries({ queryKey: ['analytics-maintenance'] });
        queryClient.invalidateQueries({ queryKey: ['analytics-actions'] });
        queryClient.invalidateQueries({ queryKey: ['pcs'] });
      } else {
        // create new PC
        const docRef = await addDoc(collection(db, 'pcs'), {
          ...saveData,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        // Start QR generation & upload in background so it doesn't block the form
        // If upload succeeds we update the pc doc later; if it fails we log the error.
        (async () => {
          try {
            const { qrPath } = await generateAndUploadQr(docRef.id);
            await setDoc(doc(db, 'pcs', docRef.id), { qrPath }, { merge: true });
          } catch (err) {
            console.error('Error generando/subiendo QR en background:', err);
          }
        })();

        if (user) {
          await logAction(user, 'PC_CREATE', `Creó nueva PC ${data.tag}`, docRef.id, data.tag);
        }

        // assign selected components to new PC
        if (selectedComponentIds.length > 0) {
          await Promise.all(selectedComponentIds.map(async (compId) => {
            try { await updateDoc(doc(db, 'components', compId), { pcId: docRef.id }); } catch (e) { console.error('assign comp error', e); }
          }));
        }

        queryClient.invalidateQueries({ queryKey: ['analytics-maintenance'] });
        queryClient.invalidateQueries({ queryKey: ['analytics-actions'] });
        queryClient.invalidateQueries({ queryKey: ['pcs'] });
      }

      onSuccess();
      onClose();
      reset();
    } catch (error) {
      console.error('Error al guardar PC:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: 2 } }}
    >
      <DialogTitle>{pc ? 'Editar PC' : 'Nuevo PC'}</DialogTitle>

      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent>
          <Box sx={{ display: 'grid', gap: 2 }}>
            <Controller
              name="tag"
              control={control}
              render={({ field }) => (
                <TextField {...field} label="Tag" error={!!errors.tag} helperText={errors.tag?.message} fullWidth />
              )}
            />

            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <FormControl error={!!errors.status} fullWidth>
                  <InputLabel>Estado</InputLabel>
                  <Select {...field} label="Estado">
                    <MenuItem value="ok">Funcionando</MenuItem>
                    <MenuItem value="maintenance">En Mantenimiento</MenuItem>
                    <MenuItem value="down">Fuera de Servicio</MenuItem>
                  </Select>
                  {errors.status && <FormHelperText>{errors.status.message}</FormHelperText>}
                </FormControl>
              )}
            />

            <Controller
              name="location"
              control={control}
              render={({ field }) => (
                <TextField {...field} label="Ubicación" error={!!errors.location} helperText={errors.location?.message} fullWidth />
              )}
            />

            {/* Components assignment */}
            <FormControl fullWidth>
              <InputLabel id="components-label">Componentes</InputLabel>
              <Select
                labelId="components-label"
                multiple
                value={selectedComponentIds}
                onChange={(e) => setSelectedComponentIds(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value as string[])}
                renderValue={(selected) => (selected as string[]).map(id => availableComponents.find(c => c.id === id)?.name || id).join(', ')}
              >
                {availableComponents.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    <Checkbox checked={selectedComponentIds.indexOf(c.id) > -1} />
                    <ListItemText primary={c.name} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Box sx={{ mt: 2 }}>
              <Controller
                name="specs.cpu"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="CPU" error={!!errors.specs?.cpu} helperText={errors.specs?.cpu?.message} fullWidth sx={{ mb: 2 }} />
                )}
              />

              <Controller
                name="specs.ram"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="RAM" error={!!errors.specs?.ram} helperText={errors.specs?.ram?.message} fullWidth sx={{ mb: 2 }} />
                )}
              />

              <Controller
                name="specs.storage"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="Almacenamiento" error={!!errors.specs?.storage} helperText={errors.specs?.storage?.message} fullWidth sx={{ mb: 2 }} />
                )}
              />

              <Controller
                name="specs.gpu"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="GPU (opcional)" error={!!errors.specs?.gpu} helperText={errors.specs?.gpu?.message} fullWidth sx={{ mb: 2 }} />
                )}
              />

              <Controller
                name="specs.os"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="Sistema Operativo" error={!!errors.specs?.os} helperText={errors.specs?.os?.message} fullWidth sx={{ mb: 2 }} />
                )}
              />

              <Controller
                name="specs.model"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="Modelo" error={!!errors.specs?.model} helperText={errors.specs?.model?.message} fullWidth />
                )}
              />
            </Box>
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="contained" type="submit" disabled={isSubmitting} startIcon={isSubmitting ? <CircularProgress size={20} /> : null}>
            {pc ? 'Guardar Cambios' : 'Crear PC'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};


