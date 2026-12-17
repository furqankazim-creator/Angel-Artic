import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Card, Muted, Row, Screen, T } from '../ui';
import { LevelMeter } from '../components';
import { openMicSettings, useMeterRecorder } from '../audio';
import { GATE_MESSAGES, runGate } from '../lib/gate';
import { useStore } from '../store';
import { useNav } from '../nav';
import { colors, soft } from '../theme';

export default function MicCheck({ params }: { params?: { first?: boolean; next?: { name: string; params?: any } } }) {
  const { s, set } = useStore();
  const { reset, replace } = useNav();
  const { start, recording, denied, canAskAgain, error } = useMeterRecorder();
  const [db, setDb] = useState(-160);
  const [result, setResult] = useState<'pass' | string | null>(null);

  const run = async () => {
    setResult(null);
    await start({ autoStop: true, maxMs: 6000, onTick: (t) => setDb(t.db) }, (c) => {
      const g = runGate(c.samples);
      if (g.status === 'ok') { setResult('pass'); set((st) => ({ ...st, micChecked: true })); }
      else setResult(GATE_MESSAGES[g.status]);
      setDb(-160);
    });
  };

  const boostOn = !!s.settings.micBoost;

  return (
    <Screen title="Mic Check" onBack={!params?.first}>
      <Card accent="sky">
        <T k="heading">🎙️ Let's test the microphone</T>
        <Muted style={{ marginTop: 6 }}>Press the button and say "hello" out loud. A grown-up can watch the meter. It must turn green.</Muted>
      </Card>
      <Card>
        <LevelMeter db={db} />
      </Card>
      <Card>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: boostOn }}
          onPress={() => set((st) => ({ ...st, settings: { ...st.settings, micBoost: !boostOn } }))}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
        >
          <View style={{ flex: 1 }}>
            <T k="bodyBold">Quiet phone mic? Mic Boost (+8 dB)</T>
            <Muted k="caption">Turn this on if your phone mic reads too softly when holding the phone normally.</Muted>
          </View>
          <View style={{ backgroundColor: boostOn ? colors.teal : soft.violet, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
            <T k="caption" color={boostOn ? colors.white : colors.ink} style={{ fontFamily: 'Nunito_800ExtraBold' }}>
              {boostOn ? 'ON ✅' : 'OFF'}
            </T>
          </View>
        </Pressable>
      </Card>
      {denied && (
        <Card accent="coral" style={{ gap: 8 }}>
          <T k="bodyBold" color={colors.coral}>The microphone is switched off.</T>
          <Muted k="caption">
            {canAskAgain
              ? 'Tap Run Mic Check and choose Allow when your phone asks for microphone access.'
              : 'Microphone permission was blocked. Open Phone Settings to allow Angel Artic to use the microphone.'}
          </Muted>
          <Button small label="⚙️ Open Phone Settings" onPress={openMicSettings} color="coral" />
        </Card>
      )}
      {error && (
        <Card accent="coral">
          <T k="bodyBold" color={colors.coral}>{error}</T>
        </Card>
      )}
      {result === 'pass' && <Card accent="green"><T k="heading">✅ I can hear you!</T><Muted>The microphone works. Silence will never get a score.</Muted></Card>}
      {result && result !== 'pass' && (
        <Card accent="coral" style={{ gap: 6 }}>
          <T k="bodyBold">{result}</T>
          {!boostOn && <Muted k="caption">Tip: Try turning on Mic Boost (+8 dB) above if your phone mic is quiet.</Muted>}
        </Card>
      )}
      <Button label={recording ? 'Listening… say hello' : result === 'pass' ? 'Test again' : '▶ Run Mic Check'} onPress={run} disabled={recording} color="teal" />
      {result === 'pass' && (
        <Button
          label={params?.next ? 'Continue →' : params?.first ? "Let's practise →" : 'Done'}
          onPress={() => (params?.next ? replace(params.next.name, params.next.params) : reset())}
        />
      )}
      <View style={{ height: 8 }} />
      <Muted k="caption">Mic Check status: {s.micChecked ? 'passed' : 'not tested yet'}</Muted>
    </Screen>
  );
}
