import { Box, Button, Container, Paper, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';

export const NotRegistered = () => {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const adminContact = import.meta.env.VITE_ADMIN_EMAIL ?? '';

  return (
    <Container component="main" maxWidth="sm">
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          py: 6,
        }}
      >
        <Paper elevation={3} sx={{ width: '100%', maxWidth: 640, p: 4 }}>
          <Stack spacing={2}>
            <Typography variant="h5">Acceso pendiente</Typography>
            <Typography variant="body1">
              Hola{user?.displayName ? `, ${user.displayName}` : ''}. Tu cuenta se ha autenticado correctamente,
              pero no tienes acceso al panel porque no has sido invitado desde el panel de administración.
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Para solicitar acceso, contacta con el administrador del sistema{adminContact ? `: ` : '.'}
              {adminContact && (
                <>
                  {' '}
                  <a href={`mailto:${adminContact}`}>{adminContact}</a>
                </>
              )}
            </Typography>

            <Stack direction="row" spacing={2} sx={{ pt: 2 }}>
              <Button variant="outlined" onClick={() => navigate(-1)}>
                Volver
              </Button>
              <Button variant="contained" color="error" onClick={handleSignOut}>
                Cerrar sesión
              </Button>
            </Stack>
          </Stack>
        </Paper>
      </Box>
    </Container>
  );
};
