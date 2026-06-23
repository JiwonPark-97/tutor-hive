import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Header from '../shared/header';
import '../main.css';
import AddCourse from '../components/add-course/AddCourse';
import SideBar from '../shared/sidebar';
import { useRole } from "../roleContext";
import { useNavigate } from 'react-router-dom';
import
    {
        Typography,
    } from "@mui/material";
const API_BASE_URL = 'http://localhost:8000';
/**
 * @returns a page containing the form that allows admins to add a course.
 */
function AdminAddCourse()
{
    const [userData, setUserData] = useState([]);
    const [error, setError] = useState('');
    const token = localStorage.getItem("access_token");
    const { role } = useRole();
    const navigate = useNavigate();
    const [prevRole, setPrevRole] = useState(role);

    /**
     * Fetches the role of the user, allowing the header to properly display the user's information.
     */
    useEffect(() =>
    {
        const fetchRole = async () =>
        {

            try
            {
                // Gets the role info of the current user
                const response = await axios.get(`${ API_BASE_URL }/api/role/`, {
                    headers: { Authorization: `Bearer ${ token }` },
                });


                setUserData(response.data);
            } catch (error)
            {
                console.error("Error fetching role:", error.response || error);
                setError(error);
            }
        };
        fetchRole();
    }, [role]);

    /**
     * Sends the information regarding the course to the backend, allowing it to be properly added.
     * Changes the page to the courses page.
     * @param {*} formData the information from the form
     */
    const handleSubmit = async (formData) =>
    {
        try
        {
            if ((await axios.post(`${ API_BASE_URL }/api/addcourse/`, formData, {
                headers: { Authorization: `Bearer ${ token }` },
            })).status == 200)
            {
                window.location.href = 'http://localhost:3000/courses/';
            }
        } catch (error)
        {
            const errMsg = error.response?.data;
            console.log(errMsg);
        }
    };

    /**
     * Redirects to the courses page if the role changes.
     * Redirects to login if no token is found.
     */
    useEffect(() =>
    {
        if (role !== "Admin")
        {
            return;
        }
        // Redirect ONLY when role changes explicitly
        // Don't allow non-admins to view this page
        if (prevRole !== role)
        {
            if (role === "Tutor" || role === "Student")
            {
                navigate('/courses');
            }
            setPrevRole(role); // Update previous role after handling
        }
    }, [role, prevRole, navigate]);

    const { user_firstName, is_student_tutor, session, user_role, is_admin, is_tutor_admin } = userData;

    return (
        <div className="main_content">
            { role !== "Admin" ? (
                <Typography color="error">You do not have permission to view this page.</Typography>
            ) : (
                <AddCourse onSubmit={ handleSubmit } errorMessage={ error } />
            ) }
        </div>
    );
}

export default AdminAddCourse;
