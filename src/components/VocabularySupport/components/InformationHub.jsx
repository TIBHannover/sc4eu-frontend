import React, { useEffect, useMemo, useState } from 'react';
import { useMediaQuery } from '@mui/material';
import PropTypes from 'prop-types';
import DatePicker from 'react-datepicker';
import { useQuery } from '@tanstack/react-query';

import {
    Avatar,
    AvatarGroup,
    Box,
    Button,
    Checkbox,
    CircularProgress,
    Collapse,
    Divider,
    FormControlLabel,
    Grid,
    InputAdornment,
    List,
    ListItem,
    ListItemAvatar,
    ListItemText,
    MenuItem,
    Paper,
    Popover,
    Select,
    Tab,
    Tabs,
    TextField,
    Tooltip,
    Typography,
    useTheme
} from '@mui/material';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';

import { getVotes, getWeeklyTerm, VOTES_QUERY_KEY } from '../../../network/TermVoteCalls';
import { SMALL_SCREEN_WIDTH, StyledChip, StyledBadge } from '../../../styledComponents/styledComponents';
import { ConsensusProgress } from '../utils/Consensus';
import DecisionBadgeAvatar from '../../ReusableComponents/DecisionBadgeAvatar';
import TermOfTheWeekPopup from './TermOfTheWeekPopUp';
import { getAllUsers } from 'network/UserProfileCalls';
import { CommentContent } from './CommentEditor';
import { deserializeMentions, getCommentAuthorName } from '../utils/CommentMentions';

const SORT_BY_OPTIONS = Object.freeze({
    NEWEST: 'newest',
    OLDEST: 'oldest',
    ALPHABETICAL: 'alphabetical',
    ALPHABETICAL_REVERSE: 'alphabetical_reverse',
    MOST_VOTES: 'most_votes',
    MOST_COMMENTS: 'most_comments'
});

const MAX_VISIBLE_VOTE_AVATARS = 7;
const MAX_COMMENT_PREVIEW_LINES = 3;

