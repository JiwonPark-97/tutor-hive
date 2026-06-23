import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CssBaseline from '@mui/material/CssBaseline';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import FormControl from '@mui/material/FormControl';
import Link from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import MuiCard from '@mui/material/Card';
import { styled } from '@mui/material/styles';
import AppTheme from '../shared-theme/AppTheme';
import ColorModeSelect from '../shared-theme/ColorModeSelect';

/**
 * @returns a form for adding a course
 */
export default function AddCourse(props)
{
    const [abbrError, setAbbrError] = React.useState(false);
    const [abbrErrorMessage, setAbbrErrorMessage] = React.useState('');
    const [numberError, setNumberError] = React.useState(false);
    const [numberErrorMessage, setNumberErrorMessage] = React.useState('');
    const [nameError, setNameError] = React.useState(false);
    const [nameErrorMessage, setNameErrorMessage] = React.useState('');

    /**
     * Checks if all the inputs are valid before submitting the form.
     * @returns true if all the inputs are valid, false otherwise
     */
    const validateInputs = () =>
    {
        const abbr = document.getElementById('courseAbbr');
        const number = document.getElementById('courseNum');
        const name = document.getElementById('courseName');

        let isValid = true;

        if (!abbr.value || abbr.length > 6)
        {
            setAbbrError(true);
            setAbbrErrorMessage('Please enter a valid course abbreviation.');
            isValid = false;
        } else
        {
            setAbbrError(false);
            setAbbrErrorMessage('');
        }

        if (!number.value)
        {
            setNumberError(true);
            setNumberErrorMessage('Please enter a valid course number.');
            isValid = false;
        } else
        {
            setNumberError(false);
            setNumberErrorMessage('');
        }

        if (!name.value)
        {
            setNameError(true);
            setNameErrorMessage('Please enter a valid course name.');
            isValid = false;
        } else
        {
            setNameError(false);
            setNameErrorMessage('');
        }
        return isValid;
    };

    const AddCourseContainer = styled(Stack)(({ theme }) => ({
        height: 'calc((1 - var(--template-frame-height, 0)) * 100dvh)',
        minHeight: '100%',
        padding: theme.spacing(2),
        overflowY: 'auto', // Enable vertical scrolling
        [theme.breakpoints.up('sm')]: {
            padding: theme.spacing(4),
        },
        '&::before': {
            content: '""',
            display: 'block',
            position: 'absolute',
            zIndex: -1,
            inset: 0,
            backgroundImage:
                'radial-gradient(ellipse at 50% 50%, hsl(210, 100%, 97%), hsl(0, 0%, 100%))',
            backgroundRepeat: 'no-repeat',
            ...theme.applyStyles('dark', {
                backgroundImage:
                    'radial-gradient(at 50% 50%, hsla(210, 100%, 16%, 0.5), hsl(220, 30%, 5%))',
            }),
        },
    }));

    const Card = styled(MuiCard)(({ theme }) => ({
        display: 'flex',
        flexDirection: 'column',
        alignSelf: 'center',
        width: '100%',
        padding: theme.spacing(4),
        gap: theme.spacing(2),
        boxShadow:
            'hsla(220, 30%, 5%, 0.05) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px',
        [theme.breakpoints.up('sm')]: {
            width: '450px',
        },
        ...theme.applyStyles('dark', {
            boxShadow:
                'hsla(220, 30%, 5%, 0.5) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px',
        }),
    }));

    /**
     * Saves the inputs of the form and sends them for use.
     * @param {*} event the event that kicked off the submission; unused.
     */
    const handleSubmit = (event) =>
    {
        event.preventDefault();
        if (validateInputs())
        {
            const formData = {
                abbr: document.getElementById('courseAbbr').value,
                number: document.getElementById('courseNum').value,
                name: document.getElementById('courseName').value,
            };
            props.onSubmit(formData);
        }
    };

    return (
        <AppTheme { ...props }>
            <CssBaseline enableColorScheme />
            <ColorModeSelect sx={ { position: 'fixed', top: '1rem', right: '1rem' } } />
            <AddCourseContainer direction="column" justifyContent="space-between">
                <Card variant="outlined">
                    <Box textAlign="center" sx={ {
                        display: 'flex',
                        flexDirection: 'row', justifyContent: 'space-between'
                    } }>
                        <Typography component="h1" variant="h4" sx={ { fontSize: "1.7rem" } }>
                            Add Course
                        </Typography>
                    </Box>
                    <Box component="form" onSubmit={ handleSubmit } sx={ {
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        overflowY: 'auto', // Make form scrollable
                        maxHeight: '50vh', // Limit the height to a percentage of the viewport
                    } }>
                        { props.errorMessage && ( // Check if errorMessage is passed
                            <Typography color="error" align="center">
                                { props.errorMessage } {/* Display error message */ }
                            </Typography>
                        ) }

                        <Box sx={ { display: 'flex', gap: 2 } }>
                            <FormControl fullWidth>
                                <FormLabel htmlFor="courseAbbr">Course abbreviation</FormLabel>
                                <TextField
                                    required
                                    id="courseAbbr"
                                    placeholder="CS"
                                    autoComplete="course-abbr"
                                    variant="outlined"
                                    error={ abbrError }
                                    helperText={ abbrErrorMessage }
                                    color={ abbrError ? 'error' : 'primary' }
                                />
                            </FormControl>

                            <FormControl fullWidth>
                                <FormLabel htmlFor="courseNum">Course number</FormLabel>
                                <TextField
                                    required
                                    id="courseNum"
                                    placeholder="1234"
                                    name="courseNum"
                                    autoComplete="course-num"
                                    variant="outlined"
                                    error={ numberError }
                                    helperText={ numberErrorMessage }
                                    color={ numberError ? 'error' : 'primary' }
                                />
                            </FormControl>
                        </Box>
                        <FormControl>
                            <FormLabel htmlFor="courseName">Course name</FormLabel>
                            <TextField
                                required
                                fullWidth
                                id="courseName"
                                placeholder="courseName"
                                name="courseName"
                                autoComplete="course-name"
                                variant="outlined"
                                error={ nameError }
                                helperText={ nameErrorMessage }
                                color={ nameError ? 'error' : 'primary' }
                            />
                        </FormControl>
                        <Button type="submit" fullWidth variant="contained" color='orange'>
                            Add Course
                        </Button>
                    </Box>
                </Card>
            </AddCourseContainer>
        </AppTheme>
    );
}
