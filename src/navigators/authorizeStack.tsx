import {RouteProp, useRoute} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import React, {useEffect} from 'react';
import {useAuth} from '../providers/AuthProvider';
import {markChatRead} from '../features/chat/security/readReceipts';
import socket from '../utils/socket';
import {StatusBar} from 'react-native';
import {useTheme} from '../providers/ThemeContext';
import ExportData from '../screens/action/exportData';
import UpdatePassword from '../screens/action/updatePassword';
import QuickAddExpense from '../screens/addExpense/QuickAddExpenseScreen';
import FriendChatScreen from '../screens/chat/friendChat';
import ChatAccess from '../screens/chat/ChatAccess';
import Activity from '../screens/activity/Activity';
import AddMembers from '../screens/groups/AddMembers';
import Group from '../screens/groups/Group';
import GroupSettings from '../screens/groups/GroupSettings';
import EditExpense from '../screens/money/EditExpense';
import Money from '../screens/money/Money';
import MoneyCategory from '../screens/money/MoneyCategory';
import Profile from '../screens/profile/Profile';
import BlockedUsers from '../screens/profile/BlockedUsers';
import ExpenseDetail from '../screens/split/ExpenseDetail';
import SplitFlow from '../screens/split/SplitFlow';
import {Period, Spend} from '../services/moneyApi';
import {Entry} from '../services/splitApi';
import MainTabs from './MainTabs';

export type AuthorizeNavigationStackList = {
  Tabs: undefined;
  Group: {groupId: string};
  GroupSettings: {groupId: string};
  AddMembers: {groupId: string};
  /** A new split, an edit (editId), or a personal expense (personal). */
  NewSplit:
    | {
        groupId?: string;
        friendIds?: string[];
        editId?: string;
        personal?: boolean;
        /** What it was for and its category icon, from a chat's ideas. */
        note?: string;
        kind?: string;
      }
    | undefined;
  /** An expense by id, or a payment passed whole (payments have no page of their own on the server). */
  ExpenseDetail: {splitId: string} | {payment: Entry};
  Profile: undefined;
  Activity: undefined;
  BlockedUsers: undefined;
  Money: {tab?: 'over' | 'list' | 'report'} | undefined;
  /** One category in My money; also where a budget reminder leads. */
  MoneyCategory: {categoryId: number; period?: Period};
  /** A personal expense, from the list in My money. */
  EditExpense: {spend: Spend};
  /** Everything with one person: splits, payments and messages, as a chat. */
  FriendChat: {id: string; name?: string; photo?: string | null};
  UpdatePassword: undefined;
  ExportData: Period | undefined;
  QuickAddExpense: undefined;
};

export type AuthorizeNavigationProp<
  RouteName extends keyof AuthorizeNavigationStackList,
> = RouteProp<AuthorizeNavigationStackList, RouteName>;

const Stack = createStackNavigator<AuthorizeNavigationStackList>();

const ReadFriendChat = () => {
  const {params} = useRoute<RouteProp<AuthorizeNavigationStackList, 'FriendChat'>>();
  const {user} = useAuth();
  useEffect(() => {
    const mark = () => {markChatRead(user.userId, params.id).catch(() => {});};
    mark();
    const received = (message: {senderId?: string}) => {if (message.senderId === params.id) mark();};
    socket.on('receive-message', received);
    return () => {socket.off('receive-message', received);};
  }, [user.userId, params.id]);
  return <FriendChatScreen />;
};
const ProtectedFriendChat = () => <ChatAccess><ReadFriendChat /></ChatAccess>;

const AuthorizeNavigation = () => {
  const {t} = useTheme();
  return (
    <>
      <StatusBar
        barStyle={t.dark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: {backgroundColor: t.bg},
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="Tabs" component={MainTabs} />
        <Stack.Screen name="Group" component={Group} />
        <Stack.Screen name="GroupSettings" component={GroupSettings} />
        <Stack.Screen
          name="AddMembers"
          component={AddMembers}
          options={{animation: 'slide_from_bottom'}}
        />
        <Stack.Screen
          name="NewSplit"
          component={SplitFlow}
          options={{animation: 'slide_from_bottom'}}
        />
        <Stack.Screen name="ExpenseDetail" component={ExpenseDetail} />
        <Stack.Screen
          name="Profile"
          component={Profile}
          options={{animation: 'slide_from_bottom'}}
        />
        <Stack.Screen
          name="Money"
          component={Money}
          options={{animation: 'slide_from_bottom'}}
        />
        <Stack.Screen name="MoneyCategory" component={MoneyCategory} />
        <Stack.Screen
          name="EditExpense"
          component={EditExpense}
          options={{animation: 'slide_from_bottom'}}
        />
        <Stack.Screen name="BlockedUsers" component={BlockedUsers} />
        <Stack.Screen name="FriendChat" component={ProtectedFriendChat} />
        <Stack.Screen name="Activity" component={Activity} />
        <Stack.Screen name="UpdatePassword" component={UpdatePassword} />
        <Stack.Screen name="ExportData" component={ExportData} />
        <Stack.Screen name="QuickAddExpense" component={QuickAddExpense} />
      </Stack.Navigator>
    </>
  );
};

export default AuthorizeNavigation;
