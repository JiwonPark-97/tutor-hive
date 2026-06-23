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
  Select,
  MenuItem,
  FormControl,
} from "@mui/material";
import { useRole } from "../roleContext";
import Header from "../shared/header";
import SideBar from "../shared/sidebar";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = "http://localhost:8000";

/**
 * @returns a page containing all of the users and their information.
 */
function ManageUsers()
{
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: "id", direction: "asc" });
  const [searchQuery, setSearchQuery] = useState("");

  const token = localStorage.getItem("access_token");
  const { role } = useRole();
  const navigate = useNavigate();
  const [prevRole, setPrevRole] = useState(role);
  // Declare states for each variable
  const [user_firstName, setUserFirstName] = useState("");
  const [is_student_tutor, setIsStudentTutor] = useState(false);
  const [session, setSession] = useState("");
  const [user_role, setUserRole] = useState("");
  const [is_admin, setIsAdmin] = useState(false);
  const [is_tutor_admin, setIsTutorAdmin] = useState(false);


  useEffect(() =>
  {
    /**
     * Gets the user's information and a list of all the tutorhive users.
     * Redirects to login if no token is found.
     * Turns off the loading circle when the users are saved.
     */
    const fetchUsers = async () =>
    {
      try
      {
        // Gets the users for the site and the role information for the current user
        const response = await axios.get(`${ API_BASE_URL }/api/users/`, {
          headers: { Authorization: `Bearer ${ token }` },
        });
        if (response.status === 403)
        {
          return response.json().then(data =>
          {
            // Example: Show a message from the backend or set a custom error message
            throw new Error(data.error || 'You do not have permission to perform this action');
          });
        }
        const { user_firstName, is_student_tutor, session, user_role, is_admin, is_tutor_admin } = response.data;
        setUserFirstName(user_firstName);
        setIsStudentTutor(is_student_tutor);
        setSession(session);
        setUserRole(user_role);
        setIsAdmin(is_admin);
        setIsTutorAdmin(is_tutor_admin);
        setUsers(response.data.content || []);
        localStorage.setItem('potential_role', "Tutor")
      } catch (error)
      {
        if (error.response && error.response.status === 403)
        {
          setError("Permission Denied: You do not have the necessary permissions.");
        } else
        {
          setError("Error fetching users:", error.response || error);
        }
        console.error("Error fetching users:", error.response || error);
        // setError(error);
      } finally
      {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [role]);

  /**
   * Redirects to the appointments page if the role changes.
   * Redirects to login if no token is found.
   */
  useEffect(() =>
  {
    // Redirect ONLY when role changes explicitly
    // Don't allow non-admins to view this page
    if (prevRole !== role)
    {
      if (role === "Tutor" || role === "Student")
      {
        navigate("/appointments");
      }
      setPrevRole(role);  // Update previous role after handling
    }
  }, [role, prevRole, navigate]);

  if (loading)
  {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress size="3rem" />
      </Box>
    );
  }

  if (error)
  {
    return <Typography color="error">{ error }</Typography>;
  }

  /**
   * Sorts the users based on the sorting selected by the user.
   */
  const sortedUsers = [...users].sort((a, b) =>
  {
    const key = sortConfig.key;
    if (!a[key] || !b[key]) return 0;

    return typeof a[key] === "string"
      ? sortConfig.direction === "asc"
        ? a[key].localeCompare(b[key])
        : b[key].localeCompare(a[key])
      : sortConfig.direction === "asc"
        ? a[key] - b[key]
        : b[key] - a[key];
  });

  /**
   * Adds the admin role to the user with the given username.
   * @param {string} username the username of the user to whom the role is being added.
   */
  const addAdminRole = async (username) =>
  {
    // Confirm action
    if (window.confirm("Are you sure you want to make this user an admin with full admin priveleges? If the user is currently a student, the student role will be removed. Removing the student role will automatically cancel all appointments scheduled with this user. This cannot be undone."))
    {
      // OK was clicked
      try
      {
        await axios.get(`${ API_BASE_URL }/api/addrole/${ username }/Admin`, {
          headers: { Authorization: `Bearer ${ token }` },
        });

        setUsers((prevUsers) =>
          prevUsers.map((user) => (user.username === username ? { ...user, is_admin: "True" } : user))
        );
      } catch (error)
      {
        console.error("Error adding admin role:", error.response || error);
      }
      console.log("User clicked OK");
      window.location.reload()
    } else
    {
      // Cancel was clicked
      console.log("User clicked Cancel");
    }
  };

  /**
   * Adds the tutor role to the user with the given username.
   * @param {string} username the username of the user to whom the role is being added.
   */
  const addTutorRole = async (username) =>
  {
    // Confirm action
    if (window.confirm("Are you sure you want add the tutor role to this user?"))
    {
      // OK was clicked
      try
      {
        await axios.get(`${ API_BASE_URL }/api/addrole/${ username }/Tutor`, {
          headers: { Authorization: `Bearer ${ token }` },
        });

        setUsers((prevUsers) =>
          prevUsers.map((user) => (user.username === username ? { ...user, is_tutor: "True" } : user))
        );
      } catch (error)
      {
        console.error("Error adding tutor role:", error.response || error);
      }
      console.log("User clicked OK");
      window.location.reload()
    } else
    {
      // Cancel was clicked
      console.log("User clicked Cancel");
    }
  };

  /**
   * Adds the student role to the user with the given username.
   * @param {string} username the username of the user to whom the role is being added.
   */
  const addStudentRole = async (username) =>
  {
    // Confirm action
    if (window.confirm("Are you sure you want to add the student role to this user? If the user is currently an admin, the admin role will be removed."))
    {
      // OK was clicked
      try
      {
        await axios.get(`${ API_BASE_URL }/api/addrole/${ username }/Student`, {
          headers: { Authorization: `Bearer ${ token }` },
        });

        setUsers((prevUsers) =>
          prevUsers.map((user) => (user.username === username ? { ...user, is_student: "True" } : user))
        );
      } catch (error)
      {
        console.error("Error adding student role:", error.response || error);
      }
      console.log("User clicked OK");
      window.location.reload()
    } else
    {
      // Cancel was clicked
      console.log("User clicked Cancel");
    }
  };

  /**
   * Removes the admin role to the user with the given username.
   * @param {string} username the username of the user to whom the role is being removed.
   */
  const removeAdminRole = async (username) =>
  {
    // Confirm action
    if (window.confirm("Are you sure you want to remove the admin role from this user, revoking all admin priveleges? If the user would then have no role, the role of student is added."))
    {
      // OK was clicked
      try
      {
        await axios.get(`${ API_BASE_URL }/api/removerole/${ username }/Admin`, {
          headers: { Authorization: `Bearer ${ token }` },
        });

        setUsers((prevUsers) =>
          prevUsers.map((user) => (user.username === username ? { ...user, is_admin: "False" } : user))
        );
      } catch (error)
      {
        console.error("Error removing admin role:", error.response || error);
      }
      console.log("User clicked OK");
      window.location.reload()
    } else
    {
      // Cancel was clicked
      console.log("User clicked Cancel");
    }
  };

  /**
   * Removes the tutor role to the user with the given username.
   * @param {string} username the username of the user to whom the role is being removed.
   */
  const removeTutorRole = async (username) =>
  {
    // Confirm action
    if (window.confirm("Are you sure you want to remove the tutor role from this user? Doing this will automatically cancel all appointments scheduled with this user. This cannot be undone."))
    {
      // OK was clicked
      try
      {
        await axios.get(`${ API_BASE_URL }/api/removerole/${ username }/Tutor`, {
          headers: { Authorization: `Bearer ${ token }` },
        });

        setUsers((prevUsers) =>
          prevUsers.map((user) => (user.username === username ? { ...user, is_tutor: "False" } : user))
        );
      } catch (error)
      {
        console.error("Error removing tutor role:", error.response || error);
      }
      console.log("User clicked OK");
      window.location.reload()
    } else
    {
      // Cancel was clicked
      console.log("User clicked Cancel");
    }
  };

  /**
   * Removes the student role to the user with the given username.
   * @param {string} username the username of the user to whom the role is being removed.
   */
  const removeStudentRole = async (username) =>
  {
    // Confirm action
    if (window.confirm("Are you sure you want to remove the student role from this user? Doing this will automatically cancel all appointments scheduled with this user. This cannot be undone."))
    {
      // OK was clicked
      try
      {
        await axios.get(`${ API_BASE_URL }/api/removerole/${ username }/Student`, {
          headers: { Authorization: `Bearer ${ token }` },
        });

        setUsers((prevUsers) =>
          prevUsers.map((user) => (user.username === username ? { ...user, is_student: "False" } : user))
        );
      } catch (error)
      {
        console.error("Error removing student role:", error.response || error);
      }
      console.log("User clicked OK");
      window.location.reload()
    } else
    {
      // Cancel was clicked
      console.log("User clicked Cancel");
    }
  };

  /**
   * Sets the filtered users
   */
  const filteredUsers = sortedUsers.filter((user) =>
    Object.values(user).some(
      (value) => typeof value === "string" && value.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  /**
   * Sorts the users
   * @param {*} columnKey The column that's being sorted
   */
  const handleSort = (columnKey) =>
  {
    setSortConfig((prev) => ({
      key: columnKey,
      direction: prev.key === columnKey && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  return (
    <div className="main_content">
      { role !== "Admin" ? (
        <Typography color="error">You do not have permission to view this page.</Typography>
      ) : (
        <Box display="flex" minHeight="100vh">
          <Box flexGrow={ 1 } p={ 3 }>
            {/* Top Section */ }
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={ 3 }>
              <Typography variant="h5" fontWeight="bold">
                Manage Users
              </Typography>
              <TextField
                label="Search Users"
                variant="outlined"
                size="small"
                onChange={ (e) => setSearchQuery(e.target.value) }
                sx={ { width: 250 } }
              />
            </Box>

            {/* Users Table */ }
            <TableContainer component={ Paper } sx={ { borderRadius: 2, maxHeight: "500px", overflowY: "auto" } }>
              <Table stickyHeader>
                <TableHead>
                  <TableRow>
                    { ["ID", "Name", "Username", "Email", "Is Student", "Is Tutor", "Is Admin"].map((label) => (
                      <TableCell key={ label }>
                        <TableSortLabel
                          active={ sortConfig.key === label.toLowerCase() }
                          direction={ sortConfig.direction }
                          onClick={ () => handleSort(label.toLowerCase()) }
                        >
                          { label }
                        </TableSortLabel>
                      </TableCell>
                    )) }
                  </TableRow>
                </TableHead>
                <TableBody>
                  { filteredUsers.map((user, index) => (
                    <TableRow key={ index } sx={ { "&:hover": { backgroundColor: "#f5f5f5" } } }>
                      <TableCell>{ user.id }</TableCell>
                      <TableCell>{ user.name }</TableCell>
                      <TableCell>{ user.username }</TableCell>
                      <TableCell>{ user.email }</TableCell>
                      <TableCell>
                        { user.is_student === "True" ? (
                          <FormControl size="small" fullWidth>
                            <Select
                              value={ "Yes" }
                              sx={ { backgroundColor: "#d4edda" } }
                              onChange={ (e) => removeStudentRole(user.username) }
                            >
                              <MenuItem value="Yes">Yes</MenuItem>
                              <MenuItem value="No">No</MenuItem>
                            </Select>
                          </FormControl>
                        ) : (
                          <FormControl size="small" fullWidth>
                            <Select
                              value={ "No" }
                              sx={ { backgroundColor: "#ffdddd" } }
                              onChange={ (e) => addStudentRole(user.username) }
                            >
                              <MenuItem value="Yes">Yes</MenuItem>
                              <MenuItem value="No">No</MenuItem>
                            </Select>
                          </FormControl>
                        ) }
                      </TableCell>

                      <TableCell>
                        { user.is_tutor === "True" ? (
                          <FormControl size="small" fullWidth>
                            <Select
                              value={ "Yes" }
                              sx={ { backgroundColor: "#d4edda" } }
                              onChange={ (e) => removeTutorRole(user.username) }
                            >
                              <MenuItem value="Yes">Yes</MenuItem>
                              <MenuItem value="No">No</MenuItem>
                            </Select>
                          </FormControl>
                        ) : (
                          <FormControl size="small" fullWidth>
                            <Select
                              value={ "No" }
                              sx={ { backgroundColor: "#ffdddd" } }
                              onChange={ (e) => addTutorRole(user.username) }
                            >
                              <MenuItem value="Yes">Yes</MenuItem>
                              <MenuItem value="No">No</MenuItem>
                            </Select>
                          </FormControl>
                        ) }
                      </TableCell>
                      <TableCell>
                        { user.is_admin === "True" ? (
                          <FormControl size="small" fullWidth>
                            <Select
                              value={ "Yes" }
                              sx={ { backgroundColor: "#d4edda" } }
                              onChange={ (e) => removeAdminRole(user.username) }
                            >
                              <MenuItem value="Yes">Yes</MenuItem>
                              <MenuItem value="No">No</MenuItem>
                            </Select>
                          </FormControl>
                        ) : (
                          <FormControl size="small" fullWidth>
                            <Select
                              value={ "No" }
                              sx={ { backgroundColor: "#ffdddd" } }
                              onChange={ (e) => addAdminRole(user.username) }
                            >
                              <MenuItem value="Yes">Yes</MenuItem>
                              <MenuItem value="No">No</MenuItem>
                            </Select>
                          </FormControl>
                        ) }
                      </TableCell>
                    </TableRow>
                  )) }
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </Box>) }
    </div>
  );
}

export default ManageUsers;
