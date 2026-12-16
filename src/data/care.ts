export type Hospital = {
  id: string;
  name: string;
  type: string;
  area: string;
  city: string;
  address: string;
  phone: string;
  rating: number;
  reviews: number;
  open: string;
  is24h: boolean;
  services: string[];
  departments: string[];
  insurance: string[];
  about: string;
  waitMins: number;
  distanceKm: number;
  color: string;
};

export const hospitals: Hospital[] = [
  {
    id: 'korle-bu',
    name: 'Korle Bu Teaching Hospital',
    type: 'Teaching hospital',
    area: 'Korle Bu',
    city: 'Accra',
    address: 'Guggisberg Avenue, Korle Bu, Accra',
    phone: '030 000 0101',
    rating: 4.4,
    reviews: 1284,
    open: 'Open 24 hours',
    is24h: true,
    services: ['Emergency', 'Maternity', 'Paediatrics', 'Surgery', 'Laboratory', 'Pharmacy'],
    departments: ['Outpatients (OPD)', 'Maternity', 'Child health', 'Cardiology', 'Physiotherapy', 'Eye clinic'],
    insurance: ['NHIS', 'Private insurance', 'Self-pay'],
    about:
      'Ghana\'s largest referral and teaching hospital, with specialist departments covering most major conditions. Expect queues at OPD; arrive early for morning clinics.',
    waitMins: 45,
    distanceKm: 4.2,
    color: '#1F7A73',
  },
  {
    id: 'ridge',
    name: 'Ridge Hospital',
    type: 'Regional hospital',
    area: 'Ridge',
    city: 'Accra',
    address: 'Castle Road, Ridge, Accra',
    phone: '030 000 0102',
    rating: 4.2,
    reviews: 642,
    open: 'Open 24 hours',
    is24h: true,
    services: ['Emergency', 'Maternity', 'Paediatrics', 'Laboratory', 'Pharmacy'],
    departments: ['Outpatients (OPD)', 'Maternity', 'Child health', 'Diabetes clinic', 'Laboratory'],
    insurance: ['NHIS', 'Private insurance'],
    about:
      'Greater Accra Regional Hospital, known for its busy maternity and child health units. NHIS outpatient services available.',
    waitMins: 30,
    distanceKm: 2.8,
    color: '#2B6C90',
  },
  {
    id: '37-military',
    name: '37 Military Hospital',
    type: 'Military hospital',
    area: 'Burma Camp',
    city: 'Accra',
    address: 'Liberation Road, Burma Camp, Accra',
    phone: '030 000 0103',
    rating: 4.3,
    reviews: 518,
    open: 'Open 24 hours',
    is24h: true,
    services: ['Emergency', 'Surgery', 'Maternity', 'Laboratory', 'Imaging'],
    departments: ['Outpatients (OPD)', 'Emergency', 'Orthopaedics', 'Maternity', 'Radiology'],
    insurance: ['NHIS', 'Private insurance', 'Self-pay'],
    about:
      'Large military-run hospital that also serves civilians. Strong emergency and surgical capacity with imaging on site.',
    waitMins: 35,
    distanceKm: 7.6,
    color: '#6B58A6',
  },
  {
    id: 'nyaho',
    name: 'Nyaho Medical Centre',
    type: 'Private hospital',
    area: 'Airport Residential',
    city: 'Accra',
    address: 'Airport Residential Area, Accra',
    phone: '030 000 0104',
    rating: 4.6,
    reviews: 389,
    open: 'Open 24 hours',
    is24h: true,
    services: ['Emergency', 'Paediatrics', 'Imaging', 'Laboratory', 'Pharmacy', 'Dental'],
    departments: ['Family medicine', 'Paediatrics', 'Cardiology', 'Dermatology', 'Radiology'],
    insurance: ['Private insurance', 'Self-pay'],
    about:
      'Private facility with shorter waits and specialist clinics. Confirm your insurer before booking; NHIS is not accepted.',
    waitMins: 15,
    distanceKm: 5.9,
    color: '#B96C25',
  },
  {
    id: 'komfo-anokye',
    name: 'Komfo Anokye Teaching Hospital',
    type: 'Teaching hospital',
    area: 'Bantama',
    city: 'Kumasi',
    address: 'Bantama, Kumasi',
    phone: '032 000 0201',
    rating: 4.1,
    reviews: 967,
    open: 'Open 24 hours',
    is24h: true,
    services: ['Emergency', 'Maternity', 'Paediatrics', 'Surgery', 'Laboratory', 'Pharmacy'],
    departments: ['Outpatients (OPD)', 'Maternity', 'Child health', 'Cardiology', 'Oncology'],
    insurance: ['NHIS', 'Private insurance', 'Self-pay'],
    about:
      'The main referral hospital for the Ashanti Region, with specialist care and a large teaching department.',
    waitMins: 50,
    distanceKm: 3.4,
    color: '#0B6E4F',
  },
  {
    id: 'manhyia',
    name: 'Manhyia District Hospital',
    type: 'District hospital',
    area: 'Manhyia',
    city: 'Kumasi',
    address: 'Manhyia, Kumasi',
    phone: '032 000 0202',
    rating: 4.0,
    reviews: 284,
    open: 'Open 24 hours',
    is24h: true,
    services: ['Emergency', 'Maternity', 'Child health', 'Laboratory', 'Pharmacy'],
    departments: ['Outpatients (OPD)', 'Maternity', 'Child health', 'Nutrition'],
    insurance: ['NHIS', 'Self-pay'],
    about:
      'Community district hospital offering everyday outpatient, maternal and child health services close to Manhyia.',
    waitMins: 25,
    distanceKm: 5.1,
    color: '#1F7A73',
  },
  {
    id: 'tamale-teaching',
    name: 'Tamale Teaching Hospital',
    type: 'Teaching hospital',
    area: 'Nyohini',
    city: 'Tamale',
    address: 'Nyohini, Tamale',
    phone: '037 000 0301',
    rating: 4.0,
    reviews: 412,
    open: 'Open 24 hours',
    is24h: true,
    services: ['Emergency', 'Maternity', 'Paediatrics', 'Surgery', 'Laboratory'],
    departments: ['Outpatients (OPD)', 'Maternity', 'Child health', 'Physiotherapy', 'Eye clinic'],
    insurance: ['NHIS', 'Self-pay'],
    about:
      'Referral hospital for the Northern Region, with multilingual staff and outreach clinics for surrounding districts.',
    waitMins: 40,
    distanceKm: 3.9,
    color: '#2B6C90',
  },
  {
    id: 'cape-coast-teaching',
    name: 'Cape Coast Teaching Hospital',
    type: 'Teaching hospital',
    area: 'Abura',
    city: 'Cape Coast',
    address: 'Abura, Cape Coast',
    phone: '033 000 0401',
    rating: 4.1,
    reviews: 356,
    open: 'Open 24 hours',
    is24h: true,
    services: ['Emergency', 'Maternity', 'Paediatrics', 'Laboratory', 'Pharmacy'],
    departments: ['Outpatients (OPD)', 'Maternity', 'Child health', 'Internal medicine'],
    insurance: ['NHIS', 'Private insurance', 'Self-pay'],
    about:
      'Central Region referral hospital serving Cape Coast and nearby districts, with a well-used child health clinic.',
    waitMins: 35,
    distanceKm: 6.0,
    color: '#6B58A6',
  },
  {
    id: 'ho-teaching',
    name: 'Ho Teaching Hospital',
    type: 'Teaching hospital',
    area: 'Dzoanti',
    city: 'Ho',
    address: 'Dzoanti, Ho',
    phone: '036 000 0501',
    rating: 4.2,
    reviews: 208,
    open: 'Open 24 hours',
    is24h: true,
    services: ['Emergency', 'Maternity', 'Paediatrics', 'Laboratory', 'Pharmacy'],
    departments: ['Outpatients (OPD)', 'Maternity', 'Child health', 'Internal medicine'],
    insurance: ['NHIS', 'Self-pay'],
    about:
      'Volta Region teaching hospital with Ewe-speaking staff across most units and a community outreach team.',
    waitMins: 30,
    distanceKm: 4.6,
    color: '#B96C25',
  },
  {
    id: 'adabraka-poly',
    name: 'Adabraka Polyclinic',
    type: 'Polyclinic',
    area: 'Adabraka',
    city: 'Accra',
    address: 'Kojo Thompson Road, Adabraka, Accra',
    phone: '030 000 0105',
    rating: 3.9,
    reviews: 176,
    open: '8:00 AM – 8:00 PM',
    is24h: false,
    services: ['Outpatients', 'Maternity', 'Child health', 'Laboratory'],
    departments: ['Outpatients (OPD)', 'Maternity', 'Child health', 'Dressing room'],
    insurance: ['NHIS', 'Self-pay'],
    about:
      'Neighbourhood polyclinic for everyday care and antenatal visits. Best for quick OPD visits and child welfare clinics.',
    waitMins: 20,
    distanceKm: 1.7,
    color: '#1F7A73',
  },
];

