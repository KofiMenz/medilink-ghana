import type { IconName } from '@/components/ui';

export type LocalLanguage = 'Twi' | 'Ewe' | 'Ga' | 'Dagbani' | 'Hausa';

export const localLanguages: { key: LocalLanguage; native: string }[] = [
  { key: 'Twi', native: 'Twi' },
  { key: 'Ewe', native: 'Eʋegbe' },
  { key: 'Ga', native: 'Ga' },
  { key: 'Dagbani', native: 'Dagbani' },
  { key: 'Hausa', native: 'Hausa' },
];

export const languageTips: Record<'English' | LocalLanguage, { text: string; english: string }> = {
  English: {
    text: 'Wash your hands with soap before eating and after using the toilet.',
    english: 'Wash your hands with soap before eating and after using the toilet.',
  },
  Twi: {
    text: 'Hohoro wo nsa wɔ samina mu ansa na woadidi, na woadi aguadi akyi.',
    english: 'Wash your hands with soap before eating and after using the toilet.',
  },
  Ewe: {
    text: 'Klɔ asi wò kple sabuni hafi aɖu nu, eye ne èyi agu me vɔ la.',
    english: 'Wash your hands with soap before eating and after using the toilet.',
  },
  Ga: {
    text: 'Fɔɔ ohe kɛ sabuni dani oye nii, kɛ oje agu mli otsɔɔ lɛ.',
    english: 'Wash your hands with soap before eating and after using the toilet.',
  },
  Dagbani: {
    text: 'Suhi a nuu ni sabuni pɔi ka a di bindirigu, ka a lahi suhi li bɛ ni a yi gbini ni na.',
    english: 'Wash your hands with soap before eating and after using the toilet.',
  },
  Hausa: {
    text: 'Wanke hannuwanka da sabulu kafin cin abinci da bayan gidan wanka.',
    english: 'Wash your hands with soap before eating and after using the toilet.',
  },
};

export type ArticleCategory =
  | 'First aid'
  | 'Maternal & child'
  | 'Malaria & fever'
  | 'Nutrition'
  | 'Heart health'
  | 'Mental health'
  | 'Health services';

export type Article = {
  id: string;
  title: string;
  category: ArticleCategory;
  minutes: number;
  summary: string;
  icon: IconName;
  color: string;
  background: string;
  keyMessage: string;
  local: Partial<Record<LocalLanguage, string>>;
  steps?: string[];
  sections: { heading: string; body: string }[];
  emergency?: boolean;
};

