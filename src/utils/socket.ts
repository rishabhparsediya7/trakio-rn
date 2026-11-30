// socket.ts
import {io} from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {BASE_URL} from '@env';
import api from '../services/api';

const socket = io(BASE_URL, {
  transports: ['websocket'],
  autoConnect: false,
  // Read on every (re)connect so a refreshed token is always used. The server
  // takes the user's identity from this token.
  auth: cb => {
    AsyncStorage.getItem('token')
      .then(token => cb({token}))
      .catch(() => cb({}));
  },
});

let refreshing = false;

// socket.io does not retry after the server rejects the token. Any API call
// makes the axios layer refresh an expired token, then we connect again.
socket.on('connect_error', async error => {
  if (error.message !== 'TOKEN_EXPIRED' || refreshing) {
    return;
  }
  refreshing = true;
  try {
    await api.get('/api/users/me');
    socket.connect();
  } catch (e) {
    console.log('Socket token refresh failed');
  } finally {
    refreshing = false;
  }
});

export default socket;
