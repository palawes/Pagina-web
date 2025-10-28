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
  Stack,
} from '@mui/material';
// firebase imports not required here (handled in services)
import { addAccessory, updateAccessory } from '../../../services/accessories';
import { DatePicker } from '@mui/x-date-pickers';
import type { Accessory, AccessoryType, AccessoryStatus } from '../../../shared/types';
import { useAuth } from '../../auth/useAuth';

const accessorySchema = z.object({
  type: z.enum(['cable', 'adapter', 'converter', 'charger', 'accessory_generic']),
  name: z.string().min(1, 'El nombre es requerido'),
  quantity: z.number().min(1, 'La cantidad debe ser al menos 1'),
  serialNumber: z.string().optional(),
  status: z.enum(['active', 'spare', 'broken', 'lost']),
  specs: z.record(z.string(), z.string()).default({}),
  purchaseDate: z.date().optional(),
  installDate: z.date().optional(),
  warrantyUntil: z.date().optional(),
  price: z.union([z.number().min(0, 'El precio debe ser mayor o igual a 0'), z.undefined()]),
  vendor: z.string().optional(),
  notes: z.string().optional(),
  pcId: z.string().optional(),
});

// Tipo para el formulario
type AccessoryFormData = z.infer<typeof accessorySchema>;

interface AccessoryFormDialogProps {
  open: boolean;
  onClose: () => void;
  accessory?: Accessory;
  pcId?: string;
  onSuccess: () => void;
}

const accessoryTypes: { value: AccessoryType; label: string }[] = [
  { value: 'cable', label: 'Cable' },
  { value: 'adapter', label: 'Adaptador' },
  { value: 'converter', label: 'Conversor' },
  { value: 'charger', label: 'Cargador' },
  { value: 'accessory_generic', label: 'Accesorio (genérico)' },
];

