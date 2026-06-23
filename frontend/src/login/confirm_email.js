import React, { useState, useEffect } from 'react';
import Header from '../shared/header';
import axios from 'axios';
import '../main.css';
import { useParams } from 'react-router-dom';
import { Box, Typography, Button, Container } from '@mui/material';  // Import Material-UI components

async function ActivateUser(username)
{
  try
  {
    const response = await axios.post('http://localhost:8000/api/confirmemail/' + username + '/');
    return true;
  } catch (error)
  {
    const errMsg = error.response?.data;
    console.log(errMsg);
    return false;
  }
}

function ConfirmEmail()
{
  const [userData, setUserData] = useState([]);
  const { user_firstName, is_student_tutor, session, user_role, is_admin, is_tutor_admin } = userData;
  const { username } = useParams();

  const activated = ActivateUser(username);
  if (!activated)
  {
    console.log("Username" + username);
    return (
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
          <Typography variant="h4" color="error" gutterBottom>
            Email Confirmation Error
          </Typography>
          <Typography variant="h6" color="textSecondary">
            There was an error confirming your email.
          </Typography>
          <Button variant="outlined" color="primary" sx={ { marginTop: 2 } } onClick={ () => window.location.reload() }>
            Retry
          </Button>
        </Box>
      </Container>
    );
  } else
  {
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
            <Typography variant="h4" color="success.main" gutterBottom>
              Email Confirmed
            </Typography>
            <Typography variant="h6" color="textSecondary" paragraph>
              Your email has successfully been confirmed. You can now{ ' ' }
              <span style={ { marginLeft: '4px' } }>
                <a href="/" style={ { color: '#1976d2' } }>
                  sign in
                </a>
              </span>
              .
            </Typography>
          </Box>
        </Container>
      </>
    );
  }
}

export default ConfirmEmail;
