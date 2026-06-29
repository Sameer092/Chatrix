const setUnreadCount = (count) => (dispatch) => {
  dispatch({ type: 'SET_UNREAD_COUNT', payload: count });
};

export { setUnreadCount };
