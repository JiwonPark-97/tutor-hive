import React, { useState, useEffect } from "react";
import axios from "axios";
import
{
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
import Header from "../shared/header";
import SideBar from "../shared/sidebar";
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = "http://localhost:8000";

/**
 * Gets the locations if the user is an admin, an error page otherwise
 * For admins, gets all the locations, and allows the user to delete or add locations.
 * @returns a page containing the locations if an admin, otherwise an error page
 */
function Locations()
{
    const [locations, setLocations] = useState([]);
    const [userData, setUserData] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: "id", direction: "asc" });
    const [searchQuery, setSearchQuery] = useState("");
    const token = localStorage.getItem("access_token");
    const { role } = useRole();
    const navigate = useNavigate();
    const [prevRole, setPrevRole] = useState(role);

    /**
     * Gets all the locations. The exact content of the response depends on the 
     * current role of the user.
     */
    useEffect(() =>
    {
        const fetchLocations = async () =>
        {
            try
            {
                // Gets the locations for the user and the role information for the current user
                const response = await axios.get(`${ API_BASE_URL }/api/locations/`, {
                    headers: { Authorization: `Bearer ${ token }` },
                });
                setUserData(response.data);
                setLocations(response.data.content || []);
            } catch (error)
            {
                setError(error);
            } finally
            {
                setLoading(false);
            }
        };
        fetchLocations();
    }, [role]);

    /**
     * Redirects to the appointments page if the role changes.
     * Updates the headers if the role changes.
     */
    useEffect(() =>
    {
        if (prevRole !== role)
        {
            setPrevRole(role); // Update previous role after handling
        }
        console.log("Role: " + role);
    }, [role, prevRole, navigate]);

    /**
     * Removes the specified location if the user is an admin.
     * @param {*} location the name of the location to remove
     */
    const removeLocation = async (location) =>
    {
        if (window.confirm("Are you sure you want to remove this location? Doing this will automatically cancel all appointments scheduled at this location AND delete all availability at this location. This cannot be undone."))
        {
            try
            {
                const response = await axios.get(`${ API_BASE_URL }/api/removelocation/${ location }/`, {
                    headers: { Authorization: `Bearer ${ token }` },
                });

                window.location.reload();

            } catch (error)
            {
                console.error("Error removing location:", error.response || error);
            }
        }
    };

    /**
    * Sorts the locations
    * @param {*} columnKey The column that's being sorted
    */
    const handleSort = (columnKey) =>
    {
        setSortConfig((prev) => ({
            key: columnKey,
            direction: prev.key === columnKey && prev.direction === "asc" ? "desc" : "asc",
        }));
    };

    /**
     * Sorts the users
     * @param {*} columnKey The column that's being sorted
     */
    const sortedLocations = [...locations].sort((a, b) =>
    {
        const key = sortConfig.key;
        if (!a[key] || !b[key]) return 0;
        return sortConfig.direction === "asc" ? a[key].localeCompare(b[key]) : b[key].localeCompare(a[key]);
    });

    /**
     * Sets the filtered users
     */
    const filteredLocations = sortedLocations.filter(location =>
        Object.values(location).some(value =>
            typeof value === "string" && value.toLowerCase().includes(searchQuery.toLowerCase())
        )
    );

    const { user_firstName, is_student_tutor, session, user_role, is_admin, is_tutor_admin } = userData;

    return (
        <>
            <Box sx={ { display: "flex", minHeight: "100vh" } }>
                <Box sx={ { flexGrow: 1, padding: 3 } }>

                    {/* Top Section: Title + Search */ }
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={ 3 }>
                        <Typography variant="h5" fontWeight="bold">
                            Locations
                        </Typography>
                        { is_admin && (
                            <Button className="new_app_button" variant="contained" color="primary" fullWidth>
                                <a href="/admin/locations/new">New Location</a>
                            </Button>
                        ) }

                        <TextField
                            variant="outlined"
                            size="small"
                            placeholder="Search locations..."
                            onChange={ (e) => setSearchQuery(e.target.value) }
                            InputProps={ {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <Search />
                                    </InputAdornment>
                                ),
                            } }
                            sx={ { width: 250 } }
                        />
                    </Box>

                    {/* Loading & Error Handling */ }
                    { loading ? (
                        <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
                            <CircularProgress size="3rem" />
                        </Box>
                    ) : error ? (
                        <Typography color="error">Failed to load locations. Please try again later.</Typography>
                    ) : (
                        <TableContainer component={ Paper } sx={ { maxHeight: "500px", borderRadius: 2 } }>
                            <Table stickyHeader>
                                <TableHead>
                                    <TableRow sx={ { backgroundColor: "#f5f5f5" } }>
                                        { ["Location", "Delete"].map((label, index) => (
                                            <TableCell key={ index }>
                                                <TableSortLabel onClick={ () => handleSort(label.toLowerCase()) }>
                                                    { label }
                                                </TableSortLabel>
                                            </TableCell>
                                        )) }
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    { filteredLocations.map((location, index) => (
                                        <TableRow key={ index } sx={ { "&:nth-of-type(odd)": { backgroundColor: "#fafafa" } } }>
                                            <TableCell>{ location.name }</TableCell>
                                            <TableCell>
                                                <Tooltip title="Delete Location">
                                                    <IconButton onClick={ () => removeLocation(location.name) } color="error">
                                                        <Delete />
                                                    </IconButton>
                                                </Tooltip>
                                            </TableCell>
                                        </TableRow>
                                    )) }
                                </TableBody>
                            </Table>
                        </TableContainer>
                    ) }
                </Box>
            </Box>
        </>
    );
}

export default Locations;
