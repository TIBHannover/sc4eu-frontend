import AddReactionOutlinedIcon from '@mui/icons-material/AddReactionOutlined';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import ThumbDownOutlined from '@mui/icons-material/ThumbDownOutlined';
import ThumbUpOutlined from '@mui/icons-material/ThumbUpOutlined';
import {
    alpha,
    Box,
    Button,
    Collapse,
    IconButton,
    List,
    ListItem,
    ListItemAvatar,
    MenuItem,
    MenuList,
    Paper,
    Popper,
    Tooltip,
    Typography,
    useMediaQuery,
    useTheme
} from '@mui/material';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import { useQueryClient } from '@tanstack/react-query';
import PropTypes from 'prop-types';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { connect } from 'react-redux';
import { usePushNotifications } from '../../../hooks/usePushNotifications';
import { getAllUsers } from '../../../network/UserProfileCalls';
import { SMALL_SCREEN_WIDTH } from '../../../styledComponents/styledComponents';
import UserAvatar from '../../ReusableComponents/UserAvatar';
import { applyCommentFormat } from '../utils/CommentMarkdown';
import { getUserName, serializeMentions } from '../utils/CommentMentions';
import { commitDiscussionOnly, trackDiscussionWrite } from '../utils/CommitChanges';
import { COMMENT_EMOJI_SET } from '../utils/Discussions';
import CommentEditor, { CommentContent, getShortcutFormat } from './CommentEditor';

const INDENT_PX = 14;

const STATUS_OPTIONS = [
    { value: 'none', label: 'None', icon: <FlagOutlinedIcon fontSize="small" /> },
    { value: 'open', label: 'Open', icon: <FlagOutlinedIcon fontSize="small" sx={{ color: 'info.main' }} /> },
    { value: 'resolved', label: 'Resolved', icon: <CheckOutlinedIcon fontSize="small" sx={{ color: 'success.main' }} /> }
];

const STATUS_ICON = {
    none: <FlagOutlinedIcon fontSize="small" />,
    open: <FlagOutlinedIcon fontSize="small" sx={{ color: 'info.main' }} />,
    resolved: <CheckOutlinedIcon fontSize="small" sx={{ color: 'success.main' }} />
};

const STATUS_TOOLTIP = {
    none: 'Set status',
    open: 'Marked as open — requires help',
    resolved: 'Marked as resolved — question answered'
};

function getTimeDifferenceString(isoDateString) {
    const date = new Date(isoDateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 2) {
        const options = {
            hour: 'numeric',
            minute: 'numeric',
            hour12: true
        };
        const timeString = date.toLocaleString('en-US', options);
        if (diffDays === 1) {
            return `Yesterday at ${timeString}`;
        }
        return `Today at ${timeString}`;
    } else {
        return `${diffDays} days ago`;
    }
}

function buildTree(flatComments) {
    const byId = new Map();
    const roots = [];

    flatComments.forEach(c => byId.set(c.id, { ...c, children: [] }));

    flatComments.forEach(c => {
        const node = byId.get(c.id);
        if (c.parentId && byId.has(c.parentId)) {
            byId.get(c.parentId).children.push(node);
        } else {
            roots.push(node);
        }
    });

    return roots;
}

function getVoteState(comment, currentUser) {
    const upvoters = comment.upvotes ?? [];
    const downvoters = comment.downvotes ?? [];
    const legacy = comment.votes ?? 0;
    let userVote = null;
    if (upvoters.includes(currentUser)) {
        userVote = 'up';
    } else if (downvoters.includes(currentUser)) {
        userVote = 'down';
    }
    return {
        up: upvoters.length + Math.max(legacy, 0),
        down: downvoters.length + Math.max(-legacy, 0),
        userVote
    };
}

function countDescendants(node) {
    return node.children.reduce((sum, c) => sum + 1 + countDescendants(c), 0);
}

