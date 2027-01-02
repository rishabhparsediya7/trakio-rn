import React, {useEffect, useState} from 'react';
import api from '../../services/api';
import {SettingRow, useSnack} from '../../ui';

type Channel = 'in_app' | 'push' | 'email';
type Settings = {
  categories: Record<string, Channel[]>;
  overrides: Record<string, Partial<Record<Channel, boolean>>>;
};
const labels = {in_app: 'In-app', push: 'Push', email: 'Email'};
export default function NotificationCategories({
  global,
}: {
  global: Record<Channel, boolean>;
}) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const say = useSnack();
  useEffect(() => {
    if (!open) return;
    let active = true;
    api
      .get('/api/notifications/categories')
      .then(r => {
        if (active) setSettings(r.data.data);
      })
      .catch(() => {
        if (active) {
          say('Could not load alert categories');
          setOpen(false);
        }
      });
    return () => {
      active = false;
    };
  }, [open, say]);
  async function toggle(category: string, channel: Channel, enabled: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      const r = await api.patch('/api/notifications/categories', {
        category,
        channel,
        enabled,
      });
      setSettings(r.data.data);
    } catch {
      say('Could not save the preference');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <SettingRow
        first={false}
        title="Alert categories"
        hint={
          open
            ? 'Hide category settings'
            : 'Choose which alerts use each channel'
        }
        onPress={() => setOpen(!open)}
      />
      {open &&
        settings &&
        Object.entries(settings.categories).map(([category, available]) =>
          available.map(channel => {
            const enabled = settings.overrides[category]?.[channel] ?? true;
            return (
              <SettingRow
                key={category + channel}
                first={false}
                title={category + ' · ' + labels[channel]}
                hint={
                  global[channel]
                    ? undefined
                    : 'Channel turned off for this account'
                }
                toggle={global[channel] && enabled}
                onPress={() =>
                  global[channel]
                    ? toggle(category, channel, !enabled)
                    : say('Enable the account channel first')
                }
              />
            );
          }),
        )}
    </>
  );
}
