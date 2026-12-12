import { sdk } from './sdk'

// Consistent backups require route96 stopped across service and shared-volume captures.
export const { createBackup, restoreInit } = sdk.setupBackups(async () =>
  sdk.Backups.ofVolumes('main', 'mysql', 'startos'),
)
