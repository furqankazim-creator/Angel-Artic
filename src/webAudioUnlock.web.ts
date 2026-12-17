// Mobile browsers keep an AudioContext suspended unless it is resumed during a tap.
// expo-audio's web recorder measures mic level through its shared AudioContext, which it creates
// only after getUserMedia resolves, outside the tap. A suspended context reads every level as
// silence (-160 dB), so every attempt failed the voice gate on phones. Resume it in the tap instead.
import { getAudioContext } from 'expo-audio/build/AudioUtils.web';

/** Call synchronously from the tap handler, before any await. */
export function unlockWebAudio() {
  try {
    const ctx = getAudioContext();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    // iOS Safari unlocks fully only once a sound has started in the gesture: play one silent frame.
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start(0);
  } catch {}
}

/** iOS can mark the context "interrupted" when the mic opens; resume it again. */
export async function resumeWebAudio() {
  try {
    const ctx = getAudioContext();
    if (ctx.state !== 'running') await ctx.resume();
  } catch {}
}