export type Doctor = {
  id: string;
  name: string;
  specialty: string;
  hospitalId: string;
  hospitalName: string;
  area: string;
  city: string;
  rating: number;
  reviews: number;
  years: number;
  languages: string[];
  fee: number;
  mode: 'virtual' | 'in-person' | 'both';
  availability: string;
  onlineNow: boolean;
  about: string;
  color: string;
  credentials: string;
};

export const doctors: Doctor[] = [
  {
    id: 'efua-asante',
    name: 'Dr. Efua Asante',
    specialty: 'Family medicine',
    hospitalId: 'korle-bu',
    hospitalName: 'Korle Bu Teaching Hospital',
    area: 'Korle Bu',
    city: 'Accra',
    rating: 4.9,
    reviews: 214,
    years: 12,
    languages: ['English', 'Twi', 'Ga'],
    fee: 80,
    mode: 'both',
    availability: 'Available now',
    onlineNow: true,
    about:
      'Family physician focused on everyday adult care, blood pressure, diabetes and preventive check-ups. Known for clear explanations and follow-up plans.',
    color: '#0B6E4F',
    credentials: 'MBChB, MGCP (Family Medicine)',
  },
  {
    id: 'kwabena-owusu',
    name: 'Dr. Kwabena Owusu',
    specialty: 'Paediatrics',
    hospitalId: 'ridge',
    hospitalName: 'Ridge Hospital',
    area: 'Ridge',
    city: 'Accra',
    rating: 4.8,
    reviews: 168,
    years: 9,
    languages: ['English', 'Twi'],
    fee: 100,
    mode: 'both',
    availability: 'Today, 4:30 PM',
    onlineNow: false,
    about:
      'Paediatrician with a special interest in childhood asthma, nutrition and immunisation schedules. Calm with young children and generous with parent questions.',
    color: '#2B6C90',
    credentials: 'MBChB, MWACP (Paediatrics)',
  },
  {
    id: 'adwoa-nyarko',
    name: 'Dr. Adwoa Nyarko',
    specialty: 'Obstetrics & gynaecology',
    hospitalId: 'korle-bu',
    hospitalName: 'Korle Bu Teaching Hospital',
    area: 'Korle Bu',
    city: 'Accra',
    rating: 4.9,
    reviews: 302,
    years: 14,
    languages: ['English', 'Twi', 'Ewe'],
    fee: 120,
    mode: 'in-person',
    availability: 'Tomorrow, 10:00 AM',
    onlineNow: false,
    about:
      'Obstetrician supporting antenatal care, high-risk pregnancies and postnatal recovery. Works closely with the midwifery team at Korle Bu.',
    color: '#6B58A6',
    credentials: 'MBChB, FWACS (OBGYN)',
  },
  {
    id: 'yaw-mensah',
    name: 'Dr. Yaw Mensah',
    specialty: 'Cardiology',
    hospitalId: 'komfo-anokye',
    hospitalName: 'Komfo Anokye Teaching Hospital',
    area: 'Bantama',
    city: 'Kumasi',
    rating: 4.7,
    reviews: 141,
    years: 15,
    languages: ['English', 'Twi'],
    fee: 150,
    mode: 'both',
    availability: 'Wed, 9:00 AM',
    onlineNow: false,
    about:
      'Cardiologist managing hypertension, heart failure and rhythm problems, with a focus on medication adherence and home blood pressure monitoring.',
    color: '#B96C25',
    credentials: 'MBChB, MGCP, FESC',
  },
  {
    id: 'amina-sulemana',
    name: 'Dr. Amina Sulemana',
    specialty: 'General practice',
    hospitalId: 'tamale-teaching',
    hospitalName: 'Tamale Teaching Hospital',
    area: 'Nyohini',
    city: 'Tamale',
    rating: 4.8,
    reviews: 97,
    years: 8,
    languages: ['English', 'Dagbani', 'Hausa'],
    fee: 60,
    mode: 'both',
    availability: 'Available now',
    onlineNow: true,
    about:
      'General practitioner serving Northern Ghana, with experience in malaria, typhoid and routine adult care. Consults in Dagbani and Hausa.',
    color: '#1F7A73',
    credentials: 'MBChB, MPH',
  },
  {
    id: 'kofi-boateng',
    name: 'Dr. Kofi Boateng',
    specialty: 'Dermatology',
    hospitalId: 'nyaho',
    hospitalName: 'Nyaho Medical Centre',
    area: 'Airport Residential',
    city: 'Accra',
    rating: 4.7,
    reviews: 122,
    years: 11,
    languages: ['English', 'Twi'],
    fee: 110,
    mode: 'both',
    availability: 'Today, 6:00 PM',
    onlineNow: false,
    about:
      'Dermatologist treating eczema, acne, fungal infections and pigmentation concerns. Offers photo follow-ups for virtual reviews.',
    color: '#2B6C90',
    credentials: 'MBChB, MWACP (Dermatology)',
  },
  {
    id: 'akosua-adjei',
    name: 'Dr. Akosua Adjei',
    specialty: 'Mental health & counselling',
    hospitalId: 'ridge',
    hospitalName: 'Ridge Hospital',
    area: 'Ridge',
    city: 'Accra',
    rating: 4.9,
    reviews: 88,
    years: 10,
    languages: ['English', 'Twi', 'Ewe'],
    fee: 90,
    mode: 'virtual',
    availability: 'Available now',
    onlineNow: true,
    about:
      'Clinical psychologist supporting stress, anxiety, low mood and sleep difficulties. Sessions are confidential and can be held in Twi or Ewe.',
    color: '#6B58A6',
    credentials: 'MPhil (Clinical Psychology), PsyD',
  },
  {
    id: 'selorm-agbeko',
    name: 'Dr. Selorm Agbeko',
    specialty: 'Internal medicine',
    hospitalId: 'ho-teaching',
    hospitalName: 'Ho Teaching Hospital',
    area: 'Dzoanti',
    city: 'Ho',
    rating: 4.6,
    reviews: 64,
    years: 9,
    languages: ['English', 'Ewe'],
    fee: 85,
    mode: 'both',
    availability: 'Tomorrow, 2:00 PM',
    onlineNow: false,
    about:
      'Physician caring for adults with diabetes, hypertension and chronic infections, with an interest in follow-up care by phone.',
    color: '#0B6E4F',
    credentials: 'MBChB, MGCP',
  },
];

