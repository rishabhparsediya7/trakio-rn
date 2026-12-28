import React, {useState} from 'react';
import {Linking, PressableProps, View} from 'react-native';
import {REPORT_EMAIL} from '../../constants/legal';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import {Button, Icon, Sheet, T, Tap, firstName} from '../../ui';

export interface ReportTarget {
  person: {id: string; name: string};
  /** Leave out to report the person rather than something they wrote. */
  message?: {
    text: string;
    sentAt: string;
    /** What finds the message on the server. */
    reference: string;
  };
}

const REASONS = [
  'Spam',
  'Harassment or bullying',
  'Hate speech or threats',
  'Sexual content',
  'Scam or impersonation',
  'Something else',
] as const;

type Reason = (typeof REASONS)[number];

const MAX_TEXT = 2000;

const reportBody = (
  {person, message}: ReportTarget,
  reason: Reason,
  reporterId?: string,
) => {
  const lines = [
    `Reason: ${reason}`,
    `Reported person: ${person.name}`,
    `User ID: ${person.id}`,
    `Reported by: ${reporterId ?? 'unknown'}`,
  ];
  if (message) {
    // By character, not code unit: half an emoji can't go in a link.
    const chars = Array.from(message.text);
    const text =
      chars.length > MAX_TEXT
        ? `${chars.slice(0, MAX_TEXT).join('')} [cut]`
        : message.text;
    lines.push(
      '',
      'Message:',
      text,
      '',
      `Sent at: ${message.sentAt}`,
      `Reference: ${message.reference}`,
    );
  }
  lines.push('', 'Anything else we should know:', '');
  return lines.join('\n');
};

/** Reports a person or a message by email. A null target closes it. */
export const ReportSheet = ({
  target,
  onClose,
}: {
  target: ReportTarget | null;
  onClose: () => void;
}) => (
  <Sheet
    visible={!!target}
    onClose={onClose}
    label={
      target?.message
        ? 'Report message'
        : target
        ? `Report ${firstName(target.person.name)}`
        : undefined
    }>
    {target ? <ReportForm target={target} onClose={onClose} /> : null}
  </Sheet>
);

const ReportForm = ({
  target,
  onClose,
}: {
  target: ReportTarget;
  onClose: () => void;
}) => {
  const t = useTokens();
  const {user} = useAuth();
  const [reason, setReason] = useState<Reason | null>(null);
  const [result, setResult] = useState<'opened' | 'failed' | null>(null);
  const name = firstName(target.person.name);
  const body = reason ? reportBody(target, reason, user.userId) : '';

  const openEmail = async () => {
    try {
      // Not canOpenURL: Android answers false unless the manifest lists mailto.
      await Linking.openURL(
        `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(
          `Trakio report: ${reason}`,
        )}&body=${encodeURIComponent(body)}`,
      );
      setResult('opened');
    } catch {
      setResult('failed');
    }
  };

  if (result === 'opened') {
    return (
      <View accessibilityLiveRegion="polite" style={{gap: 18}}>
        <T v="h2" accessibilityRole="header">
          Press Send in your email app
        </T>
        <T v="body" color={t.muted}>
          Your report is filled in there. We only receive it once you send it.
        </T>
        <Button label="Done" onPress={onClose} />
        <Button label="Open email again" tone="plain" onPress={openEmail} />
      </View>
    );
  }

  if (result === 'failed') {
    return (
      <View accessibilityLiveRegion="polite" style={{gap: 18}}>
        <T v="h2" accessibilityRole="header">
          Could not open an email app
        </T>
        <T v="body" color={t.muted}>
          Press and hold to copy the address and the report, then send them from
          any email account.
        </T>
        <T v="bodySemi" selectable>
          {REPORT_EMAIL}
        </T>
        <T v="label" selectable>
          {body}
        </T>
        <Button label="Try again" onPress={openEmail} />
        <Button label="Close" tone="plain" onPress={onClose} />
      </View>
    );
  }

  return (
    <>
      <T v="h2" accessibilityRole="header">
        {target.message ? `Report ${name}’s message` : `Report ${name}`}
      </T>
      <View accessibilityRole="radiogroup" accessibilityLabel="Reason">
        {REASONS.map(option => (
          <Tap
            key={option}
            scaleTo={0.98}
            accessibilityRole="radio"
            accessibilityLabel={option}
            accessibilityState={{checked: reason === option}}
            onPress={() => setReason(option)}
            style={{
              minHeight: 48,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
            <T v={reason === option ? 'bodySemi' : 'body'}>{option}</T>
            {reason === option ? (
              <Icon name="check" size={20} weight={2.6} color={t.brand} />
            ) : null}
          </Tap>
        ))}
      </View>
      <T v="label" color={t.muted}>
        {target.message
          ? `This opens your email app with a readable copy of the message, so our team can review it. ${name} is not told.`
          : `This opens your email app with the report filled in. To report one message, press and hold it in the chat. ${name} is not told.`}
      </T>
      <Button
        label="Continue in email"
        disabled={!reason}
        onPress={openEmail}
      />
    </>
  );
};

/** Pressable props that report a message on a long press or by screen reader. */
export const reportOnHold = (onReport: () => void): PressableProps => ({
  onLongPress: onReport,
  accessibilityHint: 'Press and hold to report this message',
  accessibilityActions: [{name: 'report', label: 'Report message'}],
  onAccessibilityAction: e => {
    if (e.nativeEvent.actionName === 'report') {
      onReport();
    }
  },
});

/** The Report button and its sheet, for one person. */
export const ReportPerson = ({person}: {person: ReportTarget['person']}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Report" tone="danger" onPress={() => setOpen(true)} />
      <ReportSheet
        target={open ? {person} : null}
        onClose={() => setOpen(false)}
      />
    </>
  );
};
