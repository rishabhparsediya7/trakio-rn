import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import {Icon, T, Tap, useSnack} from '../../../ui';
import {
  pauseVoice,
  playVoice,
  resumeVoice,
  voicePosition,
} from '../../../services/nativeMedia';

const listeners = new Set<() => void>();

export const VoicePlayer = ({
  audio,
  seconds,
  color,
}: {
  audio: string;
  seconds: number;
  color: string;
}) => {
  const say = useSnack();
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(seconds * 1000);
  useEffect(() => {
    const reset = () => {
      setPlaying(false);
      setPosition(0);
    };
    listeners.add(reset);
    return () => {
      listeners.delete(reset);
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      voicePosition()
        .then(ms => {
          if (ms < 0) {
            setPlaying(false);
            setPosition(0);
          } else setPosition(ms);
        })
        .catch(() => setPlaying(false));
    }, 250);
    return () => clearInterval(timer);
  }, [playing]);
  const toggle = async () => {
    try {
      if (playing) {
        await pauseVoice();
        setPlaying(false);
        return;
      }
      if (position > 0 && (await resumeVoice())) {
        setPlaying(true);
        return;
      }
      listeners.forEach(reset => reset());
      const length = await playVoice(audio);
      setDuration(length || seconds * 1000);
      setPlaying(true);
    } catch {
      setPlaying(false);
      say('Could not play this voice note');
    }
  };
  return (
    <Tap
      accessibilityLabel={`${
        playing ? 'Pause' : 'Play'
      } voice note, ${seconds} seconds`}
      onPress={() => {
        toggle();
      }}
      style={{
        minWidth: 180,
        minHeight: 45,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      }}>
      <Icon name={playing ? 'pause' : 'play'} color={color} size={22} />
      <View style={{flex: 1, gap: 5}}>
        <View
          style={{
            height: 3,
            borderRadius: 2,
            backgroundColor: color,
            opacity: 0.35,
          }}>
          <View
            style={{
              height: 3,
              borderRadius: 2,
              width: `${Math.min(
                100,
                (position / Math.max(duration, 1)) * 100,
              )}%`,
              backgroundColor: color,
            }}
          />
        </View>
        <T v="label" color={color}>
          {Math.floor(position / 1000)} / {seconds}s
        </T>
      </View>
    </Tap>
  );
};
