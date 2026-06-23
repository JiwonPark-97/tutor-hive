import React, { useState } from 'react';
import Header from '../shared/header';
import '../main.css';
import { Box, Typography, Container } from '@mui/material';  // Import Material-UI components

function ConfirmSignup()
{
  const [userData, setUserData] = useState([]);
  const { user_firstName, is_student_tutor, session, user_role, is_admin, is_tutor_admin } = userData;

  return (
    <>
      <Container>
        <Box
          sx={ {
            textAlign: 'center',
            marginTop: 4,
            padding: 4,
            border: '1px solid #e0e0e0',
            borderRadius: '8px',
            backgroundColor: '#f9f9f9',
            boxShadow: 2
          } }
        >
          <Typography variant="h4" color="primary" gutterBottom>
            Confirmation Email Sent
          </Typography>
          <Typography variant="h6" color="textSecondary" paragraph>
            You have successfully signed up, and a confirmation email has been sent to your inbox.
          </Typography>
          <Typography variant="body1" color="textSecondary">
            Please check your email and follow the instructions to activate your account.
          </Typography>
        </Box>
      </Container>
    </>
  );
}

export default ConfirmSignup;
