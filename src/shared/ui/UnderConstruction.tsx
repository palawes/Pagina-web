import { Box, Typography, Paper } from '@mui/material';
import Lottie from 'lottie-react';
import codeConstruction from './code-construction.json';
import './UnderConstruction.css';

interface UnderConstructionProps {
  title: string;
  message?: string;
}

export const UnderConstruction = ({ title, message }: UnderConstructionProps) => {
  return (
    <Paper 
      elevation={0}
      className="construction-container"
      sx={{ 
        p: 4, 
        textAlign: 'center', 
        borderRadius: 4,
        background: 'transparent',
        maxWidth: 600,
        mx: 'auto'
      }}
    >
      <Box sx={{ maxWidth: 400, mx: 'auto', mb: 4 }}>
        <Lottie
          animationData={codeConstruction}
          loop={true}
          style={{ width: '100%', height: '300px' }}
          className="construction-animation"
        />
      </Box>
      <Typography 
        variant="h4" 
        gutterBottom 
        sx={{ 
          fontWeight: 'bold',
          background: 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)',
          backgroundClip: 'text',
          textFillColor: 'transparent',
          mb: 2
        }}
      >
        {title}
      </Typography>
      {message && (
        <Typography 
          variant="body1" 
          color="text.secondary"
          sx={{ 
            maxWidth: 450, 
            mx: 'auto',
            lineHeight: 1.6
          }}
        >
          {message}
        </Typography>
      )}
    </Paper>
  );
};