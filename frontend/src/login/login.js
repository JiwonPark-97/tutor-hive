import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import SignIn from '../components/sign-in/SignIn'; // Import the template
import { useRole } from '../roleContext';
import { jwtDecode } from 'jwt-decode';
import Header from '../shared/header';
import '../main.css';

axios.defaults.xsrfHeaderName = 'X-CSRFToken';
axios.defaults.xsrfCookieName = 'csrftoken';
axios.defaults.withCredentials = true;

function Login()
{
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [userData, setUserData] = useState([]);
  const { role, setRole, session, setSession } = useRole();
  const API_BASE_URL = 'http://localhost:8000';

  useEffect(() => {
    const storedToken = localStorage.getItem("access_token");

    if (storedToken) {
      try {
        const decoded = jwtDecode(storedToken);
        const currentTime = Date.now() / 1000;

        if (decoded.exp < currentTime) {
          localStorage.removeItem("access_token");
          console.error("Token expired. Please login again.");
          return;
        }

        // Schedule token expiration logout
        const expirationTime = decoded.exp * 1000 - Date.now();
        const logoutTimer = setTimeout(() => {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          localStorage.removeItem("user_role");
          localStorage.removeItem("potential_role");
          localStorage.removeItem("user_avatar")
          localStorage.removeItem("user_first_name")
          window.location.reload();
        }, expirationTime);

        return () => clearTimeout(logoutTimer); // Cleanup timeout on unmount

      } catch (error) {
        console.error("Error decoding token", error);
        localStorage.removeItem("access_token");
      }
    }
  }, [navigate]);
  // useEffect(() => {
  //   if (token) {
  //     navigate('/dashboard/');
  //   }
  // }, [token, navigate]);

  const handleSubmit = async (username, password) =>
  {
    // event.preventDefault();
    try
    {
      const response = await axios.post(`${ API_BASE_URL }/api/token/`, { username, password });
      localStorage.setItem('access_token', response.data.access);
      localStorage.setItem('refresh_token', response.data.refresh);
      const token = localStorage.getItem('access_token');
      const response2 = await axios.get(`${ API_BASE_URL }/api/setRole/`, {
        headers: { Authorization: `Bearer ${ token }` },
      });
      setUserData(response2.data)
      localStorage.setItem('user_role', response2.data.user_role);
      localStorage.setItem('potential_role', response2.data.potential_role)
      setRole(response2.data.user_role)
      localStorage.setItem("user_avatar", "/static/default.png");
      if (response2.data.user_role == "Admin")
      {
        navigate('/admin/dashboard');
      } else
      {
        navigate('/dashboard/');
      }
      window.location.reload();
    } catch (err) {
      console.error(err);
      setError('Invalid credentials. Please try again.');
    }
  };

  const { user_firstName, is_student_tutor, session_data, user_role, is_admin, is_tutor_admin, potential_role } = userData;
  return (
    <div>
      <SignIn
        onSubmit={ handleSubmit } // Pass the submit handler
        errorMessage={ error } // Pass error message
        username={ username } // Pass controlled state
        password={ password } // Pass controlled state
        onUsernameChange={ (e) => setUsername(e.target.value) } // Update username state
        onPasswordChange={ (e) => setPassword(e.target.value) } // Update password state
      />
    </div>
  );
}

export default Login;
