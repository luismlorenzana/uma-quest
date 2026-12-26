# The placeholder

What uma-quest.web.app served until the new Uma Quest first went live, on 26 December 2026: one static page at every path,
and a `sw.js` that replaced the old game's service worker and removed itself. The page cleared what the old game left on a
device (its service worker, caches, IndexedDB and local storage), and the hosting headers asked the browser to do the same.

Nothing deploys it any more ([what goes live now](../../infra/README.md#going-live)), and nothing else uses it, so this
folder can go.
