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
    Radio,
    RadioGroup,
    FormControlLabel,
    TextField,
    Button,
  } from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import { Line } from "react-chartjs-2";
import
  {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
  } from "chart.js";
import { useRole } from "../roleContext";
import Header from "../shared/header";
import SideBar from "../shared/sidebar";
import { useNavigate } from "react-router-dom";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const API_BASE_URL = "http://localhost:8000";

function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [userData, setUserData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: "id", direction: "asc" });
  const [chartView, setChartView] = useState("day"); // Default to daily view
  const [searchQuery, setSearchQuery] = useState(""); // Search input
  const navigate = useNavigate();

  const token = localStorage.getItem("access_token");
  const { role } = useRole();
  const [prevRole, setPrevRole] = useState(role); // Track previous role

  useEffect(() => {
    if (!token) {
      console.error("No JWT token found. Redirecting to login...");
      window.location.href = "/"; // Redirect to login if not authenticated
      return;
    }
  }, [token]);
  useEffect(() => {
    const fetchAppointments = async () => {
      // if (!token)
      // {
      //   console.error("No JWT token found. Redirecting to login...");
      //   window.location.href = "/";
      //   return;
      // }

      try {
        const response = await axios.get(`${API_BASE_URL}/api/appointments/`, {
          headers: { Authorization: `Bearer ${token}` },
        });


        setUserData(response.data);
        setAppointments(response.data.content || []);
      } catch (error)
      {
        console.error("Error fetching appointments:", error.response || error);
        setError(error);
      } finally {
        setLoading(false);
      }
    };
    // if (role == "Admin"){
    //   navigate('/admin/appointments');
    // } else {
    //   navigate('/appointments/');
    // }
    fetchAppointments();
  }, [role]);
  useEffect(() => {
    // Redirect ONLY when role changes explicitly
    if (prevRole !== role)
    {
      if (role === "Tutor" || role === "Student")
      {
        navigate("/appointments");
      }
      setPrevRole(role); // Update previous role after handling
    }
  }, [role, prevRole, navigate]);
  if (!token) {
    console.error("No JWT token found. Redirecting to login...");
    window.location.href = "/";
    return null;
  }

  if (loading) {
    return (
      <Box
        sx={ {
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
        } }
      >
        <CircularProgress size="3rem" />
      </Box>
    );
  }

  if (error)
  {
    return (
      <Typography color="error">
        { " " }
        Failed to load appointments. Please try again later.
      </Typography>
    );
  }

  const {
    user_firstName,
    is_student_tutor,
    session,
    user_role,
    is_admin,
    is_tutor_admin,
  } = userData;

  // Sorting function
  const sortedAppointments = [...appointments].sort((a, b) => {
    const key = sortConfig.key;
    if (!a[key] || !b[key]) return 0;

    if (typeof a[key] === "string") {
      return sortConfig.direction === "asc"
        ? a[key].localeCompare(b[key])
        : b[key].localeCompare(a[key]);
    } else {
      return sortConfig.direction === "asc" ? a[key] - b[key] : b[key] - a[key];
    }
  });

  const filteredAppointments = sortedAppointments.filter((appointment) => {
    return Object.values(appointment).some(
      (value) =>
        typeof value === "string" &&
        value.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const handleSort = (columnKey) =>
  {
    setSortConfig((prev) => ({
      key: columnKey,
      direction:
        prev.key === columnKey && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  // Prepare Chart Data
  const processData = (timeframe) => {
    let dataByTime = {};
    let cancelledByTime = {};
    let noShowByTime = {};

    sortedAppointments.forEach((appointment) => {
      const date = new Date(appointment.start);
      let label;

      if (timeframe === "day") {
        label = date.toISOString().split("T")[0]; // YYYY-MM-DD
      } else if (timeframe === "week") {
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay()); // Start of week (Sunday)
        label = weekStart.toISOString().split("T")[0]; // Week start date
      } else
      {
        label = `${ date.getFullYear() }-${ String(date.getMonth() + 1).padStart(
          2,
          "0"
        ) }`; // YYYY-MM
      }

      dataByTime[label] = (dataByTime[label] || 0) + 1;

      // Track Cancelled separately
      if (appointment.status === "Cancelled") {
        cancelledByTime[label] = (cancelledByTime[label] || 0) + 1;
      }

      // Track No Show separately
      if (appointment.status === "No Show") {
        noShowByTime[label] = (noShowByTime[label] || 0) + 1;
      }
    });

    const labels = Object.keys(dataByTime).sort();
    const values = labels.map((label) => dataByTime[label]);
    const cancelledValues = labels.map((label) => cancelledByTime[label] || 0);
    const noShowValues = labels.map((label) => noShowByTime[label] || 0);

    return { labels, values, cancelledValues, noShowValues };
  };

  const chartData = processData(chartView);

  // const data = {
  //   labels: chartData.labels,
  //   datasets: [
  //     {
  //       label: `Appointments per ${ chartView }`,
  //       data: chartData.values,
  //       borderColor: "rgb(255, 164, 4)",
  //       backgroundColor: "rgb(255, 210, 130)",
  //       borderWidth: 2,
  //       pointRadius: chartView === "day" ? 5 : 3,
  //       fill: true,
  //     },
  //   ],
  // };

  const data = {
    labels: chartData.labels,
    datasets: [
      {
        label: `Appointments per ${chartView}`,
        data: chartData.values,
        borderColor: "rgb(255, 164, 4)", // Orange for total appointments
        backgroundColor: "rgb(255, 164, 4)",
        borderWidth: 2,
        pointRadius: chartView === "day" ? 5 : 3,
        fill: true,
      },
      {
        label: `Cancelled per ${chartView}`,
        data: chartData.cancelledValues,
        borderColor: "rgb(170, 109, 3)", // Red for cancelled
        backgroundColor: "rgb(170, 109, 3)",
        borderWidth: 2,
        pointRadius: chartView === "day" ? 5 : 3,
        fill: false,
      },
      {
        label: `No Show per ${chartView}`,
        data: chartData.noShowValues,
        borderColor: "rgb(85, 55, 1)", // Blue for no show
        backgroundColor: "rgb(85, 55, 1)",
        borderWidth: 2,
        pointRadius: chartView === "day" ? 5 : 3,
        fill: false,
      },
    ],
  };

  const handleExport = async () =>
  {
    try
    {
      const response = await fetch(
        "http://localhost:8000/api/appointments/export/",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${ token }`,
          },
        }
      );

      if (!response.ok)
      {
        throw new Error(`Server responded with ${ response.status }`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = "appointments.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err)
    {
      console.error("Error downloading file:", err);
    }
  };

  return (
    <div className="main_content">
      { role !== "Admin" ? (
        <Typography color="error">
          You do not have permission to view this page.
        </Typography>
      ) : (
        <Box
          sx={{
            // overflowY: "auto",
            height: "auto",
            paddingTop: "20px",
            paddingBottom: "0px",
          } }
        >
          {/* Chart View Selector & export button*/}
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center" }}>
              <Typography variant="h5" sx={{ fontWeight: "bold" }}>
                Appointments Summary
              </Typography>

              <Button
                variant="outlined"
                startIcon={ <DownloadIcon /> }
                sx={ { marginLeft: "auto" } }
                onClick={ handleExport }
                color="rgb(85, 55, 1)"
              >
                Export CSV
              </Button>
            </Box>

            <RadioGroup
              row
              value={chartView}
              onChange={(e) => setChartView(e.target.value)}
            >
              <FormControlLabel
                value="day"
                control={
                  <Radio sx={ { "&.Mui-checked": { color: "#ffa404" } } } />
                }
                label="Daily"
              />
              <FormControlLabel
                value="week"
                control={
                  <Radio sx={ { "&.Mui-checked": { color: "#ffa404" } } } />
                }
                label="Weekly"
              />
              <FormControlLabel
                value="month"
                control={
                  <Radio sx={ { "&.Mui-checked": { color: "#ffa404" } } } />
                }
                label="Monthly"
              />
            </RadioGroup>
          </Box>

          {/* Appointments Chart */ }
          <Box sx={ { width: "100%", height: "400px", marginBottom: "50px" } }>
            <Line
              data={ data }
              options={ { responsive: true, maintainAspectRatio: false } }
            />
          </Box>

          {/* Search Box */ }
          <Box
            sx={ {
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            } }
          >
            <Typography variant="h5" sx = {{ fontWeight: "bold" }}>All Appointments</Typography>
            <TextField
              label="Search Appointments"
              variant="outlined"
              size="small"
              sx={{
                "& label.Mui-focused": { color: "#666666" }, // Label color when focused
                "& .MuiOutlinedInput-root": {
                  // "& fieldset": { borderColor: "#ff5733" }, // Default border color
                  // "&:hover fieldset": { borderColor: "#ff784e" }, // Hover border color
                  "&.Mui-focused fieldset": { borderColor: "#ffd282" }, // Focus border color
                },
                // input: { color: "#ff5733" }, // Text color inside the input
              }}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </Box>

          {/* Appointments Table */ }
          <TableContainer
            component={Paper}
            sx={{ maxHeight: "500px", overflowY: "auto", marginBottom: "30px" }}
          >
            <Table size="small">
              <TableHead>
                <TableRow>
                  { [
                    "ID",
                    "Course",
                    "Student",
                    "Tutor",
                    "Start",
                    "End",
                    "Status",
                  ].map((label) => (
                    <TableCell key={ label }>
                      <TableSortLabel
                        onClick={ () => handleSort(label.toLowerCase()) }
                      >
                        { label }
                      </TableSortLabel>
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                { filteredAppointments.map((appointment, index) => (
                  <TableRow key={ index }>
                    <TableCell>{ appointment.id }</TableCell>
                    <TableCell>{ appointment.course }</TableCell>
                    <TableCell>{ appointment.student }</TableCell>
                    <TableCell>{ appointment.tutor || "N/A" }</TableCell>
                    <TableCell>
                      { new Date(appointment.start).toLocaleString() }
                    </TableCell>
                    <TableCell>
                      { new Date(appointment.end).toLocaleString() }
                    </TableCell>
                    <TableCell>{ appointment.status }</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      ) }
    </div>
  );
}

export default Appointments;
