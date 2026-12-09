import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/Ionicons';
import { connect } from 'react-redux';
import colors from '@colors';
import { Bold } from '@fonts';
import { wp, hp } from '@utils/utilities';
import Feed from '@routes/Feed';
import ChatList from '@routes/ChatList';
import Groups from '@routes/Groups';
import Notifications from '@routes/Notifications';
import Profile from '@routes/Profile';

const Tab = createBottomTabNavigator();

const ICONS = {
  Feed: ['home', 'home-outline'],
  Chats: ['chatbubbles', 'chatbubbles-outline'],
  Groups: ['people', 'people-outline'],
  Alerts: ['notifications', 'notifications-outline'],
  Me: ['person', 'person-outline'],
};

function MainTabs({ unreadCount }) {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.txtTertiary,
        tabBarStyle: {
          height: hp(8) + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: hp(1),
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
        },
        tabBarIcon: ({ focused, color }) => {
          const pair = ICONS[route.name] || ['ellipse', 'ellipse-outline'];
          return (
            <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
              <Icon name={focused ? pair[0] : pair[1]} size={wp(5.8)} color={color} />
              {route.name === 'Alerts' && unreadCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
                </View>
              ) : null}
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Feed" component={Feed} />
      <Tab.Screen name="Chats" component={ChatList} />
      <Tab.Screen name="Groups" component={Groups} />
      <Tab.Screen name="Alerts" component={Notifications} />
      <Tab.Screen name="Me" component={Profile} />
    </Tab.Navigator>
  );
}

const connectState = (state) => ({
  unreadCount: state.Common.common.get('unreadCount'),
});

export default connect(connectState)(MainTabs);

const styles = StyleSheet.create({
  iconWrap: {
    width: wp(13),
    height: hp(4),
    borderRadius: wp(6),
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.primarySoft,
  },
  badge: {
    position: 'absolute',
    top: -wp(1.5),
    right: -wp(2),
    minWidth: wp(4),
    height: wp(4),
    borderRadius: wp(2),
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: colors.white,
    fontSize: wp(2.4),
    fontWeight: Bold,
  },
});