function useMentionInput(users) {
    const [text, setText] = useState('');
    const [mentions, setMentions] = useState([]);
    const [anchorEl, setAnchorEl] = useState(null);
    const [mentionSearch, setMentionSearch] = useState('');
    const [cursorPosition, setCursorPosition] = useState(null);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const fieldRef = useRef(null);
    const [expanded, setExpanded] = useState(false);

    const handleTextChange = useCallback(
        e => {
            const newValue = e.target.value;
            setText(newValue);

            const cursorPos = e.target.selectionStart;
            const textBeforeCursor = newValue.slice(0, cursorPos);
            const matchMention = /@(\w*)$/.exec(textBeforeCursor);

            if (matchMention) {
                const searchTerm = matchMention[1].toLowerCase();
                setMentionSearch(searchTerm);
                const filtered = users
                    .filter(u => u?.uuid && u.display_name && !u.anonymized_at)
                    .filter(u => u.display_name.toLowerCase().includes(searchTerm))
                    .slice(0, 5);

                setFilteredUsers(filtered);
                setAnchorEl(fieldRef.current);
                setCursorPosition(cursorPos);
            } else {
                setAnchorEl(null);
            }
        },
        [users]
    );

    const handleMentionSelect = useCallback(
        selectedUser => {
            if (!selectedUser?.uuid || !selectedUser.display_name) {
                console.error('Invalid user selected:', selectedUser);
                return;
            }

            setText(prev => {
                const textBeforeMention = prev.slice(0, cursorPosition - mentionSearch.length - 1);
                const textAfterMention = prev.slice(cursorPosition);
                return `${textBeforeMention}@${selectedUser.display_name}${textAfterMention} `;
            });

            setMentions(prev =>
                prev.some(m => m.uuid === selectedUser.uuid) ? prev : [...prev, { uuid: selectedUser.uuid, display_name: selectedUser.display_name }]
            );
            setAnchorEl(null);
        },
        [cursorPosition, mentionSearch]
    );

    const pendingSelectionRef = useRef(null);

    const applyFormat = useCallback(format => {
        const field = fieldRef.current;
        if (!field) {
            return;
        }
        const result = applyCommentFormat(field.value, field.selectionStart, field.selectionEnd, format);
        pendingSelectionRef.current = [result.selectionStart, result.selectionEnd];
        setText(result.text);
        setAnchorEl(null);
    }, []);

    useLayoutEffect(() => {
        const field = fieldRef.current;
        const selection = pendingSelectionRef.current;
        if (field && selection) {
            pendingSelectionRef.current = null;
            field.focus();
            field.setSelectionRange(selection[0], selection[1]);
        }
    }, [text]);

    const handleKeyDown = useCallback(
        e => {
            if (anchorEl && e.key === 'Enter' && filteredUsers.length > 0) {
                e.preventDefault();
                handleMentionSelect(filteredUsers[0]);
                return;
            }
            const shortcutFormat = getShortcutFormat(e);
            if (shortcutFormat) {
                e.preventDefault();
                applyFormat(shortcutFormat);
            }
        },
        [anchorEl, filteredUsers, handleMentionSelect, applyFormat]
    );

    const reset = useCallback(() => {
        setText('');
        setMentions([]);
        setAnchorEl(null);
        setExpanded(false);
    }, []);

    // text as it is stored: `@Name` -> `@{uuid}`, plus the uuids still mentioned in it
    const serialize = useCallback(() => serializeMentions(text, mentions), [text, mentions]);

    return {
        text,
        setText,
        serialize,
        anchorEl,
        filteredUsers,
        fieldRef,
        handleTextChange,
        handleMentionSelect,
        handleKeyDown,
        applyFormat,
        expanded,
        setExpanded,
        reset
    };
}

function MentionPopper({ anchorEl, filteredUsers, onSelect }) {
    return (
        <Popper open={Boolean(anchorEl)} anchorEl={anchorEl} placement="top-start" style={{ zIndex: 1300 }}>
            <Paper>
                <MenuList>
                    {filteredUsers.map(user => (
                        <MenuItem key={user.uuid} onClick={() => onSelect(user)}>
                            <UserAvatar identifier={user.uuid} />
                            {user.display_name}
                        </MenuItem>
                    ))}
                </MenuList>
            </Paper>
        </Popper>
    );
}

