export type SupporterGuideId = 'listen' | 'avoid' | 'care' | 'steady'

export type SupporterGuide = {
  id: SupporterGuideId
  title: string
  summary: string
  description: string
  readTime: string
  tone: 'sage' | 'blush'
  steps: string[]
  reassurance: string
}

export const SUPPORTER_GUIDES: SupporterGuide[] = [
  {
    id: 'listen',
    title: 'Listen without blame',
    summary: 'How your first response shapes healing.',
    description:
      'Believe her immediately, keep your tone calm, and let her choose what she wants to share without pressing for details.',
    readTime: '3 min read',
    tone: 'sage',
    steps: [
      'Say clearly: "I believe you. It is not your fault, and you are not alone."',
      'Keep your voice steady and sit at a comfortable distance without rushing to fix everything.',
      'Let her decide what she wants to tell you and when—never pressure her for details.',
      'Follow her lead on whether she wants quiet company, practical help, or time to rest.',
    ],
    reassurance: 'Being believed by one trusted person is one of the strongest protectors for recovery.',
  },
  {
    id: 'avoid',
    title: 'What not to say',
    summary: 'Avoiding self-blame and harmful myths, even when well meant.',
    description:
      "Skip questions about what happened or why she didn't act differently. Anchor her with steadiness and reassurance.",
    readTime: '4 min read',
    tone: 'blush',
    steps: [
      'Avoid "Why were you there?", "Why didn\'t you scream?", or "What were you wearing?"—these shift blame onto her.',
      'Avoid pressing for proof or questioning her memory, which can feel traumatic and isolating.',
      'Avoid telling her to stay silent to protect family reputation or urging quick forgiveness.',
      'Replace interrogation with presence: "You didn\'t deserve this, and I\'m staying beside you."',
    ],
    reassurance: 'The responsibility always belongs solely to the person who caused harm—never the survivor.',
  },
  {
    id: 'care',
    title: 'Helping her get care',
    summary: 'Supporting medical, counselling, and legal choices at her pace.',
    description:
      'Offer practical accompaniment to trusted clinics or counsellors while respecting her consent at every step.',
    readTime: '5 min read',
    tone: 'sage',
    steps: [
      'Ask before calling anyone or sharing her story with relatives, leaders, or authorities.',
      'Explain options gently: medical care (especially within 72 hours), confidential counselling, or legal aid.',
      'Offer concrete help—transport, childcare, sitting in the waiting room, or helping write down questions.',
      'Respect "not right now" if she is not ready for a formal report or medical step today.',
    ],
    reassurance: 'Giving control back to the survivor is part of healing after control was taken away.',
  },
  {
    id: 'steady',
    title: 'Staying steady yourself',
    summary: 'Grounding yourself so you can remain a calm, reliable anchor.',
    description:
      'Caring for someone you love takes emotional energy. Pause to breathe and lean on confidential support when needed.',
    readTime: '3 min read',
    tone: 'sage',
    steps: [
      'Notice your own anger, shock, or grief—process those feelings privately or with a confidential professional rather than unloading them on her.',
      'Take slow breaths before difficult conversations so your presence feels safe and predictable.',
      'Keep her identity private even when seeking advice for yourself.',
      'Rest, eat, and ask trusted professionals for guidance so you can stay steady over time.',
    ],
    reassurance: 'You do not have to be perfect; being calm, patient, and respectful is enough.',
  },
]

export function getSupporterGuide(id: string): SupporterGuide | undefined {
  return SUPPORTER_GUIDES.find((g) => g.id === id)
}
