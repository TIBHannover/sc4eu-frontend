import React from 'react';
import { Link as MaterialLink, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import ROUTES from 'constants/routes';
import { history } from 'store';

/** Text of the terms and conditions the user accepts (register dialog and "acceptTerms" page). */
const TermsText = () => {
    const theme = useTheme();
    const linkProps = { underline: 'hover', target: '_blank', rel: 'noopener noreferrer', sx: { color: theme.palette.primary.main } };
    return (
        <Typography>
            I accept the{' '}
            <MaterialLink {...linkProps} href={history.createHref({ pathname: ROUTES.TERMS_OF_USE })}>
                Special Conditions VDST
            </MaterialLink>
            , and agree to the processing of my personal data provided here by Technische Informationsbibliothek (TIB). In accordance with the{' '}
            <MaterialLink {...linkProps} href={history.createHref({ pathname: ROUTES.DATA_POLICY })}>
                data protection declaration
            </MaterialLink>{' '}
            as well as the {/* a static file from public/, not a router route: no history basename */}
            <MaterialLink {...linkProps} href={`${process.env.REACT_APP_PUBLIC_URL}VDST_Info_Sheet.pdf`}>
                info sheet data protection
            </MaterialLink>
            , the data is processed exclusively by TIB in order to provide services of our platform.
        </Typography>
    );
};

export default TermsText;
