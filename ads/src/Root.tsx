import React from 'react'
import { Composition } from 'remotion'
import { AwarenessVideo, awarenessProps } from './Awareness'

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Awareness"
      component={AwarenessVideo}
      durationInFrames={300}
      fps={30}
      width={2560}
      height={1600}
      defaultProps={awarenessProps}
    />
  )
}
