import React, {useEffect, useRef, useState} from 'react';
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

import {discardReceiptCopy, downloadReceipt} from '../services/receiptCache';

/** A receipt preview shared by the split editor and expense details. */
const Preview = ({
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
  const report = useRef(onError);
  report.current = onError;

  useEffect(() => {
    if (!visible || !pdf) return;
    let active = true;
    let downloaded: string | undefined;
    const load = async () => {
      if (Platform.OS !== 'android' || !NativeModules.TrakioMedia) {
        throw new Error('PDF viewer unavailable');
      }
      if (/^https?:/i.test(uri)) {
        downloaded = await downloadReceipt(uri);
        if (!active) {
          await discardReceiptCopy(downloaded);
          return;
        }
      }
      const file = downloaded ?? uri.replace(/^file:\/\//, '');
      const count = await NativeModules.TrakioMedia.pdfPageCount(file);
      if (active) {
        setPath(file);
        setPageCount(count);
      }
    };
    load().catch(() => {
      if (active) {
        setError(true);
        report.current?.();
      }
    });
    return () => {
      active = false;
      if (downloaded) discardReceiptCopy(downloaded);
    };
  }, [visible, pdf, uri]);

  useEffect(() => {
    if (!visible || !pdf || !path) return;
    let active = true;
    let rendered: string | undefined;
    setPageUri('');
    NativeModules.TrakioMedia.renderPdfPage(path, page)
      .then((result: string) => {
        rendered = result;
        if (active) setPageUri(result);
        else discardReceiptCopy(result);
      })
      .catch(() => {
        if (active) {
          setError(true);
          report.current?.();
        }
      });
    return () => {
      active = false;
      if (rendered) discardReceiptCopy(rendered);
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

// Each open owns its downloads and rendered pages. Never reuse the path
// of a closed preview, even if the same receipt is opened again.
export function ReceiptImagePreview(
  props: React.ComponentProps<typeof Preview>,
) {
  return props.visible ? <Preview key={props.uri} {...props} /> : null;
}
