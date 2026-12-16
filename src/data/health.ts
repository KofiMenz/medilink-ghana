export const myHealth = {
  name: 'Akosua Mensah',
  dateOfBirth: '12 March 1992',
  age: 34,
  sex: 'Female',
  bloodGroup: 'O+',
  nhis: '4029 1188 552',
  height: '165 cm',
  weight: '68 kg',
  allergies: ['Penicillin'],
  conditions: ['Mild hypertension'],
  emergencyContact: { name: 'Kojo Mensah', relation: 'Brother', phone: '024 000 0777' },
  address: 'East Legon, Accra',
};

export type Vital = {
  label: string;
  value: string;
  unit: string;
  note: string;
  icon: 'heart' | 'fitness' | 'water' | 'thermometer';
  tone: 'green' | 'blue' | 'orange' | 'purple';
  measured: string;
};

export const vitals: Vital[] = [
  { label: 'Blood pressure', value: '118/76', unit: 'mmHg', note: 'Within target', icon: 'heart', tone: 'green', measured: '2 days ago' },
  { label: 'Weight', value: '68', unit: 'kg', note: 'Stable', icon: 'fitness', tone: 'blue', measured: '2 days ago' },
  { label: 'Blood glucose', value: '5.4', unit: 'mmol/L', note: 'Fasting, normal', icon: 'water', tone: 'orange', measured: '3 weeks ago' },
  { label: 'Temperature', value: '36.7', unit: '°C', note: 'Normal', icon: 'thermometer', tone: 'purple', measured: '3 weeks ago' },
];

export const visits = [
  { id: 'v1', date: '22 Sep 2026', provider: 'Dr. Efua Asante', place: 'Virtual consultation', reason: 'Blood pressure review', outcome: 'Continue current dose; home readings twice weekly.' },
  { id: 'v2', date: '12 Aug 2026', provider: 'Ridge Hospital', place: 'Outpatients, Accra', reason: 'Persistent headache', outcome: 'Tension headache. Hydration and sleep advice given.' },
  { id: 'v3', date: '3 Jun 2026', provider: 'Korle Bu Laboratory', place: 'Laboratory, Accra', reason: 'Annual health check', outcome: 'Full blood count and lipids within normal range.' },
  { id: 'v4', date: '18 Jan 2026', provider: 'Adabraka Polyclinic', place: 'Child welfare clinic', reason: 'Kwame’s 8-year review', outcome: 'Growth on track; immunisations up to date.' },
];

export const labResults = [
  { id: 'l1', test: 'Full blood count', value: 'Normal', detail: 'Hb 12.9 g/dL • WBC 6.1', date: '3 Jun 2026', status: 'normal' as const },
  { id: 'l2', test: 'Lipid profile', value: 'Borderline', detail: 'LDL 3.3 mmol/L', date: '3 Jun 2026', status: 'review' as const },
  { id: 'l3', test: 'Malaria RDT', value: 'Negative', detail: 'Tested at Ridge Hospital', date: '12 Aug 2026', status: 'normal' as const },
  { id: 'l4', test: 'HbA1c', value: '5.5%', detail: 'No diabetes detected', date: '3 Jun 2026', status: 'normal' as const },
];

export const immunisations = [
  { id: 'i1', name: 'Tetanus & diphtheria (Td)', date: '14 Jan 2026', status: 'Up to date' },
  { id: 'i2', name: 'Hepatitis B (3 doses)', date: 'Completed 2019', status: 'Complete' },
  { id: 'i3', name: 'Influenza (seasonal)', date: 'Due Oct 2026', status: 'Due' },
  { id: 'i4', name: 'COVID-19 booster', date: '8 Nov 2025', status: 'Up to date' },
];

export const epiSchedule = [
  {
    key: 'birth',
    label: 'At birth',
    when: 'Within 24 hours',
    vaccines: ['BCG', 'OPV 0', 'Hepatitis B birth dose'],
  },
  {
    key: '6w',
    label: '6 weeks',
    when: '6 weeks old',
    vaccines: ['OPV 1', 'Pentavalent 1', 'PCV 1', 'Rotavirus 1'],
  },
  {
    key: '10w',
    label: '10 weeks',
    when: '10 weeks old',
    vaccines: ['OPV 2', 'Pentavalent 2', 'PCV 2', 'Rotavirus 2'],
  },
  {
    key: '14w',
    label: '14 weeks',
    when: '14 weeks old',
    vaccines: ['OPV 3', 'Pentavalent 3', 'PCV 3', 'IPV'],
  },
  {
    key: '9m',
    label: '9 months',
    when: '9 months old',
    vaccines: ['Measles–rubella 1', 'Yellow fever', 'Vitamin A'],
  },
  {
    key: '18m',
    label: '18 months',
    when: '18 months old',
    vaccines: ['Measles–rubella 2', 'Vitamin A'],
  },
];

export const ancChecklist = [
  'Book your first antenatal visit before 12 weeks',
  'Take folic acid and iron daily as advised',
  'Check blood pressure and urine at every visit',
  'Sleep under a treated mosquito net every night',
  'Plan transport and a birth companion for labour',
  'Save the clinic and ambulance numbers in your phone',
];

export const pregnancyDangerSigns = [
  'Bleeding from the vagina at any stage',
  'Severe headache with blurred vision',
  'Swelling of face and hands with dizziness',
  'Fever above 38°C or chills',
  'Reduced or no baby movements after 28 weeks',
  'Waters breaking before 37 weeks',
];

export const childHealthTips = [
  'Keep the weighing card safe — it guides every clinic visit.',
  'Breastfeed exclusively for the first 6 months.',
  'Start thick, mashed family foods at 6 months and keep breastfeeding.',
  'Sleep under a treated net every night.',
  'Go to the clinic the same day for fever, fast breathing or poor feeding.',
];

export function babySizeForWeek(week: number) {
  if (week < 6) return { size: 'a tiny seed', length: 'about 2 mm' };
  if (week < 9) return { size: 'a raspberry', length: 'about 2 cm' };
  if (week < 12) return { size: 'a lime', length: 'about 5 cm' };
  if (week < 16) return { size: 'an avocado', length: 'about 11 cm' };
  if (week < 20) return { size: 'a banana', length: 'about 16 cm' };
  if (week < 25) return { size: 'an ear of corn', length: 'about 30 cm' };
  if (week < 29) return { size: 'an aubergine', length: 'about 38 cm' };
  if (week < 33) return { size: 'a squash', length: 'about 43 cm' };
  if (week < 37) return { size: 'a papaya', length: 'about 47 cm' };
  return { size: 'a watermelon', length: 'about 50 cm' };
}

export function trimesterForWeek(week: number) {
  if (week < 13) return 'First trimester';
  if (week < 28) return 'Second trimester';
  return 'Third trimester';
}

export function ancFrequencyForWeek(week: number) {
  if (week < 28) return 'Every 4 weeks';
  if (week < 36) return 'Every 2 weeks';
  return 'Every week until delivery';
}