function StatusPicker({ commentId, status, onStatusChange, open, onOpen, onClose, visible }) {
    const anchorRef = useRef(null);
    const currentStatus = status ?? 'none';

    return (
        <>
            <Tooltip title="Set status">
                <IconButton
                    size="small"
                    ref={anchorRef}
                    sx={{
                        p: 0.25,
                        visibility: visible ? 'visible' : 'hidden'
                    }}
                    onClick={() => (open ? onClose() : onOpen())}
                >
                    <FlagOutlinedIcon fontSize="small" />
                </IconButton>
            </Tooltip>

            <Popper open={open} anchorEl={anchorRef.current} placement="top-end" style={{ zIndex: 1300 }}>
                <ClickAwayListener onClickAway={onClose}>
                    <Paper sx={{ display: 'flex', gap: 0.5, p: 0.5 }}>
                        {STATUS_OPTIONS.map(({ value, label, icon }) => (
                            <Tooltip key={label} title={label}>
                                <IconButton
                                    size="small"
                                    onClick={() => {
                                        onStatusChange(commentId, value);
                                        onClose();
                                    }}
                                    sx={{ color: 'unset', backgroundColor: currentStatus === value ? 'action.selected' : 'transparent' }}
                                >
                                    {icon}
                                </IconButton>
                            </Tooltip>
                        ))}
                    </Paper>
                </ClickAwayListener>
            </Popper>
        </>
    );
}

function ReactionPicker({ commentId, onReact, open, onOpen, onClose, visible }) {
    const anchorRef = useRef(null);

    return (
        <>
            <Tooltip title="Add Reaction">
                <IconButton
                    size="small"
                    ref={anchorRef}
                    sx={{
                        p: 0.25,
                        visibility: visible ? 'visible' : 'hidden'
                    }}
                    onClick={() => (open ? onClose() : onOpen())}
                >
                    <AddReactionOutlinedIcon fontSize="small" />
                </IconButton>
            </Tooltip>

            <Popper open={open} anchorEl={anchorRef.current} placement="top-end" style={{ zIndex: 1300 }}>
                <ClickAwayListener onClickAway={onClose}>
                    <Paper sx={{ display: 'flex', gap: 0.5, p: 0.5 }}>
                        {COMMENT_EMOJI_SET.map(({ code, emoji, label }) => (
                            <Tooltip key={code} title={label}>
                                <IconButton
                                    size="small"
                                    onClick={() => {
                                        onReact(commentId, code);
                                        onClose();
                                    }}
                                    sx={{ color: 'unset' }}
                                >
                                    {emoji}
                                </IconButton>
                            </Tooltip>
                        ))}
                    </Paper>
                </ClickAwayListener>
            </Popper>
        </>
    );
}

function ReactionChip({ code, users, userDirectory, currentUser, onRemove }) {
    const [anchorEl, setAnchorEl] = useState(null);
    const entry = COMMENT_EMOJI_SET.find(e => e.code === code);
    const isActive = users.includes(currentUser);

    return (
        <>
            <Box
                onMouseEnter={e => setAnchorEl(e.currentTarget)}
                onMouseLeave={() => setAnchorEl(null)}
                onClick={isActive ? () => onRemove(code) : undefined}
                sx={theme => ({
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.25,
                    px: 0.75,
                    py: 0.25,
                    borderRadius: '12px',
                    border: '1px solid',
                    borderColor: isActive ? theme.palette.primary.main : 'divider',
                    backgroundColor: isActive ? theme.palette.background.paper : 'transparent',
                    fontSize: '0.75rem',
                    cursor: isActive ? 'pointer' : 'default',
                    userSelect: 'none'
                })}
            >
                <span>{entry.emoji}</span>
                <span>{users.length}</span>
            </Box>
            <Popper open={Boolean(anchorEl)} anchorEl={anchorEl} placement="top-start" sx={{ zIndex: 1300 }}>
                <Paper sx={{ p: 1, minWidth: '5vw' }}>
                    <Typography variant="body1" display="flex" justifyContent="center" fontWeight="bold" gutterBottom>
                        {entry.label}
                    </Typography>
                    {users.map(user => (
                        <Typography key={user} variant="caption" display="block">
                            {getUserName(userDirectory, user, user)}
                        </Typography>
                    ))}
                </Paper>
            </Popper>
        </>
    );
}

