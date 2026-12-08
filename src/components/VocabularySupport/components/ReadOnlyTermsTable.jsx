import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import { MaterialReactTable, useMaterialReactTable } from 'material-react-table';
import { Alert, Box, Typography, useMediaQuery, useTheme } from '@mui/material';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';

import { ToolbarNavBar } from './ToolbarNavBar';
import { LARGE_SCREEN_SIZE } from '../../../styledComponents/styledComponents';

const MAX_CELL_LENGTH = 30;

const VARIANTS = {
    agreed: {
        Icon: TaskAltOutlinedIcon,
        emptyTitle: 'There are no accepted terms yet.',
        emptyText: 'Start a consensus and build your defined vocabulary of definitions.',
        infoTitle: 'Agreed vocabulary.',
        infoText: 'These terms have passed consensus: they are final and read-only. Click a term to see its details and discussion.',
        dateHeader: 'Agreed on'
    },
    removed: {
        Icon: DeleteOutlineOutlinedIcon,
        emptyTitle: 'No terms have been removed.',
        emptyText: 'Terms deleted from the vocabulary are kept here.',
        infoTitle: 'Removed terms.',
        infoText: 'These terms were deleted from the vocabulary and are kept for reference. They are read-only.',
        dateHeader: 'Removed on'
    }
};

const EllipsisCell = ({ value }) => (
    <span title={value} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {value && value.length > MAX_CELL_LENGTH ? `${value.slice(0, MAX_CELL_LENGTH)}...` : value}
    </span>
);
EllipsisCell.propTypes = { value: PropTypes.string };

const EmptyTerms = ({ Icon, title, text }) => (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, p: 4, textAlign: 'center' }}>
        <Icon fontSize="large" color="disabled" />
        <Typography variant="body1">{title}</Typography>
        <Typography variant="body2" color="text.secondary">
            {text}
        </Typography>
    </Box>
);
EmptyTerms.propTypes = { Icon: PropTypes.elementType.isRequired, title: PropTypes.string.isRequired, text: PropTypes.string.isRequired };

/**
 * Read-only table of terms: the agreed ones (status `accept`) or the removed ones (`variant="removed"`).
 * Row click opens the term details via `onTermSelect`; without it the rows are not clickable.
 */
const ReadOnlyTermsTable = ({ terms, isLoading, onTermSelect, onOpenTimeline, variant = 'agreed' }) => {
    const theme = useTheme();
    const isMobileScreen = useMediaQuery(`(max-width:${LARGE_SCREEN_SIZE})`);
    const texts = VARIANTS[variant];

    const columnVisibility = useMemo(() => (isMobileScreen ? { altLabel: false, description: false } : {}), [isMobileScreen]);

    const columns = useMemo(
        () => [
            { accessorKey: 'label', header: 'Term', size: 150 },
            {
                accessorKey: 'altLabel',
                header: 'Alternative Labels',
                size: 150,
                Cell: ({ cell }) => <EllipsisCell value={[].concat(cell.getValue() || []).join(', ')} />
            },
            { accessorKey: 'description', header: 'Description', size: 300, Cell: ({ cell }) => <EllipsisCell value={cell.getValue()} /> },
            {
                accessorKey: 'modified',
                header: texts.dateHeader,
                size: 120,
                Cell: ({ cell }) => (cell.getValue() ? new Date(cell.getValue()).toLocaleDateString() : '')
            }
        ],
        [texts]
    );

    const table = useMaterialReactTable({
        columns,
        data: terms,
        getRowId: row => row.identifier,
        initialState: { sorting: [{ id: 'label', desc: false }], density: 'compact', pagination: { pageSize: 10, pageIndex: 0 } },
        enableDensityToggle: false,
        enableFullScreenToggle: false,
        enableHiding: false,
        muiTableProps: { sx: { tableLayout: 'fixed' } },
        enableGlobalFilter: true,
        enableColumnFilters: false,
        muiPaginationProps: { rowsPerPageOptions: [], showRowsPerPage: false },
        renderTopToolbarCustomActions: () => (
            <ToolbarNavBar
                isMobileScreen={isMobileScreen}
                items={[
                    {
                        key: 'timeline',
                        icon: <HistoryOutlinedIcon fontSize="small" />,
                        label: 'Timeline',
                        tooltip: 'View this vocabulary history of changes',
                        colorRole: 'secondary',
                        onClick: onOpenTimeline
                    }
                ]}
            />
        ),
        renderEmptyRowsFallback: () => <EmptyTerms Icon={texts.Icon} title={texts.emptyTitle} text={texts.emptyText} />,
        state: { isLoading, columnVisibility },
        muiTableBodyRowProps: ({ row }) => (onTermSelect ? { onClick: () => onTermSelect(row.original.identifier), sx: { cursor: 'pointer' } } : {}),
        mrtTheme: () => ({ baseBackgroundColor: theme.palette.surface.containerLow })
    });

    return (
        <>
            <Alert severity="info" variant="outlined" sx={{ mb: 1 }}>
                <b>{texts.infoTitle}</b> {texts.infoText}
            </Alert>
            <MaterialReactTable table={table} muiTableContainerProps={{ sx: { width: '50%', maxWidth: '50vw', overflowX: 'auto' } }} />
        </>
    );
};

ReadOnlyTermsTable.propTypes = {
    terms: PropTypes.arrayOf(PropTypes.object).isRequired,
    isLoading: PropTypes.bool,
    onTermSelect: PropTypes.func,
    onOpenTimeline: PropTypes.func.isRequired,
    variant: PropTypes.oneOf(Object.keys(VARIANTS))
};

export default ReadOnlyTermsTable;
