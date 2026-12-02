import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Box,
    Grid,
    IconButton,
    InputAdornment,
    ListItem,
    ListItemAvatar,
    ListItemText,
    Menu,
    MenuItem,
    TextField,
    Tooltip,
    Typography,
    useTheme
} from '@mui/material';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import PropTypes from 'prop-types';
import React, { useState } from 'react';
import DatePicker from 'react-datepicker';
import UserAvatar from '../../ReusableComponents/UserAvatar';
import { deserializeMentions, getCommentAuthorName } from './CommentMentions';

const menuFilterTypes = {
    comment: 'Filter by comment text...',
    term: 'Filter by term label...',
    author: 'Filter by author...'
};

export const COMMENT_EMOJI_SET = [
    { code: 'thumbs_up', emoji: '👍', label: 'Like' },
    { code: 'thumbs_down', emoji: '👎', label: 'Dislike' },
    { code: 'smile', emoji: '😊', label: 'Smile' },
    { code: 'celebration', emoji: '🎉', label: 'Celebration' }
];

export const getGroupedMentionsByCommentInstant = (terms, discussions, mentionedUser) => {
    let merged = [];

    const mentioned = reduceCommentsMentioned(discussions, mentionedUser);
    const termMap = new Map(terms.map(term => [term.identifier, term]));

    mentioned.forEach(mention => {
        const matchingTerm = termMap.get(mention.resourceId);
        if (matchingTerm) {
            merged.push({
                identifier: matchingTerm.identifier,
                label: matchingTerm.label,
                comments: mention.comments
            });
        }
    });

    return groupMentionedByCommentInstant(merged);
};

const reduceCommentsMentioned = (discussions, mentionedUser) => {
    return discussions
        .filter(discussion => discussion.comments.some(comment => comment.mentionedUsers?.includes(mentionedUser)))
        .map(discussion => ({
            ...discussion,
            comments: discussion.comments.filter(comment => comment.mentionedUsers?.includes(mentionedUser))
        }));
};

export const hasPendingMentionReply = (discussion, mentionedUser) => {
    const toTimestamp = comment => new Date(comment.timestamp).getTime();
    const mentionsUser = comment => comment.mentionedUsers?.includes(mentionedUser);
    const isAuthoredBy = comment => comment.author_uuid === mentionedUser;

    const mentionTimestamps = discussion.comments.filter(mentionsUser).map(toTimestamp);
    if (mentionTimestamps.length === 0) {
        return false;
    }

    const lastMentionTimestamp = Math.max(...mentionTimestamps);
    const hasRepliedSinceMention = discussion.comments.some(comment => isAuthoredBy(comment) && toTimestamp(comment) > lastMentionTimestamp);

    return !hasRepliedSinceMention;
};

const groupMentionedByCommentInstant = mentioned => {
    const grouped = {};

    mentioned.forEach(i => {
        i.comments.forEach(comment => {
            const dateKey = new Date(comment.timestamp).toLocaleDateString();
            const labelKey = i.label;
            if (!grouped[dateKey]) {
                grouped[dateKey] = {};
            }

            if (!grouped[dateKey][labelKey]) {
                grouped[dateKey][labelKey] = {
                    label: labelKey,
                    resourceId: i.identifier,
                    comments: []
                };
            }

            grouped[dateKey][labelKey].comments.push({
                id: comment.id,
                author: comment.author,
                author_uuid: comment.author_uuid,
                content: comment.content
            });
        });
    });

    return grouped;
};

export const getMentionedCommentsLength = (discussions, mentionedUser) => {
    const mentionedDiscussions = reduceCommentsMentioned(discussions, mentionedUser);
    return mentionedDiscussions.reduce((sum, item) => sum + item.comments.length, 0);
};

