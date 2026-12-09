import { COMPOUND_BY_ID, type QuestionPrompt } from '../game/types';
import type { ReviewQuestion, Snapshot } from './protocol';

function Structure({ path, label }: { path?: string; label: string }) {
  return path ? <img className="structure-img small" src={`/${path}`} alt={label} /> : null;
}

export function ReviewPrompt({ prompt, correctChoice, correctPairs = [] }: { prompt: QuestionPrompt; correctChoice?: string; correctPairs?: string[] }) {
  if (prompt.kind === 'four') return <div className="review-prompt">
    {prompt.targetName && <p className="prompt-name">{prompt.targetName}</p>}
    <Structure path={prompt.targetStructure} label="問題の構造式" />
    {prompt.properties && <p className="prompt-properties">{prompt.properties}</p>}
    <ol className="review-options" aria-label="問題の選択肢">
      {prompt.choices.map((choice, i) => <li key={choice.id} className={choice.id === correctChoice ? 'correct-choice' : undefined}>
        {choice.name ?? <Structure path={choice.structure} label={`選択肢 ${i + 1} の構造式`} />}
        {choice.id === correctChoice && <span>○ 正答</span>}
      </li>)}
    </ol>
  </div>;
  const pairClass = (id: string) => {
    const index = correctPairs.findIndex(value => value === `${id}=${id}`);
    return index < 0 ? undefined : `review-pair-${index + 1}`;
  };
  return <div className="review-prompt">
    <ol className="review-options" aria-label="問題の構造式">
      {prompt.structures.map((id, i) => <li key={id} className={pairClass(id)}><Structure path={COMPOUND_BY_ID.get(id)?.structureSvg} label={`構造 ${i + 1}`} /></li>)}
    </ol>
    <p className="review-choices">{prompt.names.map((id, index) => <span key={id}>{index > 0 && ' / '}<span className={pairClass(id)}>{COMPOUND_BY_ID.get(id)?.nameJa}</span></span>)}</p>
  </div>;
}

function answerContent(prompt: QuestionPrompt, value?: string) {
  if (!value) return;
  if (prompt.kind === 'four') {
    const choice = prompt.choices.find(option => option.id === value);
    const compound = choice && COMPOUND_BY_ID.get(choice.id);
    if (choice) return { path: choice.structure ?? compound?.structureSvg, name: choice.name ?? compound?.nameJa };
  } else {
    const [structure, name] = value.split('=');
    if (prompt.structures.includes(structure) && prompt.names.includes(name)) {
      return { path: COMPOUND_BY_ID.get(structure)?.structureSvg, name: COMPOUND_BY_ID.get(name)?.nameJa };
    }
  }
}

function Answer({ content, label }: { content: { path?: string; name?: string }; label: string }) {
  return <span className="pair-answer">
    <Structure path={content.path} label={label} />
    {content.name && <span>{content.name}</span>}
  </span>;
}

type PreviewState = NonNullable<Snapshot['review']>['fields'][string];

export function AnswerPreview({ prompt, value, slot, state }: { prompt: QuestionPrompt; value?: string; slot?: number; state?: PreviewState }) {
  const content = answerContent(prompt, value);
  const passed = state === 'passed' || state === 'passedRetry';
  return <span className="review-field">
    <span>{slot === undefined ? '回答' : `回答 ${slot}`}</span>
    {content ? <Answer content={content} label="回答の構造式" /> : !passed && <span>未回答</span>}
    {passed && <span className="review-state">パス・再解答可</span>}
    {state === 'retry' && <span className="review-state">再解答可</span>}
  </span>;
}

const STATE_LABEL = { correct: '○ 正解', incorrect: '× 不正解', passed: 'パス', unanswered: '未回答' } as const;

export function ReviewList({ questions }: { questions: ReviewQuestion[] }) {
  return <ol className="review-list">{questions.map(q => {
    const earned = new Set(q.fields.filter(f => f.state === 'correct').map(f => f.lastValue));
    const remaining = q.correctValues?.filter(value => !earned.has(value)) ?? [];
    return <li key={q.id} className="review-item">
    <h3>{q.ordinal + 1}問目</h3>
    <ReviewPrompt prompt={q.prompt} correctPairs={q.correctValues} correctChoice={q.prompt.kind === 'four' ? q.correctValues?.[0] : undefined} />
    {q.fields.map((f, index) => {
      if (q.prompt.kind === 'pair' && f.state === 'correct') return <div key={f.id} className="review-field state-correct"><span className="review-state">○ 正解</span></div>;
      const full = answerContent(q.prompt, f.lastValue);
      const content = full && q.prompt.kind === 'four'
        ? q.prompt.direction === 'A' || q.prompt.direction === 'D' ? { path: full.path } : { name: full.name }
        : full;
      return <div key={f.id} className={`review-field state-${f.state}`}>
        <span className="review-state">{STATE_LABEL[f.state]}</span>
        {f.state !== 'unanswered' && <span>{q.fields.length > 1 ? `回答 ${index + 1}` : '回答'}</span>}
        {content ? <Answer content={content} label="回答の構造式" /> : f.lastAnswer}
        {f.attempts > 1 && <span>{f.attempts}回挑戦</span>}
      </div>;
    })}
    {q.prompt.kind === 'pair' && remaining.length > 0 && <div className="review-field"><span>正答</span>
      {remaining.map(value => {
        const content = answerContent(q.prompt, value);
        return content && <Answer key={value} content={content} label="正答の構造式" />;
      })}
    </div>}
  </li>;
  })}</ol>;
}
