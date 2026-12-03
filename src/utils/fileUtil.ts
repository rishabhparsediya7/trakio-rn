import AsyncStorage from '@react-native-async-storage/async-storage';
import {Platform, Share} from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';

/**
 * Downloads a file from the API with the signed-in person's token and opens
 * it. On Android it opens in a viewer app (share from there); on iOS the
 * share sheet takes the file directly.
 */
export const downloadAndOpen = async (
  path: string,
  fileName: string,
  mime: string,
) => {
  const token = await AsyncStorage.getItem('token');
  if (!token) {throw new Error('Not signed in');}
  const target = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${fileName}`;
  const resp = await ReactNativeBlobUtil.config({
    path: target,
    fileCache: true,
  }).fetch('GET', `${process.env.BASE_URL}${path}`, {
    Authorization: `Bearer ${token}`,
  });
  if (resp.info().status >= 400) {
    throw new Error(`Server responded with status ${resp.info().status}`);
  }
  if (Platform.OS === 'android') {
    await ReactNativeBlobUtil.android.actionViewIntent(resp.path(), mime);
  } else {
    await Share.share({url: resp.path(), title: fileName});
  }
};

/** A PDF of your spending, filtered like the expense list (query string). */
export const generateAndShareExpenseReport = (filterQuery: string) =>
  downloadAndOpen(
    `/api/expense/generate-report?${filterQuery}`,
    `Trakio-report-${Date.now()}.pdf`,
    'application/pdf',
  );

/** A group's expenses and payments as a spreadsheet. */
export const exportGroupCsv = (groupId: string, name: string) =>
  downloadAndOpen(
    `/api/group/${groupId}/export`,
    `${name.replace(/[^\w-]+/g, '-')}-${Date.now()}.csv`,
    'text/csv',
  );
