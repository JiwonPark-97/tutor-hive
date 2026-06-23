import React from 'react';
import { useTheme } from '@mui/material/styles';
import OutlinedInput from '@mui/material/OutlinedInput';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';

const ITEM_HEIGHT = 48;
const ITEM_PADDING_TOP = 8;
const MenuProps = {
  PaperProps: {
    style: {
      maxHeight: ITEM_HEIGHT * 4.5 + ITEM_PADDING_TOP,
      width: 250,
    },
  },
};

function getStyles(name, personName, theme) {
  return {
    fontWeight: personName.includes(name)
      ? theme.typography.fontWeightMedium
      : theme.typography.fontWeightRegular,
  };
}

const Dropdown = ({ courses, onCourseSelect, choice }) => {
  const theme = useTheme();
  const [personName, setPersonName] = React.useState([]);
  const [selectedCourse, setSelectedCourse] = React.useState([]);
  const [choiceSelected, setChoice] = React.useState([]);
  React.useEffect(() => {
    setChoice(choice);  // Update choiceSelected when the choice prop changes
  }, [choice]);
  const handleChange = (event) => {
    const selected = event.target.value;
    console.log("")
    setSelectedCourse(selected);
    onCourseSelect(selected);
  };

  return (
    <div>
      <FormControl sx={{ m: 1, width: 300 }}>
        <InputLabel id="demo-multiple-name-label">Course</InputLabel>
        <Select
          labelId="demo-multiple-name-label"
          id="demo-multiple-name"
          multiple={choiceSelected === "multiple"} 
          value={selectedCourse}
          onChange={handleChange}
          input={<OutlinedInput label="Course" />}
          MenuProps={MenuProps}
        >
          {Object.entries(courses).map(([id, name]) => (
            <MenuItem
              key={id}
              value={id +" "+ name} // Use the course ID as the value
              style={getStyles(name, selectedCourse, theme)}
            >
              {name} {/* Display the course name */}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </div>
  );
};

export default Dropdown;
