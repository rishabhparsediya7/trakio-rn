import AsyncStorage from '@react-native-async-storage/async-storage';

const key = (user: string) => `trakio.chat.read.${user}`;
export async function readChatTimes(
  user: string,
): Promise<Record<string, number>> {
  try {
    return JSON.parse((await AsyncStorage.getItem(key(user))) || '{}');
  } catch {
    return {};
  }
}
export async function markChatRead(user: string, friend: string) {
  const times = await readChatTimes(user);
  times[friend] = Date.now();
  await AsyncStorage.setItem(key(user), JSON.stringify(times));
}
