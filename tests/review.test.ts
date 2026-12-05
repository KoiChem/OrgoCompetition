import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AnswerPreview, ReviewPrompt } from '../src/Review';
import { COMPOUND_BY_ID, type QuestionPrompt } from '../game/types';

const choices = [{ id: 'methane', name: 'メタン' }, { id: 'ethane', name: 'エタン' }];
const methane = COMPOUND_BY_ID.get('methane')!.structureSvg;
const ethane = COMPOUND_BY_ID.get('ethane')!.structureSvg;

describe('pre-submission review', () => {
  it.each<Extract<QuestionPrompt, { kind: 'four' }>>([
    { kind: 'four', direction: 'B', targetStructure: methane, choices },
    { kind: 'four', direction: 'C', properties: '性質', choices },
  ])('shows only the selected answer structure for direction $direction', (prompt) => {
    const markup = renderToStaticMarkup(createElement(AnswerPreview, { prompt, value: 'ethane' }));
    expect(markup).toContain(ethane);
    expect(markup).toContain('エタン');
    expect(markup).not.toContain(methane);
    expect(renderToStaticMarkup(createElement(ReviewPrompt, { prompt }))).not.toContain(ethane);
  });

  it('never renders a database id absent from the question options', () => {
    const prompt = { kind: 'four', direction: 'C', properties: '性質', choices } as const;
    const markup = renderToStaticMarkup(createElement(AnswerPreview, { prompt: { ...prompt, choices }, value: 'propane' }));
    expect(markup).not.toContain('<img');
    expect(markup).toContain('未回答');
  });

  it('distinguishes a blank passed field from a blank unanswered field', () => {
    const prompt = { kind: 'four', direction: 'C', properties: '性質', choices } as const;
    const passed = renderToStaticMarkup(createElement(AnswerPreview, { prompt: { ...prompt, choices }, state: 'passed' }));
    expect(passed).toContain('パス');
    expect(passed).toContain('再解答可');
    expect(passed).not.toContain('未回答');
  });
});

it.each(['A', 'D'] as const)('renders the chosen structure once within the answer for direction %s', direction => {
  const prompt = { kind: 'four', direction, choices: [{ id: 'ethane', structure: ethane }] } as const;
  const markup = renderToStaticMarkup(createElement(AnswerPreview, { prompt: { ...prompt, choices: [...prompt.choices] }, value: 'ethane' }));
  expect(markup.match(/<img/g)).toHaveLength(1);
  expect(markup).toContain(ethane);
});

it('keeps the submitted pair in the review when its field was passed after an attempt', () => {
  const prompt = { kind: 'pair', structures: ['ethane'], names: ['methane'], category: 'aliphatic' } as const;
  const markup = renderToStaticMarkup(createElement(AnswerPreview, {
    prompt: { ...prompt, structures: [...prompt.structures], names: [...prompt.names] },
    value: 'ethane=methane', slot: 1, state: 'passedRetry',
  }));
  expect(markup).toContain(ethane);
  expect(markup).toContain('メタン');
  expect(markup).toContain('パス・再解答可');
  expect(markup).not.toContain(methane);
});