function VoteColumn({ up, down, userVote, onVote }) {
    const countSx = { fontWeight: 600, lineHeight: 1 };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', pt: 0.25, minWidth: 28 }}>
            <IconButton size="small" onClick={() => onVote('up')} sx={{ p: 0.25, color: userVote === 'up' ? 'primary.main' : 'text.disabled' }}>
                <ThumbUpOutlined fontSize="small" />
            </IconButton>
            <Typography variant="caption" sx={{ ...countSx, color: userVote === 'up' ? 'primary.main' : 'text.secondary' }}>
                {up}
            </Typography>
            <IconButton
                size="small"
                onClick={() => onVote('down')}
                sx={{ p: 0.25, mt: 0.5, color: userVote === 'down' ? 'error.main' : 'text.disabled' }}
            >
                <ThumbDownOutlined fontSize="small" />
            </IconButton>
            <Typography variant="caption" sx={{ ...countSx, color: userVote === 'down' ? 'error.main' : 'text.secondary' }}>
                {down}
            </Typography>
        </Box>
    );
}

function ReplyComposer({ users, isMobile, replyTo, onSubmit, onCancel }) {
    const mention = useMentionInput(users);

    const handleSubmit = () => {
        if (!mention.text.trim()) return;
        const { content, mentionedUsers } = mention.serialize();
        onSubmit(content, mentionedUsers);
        mention.reset();
    };

    return (
        <Box sx={{ mt: 1, mb: 1.5, position: 'relative' }}>
            <CommentEditor
                inputRef={mention.fieldRef}
                value={mention.text}
                onChange={mention.handleTextChange}
                onKeyDown={mention.handleKeyDown}
                onFormat={mention.applyFormat}
                expanded={mention.expanded}
                onExpandedChange={mention.setExpanded}
                title={`Reply to ${replyTo}`}
                placeholder={
                    isMobile ? (
                        'Add a reply'
                    ) : (
                        <>
                            You are replying to <strong>{replyTo}</strong> — mention other user/-s by typing &apos;@&apos; and their name
                        </>
                    )
                }
                textFieldProps={{ minRows: 2, autoFocus: true, size: 'small' }}
                actions={
                    <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button size="small" variant="contained" disabled={!mention.text.trim()} onClick={handleSubmit}>
                            Reply
                        </Button>
                        <Button size="small" onClick={onCancel}>
                            Cancel
                        </Button>
                    </Box>
                }
            />
            <MentionPopper anchorEl={mention.anchorEl} filteredUsers={mention.filteredUsers} onSelect={mention.handleMentionSelect} />
        </Box>
    );
}

