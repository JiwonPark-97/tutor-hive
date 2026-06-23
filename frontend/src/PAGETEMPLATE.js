import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useRole } from './roleContext'; //Make sure path is correct!! two .. for users.js file cause it's IN /admin folder

const API_BASE_URL = 'http://localhost:8000';



function Template()
{
  // Setting data received from backend as 'userData'
  const [userData, setUserData] = useState([]);
  // Checking if jwt token exists (you're logged in), if no token request doesn't go through
  const token = localStorage.getItem('access_token');
  // keeping track of role for role navigation, 
  const { role } = useRole();
  // Check that page is still visible in current role
  const [prevRole, setPrevRole] = useState(role);

  //   FOR PAGE VISIBILITY ADD URL AND IMPORT TO App.js
  {/* import Template from './PAGETEMPLATE.js';
    <Route path="/template/" element={<Template />} /> 
    */}


  useEffect(() =>
  {
    const fetchUsers = async () =>
    {
      try
      {
        const token = localStorage.getItem('access_token');
        // API url corresponds with one you make in backend urls.py file!
        const response = await axios.get(`${ API_BASE_URL }/api/template/`, {
          headers: { Authorization: `Bearer ${ token }` },
        });

        setUserData(response.data);

      } catch (error)
      {
        console.error('Error fetching user  data:', error);
      }

    };

    fetchUsers();

  }, [role]);

  return (
        <div className="main_content"
          style={ {
            flex: 1,
            overflowY: 'auto',
            maxHeight: '100%', // Adjusting height dynamically
          } }
        >
          {/* Any main content goes here */ }
          TEMPLATE EXAMPLE PAGE
        </div>
  );
};

export default Template;