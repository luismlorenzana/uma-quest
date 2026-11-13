// The test room's Story pack page (Q62): what landed from the story pack and what was skipped, so the story session and
// the owner can see a publish arrive without playing to it.
import { Button, Sheet } from '@luismlorenzana/uma-kit/ui'
import { castOf, openingOf, useStoryPack } from './pack'

export function StoryPackSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStoryPack()
  const rows: [string, string][] = [
    ['Index', s.status !== 'ready' ? 'Loading' : s.index ? `built ${s.index.builtAt}` : 'none published: every slot on its placeholder'],
    ['Cast', s.cast ? `${s.cast.length} travelers` : `placeholder: the ${castOf(s).length} known travelers`],
    ['Opening', s.opening ? `${s.opening.scenes.length} scenes, ${s.opening.scenes.reduce((n, sc) => n + sc.steps.length, 0)} steps` : `placeholder: ${openingOf(s).scenes[0]!.steps.length} lines`],
    ['Place names', s.world ? `${Object.keys(s.world.places).length} places` : 'placeholder: the game\'s own'],
    ['Chapters', s.index ? `${Object.keys(s.index.chapters).length} listed` : 'none'],
  ]
  return (
    <Sheet open={open} onClose={onClose} title="Story pack" footer={<Button variant="secondary" className="w-full" onClick={onClose}>Back</Button>}>
      <div className="flex flex-col gap-2" data-testid="story-pack">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3 rounded-sm bg-sunken px-3 py-2 text-sm"><span className="font-semibold">{k}</span><span className="text-right text-ink-soft">{v}</span></div>
        ))}
        <p className="mt-1 text-sm font-semibold">{s.problems.length ? `Skipped (${s.problems.length})` : 'Nothing skipped'}</p>
        {s.problems.slice(0, 40).map((p, i) => <p key={i} className="text-xs text-ink-soft"><code>{p.file}</code> · {p.problem}</p>)}
      </div>
    </Sheet>
  )
}