export const articles: Article[] = [
  {
    id: 'malaria-fever',
    title: 'Malaria: when a fever needs a test',
    category: 'Malaria & fever',
    minutes: 4,
    summary: 'Every fever is not malaria — but in Ghana it should always be checked before treatment.',
    icon: 'bug',
    color: '#C2402F',
    background: '#FBE9E6',
    keyMessage: 'Any fever should be tested for malaria before starting treatment.',
    local: {
      Twi: 'Feferɔ biara, yɛ malaria nhwɛsoɔ ansa na yɛama aduro.',
      Ewe: 'Dɔ̃dɔ̃ ɖe sia ɖe, wokpɔa malaria ƒo me hafi wona atike.',
      Hausa: 'Kowace zazzaɓi, a yi gwajin zazzaɓin cizon sauro kafin a ba da magani.',
    },
    sections: [
      {
        heading: 'Test before you treat',
        body: 'A rapid diagnostic test (RDT) takes about 15 minutes and is available at most pharmacies, clinics and hospitals. Treating every fever with antimalarials without a test can waste money, hide other illnesses and encourage resistance. If the test is negative, ask what else could be causing the fever.',
      },
      {
        heading: 'When to seek care the same day',
        body: 'Go to a clinic urgently if a child under five has a fever, if you are pregnant, or if anyone has confusion, convulsions, difficulty breathing, dark urine or cannot keep fluids down. These are danger signs that need a clinician, not a wait-and-see approach.',
      },
      {
        heading: 'Prevention at home',
        body: 'Sleep under a treated net every night, clear standing water around the compound, and screen windows where possible. Pregnant women and young children benefit most from consistent net use.',
      },
    ],
  },
  {
    id: 'first-aid-bleeding',
    title: 'First aid: severe bleeding',
    category: 'First aid',
    minutes: 3,
    summary: 'Firm, continuous pressure saves lives before an ambulance arrives.',
    icon: 'water',
    color: '#C2402F',
    background: '#FBE9E6',
    keyMessage: 'Press hard on the wound with a clean cloth for 10 minutes without lifting to check.',
    local: {
      Twi: 'Fa ntoma a ɛteɛ te so pintinn simma du, na mma woamfi so.',
      Ewe: 'Tsɔ avɔ dzɔdzɔ ɖe ablɔ dzi sima ewo, mègaɖe ɖa o.',
      Hausa: 'Matsa rauni da tsaftataccen kyalle na minti goma ba tare da cirewa ba.',
    },
    emergency: true,
    steps: [
      'Call 112 or 193 and put the phone on speaker.',
      'Press a clean cloth firmly on the wound with both hands.',
      'Keep pressing for 10 minutes without lifting to look.',
      'Raise the injured arm or leg above heart level if you can.',
      'If blood soaks through, add another cloth on top — do not remove the first one.',
      'Keep the person warm and still until help arrives.',
    ],
    sections: [
      {
        heading: 'What not to do',
        body: 'Do not pull out an object stuck in the wound. Do not use a tourniquet unless you have been trained and the bleeding cannot be controlled. Do not put soil, ash or herbs on the wound.',
      },
    ],
  },
  {
    id: 'first-aid-choking',
    title: 'Choking: what to do in the first minute',
    category: 'First aid',
    minutes: 3,
    summary: 'Back blows and abdominal thrusts can clear a blocked airway.',
    icon: 'alert-circle',
    color: '#B96C25',
    background: '#FBF0E3',
    keyMessage: 'If someone cannot breathe, speak or cough, start back blows immediately and call 112.',
    local: {
      Twi: 'Sɛ obi ntumi nhome, nkasa anaa ɔntumi nteɛ so a, fi ne kɔn mu ntɛm na frɛ 112.',
      Hausa: 'Idan mutum ba zai iya numfashi, magana ko tari ba, fara duka a bayansa yanzu kuma ka kira 112.',
    },
    emergency: true,
    steps: [
      'Ask: “Are you choking?” If they cannot speak or cough, act now.',
      'Give 5 firm back blows between the shoulder blades.',
      'If still blocked, give 5 abdominal thrusts (adults and children over 1).',
      'Alternate 5 back blows and 5 thrusts until the object clears.',
      'Call 112 if they become unresponsive — start CPR if trained.',
      'For a baby under 1, use 5 back blows and 5 chest thrusts, not abdominal thrusts.',
    ],
    sections: [
      {
        heading: 'Afterwards',
        body: 'Anyone who needed abdominal thrusts should be checked by a clinician, even if they feel fine. Internal injury is possible.',
      },
    ],
  },
  {
    id: 'first-aid-burns',
    title: 'Burns: cool, cover, call',
    category: 'First aid',
    minutes: 3,
    summary: 'Cool running water for 20 minutes limits damage and pain.',
    icon: 'flame',
    color: '#C2402F',
    background: '#FBE9E6',
    keyMessage: 'Cool a burn under running water for 20 minutes — never apply ice, oil or toothpaste.',
    local: {
      Twi: 'Fa nsuo a ɛsen ma ogya hye so simma 20, na mfa ahyɛ mu, ngo anaa toothpaste nni so.',
      Hausa: 'Sanyaya wuta da ruwan famfo na minti 20 — kada ka saka kankara, mai ko man goge baki.',
    },
    emergency: true,
    steps: [
      'Remove the person from the heat source safely.',
      'Cool the burn under cool running water for 20 minutes.',
      'Remove rings and tight items before swelling starts.',
      'Cover loosely with cling film or a clean, non-fluffy cloth.',
      'Do not burst blisters or apply oil, butter, toothpaste or herbs.',
      'Call 112 for deep, large, facial, hand or genital burns, or any burn in a young child.',
    ],
    sections: [
      {
        heading: 'Electrical and chemical burns',
        body: 'Switch off the power before touching anyone. For chemical burns, brush off dry chemicals then rinse with plenty of water. Both need medical review.',
      },
    ],
  },
  {
    id: 'antenatal-first-visit',
    title: 'Your first antenatal visit',
    category: 'Maternal & child',
    minutes: 5,
    summary: 'What to expect, what to bring and why booking early matters.',
    icon: 'heart',
    color: '#B96C25',
    background: '#FBF0E3',
    keyMessage: 'Book antenatal care as soon as you think you are pregnant — early visits protect you and the baby.',
    local: {
      Twi: 'Kɔ ayaresabea ntɛm bere a wosusu sɛ wonyinsɛn, na ɛboa wo ne abofra no.',
      Ewe: 'Yi kɔ dzi kaba ne èbu be yefɔ fu, esi wò kple vidɔ la.',
      Hausa: 'Je asibiti da zarar kin yi tsammanin ciki — ziyarar farko tana kare ku da jariri.',
    },
    sections: [
      {
        heading: 'Why book early',
        body: 'The first visit confirms the pregnancy, checks your blood pressure, blood group, haemoglobin and infections, and starts folic acid and iron. Early care helps catch problems like anaemia and high blood pressure before they become dangerous.',
      },
      {
        heading: 'What to bring',
        body: 'Bring your NHIS card if you have one, any previous maternity records, a list of medicines you take, and the first day of your last period if you know it. Ask a family member to come with you if you can.',
      },
      {
        heading: 'Questions worth asking',
        body: 'Ask about your expected delivery date, the antenatal schedule for your clinic, danger signs to watch for, and where to go at night if labour starts. Write the answers down or save them in your health records.',
      },
    ],
  },
  {
    id: 'child-immunisations',
    title: 'Childhood immunisations in Ghana',
    category: 'Maternal & child',
    minutes: 4,
    summary: 'The routine schedule from birth to 18 months, and what to do if you fall behind.',
    icon: 'shield-checkmark',
    color: '#0B6E4F',
    background: '#E7F3EC',
    keyMessage: 'Keep your child’s weighing card safe and go for every scheduled vaccine — missed doses can usually be caught up.',
    local: {
      Twi: 'Kora wo abofra no weighing card so yie na kɔ vaccine biara a wɔahyɛ da. Sɛ wogyee a, wobɛtumi afi ase bio.',
      Hausa: 'Kiyaye katin auna jariri kuma je kowane allurar da aka tsara. Idan an rasa, ana iya ci gaba.',
    },
    sections: [
      {
        heading: 'Routine schedule',
        body: 'At birth: BCG, oral polio 0 and hepatitis B. At 6, 10 and 14 weeks: oral polio, pentavalent, PCV and rotavirus, with IPV at 14 weeks. At 9 months: measles-rubella, yellow fever and vitamin A. At 18 months: measles-rubella 2 and vitamin A. Your clinic card is the final guide.',
      },
      {
        heading: 'If you miss a date',
        body: 'Do not restart the schedule. Take your child and the card to the nearest child welfare clinic — most missed doses can be given late. Ask the nurse to write the next date clearly.',
      },
      {
        heading: 'After a vaccine',
        body: 'Mild fever, fussiness and a sore leg are common for a day or two. Give extra fluids and ask the nurse about paracetamol dosing. Seek care if the child is very drowsy, has difficulty breathing or a high fever that will not settle.',
      },
    ],
  },
  {
    id: 'eating-well',
    title: 'Eating well on a family budget',
    category: 'Nutrition',
    minutes: 4,
    summary: 'Build balanced plates with local foods that are affordable and in season.',
    icon: 'nutrition',
    color: '#1F7A73',
    background: '#E4F3F1',
    keyMessage: 'Half the plate vegetables and fruit, one quarter staples, one quarter beans, fish, egg or meat.',
    local: {
      Twi: 'Fa wo aduane no fa bi ma atɔsodeɛ ne nnɔbae, fa bi ma aduane a ɛyɛ den, na fa bi ma adua ne nam.',
      Hausa: 'Raba farantin: rabi kayan lambu da ’ya’yan itace, kwata sitaci, kwata wake ko kifi ko nama.',
    },
    sections: [
      {
        heading: 'The plate model',
        body: 'Fill half the plate with vegetables and fruit, one quarter with a staple such as rice, kenkey, banku, yam or plantain, and one quarter with protein such as beans, groundnuts, fish, eggs or chicken. This works for adults and older children.',
      },
      {
        heading: 'Cheap, nutrient-dense choices',
        body: 'Eggs, sardines, beans, groundnuts, dark green leaves, kontomire, okro and seasonal fruit give a lot of nutrition for the price. Buy staples in bulk with a neighbour when you can.',
      },
      {
        heading: 'For young children',
        body: 'From 6 months, add thick mashed foods and continue breastfeeding up to 2 years. Add a little oil or groundnut paste to increase energy, and offer small meals 3–4 times a day with snacks.',
      },
    ],
  },
  {
    id: 'blood-pressure',
    title: 'Know your numbers: blood pressure',
    category: 'Heart health',
    minutes: 4,
    summary: 'Why a silent reading matters, and how to measure it properly.',
    icon: 'pulse',
    color: '#2B6C90',
    background: '#E7F1F7',
    keyMessage: 'A blood pressure of 140/90 or higher on repeated readings needs a clinician’s review.',
    local: {
      Twi: 'Sɛ wɔsusu wo mogya mmɔdenmɔ na ɛyɛ 140/90 anaasɛ ɛboro so mpɛn pii a, kɔ hwɛ dɔkotani.',
      Ewe: 'Ne wokpɔ wò ʋu ƒe ŋusẽ 140/90 alo wu eme zi geɖe la, yi ɖakpɔ ɖɔkta.',
      Hausa: 'Idan hawan jini ya kasance 140/90 ko sama da haka a lokuta da yawa, ga likita.',
    },
    sections: [
      {
        heading: 'How to measure at home',
        body: 'Sit quietly for 5 minutes, feet flat, back supported, arm at heart level. Avoid coffee, smoking and exercise for 30 minutes before. Take two readings a minute apart and write them down.',
      },
      {
        heading: 'What the numbers mean',
        body: 'Around 120/80 is normal. 130–139/85–89 is raised. 140/90 or above on repeated readings is high blood pressure. Very high readings with headache, chest pain or blurred vision need urgent care.',
      },
      {
        heading: 'Lowering your risk',
        body: 'Reduce added salt and processed foods, stay active, limit alcohol, and take prescribed medicines every day even when you feel well. Ask a family member to help you remember doses.',
      },
    ],
  },
  {
    id: 'mental-health',
    title: 'Talking about how you feel',
    category: 'Mental health',
    minutes: 4,
    summary: 'Stress and low mood are common, treatable and worth discussing.',
    icon: 'chatbubbles',
    color: '#6B58A6',
    background: '#EFECF8',
    keyMessage: 'You do not have to manage alone — talking to a trained counsellor is a sign of strength.',
    local: {
      Twi: 'Ɛnyɛ wo nko ara na ɛsɛ sɛ wosusu ho — kasa kyerɛ obi a wɔatetee no wɔ akwankyerɛ mu.',
      Ewe: 'Menye wò ɖekae nàtsɔ nu le — ƒo nu kple ame si woahe nufi na.',
      Hausa: 'Ba dole ba ka rike kanka shi kaɗai — magana da mai ba da shawara horo ne.',
    },
    sections: [
      {
        heading: 'When to reach out',
        body: 'If low mood, worry or poor sleep lasts most days for two weeks, or affects work, school or relationships, speak to a clinician or counsellor. Persistent thoughts of harming yourself need help immediately — call 112 or go to the nearest emergency department.',
      },
      {
        heading: 'Small steps that help',
        body: 'Keep a regular sleep time, move your body daily, stay connected with one trusted person, and reduce alcohol. These are supports, not a replacement for professional care.',
      },
      {
        heading: 'Confidential support',
        body: 'Virtual counselling through MEDILINK can be held in English, Twi or Ewe. Your notes are visible only to you unless you choose to share an update with your Family Circle.',
      },
    ],
  },
  {
    id: 'virtual-visit',
    title: 'Getting the most from a virtual visit',
    category: 'Health services',
    minutes: 3,
    summary: 'Prepare your space, symptoms and medicines before the call starts.',
    icon: 'videocam',
    color: '#2B6C90',
    background: '#E7F1F7',
    keyMessage: 'Write down your top three concerns and have your medicines nearby before the consultation.',
    local: {
      Hausa: 'Rubuta manyan matsalolinka uku kuma ka ajiye magungunanka kusa da kai kafin tattaunawa.',
      Twi: 'Kyerɛw nsɛm abiɛsa a ɛda wo so, na fa wo aduro bɛn wo nkyɛn ansa na woadi nkɔmmɔ.',
    },
    sections: [
      {
        heading: 'Before the call',
        body: 'Sit somewhere quiet with good light and a charged phone. Have your NHIS card, medicine list and any recent test results ready. Write your top three concerns and the questions you want answered.',
      },
      {
        heading: 'During the call',
        body: 'Describe when symptoms started, what makes them better or worse, and any medicines you have tried. Ask the clinician to repeat the plan and tell you what would mean you need in-person care.',
      },
      {
        heading: 'When virtual care is not enough',
        body: 'Chest pain, difficulty breathing, severe bleeding, a seizure or a very sick child need physical care. End the call and go to the nearest emergency department or call 112.',
      },
    ],
  },
];

export const articleCategories: ('All' | ArticleCategory)[] = [
  'All',
  'First aid',
  'Maternal & child',
  'Malaria & fever',
  'Nutrition',
  'Heart health',
  'Mental health',
  'Health services',
];

export function articleById(id?: string | string[]) {
  return articles.find((article) => article.id === id);
}
