import { Experimental_CssVarsProvider } from '@mui/material/styles';
import { detect } from 'detect-browser';
import DefaultLayout from 'Layout/DefaultLayout';
import PropTypes from 'prop-types';
import React, { Component, Suspense } from 'react';
import { withCookies } from 'react-cookie';
import { renderRoutes } from 'react-router-config';
import { Router, Switch } from 'react-router-dom';
import { Alert } from 'reactstrap';
import theme from 'styledComponents/theme';
import { VocabularySurveyBanner } from 'VocabularySurveyBanner';
import './assets/scss/CustomBootstrap.scss';
import { InstallBanner } from './InstallBanner';
import routes from './routes.config';

class App extends Component {
    constructor(props) {
        super(props);

        const browser = detect();

        this.state = {
            showBrowserWarning: false
        };

        if (browser?.name === 'ie') {
            this.state.showBrowserWarning = true;
        }
    }

    render() {

        return (
            <Router history={this.props.history}>
                <Experimental_CssVarsProvider theme={theme} defaultMode="system">
                    {/*<ScrollToTop>*/}
                    <DefaultLayout>
                        {this.state.showBrowserWarning && (
                            <Alert color="danger" style={alertStyle} className="text-center">
                                <strong>Outdated browser</strong> You are using Internet Explorer which is not supported. Please upgrade your browser
                                for the best experience
                            </Alert>
                        )}
                        {/* Suspense is used for when the component is lazy loaded */}
                        <InstallBanner />
                        <VocabularySurveyBanner />
                        <Suspense fallback={<div className="mt-5 mb-2 text-center">Loading...</div>}>
                            <Switch>{renderRoutes(routes)}</Switch>
                        </Suspense>
                    </DefaultLayout>
                </Experimental_CssVarsProvider>
            </Router>
        );
    }
}

App.propTypes = {
    history: PropTypes.object
};

export default withCookies(App);

// local scope styles

const alertStyle = {
    borderRadius: '0',
    marginTop: '-30px',
    marginBottom: '30px'
};
