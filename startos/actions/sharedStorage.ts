import { T } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

const OFF = 'off'
const LEAVE = 'leave'

async function getWritableVolumes(effects: T.Effects) {
  return (await sdk.getSharedVolumes(effects).once()).filter((v) => !v.readonly)
}

const inputSpec = InputSpec.of({
  volume: Value.dynamicSelect(async ({ effects }) => {
    const volumes = await getWritableVolumes(effects)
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
        ...volumes.map((v) => [
          v.id,
          i18n('Use volume: ${name}', { name: v.name }),
        ]),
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
      'Stop route96 and back up both the service and its shared volume before starting it again. Media on the volume cannot be loaded while the volume is unavailable. If you turn this off and leave media on the volume, links to that media stop working.',
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  },
  inputSpec,
  async ({ effects }) => {
    const current = await storeJson.read((s) => s.coldStorage).once()
    if (!current || current.returning) return { volume: OFF }
    const offered = (await getWritableVolumes(effects)).some(
      (v) => v.id === current.volumeId,
    )
    return { volume: offered ? current.volumeId : OFF }
  },
  async ({ effects, input }) => {
    const volumes = await getWritableVolumes(effects)
    const usable = (id: string) => volumes.some((v) => v.id === id)

    await storeJson.update(effects, (store) => {
      if (!store) throw new Error(i18n('store.json not found'))
      const current = store.coldStorage

      if (input.volume === LEAVE) return { ...store, coldStorage: null }

      if (input.volume === OFF) {
        if (!current) return null
        if (!usable(current.volumeId))
          throw new Error(
            i18n(
              'Grant route96 read and write access to the current shared volume again so its media can be moved back, or choose to leave the media on the volume.',
            ),
          )
        return { ...store, coldStorage: { ...current, returning: true } }
      }

      if (!usable(input.volume))
        throw new Error(
          i18n(
            'Grant route96 read and write access to a shared volume first, then choose it here.',
          ),
        )
      // Losing the grant does not empty the selected volume.
      if (current && current.volumeId !== input.volume)
        throw new Error(
          i18n(
            'Turn off the current shared volume before choosing another. Move its media back or choose to leave it there.',
          ),
        )
      return {
        ...store,
        coldStorage: { ...current, volumeId: input.volume, returning: false },
      }
    })
    return null
  },
)
