import blob from 'react-native-blob-util';

// Only pass paths created by our picker, downloader or renderer here.
// The picker copies the original document into the app's cache.
export async function discardReceiptCopy(uri: string) {
  if (!uri || !/^(file:\/\/|\/)/.test(uri)) return;
  const path = uri.replace(/^file:\/\//, '');
  const directory = blob.fs.dirs.CacheDir;
  if (!directory || !path.startsWith(directory + '/')) return;
  const name = path.slice(directory.length + 1);
  if (!/^(?:trakio-pdf-[^/]+\.png|(?:trakio-)?receipt-[^/]+\.pdf)$/.test(name))
    return;
  await blob.fs.unlink(path).catch(() => {});
}

let download = 0;
export async function downloadReceipt(uri: string) {
  const path = `${
    blob.fs.dirs.CacheDir
  }/trakio-receipt-${Date.now()}-${++download}.pdf`;
  try {
    const result = await blob.config({path}).fetch('GET', uri);
    if (result.info().status !== 200) throw new Error('Could not download PDF');
    return path;
  } catch (error) {
    await discardReceiptCopy(path);
    throw error;
  }
}
