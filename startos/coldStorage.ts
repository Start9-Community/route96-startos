import { T } from '@start9labs/start-sdk'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { ColdStorageSelection, storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { DB_NAME, ROUTE96_UID, STORAGE_DIR } from './utils'

type SubContainer = ReturnType<typeof sdk.SubContainer.of>

const exec = promisify(execFile)
const mountCommandOptions = { timeout: 30_000 }

// On the subcontainer's own filesystem, never inside a package volume: a
// directory left there would silently take writes while the volume is offline.
const VOLUME_MOUNT = '/mnt/shared-volume'
// A folder of our own, so nothing else on the user's volume is touched.
export const COLD_DIR = `${VOLUME_MOUNT}/route96`

export type ColdStorage =
  | { kind: 'off' }
  | { kind: 'unavailable'; message: string }
  | { kind: 'ready'; name: string; selection: ColdStorageSelection }

// Blob serving and folder preparation must not follow shared-volume symlinks.
async function confineMount(sub: SubContainer): Promise<boolean> {
  const mountpoint = await sub.subpath(VOLUME_MOUNT)
  try {
    await exec(
      'mount',
      [
        '--internal-only',
        '-o',
        'remount,bind,nosymfollow=recursive',
        '--target',
        mountpoint,
      ],
      mountCommandOptions,
    )
    const { stdout } = await exec(
      'findmnt',
      [
        '--uniq',
        '--submounts',
        '--noheadings',
        '--raw',
        '--output',
        'VFS-OPTIONS',
        '--mountpoint',
        mountpoint,
      ],
      mountCommandOptions,
    )
    const confined = stdout
      .trim()
      .split('\n')
      .every((line) => line.split(',').includes('nosymfollow'))
    if (!confined) throw new Error(`Expected nosymfollow at ${mountpoint}`)
    return true
  } catch (error) {
    console.error('route96: could not confine the cold storage mount', error)
    return false
  }
}

/**
 * Mount the chosen shared volume into every given subcontainer and prepare our
 * folder on it. Anything short of a writable folder is reported as unavailable:
 * route96 refuses to start on a cold_storage_dir it cannot write to, and it
 * serves everything on `main` without one.
 */
export async function openColdStorage(
  effects: T.Effects,
  selection: ColdStorageSelection | null,
  rootSub: SubContainer,
  route96Sub: SubContainer,
): Promise<ColdStorage> {
  if (!selection) return { kind: 'off' }

  const volume = (await sdk.getSharedVolumes(effects).const()).find(
    (v) => v.id === selection.volumeId,
  )
  if (!volume) {
    return {
      kind: 'unavailable',
      message: i18n('Moved media is offline: no access to the shared volume'),
    }
  }
  const { name } = volume
  if (volume.readonly) {
    return {
      kind: 'unavailable',
      message: i18n('Moved media is offline: ${name} is read-only', { name }),
    }
  }

  for (const sub of [rootSub, route96Sub]) {
    const mount = await sub.tryMountSharedVolume({
      id: volume.id,
      mountpoint: VOLUME_MOUNT,
      readonly: false,
    })
    if (mount.kind === 'unavailable' || !(await confineMount(sub))) {
      return {
        kind: 'unavailable',
        message: i18n('Moved media is offline: ${name} is not available', {
          name,
        }),
      }
    }
  }

  // CIFS can deny chown on a writable directory.
  const prepared = await rootSub.exec(
    [
      'sh',
      '-c',
      `[ ! -L ${COLD_DIR} ] && mkdir -p ${COLD_DIR} && { chown ${ROUTE96_UID}:${ROUTE96_UID} ${COLD_DIR} || true; }`,
    ],
    { user: 'root' },
  )
  const probe =
    prepared.exitCode === 0
      ? await route96Sub.exec(
          [
            'sh',
            '-ec',
            `test -r ${COLD_DIR}
probe=$(mktemp ${COLD_DIR}/.route96-write-check-XXXXXXXXXX)
rm -- "$probe"`,
          ],
          { user: `${ROUTE96_UID}:${ROUTE96_UID}` },
        )
      : prepared
  if (probe.exitCode !== 0) {
    console.error(
      `route96: cannot prepare ${COLD_DIR}: ${probe.stderr.toString()}`,
    )
    return {
      kind: 'unavailable',
      message: i18n('Moved media is offline: ${name} is not writable', {
        name,
      }),
    }
  }
  return { kind: 'ready', name, selection }
}

/**
 * route96 copies cold_storage_min_downloads into its `config` table, where the
 * first value would win forever. Runs before every start of route96.
 */
export const resetColdConfigCommand: [string, ...string[]] = [
  'sh',
  '-c',
  `set -e
q() { mariadb -h 127.0.0.1 -uroot -N -B ${DB_NAME} -e "$1"; }
n=$(q "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='${DB_NAME}' AND table_name='config'")
[ "$n" = 0 ] || q "DELETE FROM config WHERE \\\`key\\\` LIKE 'cold\\_storage\\_%'"`,
]

// Blobs only on the volume. Fails, rather than printing nothing, when the
// volume went away: our folder is missing or unreadable then.
const listColdOnlyCommand = [
  'sh',
  '-c',
  `set -e
cd ${COLD_DIR}
list=$(mktemp)
trap 'rm -f "$list"' EXIT
find . -mindepth 3 -maxdepth 3 -type f > "$list"
while IFS= read -r f; do
  [ -e "${STORAGE_DIR}/$f" ] || echo "\${f##*/}"
done < "$list"`,
]

/** How many blobs route96 still has to move back, or null if unknown. */
async function countRemaining(
  route96Sub: SubContainer,
  dbSub: SubContainer,
  dbPassword: string,
  signal: AbortSignal,
): Promise<number | null> {
  const listed = await route96Sub.exec(listColdOnlyCommand, {
    abort: signal,
    timeout: 300_000,
  })
  if (listed.exitCode !== 0) return null
  const onVolume = listed.stdout.toString().split('\n').filter(Boolean)
  if (!onVolume.length) return 0

  // Blobs deleted while the volume was offline stay on it, and route96 never
  // moves a file its database does not know.
  const known = await dbSub.exec(
    [
      'mariadb',
      '-h',
      '127.0.0.1',
      '-uroot',
      '-N',
      '-B',
      DB_NAME,
      '-e',
      'SELECT LOWER(HEX(id)) FROM uploads WHERE banned = FALSE',
    ],
    { abort: signal, env: { MYSQL_PWD: dbPassword }, timeout: 300_000 },
  )
  if (known.exitCode !== 0) return null
  const ids = new Set(known.stdout.toString().split('\n'))
  return onVolume.filter((id) => ids.has(id)).length
}

export async function coldStorageHealth(
  effects: T.Effects,
  cold: Exclude<ColdStorage, { kind: 'off' }>,
  route96Sub: SubContainer,
  dbSub: SubContainer,
  dbPassword: string,
  signal: AbortSignal,
) {
  if (cold.kind === 'unavailable')
    return { result: 'failure' as const, message: cold.message }

  const { name, selection } = cold
  if (!selection.returning)
    return {
      result: 'success' as const,
      message: i18n('Older media is kept on ${name}', {
        name,
      }),
    }

  const remaining = await countRemaining(route96Sub, dbSub, dbPassword, signal)
  signal.throwIfAborted()
  if (remaining === null)
    return {
      result: 'failure' as const,
      message: i18n('Moved media is offline: ${name} is not available', {
        name,
      }),
    }
  if (remaining === 0)
    await storeJson.update(
      effects,
      (store) => {
        if (
          signal.aborted ||
          !store?.coldStorage?.returning ||
          store.coldStorage.volumeId !== selection.volumeId
        )
          return null
        return { ...store, coldStorage: null }
      },
      { allowWriteAfterConst: true },
    )
  return {
    result: 'loading' as const,
    message: i18n('Moving back from ${name}: ${count} files left', {
      name,
      count: String(remaining),
    }),
  }
}
