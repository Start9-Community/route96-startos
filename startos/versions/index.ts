import { VersionGraph } from '@start9labs/start-sdk'
import { current } from './current'
import { v0_8_1_0 } from './v0_8_1_0'

export const versionGraph = VersionGraph.of({
  current,
  other: [v0_8_1_0],
})
