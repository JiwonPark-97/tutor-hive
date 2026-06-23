import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Header from '../shared/header';
import SideBar from '../shared/sidebar';
import
{
    Box,
    CircularProgress,
    Typography,
    Grid,
    Card,
    CardContent,
    Paper
} from '@mui/material';
import { Event, People, Book, Map } from '@mui/icons-material';
import { useRole } from '../roleContext';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = 'http://localhost:8000';

function DataDashboard()
{
    const [userData, setUserData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const token = localStorage.getItem('access_token');
    const { role } = useRole();
    const navigate = useNavigate();
    const [prevRole, setPrevRole] = useState(role);

    useEffect(() =>
    {
        const fetchAdminDashboard = async () =>
        {
            try
            {
                const response = await axios.get(`${ API_BASE_URL }/api/dashboard/`, {
                    headers: { Authorization: `Bearer ${ token }` },
                });
                setUserData(response.data);
                setLoading(false);
            } catch (error)
            {
                if (error.response && error.response.status === 403)
                {
                    setError("Permission Denied: You do not have the necessary permissions.");
                } else
                {
                    setError("Error fetching users:", error.response || error);
                }
                console.error('Error fetching admin dashboard data:', error);
                setLoading(false);
            }
        };
        fetchAdminDashboard();
    }, [role]);

    useEffect(() =>
    {
        if (prevRole !== role)
        {
            if (role === "Tutor" || role === "Student")
            {
                navigate('/dashboard');
            }
            setPrevRole(role);
        }
    }, [role, prevRole, navigate]);

    if (error)
    {
        return <Typography color="error">{ error }</Typography>;
    }

    if (loading)
    {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
                <CircularProgress size="3rem" />
            </Box>
        );
    }

    const { user_firstName, is_student_tutor, session, user_role, is_admin, is_tutor_admin, content = {} } = userData;
    const { appointments_today = {}, appointments_week = {}, appointments_month = {}, top_courses = [], top_tutors = [], top_locations = [] } = content;

    return (
        <div className="main_content">
            { role !== "Admin" ? (
                <Typography color="error">You do not have permission to view this page.</Typography>
            ) : (
                <Box display="flex">
                    <Box flexGrow={ 1 } p={ 4 }>
                        <Typography variant="h4" fontWeight="bold" gutterBottom>
                            Dashboard Overview
                        </Typography>
                        <Grid container spacing={ 3 }>
                            { [{ title: "Today", data: appointments_today }, { title: "This Week", data: appointments_week }, { title: "This Month", data: appointments_month }].map((item, index) => (
                                <Grid item xs={ 12 } md={ 4 } key={ index }>
                                    <Card sx={ { p: 3, textAlign: 'center', boxShadow: 3, borderRadius: 2 } }>
                                        <CardContent>
                                            <Typography variant="h5" gutterBottom>{ item.title }</Typography>
                                            <Typography variant="h2" color="primary">{ item.data?.count || 0 }</Typography>
                                            <Typography variant="subtitle1" color="textSecondary">Appointments</Typography>
                                            <Typography variant="h2">{ item.data?.unique_students || 0 }</Typography>
                                            <Typography variant="subtitle1" color="textSecondary">Students</Typography>
                                        </CardContent>
                                    </Card>
                                </Grid>
                            )) }
                        </Grid>
                        <Grid container spacing={ 3 } sx={ { mt: 4 } }>
                            { [{ title: "Top Courses", icon: <Book color="primary" />, data: top_courses }, { title: "Top Tutors", icon: <People color="primary" />, data: top_tutors }, { title: "Top Locations", icon: <Map color="primary" />, data: top_locations }].map((section, index) => (
                                <Grid item xs={ 12 } sm={ 6 } key={ index }>
                                    <Paper sx={ { p: 3, borderRadius: 2, boxShadow: 3 } }>
                                        <Box display="flex" alignItems="center" mb={ 2 }>
                                            { section.icon }
                                            <Typography variant="h5" sx={ { ml: 1 } }>{ section.title }</Typography>
                                        </Box>
                                        { section.data.length > 0 ? (
                                            section.data.map((item, i) => (
                                                <Typography key={ i } variant="h6" sx={ { py: 0.5 } }>
                                                    { i + 1 }. { item.name } ({ item.count } appointments)
                                                </Typography>
                                            ))
                                        ) : (
                                            <Typography variant="body2">No data available</Typography>
                                        ) }
                                    </Paper>
                                </Grid>

                            )) }
                        </Grid>
                    </Box>
                </Box>) }
        </div>
    );
}

export default DataDashboard;
