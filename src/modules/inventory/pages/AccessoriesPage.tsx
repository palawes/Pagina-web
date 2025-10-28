import { Box } from '@mui/material';
import { UnderConstruction } from '../../../shared/ui/UnderConstruction';

export const AccessoriesPage = () => (
  <Box sx={{ p: 3, height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <UnderConstruction 
      title="¡Construyendo algo Especial!" 
      message="Estamos mejorando el sistema de gestión de accesorios para ofrecerte una experiencia más intuitiva y potente. ¡Vuelve pronto para descubrir las nuevas funcionalidades!"
    />
  </Box>
);

export default AccessoriesPage;