const InformationHub = ({ terms, discussions, mentionedUser, username, onTermSelect, onConsensusSelect }) => {
    const theme = useTheme();

    const [searchText, setSearchText] = useState('');
    const [showOnlyMentions, setShowOnlyMentions] = useState(false);
    const [dateFrom, setDateFrom] = useState(null);
    const [dateTo, setDateTo] = useState(null);
    const [activeTab, setActiveTab] = useState(0);
    const { data: votesMap = [] } = useQuery(VOTES_QUERY_KEY, getVotes);
    const [loading, setLoading] = useState(false);

    const [termOfWeek, setTermOfWeek] = useState(null);
    const [showWeekTerm, setShowWeekTerm] = useState(false);
    const [weekTermLoading, setWeekTermLoading] = useState(false);

    const [users, setUsers] = useState([]);
    const [anchorEl, setAnchorEl] = useState(null);
    const [selectedTermId, setSelectedTermId] = useState(null);
    const open = Boolean(anchorEl);

    const [sortBy, setSortBy] = useState(SORT_BY_OPTIONS.NEWEST);

    const isMobile = useMediaQuery(`(max-width: ${SMALL_SCREEN_WIDTH})`);
    const isCompact = useMediaQuery(theme.breakpoints.down('lg'));
    const [filtersOpen, setFiltersOpen] = useState(false);

    useEffect(() => {
        const fetchAll = async () => {
            setLoading(true);
            try {
                await fetchTermOfWeek();
                const allUsers = await getAllUsers();
                setUsers(allUsers);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchAll();
    }, []);

    const fetchTermOfWeek = async () => {
        try {
            setWeekTermLoading(true);

            const weeklyTerm = await getWeeklyTerm();
            const termUuid = weeklyTerm?.term_uuid;

            if (!termUuid) {
                return;
            }

            const votesData = await getVotes();
            const termVoteData = votesData.find(vote => vote.term_uuid === termUuid);

            const decisions = termVoteData?.decisions || [];

            const matchingTerm = enhancedTerms.find(term => term.identifier === termUuid);

            if (!matchingTerm) return;

            const finalTerm = {
                ...matchingTerm,
                vote_uuid: weeklyTerm.vote_uuid,
                decisions
            };

            setTermOfWeek(finalTerm);
        } catch (error) {
            console.error('Error fetching term of week:', error);
        } finally {
            setWeekTermLoading(false);
        }
    };

    const discussionsMap = useMemo(() => {
        return discussions.reduce((map, discussion) => {
            map[discussion.resourceId] = discussion.comments || [];
            return map;
        }, {});
    }, [discussions]);

    const enhancedTerms = useMemo(() => {
        return terms.map(term => {
            const comments = discussionsMap[term.identifier] || [];
            const hasMention = comments.some(c => c.mentionedUsers?.includes(mentionedUser));
            const votes = votesMap.filter(vote => vote.term_uuid === term.identifier);
            const decisions = votes.flatMap(vote => vote.decisions);
            const hasVote = votes.length > 0;
            const userDecision = decisions.find(decision => decision.user_uuid === mentionedUser);
            const hasUserVoted = Boolean(userDecision && userDecision.choice !== null);
            const otherDecisions = decisions.filter(decision => decision.user_uuid !== mentionedUser);

            return {
                ...term,
                comments,
                hasMention,
                hasVote,
                hasUserVoted,
                userDecision,
                decisions,
                votes,
                otherDecisions
            };
        });
    }, [terms, discussionsMap, mentionedUser, votesMap]);

    const filterByTab = terms => {
        switch (activeTab) {
            case 0:
                return terms.filter(term => term.comments.length > 0);
            case 1:
                return terms.filter(term => term.hasVote);
            default:
                return terms;
        }
    };

    const filterByMentions = terms => {
        return showOnlyMentions ? terms.filter(term => term.hasMention) : terms;
    };

    const filterByDate = terms => {
        if (!dateFrom && !dateTo) return terms;

        return terms.filter(term => {
            if (term.comments.length === 0) return false;
            const commentDates = term.comments.map(c => new Date(c.timestamp));
            const earliest = new Date(Math.min(...commentDates));
            const latest = new Date(Math.max(...commentDates));
            return (!dateFrom || latest >= dateFrom) && (!dateTo || earliest <= dateTo);
        });
    };

    const filterBySearch = terms => {
        if (!searchText) return terms;

        const lower = searchText.toLowerCase();
        return terms.filter(
            term =>
                term.label.toLowerCase().includes(lower) ||
                term.description?.toLowerCase().includes(lower) ||
                term.comments.some(
                    c =>
                        deserializeMentions(c.content, users)
                            .toLowerCase()
                            .includes(lower) ||
                        getCommentAuthorName(c, users)
                            .toLowerCase()
                            .includes(lower)
                )
        );
    };

    const getLastComment = term => {
        if (term.comments.length === 0) return null;
        return term.comments.reduce((latest, curr) => (new Date(curr.timestamp) > new Date(latest.timestamp) ? curr : latest));
    };

    const getEffectiveModifiedDate = term => {
        const termModified = new Date(term.modified);
        const activeVote = term.votes?.[0];

        if (!activeVote?.updated_at) {
            return termModified;
        }

        const voteUpdated = new Date(activeVote.updated_at);

        if (voteUpdated > termModified) {
            return voteUpdated;
        }

        return termModified;
    };

    const filteredTerms = useMemo(() => {
        let result = enhancedTerms;
        result = filterByTab(result);
        result = filterByMentions(result);
        result = filterByDate(result);
        result = filterBySearch(result);
        switch (sortBy) {
            case SORT_BY_OPTIONS.NEWEST:
                return result.sort((a, b) => getEffectiveModifiedDate(b) - getEffectiveModifiedDate(a));
            case SORT_BY_OPTIONS.OLDEST:
                return result.sort((a, b) => getEffectiveModifiedDate(a) - getEffectiveModifiedDate(b));
            case SORT_BY_OPTIONS.ALPHABETICAL:
                return result.sort((a, b) => a.label.localeCompare(b.label));
            case SORT_BY_OPTIONS.ALPHABETICAL_REVERSE:
                return result.sort((a, b) => b.label.localeCompare(a.label));
            case SORT_BY_OPTIONS.MOST_VOTES:
                return result.sort((a, b) => b.decisions.length - a.decisions.length);
            case SORT_BY_OPTIONS.MOST_COMMENTS:
                return result.sort((a, b) => b.comments.length - a.comments.length);
            default:
                return result.sort((a, b) => new Date(b.modified) - new Date(a.modified));
        }
    }, [enhancedTerms, activeTab, showOnlyMentions, dateFrom, dateTo, searchText, sortBy]);

    const renderTermItem = term => {
        const lastComment = getLastComment(term);
        const commentCount = term.comments.length;
        return (
            <ListItem
                key={term.identifier}
                onClick={event => {
                    const rowClickedClosests = event.target.closest('.MuiListItem-root');
                    if (rowClickedClosests === event.currentTarget) {
                        onTermSelect(term.identifier);
                    }
                }}
                sx={{
                    '&:hover': { backgroundColor: 'action.hover' },
                    p: { xs: 1, md: 2 },
                    borderRadius: 1,
                    alignItems: 'flex-start'
                }}
            >
                <ListItemText
                    primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                            <Tooltip title={term.description}>
                                <Typography variant="subtitle1" fontWeight="bold" sx={{ mr: 1 }}>
                                    {term.label}
                                </Typography>
                            </Tooltip>
                            {term.hasMention && <StyledChip label="Mention" size="small" customVariant="mention" sx={{ mr: '1em' }} />}
                            {term.hasVote && (
                                <Tooltip title="Check consensus">
                                    <StyledChip
                                        label="In Consensus"
                                        size="small"
                                        customVariant="agreement"
                                        sx={{ mr: '1em', cursor: 'pointer' }}
                                        onClick={event => {
                                            event.stopPropagation();
                                            onConsensusSelect(term);
                                        }}
                                    />
                                </Tooltip>
                            )}

                            <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{
                                    fontSize: '0.75rem'
                                }}
                            >
                                {new Date(getEffectiveModifiedDate(term)).toLocaleDateString() +
                                    ', ' +
                                    new Date(getEffectiveModifiedDate(term)).toLocaleTimeString()}
                            </Typography>

                            {term.hasVote && (
                                <>
                                    <ConsensusProgress term={term} />
                                    {term.hasUserVoted && (
                                        <Tooltip title="This is you">
                                            <Box
                                                sx={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    marginLeft: 0.5,
                                                    pr: 2,
                                                    borderRight: `1px solid ${theme.palette.divider}`
                                                }}
                                            >
                                                <DecisionBadgeAvatar decision={term.userDecision} />
                                            </Box>
                                        </Tooltip>
                                    )}
                                    <AvatarGroup
                                        max={MAX_VISIBLE_VOTE_AVATARS + 1}
                                        onClick={event => {
                                            event.stopPropagation();
                                            setAnchorEl(event.currentTarget);
                                            setSelectedTermId(term.identifier);
                                        }}
                                        sx={{
                                            gap: 0.5,
                                            marginLeft: 2,
                                            '.MuiAvatar-root': {
                                                width: 24,
                                                height: 24,
                                                fontSize: 12
                                            },
                                            cursor: 'pointer'
                                        }}
                                    >
                                        {term.otherDecisions.map(decision => (
                                            <Tooltip key={decision.user_name} title={decision.user_name}>
                                                <DecisionBadgeAvatar decision={decision} />
                                            </Tooltip>
                                        ))}
                                    </AvatarGroup>
                                </>
                            )}

                            <Popover
                                open={open && selectedTermId === term.identifier}
                                anchorEl={anchorEl}
                                onClose={() => {
                                    setAnchorEl(null);
                                    setSelectedTermId(null);
                                }}
                                anchorOrigin={{
                                    vertical: 'center',
                                    horizontal: 'right'
                                }}
                                slotProps={{
                                    paper: {
                                        sx: {
                                            maxHeight: 200
                                        }
                                    }
                                }}
                            >
                                <List>
                                    {term.otherDecisions?.slice(MAX_VISIBLE_VOTE_AVATARS).map(decision => (
                                        <ListItem key={decision.user_name}>
                                            <ListItemAvatar>
                                                <Tooltip title={decision.user_name}>
                                                    <DecisionBadgeAvatar decision={decision} />
                                                </Tooltip>
                                            </ListItemAvatar>
                                            <ListItemText>
                                                <Typography sx={{ fontSize: '0.75rem' }}>{decision.user_name}</Typography>
                                            </ListItemText>
                                            <Box sx={{ ml: 3 }}></Box>
                                        </ListItem>
                                    ))}
                                </List>
                            </Popover>
                        </Box>
                    }
                    secondary={
                        <>
                            <Box>
                                <Typography variant="caption" color="text.secondary">
                                    <ChatBubbleOutlineIcon fontSize="inherit" sx={{ mr: 0.5 }} />
                                    {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
                                </Typography>
                            </Box>
                            {lastComment ? (
                                <CommentContent content={lastComment.content} users={users} gutterBottom maxLines={MAX_COMMENT_PREVIEW_LINES} />
                            ) : (
                                <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'text.disabled' }}>
                                    No comments available
                                </Typography>
                            )}
                        </>
                    }
                    sx={{ my: 0 }}
                />
            </ListItem>
        );
    };

    const handleTabChange = (event, value) => {
        setActiveTab(value);
    };

    const getTabBadgeContent = tabIndex => {
        if (loading) return '...';

        switch (tabIndex) {
            case 0:
                return enhancedTerms.filter(t => t.comments.length > 0).length;
            case 1:
                return votesMap.length;
            default:
                return '...';
        }
    };

    const renderContent = () => {
        if (loading) {
            return (
                <Box>
                    <CircularProgress size={24} />
                    <Typography variant="body2" sx={{ ml: 2 }}>
                        Loading data...
                    </Typography>
                </Box>
            );
        }

        if (filteredTerms.length === 0) {
            return (
                <Typography variant="body2" sx={{ mt: 10 }}>
                    {activeTab === 0 ? 'No discussions found matching your criteria' : 'No active reviews found'}
                </Typography>
            );
        }

        return filteredTerms.map((term, index) => (
            <Box key={term.identifier}>
                {renderTermItem(term)}
                {index < filteredTerms.length - 1 && <Divider sx={{ mx: 2 }} />}
            </Box>
        ));
    };

    const fullWidthPicker = { '& .react-datepicker-wrapper, & .MuiTextField-root': { width: '100%' } };

    const sortControl = (
        <Grid container item xs={12} lg={3} spacing={1} alignItems="center" wrap="nowrap">
            <Grid item xs="auto">
                <Typography variant="body2" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                    Sort by:
                </Typography>
            </Grid>
            <Grid item xs>
                <Select fullWidth size="small" value={sortBy} onChange={e => setSortBy(e.target.value)} variant="outlined">
                    <MenuItem value={SORT_BY_OPTIONS.NEWEST}>Newest</MenuItem>
                    <MenuItem value={SORT_BY_OPTIONS.OLDEST}>Oldest</MenuItem>
                    <MenuItem value={SORT_BY_OPTIONS.ALPHABETICAL}>Alphabetical</MenuItem>
                    <MenuItem value={SORT_BY_OPTIONS.ALPHABETICAL_REVERSE}>Alphabetical (Z to A)</MenuItem>
                    <MenuItem value={SORT_BY_OPTIONS.MOST_VOTES}>Most votes</MenuItem>
                    <MenuItem value={SORT_BY_OPTIONS.MOST_COMMENTS}>Most Comments</MenuItem>
                </Select>
            </Grid>
        </Grid>
    );

    const filterItems = (
        <>
            <Grid item xs={12} lg="auto" >
                <FormControlLabel
                    control={<Checkbox size="small" checked={showOnlyMentions} onChange={e => setShowOnlyMentions(e.target.checked)} />}
                    label={<Typography variant="body2">Only my mentions</Typography>}
                    sx={{ mr: 0 }}
                />
            </Grid>
            <Grid item xs={6} lg={2} sx={fullWidthPicker}>
                <DatePicker selected={dateFrom} onChange={setDateFrom} placeholderText="From" isClearable customInput={<TextField size="small" />} />
            </Grid>
            <Grid item xs={6} lg={2} sx={fullWidthPicker}>
                <DatePicker selected={dateTo} onChange={setDateTo} placeholderText="To" isClearable customInput={<TextField size="small" />} />
            </Grid>
        </>
    );

    const activeFilterCount = [showOnlyMentions, dateFrom, dateTo].filter(Boolean).length;

    return (
        <Grid container direction="column" wrap="nowrap" sx={{ flex: '1 1 auto', minHeight: 0, px: 1 }}>
            {termOfWeek && showWeekTerm && (
                <TermOfTheWeekPopup
                    term={termOfWeek}
                    open={showWeekTerm}
                    username={username}
                    onLoading={weekTermLoading}
                    onClose={() => {
                        setShowWeekTerm(false);
                    }}
                    onVote={fetchTermOfWeek}
                />
            )}
            <Grid item sx={{ flex: '0 0 auto', pt: 1, pb: 1, borderBottom: `1px solid ${theme.palette.divider}` }}>
                <Grid container spacing={1} alignItems="center">
                    <Grid item xs="auto">
                        <Button
                            onClick={() => setShowWeekTerm(true)}
                            variant="outlined"
                            size="small"
                            sx={{
                                bgcolor: theme.palette.secondary.main,
                                color: theme.palette.secondary.contrastText,
                                '&:hover': {
                                    bgcolor: `${theme.palette.secondary.main}BF`,
                                    color: theme.palette.secondary.contrastText
                                }
                            }}
                        >
                            {isMobile ? 'Week Term' : 'Show Term of the Week'}
                        </Button>
                    </Grid>
                    <Grid item xs lg={4}>
                        <TextField
                            fullWidth
                            size="small"
                            variant="outlined"
                            placeholder={isMobile ? 'Search' : 'Search discussions (by comment, author, term label)...'}
                            value={searchText}
                            onChange={e => setSearchText(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon fontSize="small" />
                                    </InputAdornment>
                                ),
                                sx: { backgroundColor: 'background.paper' }
                            }}
                        />
                    </Grid>
                    {isCompact ? (
                        <Grid item xs="auto">
                            <Button
                                size="small"
                                variant={filtersOpen ? 'contained' : 'outlined'}
                                startIcon={<FilterListIcon />}
                                onClick={() => setFiltersOpen(open => !open)}
                            >
                                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                            </Button>
                        </Grid>
                    ) : (
                        filterItems
                    )}
                    {isCompact && (
                        <Grid item xs={12} sx={{ py: '0 !important' }}>
                            <Collapse in={filtersOpen}>
                                <Grid container spacing={1} alignItems="center" sx={{ pt: 1 }}>
                                    {filterItems}
                                    {sortControl}
                                </Grid>
                            </Collapse>
                        </Grid>
                    )}
                    <Grid container item xs={12} spacing={1} alignItems="center">
                        <Grid item xs={12} lg="auto" sx={{ minWidth: 0 }}>
                            <Tabs value={activeTab} onChange={handleTabChange} variant="scrollable" scrollButtons="auto" sx={{ minHeight: 40 }}>
                                <Tab
                                    sx={{ minHeight: 40 }}
                                    label={
                                        <StyledBadge badgeContent={getTabBadgeContent(0)} customVariant="blue">
                                            <span>{isMobile ? 'Discussion' : 'Terms with discussions'}</span>
                                        </StyledBadge>
                                    }
                                />
                                <Tab
                                    sx={{ minHeight: 40 }}
                                    label={
                                        <StyledBadge badgeContent={getTabBadgeContent(1)} customVariant="blue">
                                            <span>{isMobile ? 'Consensus' : 'Terms with active consensus'}</span>
                                        </StyledBadge>
                                    }
                                />
                            </Tabs>
                        </Grid>
                        {!isCompact && sortControl}
                    </Grid>
                </Grid>
            </Grid>

            <Grid item sx={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}>
                <Paper elevation={0}>
                    <List disablePadding>{renderContent()}</List>
                </Paper>
            </Grid>
        </Grid>
    );
};

export default InformationHub;

InformationHub.propTypes = {
    terms: PropTypes.arrayOf(
        PropTypes.shape({
            comments: PropTypes.arrayOf(PropTypes.string).isRequired,
            hasVote: PropTypes.bool.isRequired,
            hasMention: PropTypes.bool.isRequired
        })
    ).isRequired,
    discussions: PropTypes.arrayOf(
        PropTypes.shape({
            comments: PropTypes.arrayOf(PropTypes.string).isRequired,
            resourceId: PropTypes.string.isRequired
        })
    ).isRequired,
    mentionedUser: PropTypes.string.isRequired,
    username: PropTypes.string.isRequired,
    onTermSelect: PropTypes.func.isRequired,
    onConsensusSelect: PropTypes.func.isRequired
};
