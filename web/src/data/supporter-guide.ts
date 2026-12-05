import { ROUTES } from '@/constants/routes'
import type { SupporterFaq, SupporterModule, SupporterWorkflowStep } from '@/types/supporter.types'

/**
 * Supporter guide content, bundled for offline use (docs/API.md).
 * DRAFT: written for the demo from the build guide's four modules. Must be
 * reviewed and signed off by the psychologist before real use
 * (see src/data/supporter-modules.json note). Calm wording: "survivor", never "victim".
 */

export const SUPPORTER_MODULES: SupporterModule[] = [
  {
    id: 'listen',
    order: 1,
    title: 'Listen without blame',
    summary: 'How your first response shapes her healing.',
    minutes: 6,
    intro:
      'When someone shares that they were hurt, the first reaction they meet matters a great deal. You do not need perfect words. Being calm, believing her and letting her lead is what helps most.',
    sections: [
      {
        heading: 'Believe her',
        body: 'Most people who share an experience of violence are telling the truth. Questioning her story, even gently, can make her stop talking to anyone.',
        points: ['Thank her for trusting you', 'Tell her it was not her fault', 'Avoid asking for proof or details'],
      },
      {
        heading: 'Let her lead',
        body: 'She decides what to share, how much and when. Silence is fine. You do not need to fill it.',
        points: ['Ask open, gentle questions, or none at all', 'Let her stop at any time', 'Keep what she tells you private'],
      },
      {
        heading: 'Stay calm',
        body: 'Anger at the person who hurt her is natural, but strong reactions can frighten her or make her feel responsible for your feelings. Take a breath before you respond.',
      },
    ],
    trySaying: ['I believe you.', 'It was not your fault.', 'Thank you for telling me.', 'You can take your time.'],
    avoidSaying: ['Why didn’t you tell me sooner?', 'Are you sure?', 'What were you doing there?'],
    takeaway: 'Believe, listen, and let her lead. That is already real support.',
  },
  {
    id: 'avoid',
    order: 2,
    title: 'What not to say',
    summary: 'Avoiding blame and harmful myths, even when meant kindly.',
    minutes: 5,
    intro:
      'Some words hurt even when we mean well. Many common sayings carry blame or pressure. Knowing them helps you avoid them.',
    sections: [
      {
        heading: 'Words that carry blame',
        body: 'Questions about her clothes, where she was, or why she did not fight back suggest she caused what happened. She did not. Freezing is a natural body response, not consent.',
      },
      {
        heading: 'Pressure to act',
        body: 'Telling her she must report, must leave, or must forget it takes away her control. Control is what violence took from her. Healing means giving it back.',
        points: ['Offer choices, not instructions', 'Respect a “no” or “not now”'],
      },
      {
        heading: 'Protecting “honour” or the family',
        body: 'Asking her to keep quiet for the family’s sake, or to resolve things privately with the person who harmed her, puts her at risk and adds to her pain.',
      },
    ],
    trySaying: ['Whatever you decide, I’m with you.', 'What would help right now?', 'Your reaction makes sense.'],
    avoidSaying: [
      'You should have fought back.',
      'Just forget about it and move on.',
      'Think of what people will say.',
      'You have to report it.',
    ],
    takeaway: 'No blame, no pressure, no secrecy for others’ sake. Her choices come first.',
  },
  {
    id: 'care',
    order: 3,
    title: 'Helping her get care',
    summary: 'Supporting her choices without taking control away.',
    minutes: 7,
    intro:
      'Medical care, counselling and legal help can all make a difference. Your role is to share information and practical help, while the decisions stay hers.',
    sections: [
      {
        heading: 'Time-sensitive medical care',
        body: 'If the assault was recent, some care works best quickly: medicine to prevent HIV (PEP) works best within 72 hours, and emergency contraception within 5 days. A one-stop centre can provide care in one place.',
        points: ['Share this information gently, without pressure', 'Offer practical help: transport, company, child care'],
      },
      {
        heading: 'Counselling and faith support',
        body: 'Talking with a trained counsellor or a trusted religious leader can help. In the app she can choose either, using a random nickname, never her real name.',
      },
      {
        heading: 'Reporting is her decision',
        body: 'Reporting can be important, but it must be her choice and her timing. The app only sends a report after she reads and confirms exactly what will be shared, and she can withdraw it.',
      },
    ],
    trySaying: ['Would you like me to come with you?', 'Here is some information, in case it helps.', 'You don’t have to decide today.'],
    avoidSaying: ['I already told the police.', 'I’ve made you an appointment.', 'If you don’t go, I will.'],
    takeaway: 'Share information and practical help. She makes the decisions.',
  },
  {
    id: 'yourself',
    order: 4,
    title: 'Looking after yourself',
    summary: 'Supporting someone is hard. Your wellbeing matters too.',
    minutes: 5,
    intro:
      'Hearing about violence against someone you love can bring up anger, sadness, guilt or fear. These feelings are normal. Caring for yourself helps you keep supporting her.',
    sections: [
      {
        heading: 'Notice your own feelings',
        body: 'Trouble sleeping, irritability or feeling overwhelmed are common reactions for supporters. Notice them without judgement.',
      },
      {
        heading: 'Find your own support',
        body: 'Talk to someone you trust, a counsellor or a religious leader about how you feel. Do not share her story or identity without her permission.',
        points: ['Protect her privacy when you seek support', 'Take short breaks and rest'],
      },
      {
        heading: 'Know your limits',
        body: 'You cannot fix everything, and you do not have to. Being present and reliable is enough. Professionals can help with the rest.',
      },
    ],
    trySaying: ['I need a short break, and I’ll be back.', 'I care about you, and I’m also getting support for myself.'],
    avoidSaying: ['I can’t handle this.', 'Your story is too much for me.'],
    takeaway: 'Look after yourself too. It helps you keep supporting her.',
  },
]