function CommentNode({
    node,
    depth,
    isLastChild,
    users,
    isMobile,
    onReply,
    onVote,
    onReact,
    onStatusChange,
    currentUser,
    collapsedIds,
    toggleCollapsed,
    replyingId,
    setReplyingId
}) {
    const theme = useTheme();

    const replying = replyingId === node.id;
    const isCollapsed = collapsedIds.has(node.id);
    const hasChildren = node.children.length > 0;
    const replyCount = countDescendants(node);
    const [hovered, setHovered] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [statusPickerOpen, setStatusPickerOpen] = useState(false);

    const authorDateStyle = { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' };

    const authorId = node.author_uuid ?? node.author;
    const authorName = node.author_uuid ? getUserName(users, node.author_uuid) : node.author;

    const voteState = getVoteState(node, currentUser);

    const hasStatus = node.status && node.status !== 'none';

    let commentBackgroundColor = theme.palette.background.paper;
    if (node.status === 'open') {
        commentBackgroundColor = alpha(theme.palette.info.main, 0.08);
    } else if (hovered) {
        commentBackgroundColor = theme.palette.surface.container;
    }

    const THREAD_ELBOW_Y = '40px';

    return (
        <Box
            sx={{
                position: 'relative',
                pl: 1,
                ml: depth > 0 ? 2 : 0,
                ...(depth > 0 && {
                    '&::before': {
                        content: '""',
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: '1px',
                        backgroundColor: theme.palette.divider,
                        height: isLastChild ? THREAD_ELBOW_Y : '100%'
                    },
                    '&::after': {
                        content: '""',
                        position: 'absolute',
                        left: 0,
                        top: THREAD_ELBOW_Y,
                        width: `${INDENT_PX}px`,
                        height: '1px',
                        backgroundColor: theme.palette.divider
                    }
                })
            }}
        >
            <ListItem
                alignItems="flex-start"
                style={{ paddingBottom: 5, paddingLeft: 0 }}
                sx={{
                    position: 'relative',
                    borderRadius: 2,
                    backgroundColor: commentBackgroundColor,
                    transition: 'background-color 0.2s ease'
                }}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
            >
                <Box sx={{ display: 'flex', gap: 1, width: '100%' }}>
                    <VoteColumn up={voteState.up} down={voteState.down} userVote={voteState.userVote} onVote={dir => onVote(node.id, dir)} />

                    {!isMobile && (
                        <ListItemAvatar sx={{ minWidth: 'auto' }}>
                            <UserAvatar identifier={authorId} />
                        </ListItemAvatar>
                    )}

                    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                        <div style={authorDateStyle}>
                            <Typography variant="subtitle1" component="span" style={{ fontWeight: 'bold' }}>
                                {authorName}
                            </Typography>
                            {isMobile && <UserAvatar identifier={authorId} />}
                            <Typography variant="body1" color="textSecondary">
                                {getTimeDifferenceString(node.timestamp)}
                            </Typography>
                            {hasStatus && <Tooltip title={STATUS_TOOLTIP[node.status]}>{STATUS_ICON[node.status]}</Tooltip>}
                        </div>

                        <CommentContent content={node.content} users={users} gutterBottom />

                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: -0.5, flexWrap: 'wrap' }}>
                            <Button
                                size="small"
                                onClick={() => setReplyingId(replying ? null : node.id)}
                                sx={{ minWidth: 0, p: 0, textTransform: 'none', fontSize: '0.75rem' }}
                            >
                                Reply
                            </Button>

                            {hasChildren && (
                                <Button
                                    size="small"
                                    onClick={() => toggleCollapsed(node.id)}
                                    startIcon={isCollapsed ? <ChevronRightIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                                    sx={{ minWidth: 0, p: 0, textTransform: 'none', fontSize: '0.75rem' }}
                                >
                                    {replyCount} {replyCount === 1 ? 'reply' : 'replies'}
                                </Button>
                            )}

                            {Object.entries(node.reactions ?? {})
                                .filter(([, reactors]) => reactors.length > 0)
                                .map(([code, reactors]) => (
                                    <ReactionChip
                                        key={code}
                                        code={code}
                                        users={reactors}
                                        userDirectory={users}
                                        currentUser={currentUser}
                                        onRemove={() => onReact(node.id, code)}
                                    />
                                ))}
                        </Box>
                    </Box>
                </Box>
                <Box
                    sx={{
                        position: 'absolute',
                        top: '20%',
                        right: 8,
                        transform: 'translateY(-50%)',
                        display: 'flex',
                        flexDirection: 'row',
                        borderRadius: 2,
                        backgroundColor: hovered ? theme.palette.surface.containerHigh : 'transparent'
                    }}
                >
                    <ReactionPicker
                        commentId={node.id}
                        onReact={onReact}
                        open={pickerOpen}
                        onOpen={() => setPickerOpen(true)}
                        onClose={() => setPickerOpen(false)}
                        visible={hovered || pickerOpen}
                    />
                    <StatusPicker
                        commentId={node.id}
                        status={node.status}
                        onStatusChange={onStatusChange}
                        open={statusPickerOpen}
                        onOpen={() => setStatusPickerOpen(true)}
                        onClose={() => setStatusPickerOpen(false)}
                        visible={hovered || statusPickerOpen}
                    />
                </Box>
            </ListItem>

            <Collapse in={replying} unmountOnExit>
                <ReplyComposer
                    users={users}
                    isMobile={isMobile}
                    replyTo={authorName}
                    onCancel={() => setReplyingId(null)}
                    onSubmit={(text, mentionedUsers) => {
                        onReply(node.id, text, mentionedUsers);
                        setReplyingId(null);
                    }}
                />
            </Collapse>

            {hasChildren && (
                <Collapse in={!isCollapsed} unmountOnExit>
                    <Box>
                        {node.children.map((child, index) => (
                            <CommentNode
                                key={child.id}
                                node={child}
                                depth={depth + 1}
                                isLastChild={index === node.children.length - 1}
                                users={users}
                                isMobile={isMobile}
                                onReply={onReply}
                                onVote={onVote}
                                onReact={onReact}
                                onStatusChange={onStatusChange}
                                currentUser={currentUser}
                                collapsedIds={collapsedIds}
                                toggleCollapsed={toggleCollapsed}
                                replyingId={replyingId}
                                setReplyingId={setReplyingId}
                            />
                        ))}
                    </Box>
                </Collapse>
            )}
        </Box>
    );
}

