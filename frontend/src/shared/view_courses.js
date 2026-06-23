import React, { useState, useEffect } from "react";
import axios from "axios";
import {
    Box,
    CircularProgress,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    TableSortLabel,
    TextField,
    Button,
    InputAdornment,
    IconButton,
    Tooltip,
} from "@mui/material";
import { Search, Delete, CheckCircle, Cancel } from "@mui/icons-material";
import { useRole } from "../roleContext";
import Header from '../shared/header';
import SideBar from '../shared/sidebar';
import { useNavigate } from 'react-router-dom';
import Chatbot from '../students/chatbot.js';

const API_BASE_URL = "http://localhost:8000";

/**
 * Gets the courses relevant to the user.
 * For admins, gets all the courses, and allows the user to delete or add courses 
 * for all tutors and students. If deleting a course, removes the course from all 
 * students and tutors.
 * For students, gets all the courses, and allows the user to see and change if they 
 * are enrolled in a course.
 * For students, gets all the courses, and allows the user to see and change if they 
 * are able to tutor a course.
 * @returns a page containing the courses relevant to the user.
 */
function Courses() {
    const [courses, setCourses] = useState([]);
    const [userData, setUserData] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: "id", direction: "asc" });
    const [searchQuery, setSearchQuery] = useState("");
    const token = localStorage.getItem("access_token");
    const { role } = useRole();
    const navigate = useNavigate();
    const [prevRole, setPrevRole] = useState(role);

    let table_header = "TH";
    let last_row_header = "LRH";

    // Set up the table headers
    if (role === "Admin") {
        table_header = "All Courses";
        last_row_header = "Delete";
    } else if (role === "Tutor") {
        table_header = "Courses to Tutor";
        last_row_header = "Able to Tutor";
    } else {
        table_header = "Enrolled Courses";
        last_row_header = "Currently Enrolled";
    }

    /**
     * Gets all the courses. The exact content of the response depends on the 
     * current role of the user.
     */
    useEffect(() => {
        const fetchCourses = async () => {
            try {
                // Gets the courses for the user and the role information for the current user
                const response = await axios.get(`${API_BASE_URL}/api/courses/`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setUserData(response.data);
                setCourses(response.data.content || []);
            } catch (error) {
                setError(error);
            } finally {
                setLoading(false);
            }
        };
        fetchCourses();
    }, [role]);

    /**
     * Redirects to the appointments page if the role changes.
     * Updates the headers if the role changes.
     */
    useEffect(() => {
        if (prevRole !== role) {
            setPrevRole(role); // Update previous role after handling
        }
        console.log("Role: " + role);
    }, [role, prevRole, navigate]);

    /**
     * Allows students to enroll in courses and tutors to mark that they can tutor 
     * a course. Admins cannot use this function to add a course.
     * @param {*} course the name of the course to add
     */
    const addCourse = async (course) => {
        try {
            const response = await axios.get(`${API_BASE_URL}/api/addcourse/${course}/`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            window.location.reload();

        } catch (error) {
            console.error("Error adding course:", error.response || error);
        }
    };

    /**
     * Allows students to un-enroll in courses, tutors to mark that the cannot 
     * tutor a course, and admins to remove a course from the catelog. If an 
     * admin removes a course, it is also removed from students' and tutors' 
     * courses and from the list of courses.
     * @param {*} course the name of the course to remove
     */
    const removeCourse = async (course) => {
        try {
            const response = await axios.get(`${API_BASE_URL}/api/removecourse/${course}/`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            window.location.reload();

        } catch (error) {
            console.error("Error removing course:", error.response || error);
        }
    };

    /**
    * Sorts the users
    * @param {*} columnKey The column that's being sorted
    */
    const handleSort = (columnKey) => {
        setSortConfig((prev) => ({
            key: columnKey,
            direction: prev.key === columnKey && prev.direction === "asc" ? "desc" : "asc",
        }));
    };

    /**
     * Sorts the users
     * @param {*} columnKey The column that's being sorted
     */
    const sortedCourses = [...courses].sort((a, b) => {
        const key = sortConfig.key;
        if (!a[key] || !b[key]) return 0;
        return sortConfig.direction === "asc" ? a[key].localeCompare(b[key]) : b[key].localeCompare(a[key]);
    });

    /**
     * Sets the filtered users
     */
    const filteredCourses = sortedCourses.filter(course =>
        Object.values(course).some(value =>
            typeof value === "string" && value.toLowerCase().includes(searchQuery.toLowerCase())
        )
    );

    const { user_firstName, is_student_tutor, session, user_role, is_admin, is_tutor_admin } = userData;

    return (
        <>
            <div className="main_content">
                {role == "Student" && (<Chatbot />)}
                <div className="top-row">
                    <p className='MainPageHeader'>
                        {table_header}
                    </p>
                </div>
                <Box sx={{ display: "flex", minHeight: "100vh" }}>
                    <Box sx={{ flexGrow: 1, padding: 3 }}>

                        {/* Top Section: Title + Search */}
                        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>

                            {is_admin && (
                                <Button className="new_app_button" variant="contained" color="primary" fullWidth>
                                    <a href="/admin/courses/new">New Course</a>
                                </Button>
                            )}

                            <TextField
                                variant="outlined"
                                size="small"
                                placeholder="Search courses..."
                                onChange={(e) => setSearchQuery(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <Search />
                                        </InputAdornment>
                                    ),
                                }}
                                sx={{ width: 250 }}
                            />
                        </Box>

                        {/* Loading & Error Handling */}
                        {loading ? (
                            <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
                                <CircularProgress size="3rem" />
                            </Box>
                        ) : error ? (
                            <Typography color="error">Failed to load courses. Please try again later.</Typography>
                        ) : (
                            <TableContainer component={Paper} sx={{ maxHeight: "500px", borderRadius: 2 }}>
                                <Table stickyHeader>
                                    <TableHead>
                                        <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                                            {["Abbreviation", "Number", "Name", last_row_header].map((label, index) => (
                                                <TableCell key={index}>
                                                    <TableSortLabel onClick={() => handleSort(label.toLowerCase())}>
                                                        {label}
                                                    </TableSortLabel>
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filteredCourses.map((course, index) => (
                                            <TableRow key={index} sx={{ "&:nth-of-type(odd)": { backgroundColor: "#fafafa" } }}>
                                                <TableCell>{course.abbr}</TableCell>
                                                <TableCell>{course.number}</TableCell>
                                                <TableCell>{course.name}</TableCell>
                                                <TableCell>
                                                    {role === "Admin" ? (
                                                        <Button
                                                            variant="outlined"
                                                            color="error"
                                                            size="small"
                                                            sx={{
                                                                minWidth: 100,
                                                                fontSize: "0.75rem",
                                                                padding: "4px 8px",
                                                            }}
                                                            onClick={() => removeCourse(course.name)}
                                                        >
                                                            Delete Course
                                                        </Button>
                                                    ) : course.info === "N" ? (
                                                        <Button
                                                            className="enroll-button"
                                                            variant="contained"
                                                            size="small"
                                                            sx={{
                                                                minWidth: 100,
                                                                fontSize: "0.75rem",
                                                                padding: "4px 8px",
                                                                backgroundColor: "#29a866 !important",
                                                                color: "white",
                                                                "&:hover": {
                                                                    backgroundColor: "green !important",
                                                                },
                                                            }}
                                                            onClick={() => addCourse(course.name)}
                                                        >
                                                            Enroll
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            className="unenroll-button"
                                                            variant="contained"
                                                            size="small"
                                                            sx={{
                                                                minWidth: 100,
                                                                fontSize: "0.75rem",
                                                                padding: "4px 8px",
                                                                backgroundColor: "#d32f2f !important",
                                                                color: "white",
                                                                "&:hover": {
                                                                    backgroundColor: "#b71c1c !important",
                                                                },
                                                            }}
                                                            onClick={() => removeCourse(course.name)}
                                                        >
                                                            Unenroll
                                                        </Button>
                                                    )}
                                                </TableCell>

                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        )}
                    </Box>
                </Box>
            </div>
        </>
    );
}

export default Courses;
