import React, { useState } from 'react';
import axios from 'axios';
import Header from '../shared/header';
import '../main.css';
import SignUpForm from '../components/sign-up/SignUp'; // Component for the form
const API_BASE_URL = 'http://localhost:8000';

function SignUp()
{
  const [userData, setUserData] = useState([]);
  const [error, setError] = useState('');

  const handleSubmit = async (formData) =>
  {
    try
    {
      const response = await axios.post(API_BASE_URL + '/api/signup/', formData);
      if (response.status === 200)
      {
        setError(response.data.message);
      } else if (response.status === 201)
      {
        window.location.href = 'http://localhost:3000/signupconfirmed/';
      }
    } catch (error)
    {
      const errMsg = error.response?.data;
      console.log(errMsg);
    }
  };

  const { user_firstName, is_student_tutor, session, user_role, is_admin, is_tutor_admin } = userData;

  return (
    <div>
      <SignUpForm onSubmit={handleSubmit} errorMessage={error} />
    </div>
  );
}

export default SignUp;
