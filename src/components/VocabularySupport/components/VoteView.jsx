import React, { useEffect, useState } from 'react';
import {
    Alert,
    Grid,
    Typography,
    TextField,
    Button,
    Box,
    IconButton,
    RadioGroup,
    FormControlLabel,
    Radio,
    Snackbar,
    Tooltip,
    useTheme,
    GlobalStyles
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ThumbUpOutlined, ThumbUp, ThumbDownOutlined, ThumbDown, BackHandOutlined, BackHand } from '@mui/icons-material';
import FileCopyOutlinedIcon from '@mui/icons-material/FileCopyOutlined';
import CloseIcon from '@mui/icons-material/Close';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import PropTypes from 'prop-types';
import { getTermVotes, updateExpertDecision } from '../../../network/TermVoteCalls';
import UserAvatar from '../../ReusableComponents/UserAvatar';
import { ConsensusProgress } from '../utils/Consensus';
import ClampLines from 'react-clamp-lines';

const VoteView = ({ term, vote, username, setVoteViewMode, onDecisionMade }) => {
    const theme = useTheme();

    const [decision, setDecision] = useState('');
    const [comment, setComment] = useState('');
    const [activeVote, setActiveVote] = useState(vote);
    const [decisions, setDecisions] = useState(vote.decisions);
    const [decisionMade, setDecisionMade] = useState(false);
    const [userHasVoted, setUserHasVoted] = useState(decisions.some(e => e.user_name === username && e.choice !== null));
    const votedUsers = decisions.filter(expert => expert.choice !== null);
    const [expandedComments, setExpandedComments] = useState(new Set());
    const [showCopyNotification, setShowCopyNotification] = useState(false);

    const handleCopyLink = event => {
        event.stopPropagation();
        navigator.clipboard.writeText(window.location.href).then(() => {
            setShowCopyNotification(true);
        });
    };

    useEffect(() => {
        const getVote = async () => {
            const data = await getTermVotes(term.identifier);
            if (data.length !== 0) {
                setActiveVote(data[0]);
                setDecisions(data[0].decisions);
            }
        };
        getVote();
    }, [decisionMade]);

    const styles = {
        button: {
            padding: '10px 20px',
            backgroundColor: theme.palette.secondary.main,
            color: theme.palette.secondary.contrastText,
            '&:hover': { backgroundColor: `${theme.palette.secondary.main}BF`, color: theme.palette.secondary.contrastText }
        },
        voteProgress: {
            backgroundColor: theme.palette.background.default,
            p: 2,
            borderRadius: 1,
            mb: 3
        },
        voteCard: {
            p: 2,
            borderRadius: 1,
            border: '1px solid',
            borderColor: theme.palette.divider,
            backgroundColor: theme.palette.background.default
        },
        recentVotesContainer: {
            maxHeight: 400,
            overflow: 'auto',
            border: '1px solid',
            borderColor: theme.palette.divider,
            borderRadius: 1,
            p: 1
        },
        voteItem: {
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            p: 1.5,
            borderBottom: '1px solid',
            borderColor: theme.palette.divider,
            '&:hover': {
                backgroundColor: `${theme.palette.primary.main}1A`
            },
            '&:last-child': {
                borderBottom: 'none'
            }
        },
        userInfoRow: {
            display: 'flex',
            alignItems: 'center',
            gap: 1.5
        },
        commentBox: {
            pl: 4.5,
            borderLeft: '2px solid',
            borderColor: theme.palette.divider,
            ml: 1
        },
        stickySidebar: {
            position: 'sticky',
            top: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 2
        }
    };

    const handleExpertDecision = async () => {
        await updateExpertDecision(vote.term_uuid, vote.uuid, username, decision, comment);
        setDecisionMade(true);
        setUserHasVoted(true);
        setComment('');
        setDecision('');
        onDecisionMade?.();
    };

    const handleCancelDecision = () => {
        setDecision('');
        setComment('');
    };

    return (
        <Box
            sx={{
                p: 1.5,
                flex: '1 1 auto',
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                overflowY: 'auto',
                // slightly larger text for everything except the term label and description (they set their own sizes)
                '& .MuiTypography-subtitle1': { fontSize: '1.15rem' },
                '& .MuiTypography-body2': { fontSize: '1rem' },
                '& .MuiTypography-caption': { fontSize: '0.875rem' },
                '& .MuiFormControlLabel-label': { fontSize: '1.1rem' },
                '& .MuiInputBase-input, & .MuiInputLabel-root': { fontSize: '1.05rem' },
                '& .MuiButton-root': { fontSize: '0.95rem' }
            }}
        >
            <Grid container spacing={2}>
                <Grid item xs={12}>
                    <Box sx={{ mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 2 }}>
                            <Box sx={{ minWidth: 0 }}>
                                <Typography
                                    variant="overline"
                                    component="div"
                                    sx={{ fontWeight: 700, letterSpacing: 1, lineHeight: 1.5, color: theme.palette.text.secondary }}
                                >
                                    Vote on term
                                </Typography>
                                <Typography
                                    variant="h4"
                                    component="h1"
                                    sx={{ fontWeight: 700, lineHeight: 1.2, color: theme.palette.primary.main, overflowWrap: 'anywhere' }}
                                >
                                    {term.label}
                                </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                                <Tooltip title="Copy URL of this consensus into a clipboard for easy sharing">
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        startIcon={<FileCopyOutlinedIcon fontSize="small" />}
                                        onClick={handleCopyLink}
                                    >
                                        Copy consensus URL
                                    </Button>
                                </Tooltip>
                                <Tooltip title="Close">
                                    <IconButton aria-label="close" size="small" onClick={() => setVoteViewMode(false)}>
                                        <CloseIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            </Box>
                        </Box>
                        <Snackbar
                            open={showCopyNotification}
                            autoHideDuration={3000}
                            onClose={() => setShowCopyNotification(false)}
                            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
                        >
                            <Alert severity="success" variant="standard">
                                Link copied to clipboard
                            </Alert>
                        </Snackbar>

                        <GlobalStyles
                            styles={{
                                '.clamp-lines__button': {
                                    color: theme.palette.primary.main,
                                    background: 'none',
                                    border: 'none',
                                    padding: 0,
                                    marginLeft: 4,
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                    textDecoration: 'underline'
                                }
                            }}
                        />
                        <Box
                            sx={{
                                backgroundColor: alpha(theme.palette.secondary.main, 0.08),
                                border: `1px solid ${alpha(theme.palette.secondary.main, 0.35)}`,
                                borderLeft: `6px solid ${theme.palette.secondary.main}`,
                                borderRadius: 1,
                                p: 2
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
                                <ArticleOutlinedIcon fontSize="small" sx={{ color: theme.palette.secondary.main }} />
                                <Typography
                                    variant="overline"
                                    component="div"
                                    sx={{ fontWeight: 700, letterSpacing: 1, lineHeight: 1.5, color: theme.palette.text.secondary }}
                                >
                                    Term description
                                </Typography>
                            </Box>
                            <Typography
                                variant="body1"
                                component="div"
                                sx={{ color: theme.palette.text.primary, lineHeight: 1.6, fontSize: '1.1rem' }}
                            >
                                <ClampLines text={term.description} id="custom" lines={3} moreText="Read more" lessText="Show less" />
                            </Typography>
                        </Box>
                    </Box>

                    <ConsensusProgress term={activeVote} />
                </Grid>

                <Grid item xs={12} md={8}>
                    {userHasVoted ? (
                        <Box sx={styles.voteCard}>
                            <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem' }}>
                                Thank you for participating! You can update your choice at any time by clicking button below
                            </Typography>
                            <Button
                                variant="contained"
                                sx={styles.button}
                                onClick={() => {
                                    setUserHasVoted(false);
                                    setDecisionMade(false);
                                }}
                            >
                                Change vote
                            </Button>
                        </Box>
                    ) : (
                        <Box sx={styles.voteCard}>
                            <Typography variant="subtitle1" fontWeight="medium" sx={{ mb: 0.5 }}>
                                Make your decision
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                Please read the term description above first. By choosing <b>Agree</b>, you confirm that the term's data,
                                description and definition are well described and ready to be present in the vocabulary.
                            </Typography>

                            <RadioGroup value={decision} onChange={e => setDecision(e.target.value)} sx={{ gap: 2, mb: 2 }} row>
                                <Tooltip title="You agree to all term details. With a majority of this vote the general term status will change to Accepted">
                                    <FormControlLabel
                                        value="approved"
                                        control={<Radio icon={<ThumbUpOutlined />} checkedIcon={<ThumbUp color="secondary" />} />}
                                        label="Agree"
                                    />
                                </Tooltip>
                                <Tooltip title="You are not satisfied with the current term details. With a majority of this vote the general term status will stay the same as Draft">
                                    <FormControlLabel
                                        value="rejected"
                                        control={<Radio icon={<ThumbDownOutlined />} checkedIcon={<ThumbDown color="error" />} />}
                                        label="Not Agree"
                                    />
                                </Tooltip>
                                <Tooltip title="You want to abstain from this vote. Your decision will be recorded but will not count towards the majority, minimum threshold or consensus calculation">
                                    <FormControlLabel
                                        value="abstain"
                                        control={<Radio icon={<BackHandOutlined />} checkedIcon={<BackHand color="disabled" />} />}
                                        label="Undecided"
                                    />
                                </Tooltip>
                            </RadioGroup>

                            <TextField
                                label="Comment (Optional)"
                                multiline
                                rows={3}
                                value={comment}
                                onChange={e => setComment(e.target.value)}
                                fullWidth
                                sx={{ mb: 2 }}
                            />

                            <Box sx={{ display: 'flex', gap: 2 }}>
                                <Tooltip title={decision ? '' : "Select 'Agree', 'Not Agree' or 'Undecided' above to submit your decision"}>
                                    <span style={{ width: '100%' }}>
                                        <Button
                                            variant="contained"
                                            disabled={!decision}
                                            fullWidth
                                            size="large"
                                            onClick={handleExpertDecision}
                                            sx={styles.button}
                                        >
                                            Submit Decision
                                        </Button>
                                    </span>
                                </Tooltip>
                                <Tooltip title={decision || comment ? '' : 'Nothing to cancel yet'}>
                                    <span style={{ width: '100%' }}>
                                        <Button
                                            variant="contained"
                                            disabled={!decision && !comment}
                                            fullWidth
                                            size="large"
                                            onClick={handleCancelDecision}
                                            sx={styles.button}
                                        >
                                            Cancel
                                        </Button>
                                    </span>
                                </Tooltip>
                            </Box>
                        </Box>
                    )}
                </Grid>

                <Grid item xs={12} md={4}>
                    <Box sx={styles.stickySidebar}>
                        <Box sx={styles.voteCard}>
                            <Box
                                sx={{
                                    display: 'flex',
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 1
                                }}
                            >
                                <UserAvatar identifier={vote.assignee_uuid} />
                                <Typography variant="subtitle1">
                                    Created by {vote.assignee}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                                    {new Date(vote.created_at).toLocaleDateString() + ', ' + new Date(vote.created_at).toLocaleTimeString()}
                                </Typography>
                            </Box>
                            {vote.reason && (
                                <Box
                                    sx={{
                                        mt: 1.5,
                                        overflow: 'auto',
                                        maxHeight: 223
                                    }}
                                >
                                    <Typography
                                        variant="body2"
                                        sx={{
                                            fontStyle: 'italic',
                                            color: theme.palette.text.secondary
                                        }}
                                    >
                                        {vote.reason}
                                    </Typography>
                                </Box>
                            )}
                        </Box>

                        <Box sx={styles.voteCard}>
                            <Typography variant="subtitle1" sx={{ mb: 1 }}>
                                Recent Votes
                            </Typography>
                            <Box sx={styles.recentVotesContainer}>
                                {votedUsers.length > 0 ? (
                                    votedUsers
                                        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
                                        .map((user, index) => (
                                            <Box key={`${user.voted_id}-${user.user_id}`} sx={styles.voteItem}>
                                                <Box sx={styles.userInfoRow}>
                                                    <UserAvatar identifier={user.user_uuid || user.user_name} />
                                                    <Typography variant="body2" fontWeight="medium">
                                                        {user.user_name}
                                                    </Typography>
                                                    {user.choice === 'approved' ? (
                                                        <>
                                                            <ThumbUpOutlined color="success" fontSize="small" />
                                                            <Typography variant="body2">agree</Typography>
                                                        </>
                                                    ) : user.choice === 'abstain' ? (
                                                        <>
                                                            <BackHandOutlined color="action" fontSize="small" />
                                                            <Typography variant="body2">undecided</Typography>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <ThumbDownOutlined color="error" fontSize="small" />
                                                            <Typography variant="body2">not agree</Typography>
                                                        </>
                                                    )}
                                                    <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                                                        {new Date(user.updated_at).toLocaleDateString() +
                                                            ', ' +
                                                            new Date(user.updated_at).toLocaleTimeString()}
                                                    </Typography>
                                                </Box>

                                                {user.comment && (
                                                    <Box sx={styles.commentBox}>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{
                                                                fontStyle: 'italic',
                                                                color: theme.palette.text.secondary,
                                                                mt: 0.5
                                                            }}
                                                        >
                                                            "
                                                            {user.comment.length > 100 && !expandedComments.has(index)
                                                                ? user.comment.substring(0, 100)
                                                                : user.comment}
                                                            "
                                                            {user.comment.length > 100 && (
                                                                <Typography
                                                                    component="span"
                                                                    variant="caption"
                                                                    onClick={() => {
                                                                        const newExpanded = new Set(expandedComments);
                                                                        if (newExpanded.has(index)) {
                                                                            newExpanded.delete(index);
                                                                        } else {
                                                                            newExpanded.add(index);
                                                                        }
                                                                        setExpandedComments(newExpanded);
                                                                    }}
                                                                    sx={{
                                                                        color: theme.palette.primary.main,
                                                                        cursor: 'pointer',
                                                                        ml: 0.5,
                                                                        '&:hover': {
                                                                            textDecoration: 'underline'
                                                                        }
                                                                    }}
                                                                >
                                                                    {expandedComments.has(index) ? ' show less' : '... show more'}
                                                                </Typography>
                                                            )}
                                                        </Typography>
                                                    </Box>
                                                )}
                                            </Box>
                                        ))
                                ) : (
                                    <Typography variant="body2" color="text.disabled" sx={{ p: 1 }}>
                                        No votes yet
                                    </Typography>
                                )}
                            </Box>
                        </Box>
                    </Box>
                </Grid>
            </Grid>
        </Box>
    );
};

VoteView.propTypes = {
    term: PropTypes.object.isRequired,
    vote: PropTypes.object.isRequired,
    username: PropTypes.string.isRequired,
    setVoteViewMode: PropTypes.func.isRequired,
    onDecisionMade: PropTypes.func
};

export default VoteView;