const CommentsSection = ({ user, resourceId, comments: termComments, handleSaveDiscussion }) => {
    const theme = useTheme();
    const userId = user?.['userId'];
    const [replyingId, setReplyingId] = useState(null);
    const [comments, setComments] = useState(termComments);

    useEffect(() => {
        setComments(termComments);
    }, [termComments]);

    const listRef = useRef(null);
    useLayoutEffect(() => {
        const list = listRef.current;
        if (list) {
            list.scrollTop = list.scrollHeight;
        }
    }, []);

    const [users, setUsers] = useState([]);
    const [collapsedIds, setCollapsedIds] = useState(() => new Set());

    const topLevelMention = useMentionInput(users);
    const textFieldRef = topLevelMention.fieldRef;

    const { notifyNewComment } = usePushNotifications(userId);
    const queryClient = useQueryClient();
    const isMobile = useMediaQuery(`(max-width:${SMALL_SCREEN_WIDTH})`);

    useEffect(() => {
        getAllUsers()
            .then(users => {
                setUsers(users);
            })
            .catch(error => console.error('Could not load the users:', error));
    }, []);

    const dividerStyle = {
        flexGrow: 1,
        border: 'none',
        borderBottom: theme.palette.divider
    };

    const buttonStyle = {
        borderRadius: '20px',
        display: 'flex'
    };

    const tree = useMemo(() => buildTree(comments), [comments]);

    const toggleCollapsed = useCallback(id => {
        setCollapsedIds(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    }, []);

    // Serializes every write (votes, replies, top-level comments) so a second
    // commit never starts until the previous one has fully resolved. Without
    // this, two quick actions (e.g. upvote then reply) can both read the same
    // GitHub file SHA and race — the second PUT gets rejected because the SHA
    // it sends is already stale by the time it lands.
    const commitQueueRef = useRef(Promise.resolve());

    const persist = useCallback(
        (updatedComments, commitMessage) => {
            const run = () =>
                trackDiscussionWrite(async () => {
                    await handleSaveDiscussion({ resourceId, comments: updatedComments });
                    setComments(updatedComments);
                    await commitDiscussionOnly(queryClient, commitMessage);
                });

            const result = commitQueueRef.current.then(run, run);
            // Swallow so a failed commit doesn't permanently jam the queue for
            // whatever runs next — the caller of persist() still sees the error.
            commitQueueRef.current = result.catch(() => {});
            return result;
        },
        [handleSaveDiscussion, resourceId, queryClient]
    );

    const addComment = async (author_uuid, content, mentionedUsers, parentId = null) => {
        const newComment = {
            id: Math.random()
                .toString(36)
                .substring(2, 11),
            parentId,
            author_uuid,
            content,
            timestamp: new Date().toISOString(),
            mentionedUsers: mentionedUsers.length > 0 ? mentionedUsers : undefined,
            upvotes: [],
            downvotes: []
        };

        const updatedComments = [...comments, newComment];
        await persist(updatedComments, `Add comment by ${author_uuid} on term ${resourceId}`);
        if (newComment.mentionedUsers !== undefined) {
            await notifyNewComment(resourceId, newComment.mentionedUsers);
        }
    };

    const handleTopLevelSubmit = () => {
        if (!topLevelMention.text.trim()) return;
        const { content, mentionedUsers } = topLevelMention.serialize();
        addComment(userId, content, mentionedUsers, null);
        topLevelMention.reset();
    };

    const handleReply = (parentId, text, mentionedUsers) => {
        addComment(userId, text, mentionedUsers, parentId);
    };

    const handleVote = async (commentId, direction) => {
        const updatedComments = comments.map(c => {
            if (c.id !== commentId) return c;

            const upvotes = (c.upvotes ?? []).filter(u => u !== userId);
            const downvotes = (c.downvotes ?? []).filter(u => u !== userId);
            const previous = getVoteState(c, userId).userVote;

            // clicking the same direction again removes the vote
            if (previous !== direction) {
                (direction === 'up' ? upvotes : downvotes).push(userId);
            }

            return { ...c, upvotes, downvotes };
        });
        await persist(updatedComments, `${direction === 'up' ? 'Upvote' : 'Downvote'} comment ${commentId} by ${userId} on term ${resourceId}`);
    };

    const handleReact = (commentId, code) => {
        const updatedComments = comments.map(c => {
            if (c.id !== commentId) return c;
            const reactions = { ...c.reactions };
            // remove user from all codes first (one reaction per user per comment)
            for (const key of Object.keys(reactions)) {
                reactions[key] = reactions[key].filter(u => u !== userId);
            }
            // toggle: only add if user was not already on this code
            const wasReacted = (c.reactions?.[code] ?? []).includes(userId);
            if (!wasReacted) {
                reactions[code] = [...(reactions[code] ?? []), userId];
            }
            return { ...c, reactions };
        });
        persist(updatedComments, `React to comment ${commentId} by ${userId} on term ${resourceId}`);
    };

    const handleStatusChange = (commentId, value) => {
        const updatedComments = comments.map(comment => {
            if (comment.id !== commentId) return comment;
            if (comment.status === value) {
                return { ...comment, status: undefined };
            }
            return { ...comment, status: value };
        });
        persist(updatedComments, `Change status of comment ${commentId} by ${userId} on term ${resourceId}`);
    };

    return (
        <Paper
            elevation={0}
            style={{ paddingLeft: '1px', background: 'inherit', display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}
        >
            <Box style={{ display: 'flex', alignItems: 'center' }}>
                <hr style={dividerStyle} />
            </Box>

            <List ref={listRef} sx={{ flex: '1 1 auto', minHeight: 0, overflow: 'auto' }}>
                {tree.length === 0 && (
                    <Box
                        sx={{
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textAlign: 'center',
                            color: 'text.secondary',
                            gap: 1,
                            py: 4
                        }}
                    >
                        <ForumOutlinedIcon sx={{ fontSize: 32, opacity: 0.5 }} />
                        <Typography variant="body1" color="text.secondary">
                            No comments yet
                        </Typography>
                        <Typography variant="body2" color="text.disabled">
                            Be the first to start the discussion
                        </Typography>
                    </Box>
                )}
                {tree.map(node => (
                    <CommentNode
                        key={node.id}
                        node={node}
                        depth={0}
                        users={users}
                        isMobile={isMobile}
                        onReply={handleReply}
                        onVote={handleVote}
                        onReact={handleReact}
                        onStatusChange={handleStatusChange}
                        currentUser={userId}
                        collapsedIds={collapsedIds}
                        toggleCollapsed={toggleCollapsed}
                        replyingId={replyingId}
                        setReplyingId={setReplyingId}
                    />
                ))}
            </List>

            <Box style={{ position: 'relative', display: 'flex', flexDirection: 'column', marginTop: 'auto', flexShrink: 0 }}>
                <CommentEditor
                    inputRef={textFieldRef}
                    hidden={replyingId !== null}
                    value={topLevelMention.text}
                    onChange={topLevelMention.handleTextChange}
                    onKeyDown={topLevelMention.handleKeyDown}
                    onFormat={topLevelMention.applyFormat}
                    expanded={topLevelMention.expanded}
                    onExpandedChange={topLevelMention.setExpanded}
                    title="New comment"
                    placeholder={"Add a comment\nmention a user by typing '@' and their name"}
                    textFieldProps={{ rows: 4, variant: 'outlined', style: { paddingRight: '1px' } }}
                    actionsInside
                    actions={
                        <Button
                            variant="contained"
                            style={{
                                ...buttonStyle,
                                backgroundColor: topLevelMention.text.trim() ? theme.palette.secondary.main : theme.palette.action.disabledBackground
                            }}
                            onClick={handleTopLevelSubmit}
                            disabled={!topLevelMention.text.trim()}
                        >
                            Add
                        </Button>
                    }
                />
                <MentionPopper
                    anchorEl={topLevelMention.anchorEl}
                    filteredUsers={topLevelMention.filteredUsers}
                    onSelect={topLevelMention.handleMentionSelect}
                />
            </Box>
        </Paper>
    );
};

const mapStateToProps = state => ({
    user: state.auth.user
});

CommentsSection.propTypes = {
    user: PropTypes.oneOfType([PropTypes.object, PropTypes.number]),
    resourceId: PropTypes.string.isRequired,
    comments: PropTypes.array.isRequired,
    handleSaveDiscussion: PropTypes.func.isRequired
};

export default connect(mapStateToProps)(CommentsSection);
