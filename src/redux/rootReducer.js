import { combineReducers } from 'redux';
import { persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';

import authReducer from './reducers/auth';
import ResourceRelationModelReducer from './reducers/resourceRelationModel';
import globalUIReducer from './reducers/globaUI';

const authPersistConfig = { key: 'auth', storage, whitelist: ['redirectRoute'] };

const createRootReducer = () =>
    combineReducers({
        auth: persistReducer(authPersistConfig, authReducer),
        ResourceRelationModelReducer,
        globalUIReducer
    });

export default createRootReducer;