export const AccessoryFormDialog = ({
  open,
  onClose,
  accessory,
  pcId,
  onSuccess,
}: AccessoryFormDialogProps) => {
  const [selectedPreset, setSelectedPreset] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useAuth();
  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<AccessoryFormData>({
    mode: 'onChange',
    // zodResolver typing can be strict with react-hook-form generics in some TS setups;
    // cast to any to avoid a type incompatibility error while the runtime schema is correct.
    resolver: zodResolver(accessorySchema) as any,
    defaultValues: {
      type: accessory?.type || 'cable',
      name: accessory?.name || '',
      quantity: accessory?.quantity || 1,
      serialNumber: accessory?.serialNumber || '',
      status: accessory?.status || (pcId ? 'active' : 'spare'),
      specs: accessory?.specs || {},
      purchaseDate: accessory?.purchaseDate ? new Date(accessory.purchaseDate) : undefined,
      installDate: accessory?.installDate ? new Date(accessory.installDate) : undefined,
      warrantyUntil: accessory?.warrantyUntil ? new Date(accessory.warrantyUntil) : undefined,
      price: accessory?.price,
      vendor: accessory?.vendor || '',
      notes: accessory?.notes || '',
      pcId: accessory?.pcId || pcId,
    },
  });

  const accessoryType = watch('type');

  const presets: { key: string; label: string; data: Partial<AccessoryFormData> }[] = [
    {
      key: 'hdmi_cable',
      label: 'Cable HDMI (1.8m)',
      data: {
        type: 'cable' as const,
        name: 'Cable HDMI 1.8m',
        quantity: 1,
        status: 'spare' as const,
        specs: { length: '1.8m', standard: 'HDMI 2.0' },
        price: 5.99,
      },
    },
    {
      key: 'vga_hdmi_converter',
      label: 'Conversor VGA → HDMI',
      data: {
        type: 'converter' as const,
        name: 'Conversor VGA a HDMI',
        quantity: 1,
        status: 'spare' as const,
        specs: { input: 'VGA', output: 'HDMI' },
        price: 12.5,
      },
    },
    {
      key: 'usb_c_charger',
      label: 'Cargador USB-C 65W',
      data: {
        type: 'charger' as const,
        name: 'Cargador USB-C 65W',
        quantity: 1,
        status: 'spare' as const,
        specs: { power: '65W', connector: 'USB-C' },
        price: 19.99,
      },
    },
    {
      key: 'usb_ethernet_adapter',
      label: 'Adaptador USB → Ethernet',
      data: {
        type: 'adapter' as const,
        name: 'Adaptador USB a Ethernet',
        quantity: 1,
        status: 'spare' as const,
        specs: { speed: '1Gbps' },
        price: 9.5,
      },
    },
  ];

  // Campos específicos según el tipo de accesorio
  const getSpecificFields = () => {
    switch (accessoryType) {
      case 'cable':
        return (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller
              name="specs.length"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Longitud"
                  fullWidth
                  placeholder="Ej. 1.8m"
                />
              )}
            />
            <Controller
              name="specs.standard"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Estándar"
                  fullWidth
                  placeholder="Ej. HDMI 2.0, USB 3.0"
                />
              )}
            />
          </Box>
        );
      case 'converter':
        return (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller
              name="specs.input"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Entrada"
                  fullWidth
                  placeholder="Ej. VGA, HDMI"
                />
              )}
            />
            <Controller
              name="specs.output"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Salida"
                  fullWidth
                  placeholder="Ej. HDMI, DisplayPort"
                />
              )}
            />
          </Box>
        );
      case 'charger':
        return (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller
              name="specs.power"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Potencia"
                  fullWidth
                  placeholder="Ej. 65W"
                />
              )}
            />
            <Controller
              name="specs.connector"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Conector"
                  fullWidth
                  placeholder="Ej. USB-C, DC"
                />
              )}
            />
          </Box>
        );
      case 'adapter':
        return (
          <Controller
            name="specs.speed"
            control={control}
            defaultValue=""
            render={({ field }) => (
              <TextField
                {...field}
                label="Velocidad"
                fullWidth
                placeholder="Ej. 1Gbps"
              />
            )}
          />
        );
      default:
        return null;
    }
  };

  useEffect(() => {
    if (accessory) {
      reset({
        type: accessory.type,
        name: accessory.name,
        quantity: accessory.quantity || 1,
        serialNumber: accessory.serialNumber || '',
        status: accessory.status,
        specs: accessory.specs || {},
        purchaseDate: accessory.purchaseDate ? new Date(accessory.purchaseDate) : undefined,
        installDate: accessory.installDate ? new Date(accessory.installDate) : undefined,
        warrantyUntil: accessory.warrantyUntil ? new Date(accessory.warrantyUntil) : undefined,
        price: accessory.price,
        vendor: accessory.vendor || '',
        notes: accessory.notes || '',
        pcId: accessory.pcId,
      });
    }
  }, [accessory, reset]);

  const onSubmit = async (data: AccessoryFormData) => {
    if (!user) {
      alert('Usuario no autenticado');
      return;
    }

    try {
      setIsSubmitting(true);
      
      // Limpiar datos antes de guardar
      // Preparar los datos para enviar a Firestore
      const cleanedData: Omit<Accessory, 'id'> = {
        type: data.type,
        name: data.name,
        quantity: Math.max(1, data.quantity || 1),
        status: data.status,
        specs: Object.fromEntries(
          Object.entries(data.specs || {}).filter(([, v]) => v !== undefined && v !== '')
        ),
        serialNumber: data.serialNumber || null,
        purchaseDate: data.purchaseDate || null,
        installDate: data.installDate || null,
        warrantyUntil: data.warrantyUntil || null,
        removalDate: null,
        price: typeof data.price === 'number' ? data.price : undefined,
        vendor: data.vendor || undefined,
        notes: data.notes || undefined,
        pcId: data.pcId || undefined,
      };

      if (accessory) {
        // Actualizar accesorio existente
        await updateAccessory(accessory.id, cleanedData, user.uid, user.email || '');
      } else {
        // Crear nuevo accesorio
        await addAccessory(cleanedData, user.uid, user.email || '');
      }

      // Cerrar el diálogo primero
      onClose();
      
      // Después actualizar la lista y mostrar mensaje
      onSuccess();
      alert(accessory ? 'Accesorio actualizado correctamente' : 'Accesorio creado correctamente');
      
      // Finalmente resetear el formulario
      reset();
    } catch (error) {
      console.error('Error al guardar accesorio:', error);
      alert('Error al guardar el accesorio');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 },
      }}
    >
      <DialogTitle>{accessory ? 'Editar Accesorio' : 'Nuevo Accesorio'}</DialogTitle>

  <form onSubmit={handleSubmit(onSubmit as any)}>
        <DialogContent>
            <Stack spacing={2}>
              {/* Plantillas rápidas */}
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <FormControl sx={{ minWidth: 240 }}>
                  <InputLabel>Plantilla</InputLabel>
                  <Select
                    value={selectedPreset}
                    label="Plantilla"
                    onChange={(e) => setSelectedPreset(e.target.value)}
                  >
                    <MenuItem value="">-- Seleccionar --</MenuItem>
                    {presets.map((p) => (
                      <MenuItem key={p.key} value={p.key}>{p.label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Button
                  variant="outlined"
                  onClick={() => {
                    const p = presets.find((x) => x.key === selectedPreset);
                    if (!p) return;
                    // aplicar valores de la plantilla
                    const preset = presets.find((x) => x.key === selectedPreset);
                    if (!preset) return;
                    
                    reset({
                      type: preset.data.type!,
                      name: preset.data.name!,
                      quantity: preset.data.quantity || 1,
                      status: (pcId ? 'active' : 'spare') as AccessoryStatus,
                      specs: preset.data.specs || {},
                      serialNumber: '',
                      purchaseDate: undefined,
                      installDate: undefined,
                      warrantyUntil: undefined,
                      price: preset.data.price,
                      vendor: '',
                      notes: '',
                      pcId: pcId
                    });
                  }}
                  disabled={!selectedPreset}
                >
                  Cargar plantilla
                </Button>
              </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth error={!!errors.type}>
                    <InputLabel>Tipo</InputLabel>
                    <Select {...field} label="Tipo">
                      {accessoryTypes.map((type) => (
                        <MenuItem key={type.value} value={type.value}>
                          {type.label}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.type && (
                      <FormHelperText>{errors.type.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />

              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Nombre"
                    placeholder="Ej. Conversor VGA a HDMI"
                    error={!!errors.name}
                    helperText={errors.name?.message}
                    fullWidth
                  />
                )}
              />
            </Box>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Controller
                name="quantity"
                control={control}
                render={({ field: { value, onChange, ...field } }) => (
                  <TextField
                    {...field}
                    value={value}
                    onChange={(e) => {
                      const newValue = e.target.value;
                      onChange(newValue === '' ? 1 : Math.max(1, parseInt(newValue)));
                    }}
                    label="Cantidad"
                    type="number"
                    fullWidth
                    inputProps={{ 
                      min: 1,
                      step: 1
                    }}
                  />
                )}
              />
              <Controller
                name="serialNumber"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Número de Serie"
                    fullWidth
                  />
                )}
              />

              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth error={!!errors.status}>
                    <InputLabel>Estado</InputLabel>
                    <Select {...field} label="Estado">
                      <MenuItem value="active">Activo</MenuItem>
                      <MenuItem value="spare">Repuesto</MenuItem>
                      <MenuItem value="broken">Roto</MenuItem>
                      <MenuItem value="lost">Perdido</MenuItem>
                    </Select>
                    {errors.status && (
                      <FormHelperText>{errors.status.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Box>

            {getSpecificFields()}

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Controller
                name="purchaseDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    label="Fecha de Compra"
                    value={field.value}
                    onChange={(date) => field.onChange(date)}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        error: !!errors.purchaseDate,
                        helperText: errors.purchaseDate?.message,
                      },
                    }}
                  />
                )}
              />

              <Controller
                name="warrantyUntil"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    label="Garantía Hasta"
                    value={field.value}
                    onChange={(date) => field.onChange(date)}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        error: !!errors.warrantyUntil,
                        helperText: errors.warrantyUntil?.message,
                      },
                    }}
                  />
                )}
              />
            </Box>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Controller
                name="price"
                control={control}
                render={({ field: { value, onChange, ...field } }) => (
                  <TextField
                    {...field}
                    value={value ?? ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      onChange(value === '' ? null : Number(value));
                    }}
                    label="Precio (€)"
                    type="number"
                    error={!!errors.price}
                    helperText={errors.price?.message}
                    fullWidth
                    InputProps={{
                      endAdornment: '€',
                    }}
                    inputProps={{ 
                      min: 0,
                      step: 0.01,
                      lang: 'es-ES',
                    }}
                  />
                )}
              />

              <Controller
                name="vendor"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Proveedor"
                    fullWidth
                  />
                )}
              />
            </Box>

            <Controller
              name="notes"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Notas"
                  multiline
                  rows={4}
                  fullWidth
                />
              )}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="contained" type="submit" disabled={isSubmitting} startIcon={isSubmitting ? <CircularProgress size={20} /> : null}>
            {accessory ? 'Guardar Cambios' : 'Crear Accesorio'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};