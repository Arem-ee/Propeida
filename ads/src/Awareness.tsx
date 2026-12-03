import React from 'react'
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'

export type AwarenessProps = {
  hook: string
  turn: string
  promise: string
  cta: string
  url: string
}

export const awarenessProps: AwarenessProps = {
  hook: 'JAMB does not reward memorising.',
  turn: 'It rewards knowing why.',
  promise: 'Learn it. Answer it. See why it works.',
  cta: 'Start free',
  url: 'propeida.online',
}

const PAPER = '#fffdf8'
const INK = '#000000'
const INK_SOFT = '#3d4b63'
const BLUE = '#2563eb'
const CREAM = '#fef6e9'

const fontStyle = `
@font-face {
  font-family: 'Fredoka';
  src: url('${staticFile('fonts/fredoka_latin.woff2')}') format('woff2');
  font-weight: 400 700;
}
@font-face {
  font-family: 'Nunito';
  src: url('${staticFile('fonts/nunito_latin.woff2')}') format('woff2');
  font-weight: 400 700;
}
`

const scene: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '140px 260px 430px',
  textAlign: 'center',
}

const captionStyle: React.CSSProperties = {
  position: 'absolute',
  left: 180,
  right: 180,
  bottom: 130,
  padding: '44px 70px',
  borderRadius: 56,
  background: 'rgba(0,0,0,0.78)',
  color: '#ffffff',
  fontFamily: 'Nunito',
  fontSize: 62,
  fontWeight: 700,
  lineHeight: 1.35,
}

function Mascot({ file, delay = 0 }: { file: string; delay?: number }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const pop = spring({ frame: frame - delay, fps, config: { damping: 200, mass: 0.7 } })
  return (
    <img
      src={staticFile(file)}
      alt=""
      style={{
        width: 370,
        height: 370,
        objectFit: 'contain',
        transform: `scale(${0.75 + pop * 0.25})`,
        opacity: interpolate(pop, [0, 0.4], [0, 1], { extrapolateRight: 'clamp' }),
      }}
    />
  )
}

function Wordmark() {
  return (
    <div
      style={{
        position: 'absolute',
        top: 55,
        left: 0,
        right: 0,
        textAlign: 'center',
        fontFamily: 'Fredoka',
        fontSize: 150,
        fontWeight: 600,
        color: BLUE,
        letterSpacing: 1,
      }}
    >
      Propeida
    </div>
  )
}

function Hook({ text }: { text: string }) {
  const frame = useCurrentFrame()
  const rise = spring({ frame, fps: 30, config: { damping: 200 } })
  return (
    <AbsoluteFill style={scene}>
      <h1
        style={{
          fontFamily: 'Fredoka',
          fontSize: 158,
          lineHeight: 1.06,
          fontWeight: 600,
          color: INK,
          margin: 0,
          opacity: rise,
          transform: `translateY(${(1 - rise) * 40}px)`,
        }}
      >
        {text}
      </h1>
    </AbsoluteFill>
  )
}

function Turn({ text }: { text: string }) {
  const frame = useCurrentFrame()
  const rise = spring({ frame, fps: 30, config: { damping: 200 } })
  return (
    <AbsoluteFill style={scene}>
      <div style={{ marginBottom: 4 }}>
        <Mascot file="mascot/mascot-6.svg" delay={4} />
      </div>
      <h1
        style={{
          fontFamily: 'Fredoka',
          fontSize: 158,
          lineHeight: 1.06,
          fontWeight: 600,
          color: INK,
          margin: 0,
          opacity: rise,
          transform: `translateY(${(1 - rise) * 40}px)`,
        }}
      >
        {text}
      </h1>
    </AbsoluteFill>
  )
}

function Promise({ text, cta, url }: { text: string; cta: string; url: string }) {
  const frame = useCurrentFrame()
  const rise = spring({ frame, fps: 30, config: { damping: 200 } })
  return (
    <AbsoluteFill style={scene}>
      <div style={{ marginBottom: 0 }}>
        <Mascot file="mascot/mascot-8.svg" delay={2} />
      </div>
      <h1
        style={{
          fontFamily: 'Fredoka',
          fontSize: 150,
          lineHeight: 1.08,
          fontWeight: 600,
          color: INK,
          margin: 0,
          opacity: rise,
          transform: `translateY(${(1 - rise) * 36}px)`,
        }}
      >
        {text}
      </h1>
      <div
        style={{
          marginTop: 56,
          padding: '44px 100px',
          borderRadius: 100,
          background: BLUE,
          color: '#ffffff',
          fontFamily: 'Nunito',
          fontSize: 74,
          fontWeight: 800,
          opacity: interpolate(frame, [16, 30], [0, 1], { extrapolateRight: 'clamp' }),
        }}
      >
        {cta} · {url}
      </div>
    </AbsoluteFill>
  )
}

export const AwarenessVideo: React.FC<AwarenessProps> = ({
  hook,
  turn,
  promise,
  cta,
  url,
}) => {
  const frame = useCurrentFrame()
  const caption =
    frame < 90 ? hook : frame < 200 ? turn : `${promise} ${cta.toLowerCase()} at ${url}.`

  const captionOpacity = interpolate(
    frame % 90,
    [0, 8, 82, 90],
    [0, 1, 1, 0],
    { extrapolateRight: 'clamp' },
  )

  return (
    <AbsoluteFill style={{ background: PAPER, fontFamily: 'Nunito', color: INK }}>
      <style>{fontStyle}</style>
      <Wordmark />
      <Sequence from={0} durationInFrames={90}>
        <Hook text={hook} />
      </Sequence>
      <Sequence from={90} durationInFrames={110}>
        <Turn text={turn} />
      </Sequence>
      <Sequence from={200} durationInFrames={100}>
        <Promise text={promise} cta={cta} url={url} />
      </Sequence>
      <div style={{ ...captionStyle, opacity: captionOpacity }}>{caption}</div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 30,
          background: CREAM,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 180,
          bottom: 28,
          color: INK_SOFT,
          fontFamily: 'Nunito',
          fontSize: 56,
          fontWeight: 700,
        }}
      >
        Free for Nigerian students
      </div>
    </AbsoluteFill>
  )
}