export type Pharmacy = {
  id: string;
  name: string;
  area: string;
  city: string;
  phone: string;
  rating: number;
  reviews: number;
  open: string;
  is24h: boolean;
  delivery: boolean;
  nhis: boolean;
  services: string[];
  about: string;
  color: string;
};

export const pharmacies: Pharmacy[] = [
  {
    id: 'kofis-pharmacy',
    name: "Kofi's Pharmacy",
    area: 'Osu',
    city: 'Accra',
    phone: '030 000 0601',
    rating: 4.6,
    reviews: 132,
    open: 'Open 24 hours',
    is24h: true,
    delivery: true,
    nhis: true,
    services: ['Prescription refills', 'Blood pressure check', 'Delivery'],
    about: 'Community pharmacy in Osu with a 24-hour counter and same-day delivery within central Accra.',
    color: '#0B6E4F',
  },
  {
    id: 'ernest-chemists',
    name: 'Ernest Chemists',
    area: 'Adabraka',
    city: 'Accra',
    phone: '030 000 0602',
    rating: 4.5,
    reviews: 244,
    open: '8:00 AM – 9:00 PM',
    is24h: false,
    delivery: true,
    nhis: true,
    services: ['Prescription refills', 'Baby care', 'Delivery'],
    about: 'Well-known Ghanaian pharmacy chain with reliable stock of chronic-care medicines.',
    color: '#2B6C90',
  },
  {
    id: 'green-cross',
    name: 'Green Cross Pharmacy',
    area: 'East Legon',
    city: 'Accra',
    phone: '030 000 0603',
    rating: 4.4,
    reviews: 86,
    open: 'Open 24 hours',
    is24h: true,
    delivery: true,
    nhis: false,
    services: ['Prescription refills', 'Wellness checks', 'Delivery'],
    about: 'East Legon pharmacy with a late-night counter and private consultation room.',
    color: '#1F7A73',
  },
  {
    id: 'amas-pharmacy',
    name: "Ama's Community Pharmacy",
    area: 'Madina',
    city: 'Accra',
    phone: '030 000 0604',
    rating: 4.7,
    reviews: 61,
    open: '8:00 AM – 8:00 PM',
    is24h: false,
    delivery: true,
    nhis: true,
    services: ['Prescription refills', 'Malaria testing', 'Delivery'],
    about: 'Friendly neighbourhood pharmacy with rapid malaria testing and NHIS dispensing.',
    color: '#B96C25',
  },
  {
    id: 'tamale-central',
    name: 'Tamale Central Pharmacy',
    area: 'Central',
    city: 'Tamale',
    phone: '037 000 0605',
    rating: 4.3,
    reviews: 44,
    open: '8:00 AM – 9:00 PM',
    is24h: false,
    delivery: false,
    nhis: true,
    services: ['Prescription refills', 'Family planning'],
    about: 'Central Tamale pharmacy serving nearby clinics, with Dagbani-speaking staff.',
    color: '#6B58A6',
  },
  {
    id: 'cape-wellness',
    name: 'Cape Coast Wellness Pharmacy',
    area: 'Abura',
    city: 'Cape Coast',
    phone: '033 000 0606',
    rating: 4.5,
    reviews: 37,
    open: '7:30 AM – 8:30 PM',
    is24h: false,
    delivery: true,
    nhis: true,
    services: ['Prescription refills', 'Maternal health supplies', 'Delivery'],
    about: 'Pharmacy near Cape Coast Teaching Hospital with maternal and child health supplies.',
    color: '#2B6C90',
  },
];

