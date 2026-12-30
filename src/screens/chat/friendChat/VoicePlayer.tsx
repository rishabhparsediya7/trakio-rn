import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {VoiceWaveform} from './VoiceWaveform';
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
  audio: string | (() => Promise<string>);
  seconds: number;
  color: string;
}) => {
  const say = useSnack();
  const request = useRef(0);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(seconds * 1000);
  useEffect(() => {
    const invalidate = () => {
      request.current++;
    };
    const reset = () => {
      invalidate();
      setLoading(false);
      setPlaying(false);
      setPosition(0);
    };
    listeners.add(reset);
    return () => {
      invalidate();
      listeners.delete(reset);
    };
  }, []);
  useEffect(() => {
    if (!playing) {
      return;
    }
    const current = request.current;
    const timer = setInterval(() => {
      voicePosition()
        .then(ms => {
          if (current !== request.current) return;
          if (ms < 0) {
            setPlaying(false);
            setPosition(0);
          } else {
            setPosition(ms);
          }
        })
        .catch(() => setPlaying(false));
    }, 250);
    return () => clearInterval(timer);
  }, [playing]);
  const toggle = async () => {
    let current = request.current;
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
      current = request.current;
      if (typeof audio !== 'string') {
        setLoading(true);
        await pauseVoice();
        if (current !== request.current) return;
      }
      const data = typeof audio === 'string' ? audio : await audio();
      if (current !== request.current) return;
      const length = await playVoice(data);
      if (current !== request.current) return;
      setDuration(length || seconds * 1000);
      setPlaying(true);
    } catch {
      if (current !== request.current) return;
      setPlaying(false);
      say('Could not play this voice note');
    } finally {
      if (current === request.current) setLoading(false);
    }
  };
  const remaining = Math.max(0, Math.ceil((duration - position) / 1000));
  return (
    <Tap
      disabled={loading}
      accessibilityState={{busy: loading}}
      accessibilityLabel={`${
        playing ? 'Pause' : 'Play'
      } voice note, ${seconds} seconds`}
      onPress={() => {
        toggle();
      }}
      style={styles.player}>
      <View style={styles.control}>
        <View style={[styles.disc, {backgroundColor: color}]} />
        {loading ? (
          <ActivityIndicator color={color} />
        ) : (
          <Icon name={playing ? 'pause' : 'play'} color={color} size={22} />
        )}
      </View>
      <VoiceWaveform
        color={color}
        playing={playing}
        position={position}
        duration={duration}
      />
      <T v="labelSemi" color={color} style={styles.time}>
        {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
      </T>
    </Tap>
  );
};

const styles = StyleSheet.create({
  player: {
    width: 226,
    maxWidth: '100%',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  control: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disc: {...StyleSheet.absoluteFillObject, borderRadius: 18, opacity: 0.16},
  time: {fontVariant: ['tabular-nums']},
});
