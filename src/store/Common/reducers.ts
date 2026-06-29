import { combineReducers } from 'redux';
import { Map } from 'immutable';

const initialMap = {
  unreadCount: 0,
};

function common(state = Map(initialMap), action) {
  switch (action.type) {
    case 'SET_UNREAD_COUNT':
      return state.set('unreadCount', action.payload);
    default:
      return state;
  }
}

export default combineReducers({ common });
