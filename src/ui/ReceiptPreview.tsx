import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  NativeModules,
  Platform,
  View,
} from 'react-native';
import {useTokens} from '../providers/ThemeContext';
import {Button, Icon, T, Tap} from './index';

export type ReceiptSource = {uri: string; type: string};

async function localPdfPath(uri: string): Promise<string> {
  if (!/^https?:/i.test(uri)) return uri.replace(/^file:\/\//, '');
  const {default: blob} = await import('react-native-blob-util');
  return (
    await blob.config({fileCache: true, appendExt: 'pdf'}).fetch('GET', uri)
  ).path();
}

/** A receipt preview shared by the split editor and expense details. */
export const ReceiptImagePreview = ({
  visible,
  uri,
  type,
  onClose,
  onReplace,
  onError,
}: {
  visible: boolean;
  uri: string;
  type: string;
  onClose: () => void;
  onError?: () => void;
  onReplace?: () => void;
}) => {
  const t = useTokens();
  const pdf = type === 'application/pdf';
  const [path, setPath] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageUri, setPageUri] = useState('');
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!visible || !pdf) return;
    let active = true;
    setPath('');
    setPageUri('');
    setPage(0);
    setPageCount(0);
    setError(false);
    if (Platform.OS !== 'android' || !NativeModules.TrakioMedia) {
      setError(true);
      return;
    }
    localPdfPath(uri)
      .then(async file => ({
        file,
        count: await NativeModules.TrakioMedia.pdfPageCount(file),
      }))
      .then(({file, count}) => {
        if (active) {
          setPath(file);
          setPageCount(count);
        }
      })
      .catch(() => {
        if (active) {
          setError(true);
          onError?.();
        }
      });
    return () => {
      active = false;
    };
  }, [visible, pdf, uri]);
  useEffect(() => {
    if (!visible || !pdf || !path) return;
    let active = true;
    setPageUri('');
    NativeModules.TrakioMedia.renderPdfPage(path, page)
      .then((result: string) => {
        if (active) setPageUri(result);
      })
      .catch(() => {
        if (active) {
          setError(true);
          onError?.();
        }
      });
    return () => {
      active = false;
    };
  }, [visible, pdf, path, page]);
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: t.scrim,
          padding: 20,
          justifyContent: 'center',
        }}>
        <Tap
          accessibilityLabel="Close receipt"
          onPress={onClose}
          style={{
            alignSelf: 'flex-end',
            width: 48,
            height: 48,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="close" color="#fff" />
        </Tap>
        {pdf ? (
          <View style={{flex: 1, justifyContent: 'center', gap: 12}}>
            {error ? (
              <T v="body" color="#fff" style={{textAlign: 'center'}}>
                Could not display this PDF
              </T>
            ) : pageUri ? (
              <Image
                source={{uri: pageUri}}
                resizeMode="contain"
                style={{width: '100%', flex: 1}}
              />
            ) : (
              <ActivityIndicator color="#fff" size="large" />
            )}
            {pageCount > 0 && !error ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                <Tap
                  accessibilityLabel="Previous page"
                  disabled={page === 0}
                  onPress={() => setPage(p => p - 1)}
                  style={{padding: 12}}>
                  <T v="bodySemi" color={page === 0 ? t.muted : '#fff'}>
                    Previous
                  </T>
                </Tap>
                <T v="label" color="#fff">
                  {page + 1} / {pageCount}
                </T>
                <Tap
                  accessibilityLabel="Next page"
                  disabled={page >= pageCount - 1}
                  onPress={() => setPage(p => p + 1)}
                  style={{padding: 12}}>
                  <T
                    v="bodySemi"
                    color={page >= pageCount - 1 ? t.muted : '#fff'}>
                    Next
                  </T>
                </Tap>
              </View>
            ) : null}
          </View>
        ) : (
          <Image
            source={{uri}}
            resizeMode="contain"
            style={{width: '100%', flex: 1}}
          />
        )}
        {onReplace ? (
          <Button label="Replace receipt" tone="tonal" onPress={onReplace} />
        ) : null}
      </View>
    </Modal>
  );
};
