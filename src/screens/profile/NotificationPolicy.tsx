import React, {useEffect, useState} from 'react';
import {View, Switch} from 'react-native';
import api from '../../services/api';
import {SettingRow, T, useSnack} from '../../ui';

const columns = ['in_app', 'push', 'email'] as const;
type Channel = (typeof columns)[number];
type Rule = {event: string; channel: Channel; enabled: boolean};
type Matrix = {
  canEdit: boolean;
  events: Record<string, {label: string; channels: Channel[]}>;
  overrides: Rule[];
};
type Log = {
  id: string;
  event: string;
  userId: string;
  channel: string;
  status: string;
  reason?: string;
  attempts: number;
  createdAt: string;
};

export default function NotificationPolicy() {
  const [matrix, setMatrix] = useState<Matrix | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const say = useSnack();
  useEffect(() => {
    let active = true;
    api
      .get('/api/notifications/policy')
      .then(r => {
        if (active) setMatrix(r.data.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  if (!matrix?.canEdit) return null;
  async function change(rule: Rule) {
    if (busy) return;
    setBusy(true);
    try {
      await api.patch('/api/notifications/policy', rule);
      setMatrix(
        previous =>
          previous && {
            ...previous,
            overrides: [
              ...previous.overrides.filter(
                o => o.event !== rule.event || o.channel !== rule.channel,
              ),
              rule,
            ],
          },
      );
    } catch {
      say('Could not update the policy');
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    try {
      const r = await api.get('/api/notifications/deliveries');
      setLogs(r.data.data);
    } catch {
      say('Could not load delivery history');
    }
  }
  return (
    <>
      <SettingRow
        first={false}
        title="Notification policies"
        hint="Administrator · applies to all accounts"
        onPress={() => {
          setOpen(!open);
          if (!open) refresh();
        }}
      />
      {open && (
        <>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <View style={{flex: 2}}>
              <T>Action</T>
            </View>
            {['Inbox', 'Push', 'Email'].map(c => (
              <View key={c} style={{flex: 1}}>
                <T>{c}</T>
              </View>
            ))}
          </View>
          {Object.entries(matrix.events).map(([event, policy]) => (
            <View
              key={event}
              style={{flexDirection: 'row', alignItems: 'center'}}>
              <View style={{flex: 2}}>
                <T>{policy.label}</T>
              </View>
              {columns.map(channel => (
                <View key={channel} style={{flex: 1, alignItems: 'center'}}>
                  {policy.channels.includes(channel) ? (
                    <Switch
                      accessibilityLabel={policy.label + ' ' + channel}
                      disabled={busy}
                      value={
                        matrix.overrides.find(
                          o => o.channel === channel && o.event === event,
                        )?.enabled ?? true
                      }
                      onValueChange={enabled =>
                        change({event, channel, enabled})
                      }
                    />
                  ) : (
                    <T>—</T>
                  )}
                </View>
              ))}
            </View>
          ))}
          <T>
            Security codes, external invitations and reminders to invited
            contacts use transactional email.
          </T>
          <SettingRow
            title="Recent deliveries"
            hint="Refresh the latest 100 records"
            onPress={refresh}
          />
          {logs.map(log => (
            <View key={log.id}>
              <T>
                {matrix.events[log.event]?.label ?? log.event} · {log.channel} ·{' '}
                {log.status}
              </T>
              <T>
                {new Date(log.createdAt).toLocaleString()} · {log.userId} ·
                Attempts {log.attempts}
                {log.reason ? ' · ' + log.reason : ''}
              </T>
            </View>
          ))}
        </>
      )}
    </>
  );
}
