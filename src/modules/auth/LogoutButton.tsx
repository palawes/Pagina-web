import { Button } from '@mui/material';
import { Logout as LogoutIcon } from '@mui/icons-material';
import { useAuth } from './useAuth';

export const LogoutButton = () => {
  const { signOut } = useAuth();

  return (
    <Button
      color="inherit"
      onClick={signOut}
      startIcon={<LogoutIcon />}
    >
      Cerrar Sesion
    </Button>
  );
};
