import { Avatar, Box, Paper, Stack, Typography } from '@mui/material';
import { LogoutButton } from './LogoutButton';
import { useAuth } from './useAuth';

export const ProfilePage = () => {
  const { user } = useAuth();

  return (
    <Stack spacing={3}>
      <Typography variant="h4">Perfil</Typography>
      <Paper
        sx={{
          p: 3,
          display: 'flex',
          alignItems: { xs: 'flex-start', sm: 'center' },
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 3,
        }}
      >
        <Avatar
          sx={{ width: 72, height: 72, fontSize: '1.75rem', bgcolor: 'primary.main', color: '#fff' }}
        >
          {user?.displayName?.[0]?.toUpperCase() ?? '?'}
        </Avatar>

        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h6">{user?.displayName ?? 'Usuario sin nombre'}</Typography>
          <Typography variant="body2" color="text.secondary">
            {user?.email ?? 'Correo no disponible'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Rol asignado: <strong>{user?.role ?? 'user'}</strong>
          </Typography>
        </Box>

        <LogoutButton />
      </Paper>
    </Stack>
  );
};
