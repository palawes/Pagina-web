import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Container,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Google as GoogleIcon, Lock as LockIcon } from '@mui/icons-material';
import { useAuth } from './useAuth';

export const LoginPage = () => {
  const { signInWithGoogle, signInWithEmail, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError('No se pudo iniciar sesion con Google.');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await signInWithEmail(email.trim(), password);
    } catch (err) {
      setError('Credenciales invalidas. Revisa tu correo y contrasena.');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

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
        <Paper
          elevation={3}
          sx={{
            width: '100%',
            maxWidth: 440,
            p: { xs: 4, sm: 5 },
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}
        >
          <Stack spacing={1} alignItems="center">
            <LockIcon color="primary" fontSize="large" />
            <Typography component="h1" variant="h5">
              La Ferreria Inventari
            </Typography>
            <Typography variant="body2" color="text.secondary" align="center">
              Inicia sesion con tu cuenta institucional para acceder al panel de inventario.
            </Typography>
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}

          <Box component="form" onSubmit={handleEmailSignIn} noValidate>
            <Stack spacing={2}>
              <TextField
                label="Correo electronico"
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
                fullWidth
              />
              <TextField
                label="Contrasena"
                type="password"
                name="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                fullWidth
              />
              <Button type="submit" variant="contained" disabled={isSubmitting} fullWidth>
                Iniciar sesion
              </Button>
            </Stack>
          </Box>

          <Divider>o continua con</Divider>

          <Button
            variant="outlined"
            startIcon={<GoogleIcon />}
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            fullWidth
          >
            Google
          </Button>
        </Paper>
      </Box>
    </Container>
  );
};