export const RenderGroupedMentions = ({ groupedMentioned, onNavigateToTerm, users = [] }) => {
    const [filterText, setFilterText] = useState('');
    const [filterType, setFilterType] = useState('comment');
    const [filterAnchorEl, setFilterAnchorEl] = useState(null);
    const [dateFrom, setDateFrom] = useState(null);
    const [dateTo, setDateTo] = useState(null);
    const theme = useTheme();

    const isWithinRange = dateParam => {
        const date = new Date(dateParam);
        return (!dateFrom || date >= dateFrom) && (!dateTo || date <= dateTo);
    };

    const authorName = comment => getCommentAuthorName(comment, users);
    const contentText = comment => deserializeMentions(comment.content, users);

    const handleFilterByAuthor = author => {
        setFilterType('author');
        setFilterText(author);
    };

    const getFilteredData = () => {
        const filtered = {};

        for (const date of Object.keys(groupedMentioned)) {
            if (!isWithinRange(date)) continue;

            const groups = groupedMentioned[date];
            const filteredGroups = Object.values(groups)
                .map(group => {
                    let isGroupMatch = true;
                    let filteredComments;
                    switch (filterType) {
                        case 'author':
                            filteredComments = group.comments.filter(comment =>
                                authorName(comment)
                                    .toLowerCase()
                                    .includes(filterText.toLowerCase())
                            );
                            break;
                        case 'comment':
                            filteredComments = group.comments.filter(comment =>
                                contentText(comment)
                                    .toLowerCase()
                                    .includes(filterText.toLowerCase())
                            );
                            break;
                        case 'term':
                            isGroupMatch = group.label?.toLowerCase().includes(filterText.toLowerCase());
                            break;
                        default:
                            break;
                    }
                    if (filterType === 'term') {
                        return isGroupMatch ? { ...group, comments: group.comments } : null;
                    } else {
                        return filteredComments.length > 0 ? { ...group, comments: filteredComments } : null;
                    }
                })
                .filter(Boolean);

            if (filteredGroups.length > 0) {
                filtered[date] = filteredGroups;
            }
        }

        return filtered;
    };

    const filteredData = getFilteredData();
    const hasResults = Object.keys(filteredData).length > 0;

    return (
        <Box>
            <Grid container spacing={2} alignItems="center" sx={{ mb: 2 }}>
                <Grid item xs={12} md={6}>
                    <TextField
                        fullWidth
                        size="small"
                        variant="outlined"
                        value={filterText}
                        onChange={e => setFilterText(e.target.value)}
                        placeholder={menuFilterTypes[filterType]}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <Tooltip title="Select filter type">
                                        <IconButton size="small" onClick={e => setFilterAnchorEl(e.currentTarget)}>
                                            <SearchIcon />
                                            <ArrowDropDownIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Menu anchorEl={filterAnchorEl} open={Boolean(filterAnchorEl)} onClose={() => setFilterAnchorEl(null)}>
                                        <MenuItem
                                            onClick={() => {
                                                setFilterType('comment');
                                                setFilterAnchorEl(null);
                                            }}
                                        >
                                            Filter by comment text
                                        </MenuItem>
                                        <MenuItem
                                            onClick={() => {
                                                setFilterType('term');
                                                setFilterAnchorEl(null);
                                            }}
                                        >
                                            Filter by term label
                                        </MenuItem>
                                        <MenuItem
                                            onClick={() => {
                                                setFilterType('author');
                                                setFilterAnchorEl(null);
                                            }}
                                        >
                                            Filter by author
                                        </MenuItem>
                                    </Menu>
                                </InputAdornment>
                            )
                        }}
                    />
                </Grid>

                <Grid item xs={12} md={6}>
                    <Box sx={{ display: 'flex', columnGap: 2, ml: 20 }}>
                        <DatePicker selected={dateFrom} onChange={setDateFrom} placeholderText="From date" isClearable />
                        <DatePicker selected={dateTo} onChange={setDateTo} placeholderText="To date" isClearable />
                    </Box>
                </Grid>
            </Grid>
            {hasResults ? (
                Object.keys(filteredData)
                    .sort((a, b) => new Date(b) - new Date(a))
                    .map(date => (
                        <Accordion key={date} sx={{ mb: 2, borderRadius: 2, boxShadow: 2 }}>
                            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                                    {date}
                                </Typography>
                            </AccordionSummary>

                            <Divider sx={{ mb: 1 }} />

                            <AccordionDetails>
                                <List sx={{ pl: 2 }}>
                                    {filteredData[date].map(group => (
                                        <>
                                            <Box>
                                                <Tooltip title="Navigate to term" placement="top">
                                                    <Typography
                                                        variant="body2"
                                                        sx={{
                                                            color: theme.palette.secondary.contrastText,
                                                            cursor: 'pointer',
                                                            display: 'inline-block'
                                                        }}
                                                        onClick={() => onNavigateToTerm(group.resourceId)}
                                                    >
                                                        {group.label}
                                                    </Typography>
                                                </Tooltip>
                                            </Box>
                                            <List sx={{ pl: 2 }}>
                                                {group.comments.map(comment => (
                                                    <ListItem key={comment.id} disableGutters>
                                                        <ListItemAvatar
                                                            onClick={() => handleFilterByAuthor(authorName(comment))}
                                                            sx={{ cursor: 'pointer' }}
                                                        >
                                                            <Tooltip title={`Filter by ${authorName(comment)}`} arrow>
                                                                <UserAvatar identifier={comment.author_uuid ?? comment.author} />
                                                            </Tooltip>
                                                        </ListItemAvatar>
                                                        <ListItemText
                                                            secondary={
                                                                <Typography variant="body2">
                                                                    {authorName(comment)} — {contentText(comment)}
                                                                </Typography>
                                                            }
                                                        />
                                                    </ListItem>
                                                ))}
                                            </List>
                                        </>
                                    ))}
                                </List>
                            </AccordionDetails>
                        </Accordion>
                    ))
            ) : (
                <Typography variant="body2" align="center" sx={{ mt: 4 }}>
                    No results found. Try changing your search or date range
                </Typography>
            )}
        </Box>
    );
};

RenderGroupedMentions.propTypes = {
    groupedMentioned: PropTypes.array.isRequired,
    onNavigateToTerm: PropTypes.func.isRequired,
    users: PropTypes.array
};
