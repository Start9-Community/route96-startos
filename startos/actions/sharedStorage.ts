import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

const OFF = 'off'
const LEAVE = 'leave'

const inputSpec = InputSpec.of({
  volume: Value.dynamicSelect(async ({ effects }) => {
    const volumes = (await sdk.getSharedVolumes(effects).once()).filter(
      (v) => !v.readonly,
    )
    const current = await storeJson.read((s) => s.coldStorage).once()
    return {
      name: i18n('Shared volume'),
      description: i18n(
        'A shared volume appears here once you grant route96 read and write access to it in StartOS.',
      ),
      values: Object.fromEntries([
        [OFF, i18n('Off: keep all media on this server')],
        ...(current
          ? [[LEAVE, i18n('Off: leave the moved media on the volume')]]
          : []),
        ...volumes.map((v) => [v.id, v.name]),
      ]),
      default: OFF,
    }
  }),
})

export const sharedStorage = sdk.Action.withInput(
  'shared-storage',
  {
    name: i18n('Shared Volume Storage'),
    description: i18n(
      'Let route96 move older media to a shared volume, such as an attached drive. Files older than 7 days with fewer than 50 downloads move there by themselves, and move back if they become popular. Turning this off moves everything back first, which needs enough free space on this server.',
    ),
    warning: i18n(
      "Media on a shared volume is not part of route96's backup: include the shared volume in your StartOS backups as well. While the volume is unavailable, the media on it cannot be loaded. If you leave the moved media on the volume when turning this off, links to it stop working.",
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  },
  inputSpec,
  async ({ effects }) => {
    const current = await storeJson.read((s) => s.coldStorage).once()
    if (!current || current.returning) return { volume: OFF }
    const offered = (await sdk.getSharedVolumes(effects).once()).some(
      (v) => v.id === current.volumeId && !v.readonly,
    )
    return { volume: offered ? current.volumeId : OFF }
  },
  async ({ effects, input }) => {
    const current = await storeJson.read((s) => s.coldStorage).once()
    const volumes = await sdk.getSharedVolumes(effects).once()
    const usable = (id: string) =>
      volumes.some((v) => v.id === id && !v.readonly)

    if (input.volume === LEAVE) {
      await storeJson.merge(effects, { coldStorage: null })
      return null
    }

    if (input.volume === OFF) {
      if (!current) return null
      if (!usable(current.volumeId))
        throw new Error(
          i18n(
            'Grant route96 read and write access to the current shared volume again so its media can be moved back, or choose to leave the media on the volume.',
          ),
        )
      await storeJson.merge(effects, {
        coldStorage: { volumeId: current.volumeId, returning: true },
      })
      return null
    }

    if (!usable(input.volume))
      throw new Error(
        i18n(
          'Grant route96 read and write access to a shared volume first, then choose it here.',
        ),
      )
    // A volume restored from a backup has a new ID, and the old one is gone.
    if (
      current &&
      current.volumeId !== input.volume &&
      volumes.some((v) => v.id === current.volumeId)
    )
      throw new Error(
        i18n(
          'Turn off the current shared volume first and wait until its media has moved back, then choose another one.',
        ),
      )
    await storeJson.merge(effects, {
      coldStorage: { volumeId: input.volume, returning: false },
    })
    return null
  },
)
