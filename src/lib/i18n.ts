import {Language} from '@/types';

const DICTIONARY = {
  appName: {en: '90-Day Command Center', hi: '90-दिन कमांड सेंटर'},
  dashboard: {en: 'Dashboard', hi: 'डैशबोर्ड'},
  tracker: {en: '90-Day Tracker', hi: '90-दिन ट्रैकर'},
  tracks: {en: 'Learning Tracks', hi: 'लर्निंग ट्रैक'},
  mentor: {en: 'AI Mentor & Guides', hi: 'AI मेंटर और गाइड'},
  sandbox: {en: 'Code Sandbox', hi: 'कोड सैंडबॉक्स'},
  notes: {en: 'Notes & Journal', hi: 'नोट्स और जर्नल'},
  focus: {en: 'Focus Timer', hi: 'फोकस टाइमर'},
  flashcards: {en: 'Flashcards', hi: 'फ़्लैशकार्ड'},
  resources: {en: 'Resources', hi: 'संसाधन'},
  projects: {en: 'Projects & Career', hi: 'प्रोजेक्ट और करियर'},
  community: {en: 'Study Rooms & Ranks', hi: 'स्टडी रूम और रैंक'},
  analytics: {en: 'Analytics & Reports', hi: 'विश्लेषण और रिपोर्ट'},
  achievements: {en: 'Achievements', hi: 'उपलब्धियां'},
  settings: {en: 'Profile & Settings', hi: 'प्रोफ़ाइल और सेटिंग्स'},
  logout: {en: 'Sign out', hi: 'लॉग आउट'},
  welcomeBack: {en: 'Welcome back', hi: 'वापसी पर स्वागत है'},
  day: {en: 'Day', hi: 'दिन'},
  streak: {en: 'Current Streak', hi: 'वर्तमान स्ट्रीक'},
  totalXp: {en: 'Total XP', hi: 'कुल XP'},
  level: {en: 'Level', hi: 'लेवल'},
  focusToday: {en: 'Focus Today', hi: 'आज का फोकस'},
  completion: {en: 'Overall Completion', hi: 'कुल प्रगति'},
  completedTasks: {en: 'Completed Tasks', hi: 'पूरे किए गए कार्य'},
  done: {en: 'Done', hi: 'पूरा'},
  partial: {en: 'Partial', hi: 'आंशिक'},
  missed: {en: 'Missed', hi: 'छूटा'},
  pending: {en: 'Pending', hi: 'बाकी'},
  save: {en: 'Save Changes', hi: 'बदलाव सेव करें'},
  add: {en: 'Add', hi: 'जोड़ें'},
  delete: {en: 'Delete', hi: 'हटाएं'},
  start: {en: 'Start', hi: 'शुरू करें'},
  pause: {en: 'Pause', hi: 'रोकें'},
  reset: {en: 'Reset', hi: 'रीसेट'},
  dueToday: {en: 'Due Today', hi: 'आज रिवीजन के लिए'},
  showAnswer: {en: 'Reveal Answer', hi: 'जवाब दिखाएं'},
  again: {en: 'Again', hi: 'फिर से'},
  good: {en: 'Good', hi: 'ठीक'},
  easy: {en: 'Easy', hi: 'आसान'},
  exportCsv: {en: 'Export CSV', hi: 'CSV डाउनलोड करें'},
  printPdf: {en: 'Print / Save PDF', hi: 'PDF प्रिंट / सेव करें'},
  installApp: {en: 'Install App', hi: 'ऐप इंस्टॉल करें'},
} as const;

export type DictKey = keyof typeof DICTIONARY;

export function t(key: DictKey, lang: Language): string {
  return DICTIONARY[key]?.[lang] ?? DICTIONARY[key].en;
}
