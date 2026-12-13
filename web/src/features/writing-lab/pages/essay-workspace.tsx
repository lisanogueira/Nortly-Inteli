import { EditorPanel } from '../components/editor-panel';
import { EvolutionPanel } from '../components/evolution-panel';
import { ReviewPanel } from '../components/review-panel';
import { useEssayEditor } from '../hooks/use-essay-editor';
import type { Essay } from '../interfaces/writing-lab.interface';

export function EssayWorkspace({ essay }: { essay: Essay }) {
  const editor = useEssayEditor(essay);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-6">
        <EditorPanel
          draft={editor.draft}
          onChange={editor.setDraft}
          stats={editor.stats}
          range={editor.range}
          limits={editor.limits}
          dirty={editor.dirty}
          canSave={editor.canSave}
          saving={editor.saving}
          onSave={editor.save}
        />
        <EvolutionPanel points={essay.evolution} changes={essay.lastChanges} />
      </div>
      <ReviewPanel
        version={editor.viewed}
        versions={essay.versions.map((version) => version.number)}
        onSelect={editor.select}
        canReview={editor.canReview}
        reviewing={editor.reviewing}
        onReview={editor.review}
        disclaimer={essay.disclaimer}
      />
    </div>
  );
}