export const SUPPORTER_RESPONSIBILITIES = {
  do: [
    'Listen calmly and believe her',
    'Keep what she shares private',
    'Share information about care, gently and without pressure',
    'Offer practical help: company, transport, a safe place',
    'Respect her decisions, including “not now”',
  ],
  dont: [
    'Ask for proof or detailed questions',
    'Contact her family, the person who harmed her, or the police without her agreement',
    'Make decisions or appointments for her',
    'Share her story with others',
    'Promise outcomes you cannot control',
  ],
}

export const SUPPORTER_WORKFLOW: SupporterWorkflowStep[] = [
  {
    id: 'learn',
    title: 'Read or listen to the four modules',
    body: 'Each takes about five minutes. Use the Listen button to hear a module read aloud. It works offline.',
  },
  {
    id: 'support',
    title: 'Support her on her terms',
    body: 'Use what you learned when you talk with her. The guide never asks about her and never contacts anyone.',
  },
  {
    id: 'care',
    title: 'Share options for care',
    body: 'If she wants help, share the medical, counselling and reporting options. Time-sensitive care is explained in module 3.',
    href: `${ROUTES.SUPPORTER}/care`,
    linkLabel: 'Open module 3',
  },
  {
    id: 'danger',
    title: 'If someone is in danger right now',
    body: 'Use the Safety page for emergency and hotline contacts. They are shown even when you are offline.',
    href: ROUTES.SAFETY,
    linkLabel: 'Go to Safety',
  },
]

export const SUPPORTER_FAQ: SupporterFaq[] = [
  {
    id: 'notified',
    question: 'Will she or anyone else know I am using this guide?',
    answer:
      'No. The supporter guide never asks anything about her, and it never contacts her or her family. Your reading progress is saved only on this phone, encrypted with your PIN. Email updates are sent only if you turned them on in your profile.',
  },
  {
    id: 'report-for-her',
    question: 'Can I report what happened on her behalf?',
    answer:
      'Reports in the app are made by the survivor herself, after she sees a consent screen listing exactly what will be shared. If someone is in immediate danger, use the Safety page for emergency contacts.',
  },
  {
    id: 'not-talking',
    question: 'What if she does not want to talk about it?',
    answer:
      'That is her right. Let her know you are there whenever she is ready, and keep showing up in everyday ways. Pressure usually makes people share less.',
  },
  {
    id: 'right-words',
    question: 'What if I already said something hurtful?',
    answer:
      'It happens. You can go back and say: “I’m sorry for what I said. It wasn’t your fault, and I’m here for you.” Repair matters more than getting it perfect the first time.',
  },
  {
    id: 'me',
    question: 'I am struggling too. Where can I get help?',
    answer:
      'Your feelings are valid. Module 4 covers looking after yourself. You can also speak with a counsellor or religious leader, without sharing her identity.',
  },
  {
    id: 'clear',
    question: 'How do I remove my reading progress?',
    answer: 'Go to Settings → Your data on this phone, and choose “Clear supporter guide progress”.',
  },
]
