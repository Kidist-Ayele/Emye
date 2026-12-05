import type { CourseTrackInfo, SkillCourse } from '@/types/course.types'

/**
 * Synthetic skills catalogue, bundled so it works offline (see docs/API.md:
 * "skills catalogue … bundled in the PWA"). Partner names are "To confirm":
 * organisations named in the pitch are ones to approach, not confirmed.
 */

export const COURSE_TRACKS: CourseTrackInfo[] = [
  { id: 'safety', label: 'Safety & confidence', description: 'Boundaries, awareness and calm plans for hard moments.' },
  { id: 'money', label: 'Money & business', description: 'Saving, budgeting and starting something of your own.' },
  { id: 'digital', label: 'Digital & technology', description: 'Phone-first skills for study and online work.' },
  { id: 'creative', label: 'Creative & care', description: 'Hands-on skills for flexible income close to home.' },
]

export const COURSE_CATALOGUE: SkillCourse[] = [
  {
    id: 'self-defence-basics',
    track: 'safety',
    title: 'Confidence & Situational Awareness',
    summary: 'Personal boundaries, calm awareness and simple safety plans.',
    description:
      'A gentle, practical course about noticing what feels safe, saying no clearly and having a plan for difficult moments. Every exercise is optional, and you can stop at any time.',
    level: 'beginner',
    delivery: 'blended',
    partner: 'To confirm',
    certificate: true,
    offlineReady: true,
    image: '/images/courses/safety-confidence.jpg',
    imageAlt: 'Shield pendant with a warm glowing heart',
    objectives: [
      'Recognise your own signals of comfort and discomfort',
      'Use short, clear phrases to set a boundary',
      'Build a personal plan with safe places and trusted contacts',
      'Know where to find in-person practice sessions if you want them',
    ],
    modules: [
      {
        id: 'sd-m1',
        title: 'Noticing and trusting yourself',
        summary: 'Awareness starts with listening to your own body.',
        lessons: [
          {
            id: 'sd-l1',
            title: 'Your inner signals',
            summary: 'How your body tells you something feels right or wrong, and why those signals deserve trust.',
            durationMinutes: 8,
            keyPoints: [
              'Discomfort is information, not overreaction',
              'You can pause any situation to check in with yourself',
            ],
            resources: [
              { id: 'sd-l1-r1', kind: 'audio', title: 'Guided body check-in', description: 'A 4-minute recorded exercise you can play offline.' },
            ],
          },
          {
            id: 'sd-l2',
            title: 'Calm awareness in public spaces',
            summary: 'Simple habits for staying aware without living in fear.',
            durationMinutes: 10,
            keyPoints: ['Notice exits and busy, well-lit places', 'Keep a charged phone and one saved number'],
            resources: [
              { id: 'sd-l2-r1', kind: 'worksheet', title: 'My safe places list', description: 'Write down places you can go if you feel unsafe.' },
            ],
          },
        ],
      },
      {
        id: 'sd-m2',
        title: 'Boundaries and plans',
        summary: 'Words and plans that protect your peace.',
        lessons: [
          {
            id: 'sd-l3',
            title: 'Saying no clearly',
            summary: 'Short phrases for refusing, pausing or leaving a conversation.',
            durationMinutes: 9,
            keyPoints: ['“No” is a complete sentence', 'You never owe an explanation for a boundary'],
            resources: [
              { id: 'sd-l3-r1', kind: 'practice', title: 'Practice phrases', description: 'Read the phrases aloud, at your own pace.' },
            ],
          },
          {
            id: 'sd-l4',
            title: 'Your personal safety plan',
            summary: 'Put together trusted contacts, safe places and next steps in one plan.',
            durationMinutes: 12,
            keyPoints: ['Keep the plan short enough to remember', 'Update it whenever your situation changes'],
            resources: [
              { id: 'sd-l4-r1', kind: 'guide', title: 'Safety plan template', description: 'A step-by-step template you fill in privately.' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'personal-budgeting',
    track: 'money',
    title: 'Everyday Bookkeeping & Saving',
    summary: 'Manage your own money and plan small savings from your phone.',
    description:
      'Learn to track what comes in and goes out, set a small savings goal and keep simple records. Designed for a basic phone and a notebook.',
    level: 'beginner',
    delivery: 'online',
    partner: 'To confirm',
    certificate: true,
    offlineReady: true,
    image: '/images/courses/money-business.jpg',
    imageAlt: 'Stack of gold coins beside a growing green sprout',
    objectives: [
      'Track daily income and spending',
      'Create a simple monthly budget',
      'Set and reach a small savings goal',
    ],
    modules: [
      {
        id: 'pb-m1',
        title: 'Knowing your money',
        summary: 'See where your money goes.',
        lessons: [
          {
            id: 'pb-l1',
            title: 'Money in, money out',
            summary: 'A simple way to write down income and spending each day.',
            durationMinutes: 8,
            keyPoints: ['Small amounts add up', 'Write it down the same day'],
            resources: [
              { id: 'pb-l1-r1', kind: 'worksheet', title: 'Daily money log', description: 'A one-page log you can copy into a notebook.' },
            ],
          },
          {
            id: 'pb-l2',
            title: 'Needs and wants',
            summary: 'Sort spending into what you need and what can wait.',
            durationMinutes: 7,
            keyPoints: ['Needs first, then savings, then wants'],
            resources: [],
          },
        ],
      },
      {
        id: 'pb-m2',
        title: 'Planning ahead',
        summary: 'Budgets and savings goals that fit your life.',
        lessons: [
          {
            id: 'pb-l3',
            title: 'Your first monthly budget',
            summary: 'Plan a month with the money you expect to have.',
            durationMinutes: 11,
            keyPoints: ['Plan for the month, review every week'],
            resources: [
              { id: 'pb-l3-r1', kind: 'guide', title: 'Budget template', description: 'Fill-in template with worked example.' },
            ],
          },
          {
            id: 'pb-l4',
            title: 'Saving a little, often',
            summary: 'Set a goal and find a safe place to keep savings.',
            durationMinutes: 9,
            keyPoints: ['A small regular amount beats a large one-off', 'Keep savings where only you control them'],
            resources: [
              { id: 'pb-l4-r1', kind: 'audio', title: 'Saving stories', description: 'Short recorded examples from synthetic learners.' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'small-business-start',
    track: 'money',
    title: 'Starting a Small Business',
    summary: 'Turn a skill into a small, steady income.',
    description:
      'From idea to first customers: choose what to sell, price it fairly and keep simple business records. Builds on Everyday Bookkeeping & Saving.',
    level: 'intermediate',
    delivery: 'online',
    partner: 'To confirm',
    certificate: true,
    offlineReady: true,
    image: '/images/courses/money-business.jpg',
    imageAlt: 'Stack of gold coins beside a growing green sprout',
    objectives: [
      'Choose a business idea that fits your skills and time',
      'Calculate costs and set a fair price',
      'Find your first customers safely',
    ],
    modules: [
      {
        id: 'sb-m1',
        title: 'From idea to plan',
        summary: 'Pick an idea and test it.',
        lessons: [
          {
            id: 'sb-l1',
            title: 'Choosing your idea',
            summary: 'Match what you can do with what people around you need.',
            durationMinutes: 10,
            keyPoints: ['Start with what you already know'],
            resources: [
              { id: 'sb-l1-r1', kind: 'worksheet', title: 'Idea checklist', description: 'Questions to compare two or three ideas.' },
            ],
          },
          {
            id: 'sb-l2',
            title: 'Costs and fair prices',
            summary: 'Work out what each item costs you and what to charge.',
            durationMinutes: 12,
            keyPoints: ['Count your time as a cost', 'Check prices nearby before you decide'],
            resources: [],
          },
        ],
      },
      {
        id: 'sb-m2',
        title: 'Getting started',
        summary: 'First customers and simple records.',
        lessons: [
          {
            id: 'sb-l3',
            title: 'Finding customers safely',
            summary: 'Reach people through trusted networks without sharing more than you want.',
            durationMinutes: 9,
            keyPoints: ['Use a business number separate from your personal one if you can'],
            resources: [
              { id: 'sb-l3-r1', kind: 'guide', title: 'Safe selling tips', description: 'Meeting customers and taking payment safely.' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'digital-skills-start',
    track: 'digital',
    title: 'Digital Marketing & Online Work Basics',
    summary: 'Phone-first digital skills for freelance and junior opportunities.',
    description:
      'Learn the basics of online work from your phone: writing a short profile, using messaging tools professionally and promoting a small service. Includes a lesson on keeping your accounts private.',
    level: 'beginner',
    delivery: 'online',
    partner: 'To confirm',
    certificate: true,
    offlineReady: true,
    image: '/images/courses/digital-technology.jpg',
    imageAlt: 'Laptop on a sunlit desk with a small green plant',
    objectives: [
      'Use your phone confidently for work tasks',
      'Keep your online accounts private and secure',
      'Write a short professional profile',
      'Promote a small service online',
    ],
    modules: [
      {
        id: 'ds-m1',
        title: 'Phone and privacy basics',
        summary: 'Be confident and safe online.',
        lessons: [
          {
            id: 'ds-l1',
            title: 'Your phone as a work tool',
            summary: 'Settings, storage and apps that make work easier.',
            durationMinutes: 8,
            keyPoints: ['Keep work apps in one place', 'Free up storage before you start'],
            resources: [],
          },
          {
            id: 'ds-l2',
            title: 'Private and secure accounts',
            summary: 'Strong passcodes, two-step sign-in and what not to share publicly.',
            durationMinutes: 11,
            keyPoints: ['Use a different passcode for each important account', 'Check who can see your profile'],
            resources: [
              { id: 'ds-l2-r1', kind: 'guide', title: 'Account privacy checklist', description: 'A step-by-step checklist for common apps.' },
            ],
          },
        ],
      },
      {
        id: 'ds-m2',
        title: 'Working online',
        summary: 'Profiles, messages and promotion.',
        lessons: [
          {
            id: 'ds-l3',
            title: 'Writing your profile',
            summary: 'Describe your skills in a few honest sentences.',
            durationMinutes: 9,
            keyPoints: ['Lead with what you can do for someone'],
            resources: [
              { id: 'ds-l3-r1', kind: 'worksheet', title: 'Profile builder', description: 'Fill-in prompts for a short profile.' },
            ],
          },
          {
            id: 'ds-l4',
            title: 'Promoting a small service',
            summary: 'Photos, short posts and replying to customers.',
            durationMinutes: 10,
            keyPoints: ['Clear photos and a clear price', 'Reply politely and promptly'],
            resources: [],
          },
        ],
      },
    ],
  },
  {
    id: 'spreadsheets-intro',
    track: 'digital',
    title: 'Spreadsheets for Everyday Work',
    summary: 'Lists, sums and simple tables on a phone or computer.',
    description:
      'Learn to make tidy lists, add up numbers automatically and share a simple table. Useful for shops, savings groups and office jobs.',
    level: 'intermediate',
    delivery: 'online',
    partner: 'To confirm',
    certificate: false,
    offlineReady: true,
    image: '/images/courses/digital-technology.jpg',
    imageAlt: 'Laptop on a sunlit desk with a small green plant',
    objectives: ['Create and format a simple table', 'Add totals with formulas', 'Keep a stock or savings list up to date'],
    modules: [
      {
        id: 'ss-m1',
        title: 'Tables and totals',
        summary: 'The building blocks of a spreadsheet.',
        lessons: [
          {
            id: 'ss-l1',
            title: 'Rows, columns and cells',
            summary: 'Find your way around a spreadsheet.',
            durationMinutes: 7,
            keyPoints: ['One kind of information per column'],
            resources: [],
          },
          {
            id: 'ss-l2',
            title: 'Adding things up',
            summary: 'Use SUM to total a column automatically.',
            durationMinutes: 9,
            keyPoints: ['Formulas update when numbers change'],
            resources: [
              { id: 'ss-l2-r1', kind: 'practice', title: 'Practice table', description: 'A small example table to try formulas on.' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'creative-care-work',
    track: 'creative',
    title: 'Photography & Local Event Crafts',
    summary: 'Low-cost creative skills for flexible income close to home.',
    description:
      'Take better photos with a phone and create simple decorations for local events. Mostly practical, with in-person workshops where partners are available.',
    level: 'beginner',
    delivery: 'in_person',
    partner: 'To confirm',
    certificate: true,
    offlineReady: true,
    image: '/images/courses/creative-care.jpg',
    imageAlt: 'Wooden artist palette and paintbrush',
    objectives: [
      'Take clear, well-lit photos with a phone',
      'Plan simple decorations on a small budget',
      'Show your work to potential customers',
    ],
    modules: [
      {
        id: 'cc-m1',
        title: 'Phone photography',
        summary: 'Light, framing and editing.',
        lessons: [
          {
            id: 'cc-l1',
            title: 'Using natural light',
            summary: 'Find the best light for people and products.',
            durationMinutes: 8,
            keyPoints: ['Face the light, not away from it', 'Soft daylight beats harsh noon sun'],
            resources: [],
          },
          {
            id: 'cc-l2',
            title: 'Framing and simple edits',
            summary: 'Compose a photo and make small, honest edits.',
            durationMinutes: 10,
            keyPoints: ['Keep the background simple'],
            resources: [
              { id: 'cc-l2-r1', kind: 'practice', title: 'Ten-photo challenge', description: 'Ten small practice tasks around your home.' },
            ],
          },
        ],
      },
      {
        id: 'cc-m2',
        title: 'Event crafts',
        summary: 'Decorations that look good and cost little.',
        lessons: [
          {
            id: 'cc-l3',
            title: 'Planning on a small budget',
            summary: 'Choose materials and estimate costs for an event.',
            durationMinutes: 9,
            keyPoints: ['Reuse and borrow where possible'],
            resources: [
              { id: 'cc-l3-r1', kind: 'worksheet', title: 'Event cost sheet', description: 'Estimate materials and time for one event.' },
            ],
          },
        ],
      },
    ],
  },
]
