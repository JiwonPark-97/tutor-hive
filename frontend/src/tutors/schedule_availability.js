import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Calendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import bootstrapPlugin from '@fullcalendar/bootstrap';
import interactionPlugin from '@fullcalendar/interaction'; // Enables drag & drop
import
{
    Typography,
    Select,
    MenuItem,
    FormControl,
} from "@mui/material";
import Header from '../shared/header';
import SideBar from '../shared/sidebar';
import NProgress from "nprogress";
import "nprogress/nprogress.css";
import { useNavigate } from 'react-router-dom';
import { useRole } from '../roleContext';
import '../main.css';

const API_BASE_URL = 'http://localhost:8000';

function ScheduleAvailability()
{
    const [availabilities, setAvailabilities] = useState([]);
    const [userData, setUserData] = useState([]);
    const [error, setError] = useState(null);
    const token = localStorage.getItem('access_token');
    const history = useNavigate();
    const { role } = useRole();
    const [modifiedEvents, setModifiedEvents] = useState([]);
    const [selectedEvent, setSelectedEvent] = useState(null); // Track selected event


    useEffect(() =>
    {
        const fetchAvailabilities = async () =>
        {
            NProgress.start();
            try
            {
                const response = await axios.get(`${ API_BASE_URL }/api/schedule/`, {
                    headers: { Authorization: `Bearer ${ token }` },
                });
                setAvailabilities(response.data.availibilities);
                setUserData(response.data);
                NProgress.done();
            } catch (error)
            {
                NProgress.done();
                console.error('Error fetching availabilities:', error);
                if (error.response && error.response.status === 403)
                {
                    console.log("here")
                    setError("Permission Denied: You do not have the necessary permissions.");
                } else
                {
                    setError("Error fetching users:", error.response || error);
                }
                if (error.response && error.response.status === 401)
                {
                    window.location.href = "/";
                }
                if (userData)
                {
                    if (userData.user_role === "Student" || userData.user_role === "Admin")
                    {
                        history("/dashboard/");
                    }
                }
            }
        };
        // if (role === "Student") {
        //     history("/dashboard/");
        // } else if (role === "Admin") {
        //     history("/admin/dashboard/");
        // } else {
        fetchAvailabilities();
        // }
    }, [role]);

    useEffect(() =>
    {
        console.log("Updated modifiedEvents:", modifiedEvents);
    }, [modifiedEvents]);

    // if (error)
    // {
    //     return <Typography color="error">{error}</Typography>;
    // }

    // ✅ Handle event selection
    const handleEventClick = (clickInfo) =>
    {
        console.log(clickInfo.event)
        setSelectedEvent(clickInfo.event); // Store selected event
    };

    const handleDeleteEvent = async () =>
    {
        setError("");
        if (!selectedEvent)
        {
            alert("Please select an availability to delete.");
            return;
        }

        const eventId = selectedEvent.id;

        // If the event is temporary (not yet saved to the backend)
        if (eventId.startsWith("temp-"))
        {
            setAvailabilities(availabilities.filter(event => event.id !== eventId));
            setModifiedEvents(modifiedEvents.filter(event => event.id !== eventId));
            setSelectedEvent(null);
            return;
        }

        // Otherwise, delete from backend
        try
        {
            console.log(eventId)
            const avid = parseInt(eventId, 10);
            await axios.delete(`${ API_BASE_URL }/api/schedule/${ avid }/`, {
                headers: { Authorization: `Bearer ${ token }` },
            });

            // Remove event from state
            setAvailabilities(availabilities.filter(event => String(event.id) !== eventId));
            setSelectedEvent(null); // Clear selection
        } catch (error) {
            console.error("Error deleting availability:", error);
            alert("Failed to delete availability.");
        }
    };


    // ✅ Handle adding a new event
    const handleNewEvent = async () =>
    {
        setError("");
        let start = new Date();
        let end = new Date();
        start.setHours(6, 0, 0, 0);
        end.setHours(8, 0, 0, 0);
        const newEvent = {
            id: `temp-${ Date.now() }`,
            daysOfWeek: [1], // Default to Monday
            title: userData.default_location + "New Availability",
            startTime: start.toTimeString().split(" ")[0],
            endTime: end.toTimeString().split(" ")[0],
            location: userData.default_location,
            color: "#FF0000"
        };
        console.log(newEvent.startTime)
        console.log(newEvent.endTime)

        console.log(availabilities[0])
        setAvailabilities([...availabilities, newEvent]);
        setModifiedEvents([...modifiedEvents, newEvent]); // Mark as modified
    };

    const handleLocationChange = (e, event) =>
    {
        if (e.target.value == "Zoom" && userData.zoom_link == null)
        {
            console.log("Cannot select Zoom");
            setError("Cannot create Zoom availability with no Zoom link. Please go to profile and add Zoom link.")
            return;
        }
        setError("");

        event.location = e.target.value;

        let updatedEvents = [...availabilities]; // Create a copy
        console.log(updatedEvents)

        for (let i = 0; i < updatedEvents.length; i++)
        {
            if (String(updatedEvents[i].id) === event.id)
            {
                updatedEvents[i] = {
                    ...updatedEvents[i],
                    startTime: updatedEvents[i].startTime,
                    endTime: updatedEvents[i].endTime,
                    daysOfWeek: updatedEvents[i].daysOfWeek,
                    location: e.target.value[0],
                    title: updatedEvents[i].location,
                    color: "#FF0000"
                };
                break;
            }
        }

        setAvailabilities(updatedEvents);
        setModifiedEvents(updatedEvents); // Mark for saving
    }

    // ✅ Handle event changes (drag & drop, resize)
    const handleEventChange = (eventResizeInfo) =>
    {
        setError("");
        const event = eventResizeInfo.event;

        if (!event.start || !event.end)
        {
            console.error("Error: start or end time is null!", event);
            return;
        }
        const localStartTime = new Date(event.start.getTime() - event.start.getTimezoneOffset() * 60000);
        const localEndTime = new Date(event.end.getTime() - event.end.getTimezoneOffset() * 60000);

        const updatedDaysOfWeek = getUpdatedDaysOfWeek(event.start);

        let updatedEvents = [...availabilities]; // Create a copy

        for (let i = 0; i < updatedEvents.length; i++)
        {
            if (String(updatedEvents[i].id) === event.id)
            {
                updatedEvents[i] = {
                    ...updatedEvents[i],
                    startTime: localStartTime.toISOString().split('T')[1],
                    endTime: localEndTime.toISOString().split('T')[1],
                    daysOfWeek: updatedDaysOfWeek,
                    title: updatedEvents[i].location,
                    location: updatedEvents[i].location,
                    color: "#FF0000"
                };
                break;
            }
        }

        setAvailabilities(updatedEvents);
        setModifiedEvents(updatedEvents); // Mark for saving
    };

    // ✅ Handle saving changes to backend
    const handleSaveChanges = async () =>
    {
        console.log(modifiedEvents)
        try
        {
            await axios.put(`${ API_BASE_URL }/api/schedule/`, modifiedEvents, {
                headers: { Authorization: `Bearer ${ token }` },
            });
            setModifiedEvents([]); // Clear modified events after saving
            history(0);
        } catch (error)
        {
            console.error('Error saving changes:', error);
            alert('Failed to save changes.');
        }
    };

    const getUpdatedDaysOfWeek = (start) =>
    {
        const day = start.getDay();
        return [day];
    };

    const handleSelect = (selectInfo) => {
        const { start, end } = selectInfo;
        const dayOfWeek = start.getDay();
        const newEvent = {
            id: `temp-${Date.now()}`, // Temporary ID
            daysOfWeek: [dayOfWeek],
            title: "New Availability",
            start: start.toISOString(),
            end: end.toISOString(),
            location: userData.default_location,
        };
    
        setAvailabilities([...availabilities, newEvent]);
        setModifiedEvents([...modifiedEvents, newEvent]); // Mark as modified
    };

    return (
        <div className="main_content">
            { role !== "Tutor" ? (
                <Typography color="error">You do not have permission to view this page.</Typography>
            ) : (
                <>
                    <div className="top-row">
                        <p className='MainPageHeader'>Schedule Availability</p>
                        <div style={{ display: "flex", gap: "1rem" }}>
                            <button onClick={handleNewEvent} className="btn btn-primary">Add Availability</button>
                            <button 
                                onClick={handleDeleteEvent} 
                                className="btn btn-danger" 
                                // disabled={!selectedEvent}
                            >
                                Delete Availability
                            </button>
                            <button
                                className="btn btn-success"
                                onClick={ handleSaveChanges }
                                disabled={ modifiedEvents.length === 0 }
                            >
                                Save Changes
                            </button>
                        </div>
                    </div>
                    { error &&
                        <Typography color="error">{ error }</Typography> }
                    <Calendar
                        plugins={ [timeGridPlugin, bootstrapPlugin, interactionPlugin] }
                        initialView="timeGridWeek"
                        events={ availabilities.map(event => ({
                            ...event,
                            start: event.start,
                            end: event.end,
                            location: event.location,
                            title: event.location
                        })) }
                        editable={ true }
                        selectable={true}
                        select={handleSelect}
                        eventClick={ handleEventClick } // Select event on click
                        eventDrop={ handleEventChange }
                        eventResize={ handleEventChange }
                        headerToolbar={ { left: 'title', center: '', right: 'prev,next today' } }
                        timeZone="local"
                        themeSystem="bootstrap5"
                        eventClassNames={(eventInfo) => 
                            selectedEvent && eventInfo.event.id === selectedEvent.id ? "selected-event" : ""
                        }
                        eventContent={ (arg) => (
                            <div>
                                <div>{arg.timeText}</div>
                                <strong>{ arg.event.title }</strong>
                                <FormControl size="small" fullWidth>
                                    <Select
                                        value={ arg.event.title }
                                        onChange={ (e) => { handleLocationChange(e, arg.event); } }
                                    >
                                        <MenuItem value={ arg.event.title }>{ arg.event.title }</MenuItem>
                                        { userData.locations.map((item, index) => item != arg.event.title && (
                                            <MenuItem value={ item }>{ item }</MenuItem>
                                        )) }
                                    </Select>
                                </FormControl>
                            </div>
                        ) }
                    /></>) }
        </div>
    );
}

export default ScheduleAvailability;
