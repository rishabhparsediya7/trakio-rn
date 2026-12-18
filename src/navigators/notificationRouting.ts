import {createNavigationContainerRef} from '@react-navigation/native';

/** Lets code outside screens (notification taps) navigate. */
export const navigationRef = createNavigationContainerRef<any>();

type Data = Record<string, unknown> | undefined;

// A tap can arrive before the app has signed in or drawn its first screen.
let pending: Record<string, string> | null = null;

const ready = () =>
  navigationRef.isReady() &&
  (navigationRef.getRootState()?.routeNames ?? []).includes('Tabs');

/** Opens the screen a notification is about: now, or as soon as the app can. */
export function openFromNotification(data: Data) {
  if (!data) {
    return;
  }
  const d: Record<string, string> = {};
  Object.entries(data).forEach(([k, v]) => (d[k] = String(v)));
  if (ready()) {
    route(d);
  } else {
    pending = d;
  }
}

/** Runs a tap that came in before the app was ready. */
export function flushPendingNotification() {
  if (pending && ready()) {
    const d = pending;
    pending = null;
    route(d);
  }
}

function route(d: Record<string, string>) {
  const nav = navigationRef;
  if (d.splitExpenseId) {
    nav.navigate('ExpenseDetail', {splitId: d.splitExpenseId});
  } else if (d.groupId) {
    nav.navigate('Group', {groupId: d.groupId});
  } else if (d.type === 'budget') {
    // Back from the category leads to My money, not to where you were.
    nav.navigate('Money');
    if (d.categoryId) {
      nav.navigate('MoneyCategory', {categoryId: Number(d.categoryId)});
    }
  } else if (d.type === 'splink_request') {
    nav.navigate('Tabs', {screen: 'Friends'});
  } else if (d.type === 'settlement' && d.friendId) {
    nav.navigate('FriendChat', {id: d.friendId});
  } else if (
    ['chat_message', 'reminder', 'splink_response'].includes(d.type) &&
    d.senderId
  ) {
    nav.navigate('FriendChat', {id: d.senderId});
  } else if (d.type?.startsWith('expense_')) {
    // A deleted expense has no page; its entry is in Activity.
    nav.navigate('Tabs', {screen: 'Activity'});
  }
}
