import React from 'react';
import {NativeModules, Platform} from 'react-native';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import {ReceiptImagePreview} from '../src/ui/ReceiptPreview';
import {Tap} from '../src/ui';

const mockUnlink = jest.fn();
const mockFetch = jest.fn();
jest.mock('react-native-blob-util', () => ({
  fs: {dirs: {CacheDir: '/cache'}, unlink: (path: string) => mockUnlink(path)},
  config: ({path}: {path: string}) => ({fetch: () => mockFetch(path)}),
}));
jest.mock('../src/providers/ThemeContext', () => ({useTokens: () => ({})}));
jest.mock('../src/ui', () => ({
  T: 'T',
  Tap: 'Tap',
  Icon: 'Icon',
  Button: 'Button',
}));

const renderPage = jest.fn();
let view: ReactTestRenderer;
beforeEach(() => {
  jest.replaceProperty(Platform, 'OS', 'android');
  NativeModules.TrakioMedia = {
    pdfPageCount: jest.fn().mockResolvedValue(2),
    renderPdfPage: renderPage,
  };
  renderPage.mockImplementation(
    async (_: string, page: number) =>
      'file:///cache/trakio-pdf-' + page + '.png',
  );
  mockUnlink.mockResolvedValue(undefined);
  mockFetch.mockResolvedValue({info: () => ({status: 200})});
});
afterEach(() => {
  act(() => view.unmount());
  delete NativeModules.TrakioMedia;
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

async function open(uri = 'https://example.invalid/receipt') {
  await act(async () => {
    view = create(
      <ReceiptImagePreview
        visible
        uri={uri}
        type="application/pdf"
        onClose={jest.fn()}
      />,
    );
  });
}

test('changing pages removes old renders and closing removes the downloaded receipt', async () => {
  await open();
  const path = mockFetch.mock.calls[0][0];
  expect(renderPage).toHaveBeenCalledWith(path, 0);
  expect(mockUnlink).not.toHaveBeenCalled();
  await act(async () => {
    view.root
      .findAllByType(Tap)
      .find(t => t.props.accessibilityLabel === 'Next page')!
      .props.onPress();
  });
  expect(mockUnlink).toHaveBeenCalledWith('/cache/trakio-pdf-0.png');
  expect(mockUnlink).not.toHaveBeenCalledWith(path);
  await act(async () => {
    view.unmount();
  });
  expect(mockUnlink).toHaveBeenCalledWith('/cache/trakio-pdf-1.png');
  expect(mockUnlink).toHaveBeenCalledWith(path);
});

test('the preview leaves the editor’s PDF available for upload even when rendering finishes late', async () => {
  let complete!: (path: string) => void;
  renderPage.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        complete = resolve;
      }),
  );
  await open('file:///cache/receipt-picked.pdf');
  await act(async () => {
    view.unmount();
  });
  await act(async () => {
    complete('file:///cache/trakio-pdf-late.png');
  });
  expect(mockFetch).not.toHaveBeenCalled();
  expect(mockUnlink.mock.calls).toEqual([['/cache/trakio-pdf-late.png']]);
});

test('a failed download removes the incomplete PDF without rendering', async () => {
  mockFetch.mockResolvedValueOnce({info: () => ({status: 403})});
  await open();
  expect(mockUnlink).toHaveBeenCalledWith(mockFetch.mock.calls[0][0]);
  expect(renderPage).not.toHaveBeenCalled();
});
