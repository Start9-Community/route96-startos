# route96

## Documentation

- [route96 README](https://github.com/v0l/route96/blob/main/README.md) — features, API endpoints and authentication
- [Blossom](https://github.com/hzrd149/blossom) — the Blossom protocol specification (BUDs)

## What you get on StartOS

A media server your Nostr clients upload images and video to. Anyone can download what is stored on it; only the Nostr keys you whitelist can upload, mirror and delete. The **Blossom API** interface serves both the API your clients use and route96's own web page.

## Getting set up

1. Add a public domain to the **Blossom API** interface. Nostr clients, and everyone who reads your notes, have to load your media from it.
2. Run **Set Public URL** and choose that domain's `https://` address. route96 writes this address into every link it hands back, so an address other people can't reach makes your media unloadable.
3. Run **Uploader Whitelist** and add your Nostr public key, as `npub1…` or 64-character hex. Add any other accounts that should be able to upload.
4. In your Nostr client, add your public URL as a Blossom or media server (in Amethyst, Primal, noStrudel or Coracle look for "Media servers" or "Blossom servers") and make it your upload server. Sign in to the client with a key you whitelisted.

Until step 3, every upload is refused.

## Using route96

### Actions

- **Uploader Whitelist** — who may upload. Remove every entry to stop all uploads.
- **Set Public URL** — the address put in links. Run it again if you change domains.
- **Server Settings** — the largest file accepted (100 MiB unless you change it), and a custom public URL for an address that isn't listed in **Set Public URL**, such as a reverse proxy you run elsewhere. A custom URL takes priority; clear it to go back to your **Set Public URL** choice.
- **Shared Volume Storage** — let older media move to a shared volume. See below.

Each action restarts route96 for a few seconds.

### Web interface

Opening the **Blossom API** interface shows route96's upload page. Its admin pages need an admin account, which this service does not set up.

The page shows a banner saying **Server setup is incomplete**. Ignore it and don't use **Go to setup**: setup is done with the actions above, and the setup page is blocked so that no visitor can make themselves the administrator. Uploading works without it.

### Keeping older media on another drive

route96 can move older media to a StartOS shared volume, such as a folder on an attached drive or a NAS.

1. In StartOS, create the shared volume and grant route96 read and write access to it.
2. Run **Shared Volume Storage** and choose the volume.

Files older than 7 days with fewer than 50 downloads then move there by themselves, and move back if they become popular. New uploads always start on your server's own drive.

- **Back the volume up too.** Media on it is not part of route96's backup. After restoring the volume, grant route96 access to the restored copy and choose it again.
- **If the drive is unplugged**, uploads and everything on your server keep working. The media on the drive can't be loaded until it is back.
- **To stop using it**, run the action again and choose **Off: keep all media on this server**. Leave the drive connected until **Shared Volume Storage** disappears from the health checks: route96 is moving the files back, and needs enough free space for them.

### Mirroring and your home IP

When a client asks route96 to mirror a file from another server, route96 downloads it itself, so that server sees your server's address. If you publish route96 through a tunnel to keep your home IP private, send its outbound traffic through that tunnel too. If you use the tunnel for another reason, such as a port your router can't forward, there is nothing to change.

## Limitations

- There is no limit on total storage. Disk use grows with what your whitelisted keys upload, so keep an eye on free space. A shared volume can take the older files, but new and popular ones stay on your server's drive.
