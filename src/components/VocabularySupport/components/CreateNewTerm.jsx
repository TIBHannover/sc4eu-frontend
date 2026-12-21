import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Autocomplete,
    Box,
    Button,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    List,
    ListItemButton,
    ListItemText,
    Paper,
    Tab,
    Tabs,
    TextField,
    Typography,
    useTheme
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import RemoveIcon from '@mui/icons-material/Remove';
import SearchIcon from '@mui/icons-material/Search';

import { getAutoCompleteResult, getJumpToResult } from '../VocabularySearch/api/search';

// Labels and definitions are plain strings, or objects { value, axioms, ... } when the terminology service attaches annotations to them
const getText = value => (typeof value === 'object' && value !== null ? value.value : value);

const CreateNewTerm = ({
    displayType,
    table,
    row,
    internalEditComponents,
    handleCreateTerm,
    handleCancelCreateTerm,
    pendingTerms = [],
    onAddAnother,
    onRemovePending,
    onTogglePending
}) => {
    const theme = useTheme();
    const [autoCompleteResults, setAutoCompleteResults] = useState([]);
    const [jumpToResults, setJumpToResults] = useState([]);
    const [altLabelsList, setAltLabelsList] = useState(Array.isArray(row?.original?.altLabel) ? row.original.altLabel : ['']);
    const [activeTab, setActiveTab] = useState(0);
    const [errors, setErrors] = useState({ label: '', description: '' });

    const handleSearch = async value => {
        if (value.length > 2) {
            const [autoCompleteResult, jumpToResult] = await Promise.all([
                getAutoCompleteResult({ searchQuery: value }, 5),
                getJumpToResult({ searchQuery: value }, 10)
            ]);
            setAutoCompleteResults(autoCompleteResult);
            setJumpToResults(jumpToResult);
        } else {
            setAutoCompleteResults([]);
            setJumpToResults([]);
        }
    };

    const buildTermFromTerminology = value => {
        const termDescription = getText(value.definition?.[0]) || 'Not Available';
        const url = `${process.env.REACT_APP_TS_ONTOLOGIES_URL}${encodeURIComponent(value.ontologyId)}/terms?iri=${encodeURIComponent(value.iri)}`;
        return {
            label: getText(value.label[0]),
            id: value.iri,
            description: termDescription,
            seeAlso: `url:${url}`,
            status: 'draft',
            created: new Date().toLocaleDateString('en-CA'),
            modified: new Date().toISOString()
        };
    };

    const validateForm = () => {
        const newErrors = {
            label: '',
            description: ''
        };

        if (!row.getValue('label')) {
            newErrors.label = 'Label is required';
        }
        if (!row.getValue('description')) {
            newErrors.description = 'Description is required';
        }

        setErrors(newErrors);
        return !newErrors.label && !newErrors.description;
    };

    const getFormTerm = () => {
        const allCells = row.getAllCells();
        const tableCells = allCells.filter(cell => cell.column.id !== 'mrt-row-expand' && cell.column.id !== 'mrt-row-actions');
        const newTerm = tableCells.reduce((acc, cell) => {
            acc[cell.column.id] = cell.getValue();
            return acc;
        }, {});
        return {
            ...newTerm,
            status: 'draft',
            altLabel: altLabelsList.join(', ')
        };
    };

    const isFormEmpty = () => !row.getValue('label') && !row.getValue('description');

    const handleSave = async () => {
        if (displayType === 'create') {
            // terms picked/added before, plus the one in the form if the user started filling it
            let formTerm = null;
            if (!(pendingTerms.length > 0 && isFormEmpty())) {
                if (!validateForm()) {
                    setActiveTab(1);
                    return;
                }
                formTerm = getFormTerm();
            }
            await handleCreateTerm({ values: formTerm, table });
            handleCancelCreateTerm(table); // Close the dialog after saving
        } else if (validateForm()) {
            await handleCreateTerm({ values: { ...row.original, ...getFormTerm() }, table });
            handleCancelCreateTerm(table);
        }
    };

    /** Moves the term of the form into the list and opens an empty form. */
    const handleAddToList = () => {
        if (validateForm()) {
            onAddAnother({ term: getFormTerm() });
            // the parent opens a new empty row; reset what is kept in this component
            setAltLabelsList(['']);
            setErrors({ label: '', description: '' });
        }
    };

    const handleCancel = () => {
        handleCancelCreateTerm();
    };

    const handleRemoveAltLabel = index => {
        setAltLabelsList(prevList => prevList.filter((_, i) => i !== index));
    };

    const handleAddAltLabel = () => {
        setAltLabelsList(prevList => {
            if (prevList.length < 5) {
                return [...prevList, ''];
            }
            return prevList;
        });
    };

    const handleAltLabelChange = (index, value) => {
        setAltLabelsList(prevList => {
            const newList = [...prevList];
            newList[index] = value;
            return newList;
        });
    };

    const handleTabChange = (event, newValue) => {
        setActiveTab(newValue);
    };

    let saveButtonText = 'Save';
    if (displayType === 'create') {
        const count = pendingTerms.length + (pendingTerms.length === 0 || !isFormEmpty() ? 1 : 0);
        saveButtonText = count > 1 ? `Create ${count} terms` : 'Create';
    }

    return (
        <Dialog
            open={true}
            onClose={handleCancelCreateTerm}
            maxWidth="md"
            fullWidth
            PaperProps={{
                style: {
                    position: 'fixed',
                    top: 0,
                    margin: 0
                }
            }}
        >
            <DialogTitle>
                <Typography variant="h5">{displayType === 'create' ? 'Create New Term' : 'Edit Term'}</Typography>
                <IconButton aria-label="close" onClick={handleCancelCreateTerm} sx={{ position: 'absolute', right: 8, top: 8 }}>
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent>
                {displayType === 'create' && pendingTerms.length > 0 && (
                    <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" gutterBottom>
                            Terms to be created ({pendingTerms.length}):
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                            {pendingTerms.map((pending, index) => (
                                <Chip
                                    key={index}
                                    label={
                                        <>
                                            {pending.term.label}
                                            <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                                                ({pending.ontologyId ?? 'manual'})
                                            </Typography>
                                        </>
                                    }
                                    onDelete={() => onRemovePending(index)}
                                />
                            ))}
                        </Box>
                    </Box>
                )}
                <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 2 }}>
                    <Tab label="Search Existing Terms" />
                    <Tab label="Define New Term" />
                </Tabs>

                {activeTab === 0 && (
                    <Box>
                        <Typography variant="subtitle2" gutterBottom>
                            Start typing below to search for Existing Terms in{' '}
                            <a href="https://terminology.tib.eu/ts/ontologies/" target="_blank" rel="noopener noreferrer">
                                Terminology Service
                            </a>
                        </Typography>
                        <hr />
                        <Autocomplete
                            freeSolo
                            options={autoCompleteResults.map(result => result.autosuggest)}
                            PaperComponent={props => <Paper {...props} style={{ backgroundColor: theme.palette.background.paper }} />}
                            renderInput={params => (
                                <TextField
                                    {...params}
                                    label="Search Term"
                                    InputProps={{
                                        ...params.InputProps,
                                        endAdornment: (
                                            <React.Fragment>
                                                {params.InputProps.endAdornment}
                                                <IconButton>
                                                    <SearchIcon />
                                                </IconButton>
                                            </React.Fragment>
                                        )
                                    }}
                                    sx={{
                                        backgroundColor: theme.palette.background.paper,
                                        color: theme.palette.text.primary
                                    }}
                                />
                            )}
                            onInputChange={(_, value) => handleSearch(value)}
                        />

                        {jumpToResults.length > 0 && (
                            <Box sx={{ mt: 2 }}>
                                <Typography variant="subtitle1" gutterBottom>
                                    Suggested Terms
                                </Typography>
                                <List>
                                    {jumpToResults.map(result => (
                                        <ListItemButton
                                            key={`${result.ontologyId}:${result.iri}`}
                                            selected={pendingTerms.some(
                                                pending => pending.ontologyId === result.ontologyId && pending.iri === result.iri
                                            )}
                                            onClick={() =>
                                                onTogglePending({
                                                    term: buildTermFromTerminology(result),
                                                    ontologyId: result.ontologyId,
                                                    iri: result.iri
                                                })
                                            }
                                        >
                                            <ListItemText
                                                primary={getText(result.label[0])}
                                                secondary={
                                                    <React.Fragment>
                                                        <Typography variant="body2" color="text.secondary">
                                                            {getText(result.definition?.[0])}
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary">
                                                            {result.ontologyId} - {result.iri}
                                                        </Typography>
                                                    </React.Fragment>
                                                }
                                            />
                                        </ListItemButton>
                                    ))}
                                </List>
                            </Box>
                        )}
                    </Box>
                )}

                {activeTab === 1 && (
                    <Box>
                        <Typography variant="subtitle2" gutterBottom>
                            Fill in the details below for the new term
                        </Typography>
                        <hr />
                        {internalEditComponents.map((component, index) => {
                            if (component.key.split('_').pop() === 'altLabel') {
                                return (
                                    <Box key={`altLabel-${index}`} sx={{ mt: 2 }}>
                                        <Typography variant="subtitle2" gutterBottom>
                                            Alternative Labels
                                        </Typography>
                                        {altLabelsList.map((altLabel, idx) => (
                                            <Box key={idx} display="flex" alignItems="center" mb={1}>
                                                <TextField
                                                    label={`Alternative Label ${idx + 1}`}
                                                    value={altLabel}
                                                    onChange={e => handleAltLabelChange(idx, e.target.value)}
                                                    fullWidth
                                                    margin="dense"
                                                />
                                                <IconButton
                                                    onClick={() => handleRemoveAltLabel(idx)}
                                                    disabled={altLabelsList.length === 1}
                                                    sx={{ ml: 1 }}
                                                >
                                                    <RemoveIcon />
                                                </IconButton>
                                            </Box>
                                        ))}
                                        <Button
                                            startIcon={<AddIcon />}
                                            onClick={handleAddAltLabel}
                                            disabled={altLabelsList.length >= 5}
                                            size="small"
                                            sx={{ mt: 1 }}
                                        >
                                            Add Alternative Label
                                        </Button>
                                    </Box>
                                );
                            } else {
                                const fieldName = component.key.split('_').pop();
                                return React.cloneElement(component, {
                                    key: component.key || index,
                                    error: !!errors[fieldName],
                                    helperText: errors[fieldName]
                                });
                            }
                        })}
                    </Box>
                )}
            </DialogContent>
            <DialogActions>
                <Button
                    onClick={handleCancel}
                    sx={{
                        backgroundColor: theme.palette.secondary.main,
                        color: theme.palette.secondary.contrastText,
                        '&:hover': { backgroundColor: `${theme.palette.secondary.main}1A`, color: theme.palette.secondary.contrastText }
                    }}
                >
                    Cancel
                </Button>
                {displayType === 'create' && activeTab === 1 && (
                    <Button
                        onClick={handleAddToList}
                        sx={{
                            backgroundColor: theme.palette.secondary.main,
                            color: theme.palette.secondary.contrastText,
                            '&:hover': { backgroundColor: `${theme.palette.secondary.main}1A`, color: theme.palette.secondary.contrastText }
                        }}
                    >
                        Add to List
                    </Button>
                )}
                <Button
                    onClick={handleSave}
                    variant="contained"
                    sx={{
                        backgroundColor: theme.palette.secondary.main,
                        color: theme.palette.secondary.contrastText,
                        '&:hover': { backgroundColor: `${theme.palette.secondary.main}1A`, color: theme.palette.secondary.contrastText }
                    }}
                >
                    {saveButtonText}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

CreateNewTerm.propTypes = {
    table: PropTypes.object.isRequired,
    row: PropTypes.object.isRequired,
    internalEditComponents: PropTypes.array.isRequired,
    handleCreateTerm: PropTypes.func.isRequired,
    displayType: PropTypes.string.isRequired,
    setOpenCreateModal: PropTypes.func.isRequired,
    handleCancelCreateTerm: PropTypes.func.isRequired,
    pendingTerms: PropTypes.array,
    onAddAnother: PropTypes.func,
    onRemovePending: PropTypes.func,
    onTogglePending: PropTypes.func
};

export default CreateNewTerm;

const validateRequired = value => !!value.length;
function validateTerm(term) {
    return {
        label: !validateRequired(term.label) ? 'Label is Required' : '',
        description: !validateRequired(term.description) ? 'Description is Required' : ''
    };
}
