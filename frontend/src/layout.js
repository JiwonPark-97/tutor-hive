import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom'; // Import useLocation
import Header from './shared/header';
import SideBar from './shared/sidebar';
import { useRole } from './roleContext';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const Layout = () => {
    const { role, userFirstName, setUserFirstName } = useRole(); // Access role from context
    const [userData, setUserData] = useState(null);
    const location = useLocation(); // Get current route

    useEffect(() => {
        const fetchUserData = async () => {
            const token = localStorage.getItem('access_token');
            if (!token) return;

            try {
                const response = await axios.get(`${API_BASE_URL}/api/userData/`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setUserData(response.data);
                setUserFirstName(response.data.user_firstName)
                localStorage.setItem("user_first_name", userFirstName)
            } catch (error) {
                console.error('Error fetching user data:', error);
            }
        };

        fetchUserData();
    }, [role]); // Re-fetch user data when role changes
    const isProfilePage = location.pathname === '/profile/';
    const isLoginPage = location.pathname === '/'
    const isSignUp = location.pathname === '/signup'
    const isConfirmSignUp = location.pathname === '/signupconfirmed/'
    const isConfirmEmail = /^\/confirmemail\/[^/]+\/?$/.test(location.pathname);
    if (isLoginPage | isSignUp | isConfirmEmail | isConfirmSignUp) {
        return (
            <div>
                <Header />
                <Outlet />
            </div>)
    }
    if (isProfilePage) {
        return (<div>
            <Header
                userFirstName={userData?.user_firstName}
                isStudentTutor={userData?.is_student_tutor}
                session_data={userData?.session}
                user_role={role} // Always use the role from context
                is_admin={userData?.is_admin}
                is_tutor_admin={userData?.is_tutor_admin}
                potential_role={localStorage.getItem("potential_role")}
            />
            <Outlet /> {/* This renders the child page */}

        </div>); // Render only the profile page without sidebar or main content wrapper
    }
    return (
        <div>
            <Header
                userFirstName={userData?.user_firstName}
                isStudentTutor={userData?.is_student_tutor}
                session_data={userData?.session}
                user_role={role} // Always use the role from context
                is_admin={userData?.is_admin}
                is_tutor_admin={userData?.is_tutor_admin}
                potential_role={localStorage.getItem("potential_role")}
            />
            <div className="main">
                <SideBar user_role={role} />
                <div className="main_content">
                    <Outlet /> {/* This renders the child page */}
                </div>
            </div>
        </div>
    );
};

export default Layout;
