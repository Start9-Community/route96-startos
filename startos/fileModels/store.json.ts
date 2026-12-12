import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import { DEFAULT_MAX_UPLOAD_MIB } from '../utils'

const shape = z.looseObject({
  dbPassword: z.string(),
  publicUrl: z.string().optional().catch(undefined),
  customPublicUrl: z.string().nullable().catch(null),
  whitelist: z.array(z.string()).catch([]),
  // Shared volume used as route96's cold storage. `returning` while its blobs
  // are being moved back to `main`.
  coldStorage: z
    .looseObject({ volumeId: z.string(), returning: z.boolean() })
    .nullable()
    .catch(null),
  maxUploadMib: z.number().catch(DEFAULT_MAX_UPLOAD_MIB),
})

export type ColdStorageSelection = NonNullable<
  z.infer<typeof shape>['coldStorage']
>

export const storeJson = FileHelper.json(
  { base: sdk.volumes.startos, subpath: '/store.json' },
  shape,
)
