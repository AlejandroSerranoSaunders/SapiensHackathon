# Fieldnotes Studio

Local review/edit view for podcast↔content mappings.

```sh
# from the repo root
python3 scripts/serve.sh
# http://127.0.0.1:8000/studio/
```

It loads `content/san_francisco_rebuild_demo.episode.json` by default. Click a
transcript chunk to pin it, toggle character/image/map cards on the right, then
**Export mapping** to download the updated JSON.

To add a new episode, follow [`docs/CONTENT_PIPELINE.md`](../docs/CONTENT_PIPELINE.md).
**Add podcast** also accepts local files and runs the same chunking/mapping in
the browser for a quick preview.
