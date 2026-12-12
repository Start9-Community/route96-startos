export const DEFAULT_LANG = 'en_US'

const dict = {
  'Maximum Upload Size': 0,
  'Largest single blob route96 will accept. Larger uploads are rejected.': 1,
  'Custom Public URL (advanced)': 2,
  'Only needed if your public address is not one of the Blossom interface addresses StartOS knows about (for example an external reverse proxy). Overrides the "Set Public URL" choice. Leave empty to use that choice.': 3,
  'Must be an http:// or https:// URL': 4,
  'Server Settings': 5,
  'Maximum upload size and an optional custom public URL.': 6,
  'Allowed Uploader Pubkeys': 7,
  'Nostr public keys (npub1… or 64-character hex) allowed to upload, mirror and delete blobs. Leave empty to block all uploads. Anyone can still download existing blobs.': 8,
  'Must be an npub1… key or a 64-character hex public key': 9,
  'Uploader Whitelist': 10,
  'Choose which Nostr pubkeys may upload to this server. Until at least one is set, nobody can upload.': 11,
  'Choose the public URL route96 should put in blob links (your StartTunnel domain, once bound).': 12,
  'Add at least one uploader pubkey. Until then nobody can upload to this server.': 13,
  'Blossom API': 14,
  'The Blossom and NIP-96 media API, and the route96 web UI': 15,
  'Starting route96': 16,
  'store.json not found': 17,
  Database: 18,
  'The database is ready': 19,
  'Starting the database…': 20,
  'The Blossom API is responding': 21,
  'The Blossom API is not responding': 22,
  'Public URL': 26,
  'Set Public URL': 28,
  'Choose which address route96 puts into blob URLs it hands to Nostr clients. Pick your public (StartTunnel) domain so other people can load your media.': 29,

  // Shared volume storage
  'Shared volume': 30,
  'A shared volume appears here once you grant route96 read and write access to it in StartOS.': 31,
  'Off: keep all media on this server': 32,
  'Off: leave the moved media on the volume': 33,
  'Shared Volume Storage': 34,
  'Let route96 move older media to a shared volume, such as an attached drive. Files older than 7 days with fewer than 50 downloads move there by themselves, and move back if they become popular. Turning this off moves everything back first, which needs enough free space on this server.': 35,
  'Stop route96 and back up both the service and its shared volume before starting it again. Media on the volume cannot be loaded while the volume is unavailable. If you turn this off and leave media on the volume, links to that media stop working.': 36,
  'Grant route96 read and write access to the current shared volume again so its media can be moved back, or choose to leave the media on the volume.': 37,
  'Grant route96 read and write access to a shared volume first, then choose it here.': 38,
  'Turn off the current shared volume before choosing another. Move its media back or choose to leave it there.': 39,
  'Moved media is offline: no access to the shared volume': 40,
  'Moved media is offline: ${name} is read-only': 41,
  'Moved media is offline: ${name} is not available': 42,
  'Moved media is offline: ${name} is not writable': 43,
  'Older media is kept on ${name}': 44,
  'Moving back from ${name}: ${count} files left': 45,
  'Use volume: ${name}': 46,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
