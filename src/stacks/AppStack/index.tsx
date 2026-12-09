import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MainTabs from '@stacks/MainTabs';
import UserProfile from '@routes/UserProfile';
import EditProfile from '@routes/EditProfile';
import Settings from '@routes/Settings';
import Friends from '@routes/Friends';
import Search from '@routes/Search';
import Chat from '@routes/Chat';
import GroupChat from '@routes/GroupChat';
import CreateGroup from '@routes/CreateGroup';
import GroupInfo from '@routes/GroupInfo';
import PostDetail from '@routes/PostDetail';
import CreatePost from '@routes/CreatePost';
import ImageViewer from '@routes/ImageViewer';
import SharePost from '@routes/SharePost';
import BlockedUsers from '@routes/BlockedUsers';
import Legal from '@routes/Legal';

const Stack = createNativeStackNavigator();

function AppStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={MainTabs} />
      <Stack.Screen name="UserProfile" component={UserProfile} />
      <Stack.Screen name="EditProfile" component={EditProfile} />
      <Stack.Screen name="Settings" component={Settings} />
      <Stack.Screen name="Friends" component={Friends} />
      <Stack.Screen name="Search" component={Search} />
      <Stack.Screen name="Chat" component={Chat} />
      <Stack.Screen name="GroupChat" component={GroupChat} />
      <Stack.Screen name="CreateGroup" component={CreateGroup} />
      <Stack.Screen name="GroupInfo" component={GroupInfo} />
      <Stack.Screen name="PostDetail" component={PostDetail} />
      <Stack.Screen name="CreatePost" component={CreatePost} />
      <Stack.Screen name="SharePost" component={SharePost} />
      <Stack.Screen name="BlockedUsers" component={BlockedUsers} />
      <Stack.Screen name="Legal" component={Legal} />
      <Stack.Screen name="ImageViewer" component={ImageViewer} options={{ animation: 'fade' }} />
    </Stack.Navigator>
  );
}

export default AppStack;
