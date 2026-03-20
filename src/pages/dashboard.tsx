import React from 'react';
import { Box, Card, CardContent, Typography, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import PetsIcon from '@mui/icons-material/Pets';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import StorefrontIcon from '@mui/icons-material/Storefront';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import { Grid } from '@mui/material';

const Dashboard: React.FC = () => {
  const cards = [
    { title: 'My Livestock', icon: <PetsIcon fontSize="large" />, path: '/livestock', color: '#2e7d32' },
    { title: 'Transport Requests', icon: <LocalShippingIcon fontSize="large" />, path: '/transport', color: '#ff9800' },
    { title: 'Marketplace', icon: <StorefrontIcon fontSize="large" />, path: '/marketplace', color: '#2196f3' },
    { title: 'Profile', icon: <AccountCircleIcon fontSize="large" />, path: '/profile', color: '#9c27b0' },
  ];

  return (
    <div>
      <Typography variant="h4" gutterBottom>Dashboard</Typography>
<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
  {cards.map((card) => (
    <Box key={card.title} sx={{ flex: '1 1 300px' }}>
      <Card>
        <CardContent>
          <div style={{ textAlign: 'center', marginBottom: 16 }}>{card.icon}</div>
          <Typography variant="h6" align="center" gutterBottom>
            {card.title}
          </Typography>
          <Button
            component={Link}
            to={card.path}
            variant="contained"
            fullWidth
            sx={{
              mt: 1,
              backgroundColor: card.color,
              '&:hover': { backgroundColor: card.color },
            }}
          >
            Go
          </Button>
        </CardContent>
      </Card>
    </Box>
  ))}
</Box>
    </div>
  );
};

export default Dashboard;
export{}