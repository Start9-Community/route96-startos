import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.8.1:1',
  releaseNotes: {
    en_US:
      'route96 can now keep older, rarely downloaded media on a StartOS shared volume, such as an attached drive. Grant route96 access to the volume, then choose it in the new Shared Volume Storage action. Nothing changes if you do not use it. Requires StartOS 0.4.3.',
    es_ES:
      'route96 ahora puede guardar los medios más antiguos y poco descargados en un volumen compartido de StartOS, como una unidad conectada. Da a route96 acceso al volumen y elígelo en la nueva acción Almacenamiento en volumen compartido. Si no la usas, nada cambia. Requiere StartOS 0.4.3.',
    de_DE:
      'route96 kann ältere, selten geladene Medien jetzt auf einem geteilten StartOS-Volume ablegen, etwa auf einem angeschlossenen Laufwerk. Gib route96 Zugriff auf das Volume und wähle es in der neuen Aktion „Speicher auf geteiltem Volume“. Ohne diese Aktion ändert sich nichts. Benötigt StartOS 0.4.3.',
    pl_PL:
      'route96 może teraz przechowywać starsze, rzadko pobierane media na woluminie współdzielonym StartOS, na przykład na podłączonym dysku. Przyznaj route96 dostęp do woluminu i wybierz go w nowej akcji „Przechowywanie na woluminie współdzielonym”. Jeśli z niej nie korzystasz, nic się nie zmienia. Wymaga StartOS 0.4.3.',
    fr_FR:
      "route96 peut désormais conserver les médias anciens et peu téléchargés sur un volume partagé StartOS, par exemple un disque connecté. Accordez à route96 l'accès au volume, puis choisissez-le dans la nouvelle action « Stockage sur volume partagé ». Rien ne change si vous ne l'utilisez pas. Nécessite StartOS 0.4.3.",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