export type LabTest = {
  id: string;
  name: string;
  lab: string;
  city: string;
  price: number;
  turnaround: string;
  fasting: boolean;
  category: string;
  description: string;
  color: string;
};

export const labTests: LabTest[] = [
  {
    id: 'malaria-rdt',
    name: 'Malaria rapid test (RDT)',
    lab: 'Korle Bu Laboratory',
    city: 'Accra',
    price: 45,
    turnaround: 'Same day',
    fasting: false,
    category: 'Infections',
    description: 'Finger-prick test that detects malaria parasites in about 15 minutes. Recommended for any fever.',
    color: '#C2402F',
  },
  {
    id: 'fbc',
    name: 'Full blood count (FBC)',
    lab: 'Ridge Hospital Laboratory',
    city: 'Accra',
    price: 90,
    turnaround: '24 hours',
    fasting: false,
    category: 'General',
    description: 'Checks red cells, white cells and platelets. Used for infections, anaemia and general health reviews.',
    color: '#2B6C90',
  },
  {
    id: 'hba1c',
    name: 'HbA1c (3-month sugar)',
    lab: 'MedLab Ghana',
    city: 'Accra',
    price: 140,
    turnaround: '48 hours',
    fasting: false,
    category: 'Diabetes',
    description: 'Shows average blood sugar over the past three months. No fasting needed.',
    color: '#0B6E4F',
  },
  {
    id: 'lipid',
    name: 'Lipid profile',
    lab: 'Nyaho Laboratory',
    city: 'Accra',
    price: 160,
    turnaround: '24 hours',
    fasting: true,
    category: 'Heart health',
    description: 'Measures cholesterol and triglycerides. Usually needs 9–12 hours without food.',
    color: '#B96C25',
  },
  {
    id: 'urinalysis',
    name: 'Urinalysis',
    lab: 'Adabraka Polyclinic Laboratory',
    city: 'Accra',
    price: 60,
    turnaround: 'Same day',
    fasting: false,
    category: 'General',
    description: 'Screens urine for infection, sugar, protein and blood. Helpful for urinary symptoms and antenatal care.',
    color: '#1F7A73',
  },
  {
    id: 'tsh',
    name: 'Thyroid function (TSH)',
    lab: 'MedLab Ghana',
    city: 'Accra',
    price: 200,
    turnaround: '48 hours',
    fasting: false,
    category: 'Hormones',
    description: 'Checks thyroid activity for tiredness, weight change and irregular periods.',
    color: '#6B58A6',
  },
  {
    id: 'preg',
    name: 'Pregnancy test (beta-hCG)',
    lab: 'Korle Bu Laboratory',
    city: 'Accra',
    price: 50,
    turnaround: 'Same day',
    fasting: false,
    category: 'Maternal',
    description: 'Blood test that confirms pregnancy and measures the hormone level.',
    color: '#B96C25',
  },
  {
    id: 'malaria-kumasi',
    name: 'Malaria rapid test (RDT)',
    lab: 'Komfo Anokye Laboratory',
    city: 'Kumasi',
    price: 40,
    turnaround: 'Same day',
    fasting: false,
    category: 'Infections',
    description: 'Rapid malaria testing at Komfo Anokye, with results before you leave.',
    color: '#C2402F',
  },
];

export const emergencyContacts = [
  { id: 'ambulance', label: 'National Ambulance', number: '193', icon: 'medical' as const, note: 'Free on all networks' },
  { id: 'emergency', label: 'Emergency services', number: '112', icon: 'call' as const, note: 'Police, fire & rescue' },
  { id: 'police', label: 'Police', number: '191', icon: 'shield' as const, note: 'Crime & accidents' },
  { id: 'fire', label: 'Fire service', number: '192', icon: 'flame' as const, note: 'Fires & rescue' },
];

export function hospitalById(id?: string | string[]) {
  return hospitals.find((hospital) => hospital.id === id);
}

export function doctorById(id?: string | string[]) {
  return doctors.find((doctor) => doctor.id === id);
}

export function pharmacyById(id?: string | string[]) {
  return pharmacies.find((pharmacy) => pharmacy.id === id);
}

export function labTestById(id?: string | string[]) {
  return labTests.find((test) => test.id === id);
}
