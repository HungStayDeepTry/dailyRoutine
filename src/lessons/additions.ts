import type { Level, Stage, Topic } from './curriculum'
import { career } from './career.ts'
import { everyday } from './everyday.ts'
import { interests } from './interests.ts'
import { problems } from './problems.ts'

// Keep a new expression and its flashcard together so edits can't break the lookup.
type Expression = [en: string, vi: string, ipa: string, example: string, translation: string]
type Lesson = Omit<Stage, 'phrases'> & { phrases: [Expression, Expression] }
export type TopicUnit = Topic & Record<Level, Lesson>

export const additionalExamples: Record<string, { ipa: string; example: string; translation: string }> = {}

function stage({ phrases, ...lesson }: Lesson): Stage {
  return {
    ...lesson,
    phrases: phrases.map(([en, vi, ipa, example, translation]) => {
      additionalExamples[en] = { ipa, example, translation }
      return { en, vi }
    }),
  }
}

// Alternate categories in the daily rotation, leaving existing study plans in order.
const groups = new Map<string, TopicUnit[]>()
for (const unit of [...everyday, ...career, ...interests, ...problems]) {
  const group = groups.get(unit.category) ?? []
  group.push(unit)
  groups.set(unit.category, group)
}
const ordered: TopicUnit[] = []
for (let left = Math.max(...Array.from(groups.values(), (g) => g.length)); left > 0; left--) {
  for (const group of groups.values()) {
    if (group.length >= left) ordered.push(group[group.length - left])
  }
}

export const additionalUnits = ordered.map(({ Beginner, Intermediate, Advanced, ...topic }) => ({
  ...topic,
  Beginner: stage(Beginner),
  Intermediate: stage(Intermediate),
  Advanced: stage(Advanced),
}))
