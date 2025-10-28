import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  CircularProgress,
  Box,
} from '@mui/material';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../../app/firebase';
import { useAuth } from './useAuth';
import { logAction } from '../../services/logs';

// Schema de validación
const inviteSchema = z.object({
  email: z
    .string()
    .min(1, 'El email es requerido')
    .email('Email inválido')
    .regex(/@inslaferreria\.cat$/, 'Debe ser un email de inslaferreria.cat'),
  role: z.string().min(1, 'El rol es requerido'),
});

type InviteFormData = z.infer<typeof inviteSchema>;

interface InviteUserDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const InviteUserDialog = ({ open, onClose, onSuccess }: InviteUserDialogProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, isAdmin, isTeacher } = useAuth();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteFormData>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: '',
      role: isAdmin ? 'admin' : isTeacher ? 'intern' : 'student',
    },
  });

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      reset({
        email: '',
        role: isAdmin ? 'admin' : isTeacher ? 'intern' : 'student'
      });
    }
  }, [open, reset, isAdmin, isTeacher]);

  const onSubmit = async (data: InviteFormData) => {
    if (!user) return;
    
    try {
      setIsSubmitting(true);

      // Añadir a allowed_users
      await addDoc(collection(db, 'allowed_users'), {
        email: data.email.toLowerCase(),
        role: data.role,
        createdAt: new Date(),
        createdBy: user.uid,
        linked_uid: null // se establecerá cuando el usuario se autentique
      });

      // Registrar la acción
      await logAction(
        { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
        'USER_INVITE',
        `Invitó al usuario ${data.email} con rol ${data.role}`
      );

      onSuccess?.();
      onClose();
      reset();
    } catch (error) {
      console.error('Error al invitar usuario:', error);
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
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle>Invitar Usuario</DialogTitle>
      
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent>
          <Box sx={{ display: 'grid', gap: 2 }}>
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Email"
                  error={!!errors.email}
                  helperText={errors.email?.message}
                  fullWidth
                />
              )}
            />

            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <FormControl error={!!errors.role} fullWidth>
                  <InputLabel id="role-label">Rol</InputLabel>
                  <Select
                    {...field}
                    labelId="role-label"
                    label="Rol"
                    MenuProps={{
                      anchorOrigin: {
                        vertical: 'bottom',
                        horizontal: 'left',
                      },
                      transformOrigin: {
                        vertical: 'top',
                        horizontal: 'left',
                      },
                    }}
                  >
                    {isAdmin && (
                      <MenuItem value="admin">Administrador</MenuItem>
                    )}
                    {isAdmin && (
                      <MenuItem value="teacher">Profesor</MenuItem>
                    )}
                    {(isAdmin || isTeacher) && (
                      <MenuItem value="intern">Becario</MenuItem>
                    )}
                    <MenuItem value="student">Estudiante</MenuItem>
                  </Select>
                  {errors.role && (
                    <FormHelperText>{errors.role.message}</FormHelperText>
                  )}
                </FormControl>
              )}
            />
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            type="submit"
            disabled={isSubmitting}
            startIcon={isSubmitting ? <CircularProgress size={20} /> : null}
          >
            Invitar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};