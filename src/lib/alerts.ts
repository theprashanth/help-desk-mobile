import * as Haptics from 'expo-haptics';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { getState } from './store';

let player: AudioPlayer | null = null;
let last = 0;

/** A customer wrote: chime and/or buzz, per Settings (at most once every 2 seconds). */
export function alertIncoming() {
  const now = Date.now();
  if (now - last < 2000) return;
  last = now;
  const { prefs } = getState();
  if (prefs.vibrate) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  if (prefs.sound) {
    try {
      if (!player) {
        setAudioModeAsync({ playsInSilentMode: false }).catch(() => {});
        player = createAudioPlayer(require('../../assets/chime.wav'));
      }
      player.seekTo(0);
      player.play();
    } catch { /* sound is optional */ }
  }
}
