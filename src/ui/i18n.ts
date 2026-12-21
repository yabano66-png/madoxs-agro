/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 & 5 — Internationalization & Multi-Language Engine (i18n)
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements native multi-language access across English, Hausa, Yorùbá, and Igbo:
 * - Persistent language selection per user session and account profile
 * - Client-side automatic DOM localization and MutationObserver translation
 * - Server-side translation dictionary and phrase resolver
 */

export type LanguageCode = 'en' | 'ha' | 'yo' | 'ig';

export interface SupportedLanguage {
  code: LanguageCode;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa' },
  { code: 'yo', name: 'Yorùbá', nativeName: 'Yoruba' },
  { code: 'ig', name: 'Igbo', nativeName: 'Igbo' }
];

export const TRANSLATION_DICTIONARY: Record<LanguageCode, Record<string, string>> = {
  en: {
    "Customer Support": "Customer Support",
    "Customer Support Chat": "Customer Support Chat",
    "Chat with Customer Care": "Chat with Customer Care"
  },
  ha: {
    // Top headers & Onboarding
    "Choose your language": "Zabi yarenka",
    "Pick the language you'd like to use across Madox. You can change it later.": "Zabi yaren da kake son amfani da shi a dandalin Madox. Zaka iya canzawa nan gaba.",
    "Continue": "Ci gaba",
    "Create Madox Account": "Bude Asusun Madox",
    "Register Account": "Yi Rajistar Asusu",
    "Sign up with Google": "Yi rajista ta Google",
    "Continue with Google": "Ci gaba ta Google",
    "or register with email": "ko yi rajista ta adireshin imel",
    "or sign in with email": "ko shiga ta adireshin imel",
    "First Name": "Sunan Farko",
    "Middle Name (Optional)": "Sunan Tsakiya (Na Zabi)",
    "Middle Name": "Sunan Tsakiya",
    "Last Name": "Sunan Gado / Karshe",
    "Email Address": "Adireshin Imel",
    "Phone Number": "Lambar Waya",
    "Country dial code updates dynamically based on selected Country.": "Lambar kiran kasa tana canzawa gwargwadon kasar da ka zaba.",
    "Account Type": "Nau'in Asusu",
    "Personal Account": "Asusun Kai",
    "I am a Vendor": "Ni Dillali / Mai Sayarwa Ne",
    "Organization": "Kungiya / Kamfani",
    "Verify Your Identity": "Tabbatar da Asalin Ka",
    "Choose how you'd like to verify your identity. This helps keep everyone on the platform safe.": "Zabi yadda kake son tabbatar da asalin ka. Wannan yana taimakawa wajen kiyaye tsaron kowa a dandalin.",
    "NIN Number": "Lambar NIN",
    "Verify with your National Identification Number": "Tabbatar da Lambar Shaida ta Kasa (NIN)",
    "BVN Number": "Lambar BVN",
    "Verify with your Bank Verification Number": "Tabbatar da Lambar Tabbatar da Banki (BVN)",
    "Enter your NIN (11 digits)": "Shigar da lambar NIN dinka (lambobi 11)",
    "Enter your BVN (11 digits)": "Shigar da lambar BVN dinka (lambobi 11)",
    "Skip for now": "Tsallake a yanzu",
    "Next": "Na Gaba",
    "Done": "An Kammala",
    "Identity Verified": "An Tabbatar da Asali",
    "Organization & Identity Verified": "An Tabbatar da Kungiya da Asali",
    "Verify Your Organization": "Tabbatar da Kungiyarka",
    "Registered Organization Name": "Sunan Kungiya mai Rajista",
    "CAC Registration Number": "Lambar Rajista ta CAC",
    "TIN (Tax Identification Number)": "Lambar Haraji (TIN)",
    "Verify Organization": "Tabbatar da Kungiya",
    "Verified Organization": "Tabbatacciyar Kungiya",
    "CAC Registration No.": "Lambar Rajista ta CAC",
    "TIN Number": "Lambar TIN",
    "Verified Name": "Tabbataccen Suna",
    "Date of Birth": "Ranar Haihuwa",
    "Primary Agricultural Role": "Babban Matsayin Aikin Gona",
    "Country": "Kasa",
    "State": "Jiha",
    "Address": "Adireshi",
    "Password (min. 8 characters, upper/lower/number)": "Kalmar Sirri (a kalla haruffa 8, babba/karami/lamba)",
    "Password": "Kalmar Sirri",
    "Confirm Password": "Tabbatar da Kalmar Sirri",
    "I accept the Terms of Service and Privacy Policy. My acceptance will be cryptographically logged.": "Na amince da Ka'idojin Sabis da Manufofin Sirri na Madox. Za a adana amincewata a tsarin tsaro.",
    "Terms of Service": "Ka'idojin Sabis",
    "Privacy Policy": "Manufofin Sirri",
    "Already have an account?": "Kuna da asusu a baya?",
    "Sign In": "Shiga Ciki",
    "Don't have an account?": "Ba ka da asusu tukuna?",
    "Sign Up": "Yi Rajista",
    "Forgot Password?": "Ka manta kalmar sirri?",
    "Reset Password": "Sake Saitin Kalmar Sirri",

    // Roles
    "Commercial Farmer": "Manomin Kasuwanci",
    "Aggregator": "Mai Tarawa & Sayen Amfanin Gona",
    "Agro-Dealer": "Dillalin Kayan Gona & Taki",
    "Logistics": "Sufuri & Rarrabawa",
    "Farmer Cooperative Representative": "Wakilin Kungiyar Manoma",

    // OTP / Verification
    "Verify Your Account": "Tabbatar da Asusunka",
    "Enter the 6-digit cryptographic verification code dispatched to your phone.": "Shigar da lambar sirri mai lambobi 6 da aka tura zuwa wayarka.",
    "Demo / Sandbox Mode": "Yanayin Gwaji / Sandbox",
    "SMS gateway simulation is active. Enter master demo code 111111 or click Auto-fill to activate immediately.": "Tsarin kwaikwayon SMS yana aiki. Shigar da babban lambar gwaji 111111 ko danna Cika Nan Take don kunna asusunka nan take.",
    "Auto-fill 111111": "Cika Nan Take (111111)",
    "Auto-fill": "Cika Nan Take",
    "Verify Account & Proceed": "Tabbatar da Asusu & Ci gaba",
    "Resend Code": "Sake Aika Lamba",
    "Back to Registration": "Koma Shafin Rajista",

    // Profile & Onboarding
    "Complete Your Profile": "Kammala Bayanin Asusu",
    "Configure your participant role, primary commodities, and organization context before entering your role dashboard.": "Saita matsayin kasuwanci, manyan amfanin gona, da bayanan kungiya kafin shiga babban shafin aiki.",
    "Agricultural Activity & Commodities": "Ayyukan Noma & Amfanin Gona",
    "Select Primary Commodities": "Zabi Manyan Amfanin Gona",
    "White / Yellow Maize": "Masara (Fara / Rawaya)",
    "Soybeans": "Waken Soya",
    "Paddy Rice": "Shinkafa",
    "Sorghum": "Dawa",
    "Sesame Seeds": "Ridi",
    "Cowpea / Beans": "Wake",
    "Save Profile & Continue": "Ajiye Bayani & Ci gaba",

    // Shell & Navigation
    "Dashboard": "Shafin Farko",
    "Marketplace": "Kasuwa",
    "Physical Inventory": "Kayayyaki a Rumbu",
    "Warehouses": "Rumbunan Ajiya",
    "Farm Management": "Gudanar da Gona",
    "Logistics & Fleet": "Sufuri & Motocin Daukar Kaya",
    "Orders & Delivery": "Odo-odi & Isar da Kaya",
    "Digital Settlement Wallet": "Aljihun Kudi na Dijital",
    "Settlement & Finance": "Daidaitawa & Kudi",
    "Finance Panel": "Shafin Kula da Kudi",
    "Financing & Grants": "Tallafi & Lamuni",
    "Customer Care": "Kula da Abokan Ciniki",
    "Audit & Security": "Bincike & Tsaro",
    "System Configuration": "Saitunan Tsari",
    "API & Integrations": "Hadin Gwiwa & API",
    "Background Jobs": "Ayyukan Baya na Tsari",
    "Backup & Recovery": "Ajiyar Bayanai & Farfadowa",
    "User Profile": "Bayanin Mai Amfani",
    "Personal Account Dashboard": "Shafin Asusun Kai",
    "Commodity Marketplace": "Kasuwar Amfanin Gona",
    "Orders": "Odo-odi",
    "Transaction History": "Tarihin Hadahada",
    "Wallet": "Aljihu",
    "Capital and Grant": "Jari da Tallafi",
    "Capital & Grants": "Jari da Tallafi",
    "My Inputs": "Kayan Aiki Na",
    "Customer Order": "Odar Abokin Ciniki",
    "Help Orders": "Odar Taimako",
    "Subscription": "Biyan Kuɗi / Rajista",
    "Reports": "Rahotanni",
    "Farmers": "Manoma",
    "Staff Role": "Matsayin Ma'aikaci",
    "Help": "Taimako",
    "Profile": "Bayanin Asusu",
    "Sign Out": "Fita",
    "Sign Out of All Devices": "Fita daga Dukkan Na'urori",
    "Dark": "Duhu",
    "Light": "Haske",
    "Logout": "Fita daga Asusu",
    "Search MATIP platform (press Ctrl+K)...": "Bincika MATIP (danna Ctrl+K)...",
    "Notifications": "Sanarwa",
    "Mark all read": "Alama duka a matsayin an karanta",
    "Mark read": "Alama an karanta",
    "No notifications yet": "Babu wata sanarwa tukuna",
    "Need help?": "Kuna bukatar taimako?",
    "Need Help? Raise a Complaint": "Kuna Bukatar Taimako? Gabatar da Korafi",
    "Submit Complaint": "Aika Korafi",
    "Search commodity, variety, or supplier name...": "Bincika amfanin gona, iri, ko sunan mai sayarwa...",
    "Clear Filters": "Goge Tacewa",
    "Clear Cart": "Goge Kayan Siyayya",
    "Pay": "Biya Kuɗi",
    "Enroll Farmer": "Yi Rajistar Manomi",
    "Enroll First Farmer": "Yi Rajistar Manomi na Farko",
    "Farmer Profile Picture": "Hoton Fuskar Manomi",
    "Farm Picture": "Hoton Gonar Manomi",
    "Bank Account": "Asusun Banki",
    "Bank Name": "Sunan Banki",
    "Account Number": "Lambar Asusu",
    "Account Name": "Sunan Asusu",

    // Buttons and Common Actions
    "Save": "Ajiye",
    "Cancel": "Soke",
    "Submit": "Aika",
    "Delete": "Goge",
    "Edit": "Gyara",
    "View": "Duba",
    "Filter": "Tace",
    "Export": "Fitar da Bayanai",
    "Search": "Bincika",
    "Refresh": "Sabunta",
    "Back": "Koma Baya",
    "Next": "Na Gaba",
    "Close": "Rufe",
    "Total Balance": "Jimillar Kudi",
    "Available Balance": "Kudin da za a iya Cirewa",
    "Pending Balance": "Kudin da ke Tsare",
    "Active": "Yana Aiki",
    "Pending": "Ana Jira",
    "Approved": "An Amince",
    "Completed": "An Kammala",
    "Rejected": "An Ki Amincewa",
    "Customer Support": "Taimakon Abokin Ciniki",
    "Customer Support Chat": "Tattaunawa da Taimakon Abokin Ciniki",
    "Chat with Customer Care": "Yi hira da Ma'aikatan Kula da Abokin Ciniki"
  },
  yo: {
    // Top headers & Onboarding
    "Choose your language": "Yan ede rẹ",
    "Pick the language you'd like to use across Madox. You can change it later.": "Yan ede ti o fẹ lo kọja Madox. O le yi pada nigbamii.",
    "Continue": "Tẹsiwaju",
    "Create Madox Account": "Ṣẹda Akọọlẹ Madox",
    "Register Account": "Forukọsilẹ Akọọlẹ",
    "Sign up with Google": "Forukọsilẹ pẹlu Google",
    "Continue with Google": "Tẹsiwaju pẹlu Google",
    "or register with email": "tabi forukọsilẹ pẹlu imeeli",
    "or sign in with email": "tabi wọle pẹlu imeeli",
    "First Name": "Orukọ Akọkọ",
    "Middle Name (Optional)": "Orukọ Aarin (Aṣayan)",
    "Middle Name": "Orukọ Aarin",
    "Last Name": "Orukọ Idile",
    "Email Address": "Adirẹsi Imeeli",
    "Phone Number": "Nọmba Foonu",
    "Country dial code updates dynamically based on selected Country.": "Koodu ipe orilẹ-ede n yipada laifọwọyi da lori orilẹ-ede ti o yan.",
    "Account Type": "Iru Akọọlẹ",
    "Personal Account": "Akọọlẹ Ti Ara Ẹni",
    "I am a Vendor": "Emi jẹ Olutaja",
    "Organization": "Ajo / Ile-iṣẹ",
    "Verify Your Identity": "Daju Idanimọ Rẹ",
    "Choose how you'd like to verify your identity. This helps keep everyone on the platform safe.": "Yan bi o ṣe fẹ jẹrisi idanimọ rẹ. Eyi ṣe iranlọwọ lati jẹ ki gbogbo eniyan wa ni ailewu lori pẹpẹ.",
    "NIN Number": "Nọmba NIN",
    "Verify with your National Identification Number": "Daju pẹlu Nọmba Idanimọ Orilẹ-ede rẹ",
    "BVN Number": "Nọmba BVN",
    "Verify with your Bank Verification Number": "Daju pẹlu Nọmba Ijẹrisi Banki rẹ",
    "Enter your NIN (11 digits)": "Tẹ NIN rẹ (nọmba 11)",
    "Enter your BVN (11 digits)": "Tẹ BVN rẹ (nọmba 11)",
    "Skip for now": "Foju fò lọwọlọwọ",
    "Next": "Ntele",
    "Done": "Ti Pari",
    "Identity Verified": "Ti Daju Idanimọ",
    "Organization & Identity Verified": "Ti Daju Ajo & Idanimọ",
    "Verify Your Organization": "Daju Ajo Rẹ",
    "Registered Organization Name": "Orukọ Ajo Ti A Forukọsilẹ",
    "CAC Registration Number": "Nọmba Iforukọsilẹ CAC",
    "TIN (Tax Identification Number)": "Nọmba Idanimọ Owo-ori (TIN)",
    "Verify Organization": "Daju Ajo",
    "Verified Organization": "Ajo Ti A Daju",
    "CAC Registration No.": "Nọmba Iforukọsilẹ CAC",
    "TIN Number": "Nọmba TIN",
    "Verified Name": "Orukọ Ti A Daju",
    "Date of Birth": "Ọjọ Ibi",
    "Primary Agricultural Role": "Ipa Iṣẹ-Ogbin Akọkọ",
    "Country": "Orilẹ-ede",
    "State": "Ipinle",
    "Address": "Adirẹsi",
    "Password (min. 8 characters, upper/lower/number)": "Ọrọigbaniwọle (o kere ju lẹta 8, nla/kekere/nọmba)",
    "Password": "Ọrọigbaniwọle",
    "Confirm Password": "Daju Ọrọigbaniwọle",
    "I accept the Terms of Service and Privacy Policy. My acceptance will be cryptographically logged.": "Mo gba Awọn Ofin Iṣẹ ati Eto Afihan Aṣiri Madox. A yoo fi ifọwọsi mi pamọ pẹlu aabo.",
    "Terms of Service": "Awọn Ofin Iṣẹ",
    "Privacy Policy": "Ilana Aṣiri",
    "Already have an account?": "Ṣe o ti ni akọọlẹ tẹlẹ?",
    "Sign In": "Wọle",
    "Don't have an account?": "Ṣe o ko ni akọọlẹ kan?",
    "Sign Up": "Forukọsilẹ",
    "Forgot Password?": "Gbagbe ọrọigbaniwọle?",
    "Reset Password": "Tun Ọrọigbaniwọle Ṣeto",

    // Roles
    "Commercial Farmer": "Agbe Iṣowo",
    "Aggregator": "Olukojọ Eso Oko",
    "Agro-Dealer": "Oniṣowo Eto Ogbin",
    "Logistics": "Iṣakoso Ọkọ & Gbigbe",
    "Farmer Cooperative Representative": "Aṣoju Ẹgbẹ Awọn Agbe",

    // OTP / Verification
    "Verify Your Account": "Daju Akọọlẹ Rẹ",
    "Enter the 6-digit cryptographic verification code dispatched to your phone.": "Tẹ koodu iṣeduro oni-nọmba 6 ti a firanṣẹ si foonu rẹ.",
    "Demo / Sandbox Mode": "Ipo Idanwo / Sandbox",
    "SMS gateway simulation is active. Enter master demo code 111111 or click Auto-fill to activate immediately.": "Eto idanwo SMS n ṣiṣẹ. Tẹ koodu idanwo 111111 tabi tẹ Fikun Lẹsẹkẹsẹ lati ṣiṣẹ lẹsẹkẹsẹ.",
    "Auto-fill 111111": "Fikun Lẹsẹkẹsẹ (111111)",
    "Auto-fill": "Fikun Lẹsẹkẹsẹ",
    "Verify Account & Proceed": "Daju Akọọlẹ & Tẹsiwaju",
    "Resend Code": "Tun Koodu Ransẹ",
    "Back to Registration": "Pada si Iforukọsilẹ",

    // Profile & Onboarding
    "Complete Your Profile": "Pari Profaili Rẹ",
    "Configure your participant role, primary commodities, and organization context before entering your role dashboard.": "Ṣeto ipa rẹ, awọn eso oko akọkọ, ati alaye ajo ṣaaju titẹ si pẹpẹ iṣakoso.",
    "Agricultural Activity & Commodities": "Awọn Iṣẹ-Ogbin & Awọn Eso Oko",
    "Select Primary Commodities": "Yan Awọn Eso Oko Akọkọ",
    "White / Yellow Maize": "Agbado (Funfun / Pupa)",
    "Soybeans": "Soybeans",
    "Paddy Rice": "Iresi",
    "Sorghum": "Ọka Baba",
    "Sesame Seeds": "Eso Isiro / Sesame",
    "Cowpea / Beans": "Ewa",
    "Save Profile & Continue": "Fipamọ Profaili & Tẹsiwaju",

    // Shell & Navigation
    "Dashboard": "Pẹpẹ Iṣakoso",
    "Marketplace": "Ọjà",
    "Physical Inventory": "Akojo Ọja Ti O Wa",
    "Warehouses": "Awọn Ile-ipamọ",
    "Farm Management": "Iṣakoso Oko",
    "Logistics & Fleet": "Iṣakoso Ọkọ & Awọn Ọkọ-ẹrù",
    "Orders & Delivery": "Awọn Aṣẹ & Ifijiṣẹ",
    "Digital Settlement Wallet": "Apo Owo Idajọ Dijitali",
    "Settlement & Finance": "Idajọ Owo & Isuna",
    "Finance Panel": "Igbimọ Owo",
    "Financing & Grants": "Inọnwo & Awọn Ẹbun",
    "Customer Care": "Itọju Onibara",
    "Audit & Security": "Ayẹwo & Aabo",
    "System Configuration": "Iṣeto Eto",
    "API & Integrations": "Awọn Isopọ Eto & API",
    "Background Jobs": "Awọn Iṣẹ Abẹlẹ Eto",
    "Backup & Recovery": "Afẹyinti & Imularada",
    "User Profile": "Profaili Olumulo",
    "Personal Account Dashboard": "Dasibodu Akọọlẹ Ti Ara Ẹni",
    "Commodity Marketplace": "Ọja Ọja Oko",
    "Orders": "Awọn Aṣẹ",
    "Transaction History": "Itan Idunadura",
    "Wallet": "Woleti",
    "Capital and Grant": "Owo-ori ati Ifunni",
    "Capital & Grants": "Owo-ori ati Ifunni",
    "My Inputs": "Awọn Ohun Elo Mi",
    "Customer Order": "Aṣẹ Onibara",
    "Help Orders": "Awọn Aṣẹ Iranlọwọ",
    "Subscription": "Iforukọsilẹ Ṣiṣe Alabapin",
    "Reports": "Awọn Ijabọ",
    "Farmers": "Awọn Agbe",
    "Staff Role": "Ipa Oṣiṣẹ",
    "Help": "Iranlọwọ",
    "Profile": "Profaili",
    "Sign Out": "Wọle Jade",
    "Sign Out of All Devices": "Wọle Jade lori Gbogbo Awọn Ẹrọ",
    "Dark": "Okunkun",
    "Light": "Imọlẹ",
    "Logout": "Wọle Jade",
    "Search MATIP platform (press Ctrl+K)...": "Wa ninu MATIP (tẹ Ctrl+K)...",
    "Notifications": "Awọn Ifitonileti",
    "Mark all read": "Samisi gbogbo bi kika",
    "Mark read": "Samisi bi kika",
    "No notifications yet": "Ko si ifitonileti kankan sibẹsibẹ",
    "Need help?": "Ṣe o nilo iranlọwọ?",
    "Need Help? Raise a Complaint": "Ṣe O Nilo Iranlọwọ? Gbe Ẹdun Kalẹ",
    "Submit Complaint": "Firanṣẹ Ẹdun",
    "Search commodity, variety, or supplier name...": "Wa iru ọja, eya, tabi orukọ olupese...",
    "Clear Filters": "Pa Awọn Ajọ Rẹ",
    "Clear Cart": "Pa Kẹkẹ Rẹ",
    "Pay": "Sanwo",
    "Enroll Farmer": "Forukọsilẹ Agbe",
    "Enroll First Farmer": "Forukọsilẹ Agbe Akọkọ",
    "Farmer Profile Picture": "Fọto Oju Agbe",
    "Farm Picture": "Fọto Oko Agbe",
    "Bank Account": "Akọọlẹ Banki",
    "Bank Name": "Orukọ Banki",
    "Account Number": "Nọmba Akọọlẹ",
    "Account Name": "Orukọ Akọọlẹ",

    // Buttons and Common Actions
    "Save": "Fipamọ",
    "Cancel": "Fagilee",
    "Submit": "Firanṣẹ",
    "Delete": "Pa rẹ",
    "Edit": "Ṣatunkọ",
    "View": "Wo",
    "Filter": "Ṣe iyọ",
    "Export": "Gbejade",
    "Search": "Wa",
    "Refresh": "Sọji",
    "Back": "Pada",
    "Next": "Ntele",
    "Close": "Paade",
    "Total Balance": "Iye Owo Lapapọ",
    "Available Balance": "Owo ti o wa lẹsẹkẹsẹ",
    "Pending Balance": "Owo ti o wa ni idaduro",
    "Active": "Nṣiṣẹ",
    "Pending": "Ni Idaduro",
    "Approved": "Ti Fọwọsi",
    "Completed": "Ti Pari",
    "Rejected": "Ti Kọ silẹ",
    "Customer Support": "Atilẹyin Oníbara",
    "Customer Support Chat": "Ìjíròrò Atilẹyin Oníbara",
    "Chat with Customer Care": "Bá Ẹ̀ka Ìtọ́jú Oníbara Sọ̀rọ̀"
  },
  ig: {
    // Top headers & Onboarding
    "Choose your language": "Họrọ asụsụ gị",
    "Pick the language you'd like to use across Madox. You can change it later.": "Họrọ asụsụ ị ga-achọ iji gafee Madox. Ị nwere ike ịgbanwe ya ma emechaa.",
    "Continue": "Gaa n'ihu",
    "Create Madox Account": "Mepụta Akaụntụ Madox",
    "Register Account": "Debanye Aha Akaụntụ",
    "Sign up with Google": "Debanye aha na Google",
    "Continue with Google": "Gaa n'ihu na Google",
    "or register with email": "ma ọ bụ debanye aha site na ozi-e",
    "or sign in with email": "ma ọ bụ banye site na ozi-e",
    "First Name": "Aha Mbụ",
    "Middle Name (Optional)": "Aha Ebe (Nhọrọ)",
    "Middle Name": "Aha Ebe",
    "Last Name": "Aha Ikpeazụ",
    "Email Address": "Adreesị Ozi-e",
    "Phone Number": "Nọmba Ekwentị",
    "Country dial code updates dynamically based on selected Country.": "Koodu oku obodo na-agbanwe dabere na obodo ị họọrọ.",
    "Account Type": "Ụdị Akaụntụ",
    "Personal Account": "Akaụntụ Nke Onwe",
    "I am a Vendor": "Abụ m Onye Na-ere Ahịa",
    "Organization": "Nzukọ / Ụlọ Ọrụ",
    "Verify Your Identity": "Nyochaa Njirimara Gị",
    "Choose how you'd like to verify your identity. This helps keep everyone on the platform safe.": "Họrọ otu ị ga-achọ iji nyochaa njirimara gị. Nke a na-enyere aka idobe onye ọ bụla na nchekwa na ikpo okwu.",
    "NIN Number": "Nọmba NIN",
    "Verify with your National Identification Number": "Jiri Nọmba Njirimara Mba gị nyochaa",
    "BVN Number": "Nọmba BVN",
    "Verify with your Bank Verification Number": "Jiri Nọmba Nkwenye Banki gị nyochaa",
    "Enter your NIN (11 digits)": "Tinye NIN gị (ọnụọgụ 11)",
    "Enter your BVN (11 digits)": "Tinye BVN gị (ọnụọgụ 11)",
    "Skip for now": "Wepụ ugbu a",
    "Next": "Ọzọ",
    "Done": "Emela",
    "Identity Verified": "A Kwadoro Njirimara",
    "Organization & Identity Verified": "A Kwadoro Nzukọ & Njirimara",
    "Verify Your Organization": "Nyochaa Nzukọ Gị",
    "Registered Organization Name": "Aha Nzukọ E Debanyere Aha",
    "CAC Registration Number": "Nọmba Ndebanye Aha CAC",
    "TIN (Tax Identification Number)": "Nọmba Njirimara Ụtụ Isi (TIN)",
    "Verify Organization": "Nyochaa Nzukọ",
    "Verified Organization": "Nzukọ E Kwadoro",
    "CAC Registration No.": "Nọmba Ndebanye Aha CAC",
    "TIN Number": "Nọmba TIN",
    "Verified Name": "Aha E Kwadoro",
    "Date of Birth": "Ụbọchị Ọmụmụ",
    "Primary Agricultural Role": "Isi Ọrụ Ọrụ Ugbo",
    "Country": "Mba",
    "State": "Steeti",
    "Address": "Adreesị",
    "Password (min. 8 characters, upper/lower/number)": "Okwu Nzuzo (opekempe mkpụrụedemede 8, nnukwu/obere/ọnụọgụ)",
    "Password": "Okwu Nzuzo",
    "Confirm Password": "Kwenye Okwu Nzuzo",
    "I accept the Terms of Service and Privacy Policy. My acceptance will be cryptographically logged.": "Anabatara m Usoro Ọrụ na Iwu Nzuzo Madox. A ga-echekwa nkwado m na nchekwa siri ike.",
    "Terms of Service": "Usoro Ọrụ",
    "Privacy Policy": "Iwu Nzuzo",
    "Already have an account?": "Ị nwere akaụntụ ugbua?",
    "Sign In": "Banye",
    "Don't have an account?": "Ị nweghị akaụntụ?",
    "Sign Up": "Debanye Aha",
    "Forgot Password?": "Chefuru okwu nzuzo?",
    "Reset Password": "Tọgharịa Okwu Nzuzo",

    // Roles
    "Commercial Farmer": "Onye Ọrụ Ugbo Azụmaahịa",
    "Aggregator": "Onye Nchịkọta Ngwaahịa Ugbo",
    "Agro-Dealer": "Onye Na-ere Ngwa Ọrụ Ugbo",
    "Logistics": "Ụgbọ Mbupu & Nfefe",
    "Farmer Cooperative Representative": "Onye Nnọchiteanya Òtù Ndị Ọrụ Ugbo",

    // OTP / Verification
    "Verify Your Account": "Nyochaa Akaụntụ Gị",
    "Enter the 6-digit cryptographic verification code dispatched to your phone.": "Tinye koodu nyocha ọnụọgụ 6 e zigara na ekwentị gị.",
    "Demo / Sandbox Mode": "Ọnọdụ Nnwale / Sandbox",
    "SMS gateway simulation is active. Enter master demo code 111111 or click Auto-fill to activate immediately.": "Ọrụ SMS nnwale na-arụ ọrụ. Tinye koodu 111111 ma ọ bụ pịa Dejupụta Ọsọ Ọsọ iji rụọ ọrụ ozugbo.",
    "Auto-fill 111111": "Dejupụta Ọsọ Ọsọ (111111)",
    "Auto-fill": "Dejupụta Ọsọ Ọsọ",
    "Verify Account & Proceed": "Nyochaa Akaụntụ & Gaa n'ihu",
    "Resend Code": "Zipu Koodu Ọzọ",
    "Back to Registration": "Laghachi na Ndebanye Aha",

    // Profile & Onboarding
    "Complete Your Profile": "Mechaa Profaịlụ Gị",
    "Configure your participant role, primary commodities, and organization context before entering your role dashboard.": "Hazi ọrụ gị, ngwaahịa ugbo kachasị, na ozi nzukọ tupu ịbanye na deshibọọdụ.",
    "Agricultural Activity & Commodities": "Ọrụ Ugbo & Ngwaahịa Ugbo",
    "Select Primary Commodities": "Họrọ Isi Ngwaahịa Ugbo",
    "White / Yellow Maize": "Ọka (Ọcha / Edo)",
    "Soybeans": "Soybeans",
    "Paddy Rice": "Osikapa",
    "Sorghum": "Ọka Okpete",
    "Sesame Seeds": "Mkpụrụ Sesame",
    "Cowpea / Beans": "Agwa",
    "Save Profile & Continue": "Chekwaa Profaịlụ & Gaa n'ihu",

    // Shell & Navigation
    "Dashboard": "Deshibọọdụ",
    "Marketplace": "Ahịa",
    "Physical Inventory": "Ngwaahịa Dị na Ụlọ Nkwakọba",
    "Warehouses": "Ụlọ Nkwakọba Ihe",
    "Farm Management": "Njikwa Ugbo",
    "Logistics & Fleet": "Ụgbọ Mbupu & Gbasaa",
    "Orders & Delivery": "Ihe Ndị A Chọrọ & Mbupu",
    "Digital Settlement Wallet": "Akpa Ego Dijitalụ",
    "Settlement & Finance": "Nkwụghachi & Ego",
    "Finance Panel": "Kọmitii Ego",
    "Financing & Grants": "Ego Nkwado & Onyinye",
    "Customer Care": "Nlekọta Ndị Ahịa",
    "Audit & Security": "Nyocha & Nchekwa",
    "System Configuration": "Nhazi Usoro",
    "API & Integrations": "Njikọ Usoro & API",
    "Background Jobs": "Ọrụ Ndabere Usoro",
    "Backup & Recovery": "Nkwado & Mweghachi",
    "User Profile": "Profaịlụ Onye Ọrụ",
    "Personal Account Dashboard": "Dashbọdụ Akaụntụ Onwe Onye",
    "Commodity Marketplace": "Ahịa Ngwa Ahịa Ugbo",
    "Orders": "Ihe Ndị E Nyere Iwu",
    "Transaction History": "Akụkọ Azụmahịa",
    "Wallet": "Akpa Ego",
    "Capital and Grant": "Isi Obodo na Onyinye",
    "Capital & Grants": "Isi Obodo na Onyinye",
    "My Inputs": "Ihe Ntinye M",
    "Customer Order": "Usoro Ndị Ahịa",
    "Help Orders": "Iwu Enyemaka",
    "Subscription": "Ndebanye Aha",
    "Reports": "Akụkọ",
    "Farmers": "Ndị Ọrụ Ugbo",
    "Staff Role": "Ọrụ Ndị Ọrụ",
    "Help": "Enyemaka",
    "Profile": "Profaịlụ",
    "Sign Out": "Pụọ",
    "Sign Out of All Devices": "Pụọ na Ngwaọrụ Niile",
    "Dark": "Ọchịchịrị",
    "Light": "Ìhè",
    "Logout": "Pụọ na Akaụntụ",
    "Search MATIP platform (press Ctrl+K)...": "Chọọ na MATIP (pịa Ctrl+K)...",
    "Notifications": "Ọkwa",
    "Mark all read": "Kaa akara niile dị ka agụrụ",
    "Mark read": "Kaa akara ka agụrụ",
    "No notifications yet": "Enweghị ọkwa ọ bụla ugbu a",
    "Need help?": "Ị chọrọ enyemaka?",
    "Need Help? Raise a Complaint": "Ị Chọrọ Enyemaka? Ziga Mkpesa",
    "Submit Complaint": "Nyefee Mkpesa",
    "Search commodity, variety, or supplier name...": "Chọọ ngwaahịa, ụdị, ma ọ bụ aha onye na-ebubata...",
    "Clear Filters": "Kpochapụ Nyocha",
    "Clear Cart": "Kpochapụ Ngwongwo",
    "Pay": "Kwụọ Ụgwọ",
    "Enroll Farmer": "Debanye Onye Ọrụ Ugbo",
    "Enroll First Farmer": "Debanye Onye Ọrụ Ugbo Mbụ",
    "Farmer Profile Picture": "Foto Ihu Onye Ọrụ Ugbo",
    "Farm Picture": "Foto Ugbo",
    "Bank Account": "Akaụntụ Bank",
    "Bank Name": "Aha Bank",
    "Account Number": "Nọmba Akaụntụ",
    "Account Name": "Aha Akaụntụ",

    // Buttons and Common Actions
    "Save": "Chekwaa",
    "Cancel": "Kagbuo",
    "Submit": "Nyefee",
    "Delete": "Hichapụ",
    "Edit": "Dezie",
    "View": "Lee",
    "Filter": "Nyochaa",
    "Export": "Mbupụ",
    "Search": "Chọọ",
    "Refresh": "Mee Ka Ọ Dị Ọhụrụ",
    "Back": "Laghachi",
    "Next": "Ọzọ",
    "Close": "Mechie",
    "Total Balance": "Ngụkọta Ego",
    "Available Balance": "Ego Dị Njikere Maka Mwepụ",
    "Pending Balance": "Ego Na-echere",
    "Active": "Na-arụ Ọrụ",
    "Pending": "Na-echere",
    "Approved": "A Kwadoro",
    "Completed": "Emechara",
    "Rejected": "A Jụrụ",
    "Customer Support": "Nkwado Ndị Ahịa",
    "Customer Support Chat": "Mkparịta ụka nkwado ndị ahịa",
    "Chat with Customer Care": "Kparịta ụka na ndị na-elekọta ndị ahịa"
  }
};

/**
 * Server-side translate helper
 */
export function t(key: string, lang: LanguageCode = 'en'): string {
  if (lang === 'en') return key;
  return TRANSLATION_DICTIONARY[lang]?.[key] || key;
}

/**
 * Generates the unified, lightweight client-side multi-language script.
 * Injected automatically into application shells.
 */
export function getMadoxI18nScript(): string {
  const dictionaryJson = JSON.stringify(TRANSLATION_DICTIONARY);
  const langsJson = JSON.stringify(SUPPORTED_LANGUAGES);

  return `
    <script>
    (function() {
      const MADOX_LANG_DICT = ${dictionaryJson};
      const MADOX_LANG_LIST = ${langsJson};

      function getSavedLanguage() {
        // 1. URL parameter override
        const urlParams = new URLSearchParams(window.location.search);
        const urlLang = urlParams.get('lang');
        if (urlLang && MADOX_LANG_DICT[urlLang]) return urlLang;

        // 2. Local storage
        try {
          const stored = localStorage.getItem('madox_lang');
          if (stored && MADOX_LANG_DICT[stored]) return stored;
        } catch(e) {}

        // 3. Cookie
        const match = document.cookie.match(/(^|;)\\s*madox_lang=([^;]+)/);
        if (match && MADOX_LANG_DICT[match[2]]) return match[2];

        return 'en';
      }

      const currentLang = getSavedLanguage();

      window.MadoxI18n = {
        currentLang: currentLang,
        languages: MADOX_LANG_LIST,
        dictionary: MADOX_LANG_DICT,
        t: function(key) {
          const lang = this.currentLang;
          if (lang === 'en' || !MADOX_LANG_DICT[lang]) return key;
          return MADOX_LANG_DICT[lang][key] || key;
        },
        setLanguage: function(langCode, reload) {
          if (!MADOX_LANG_DICT[langCode]) return;
          this.currentLang = langCode;
          try {
            localStorage.setItem('madox_lang', langCode);
            sessionStorage.setItem('madox_lang', langCode);
          } catch(e) {}
          document.cookie = 'madox_lang=' + langCode + '; path=/; max-age=31536000; SameSite=Lax';

          // Notify server asynchronously if user context exists
          const uid = sessionStorage.getItem('pending_uid') || localStorage.getItem('madox_user_id');
          fetch('/api/v1/auth/set-language', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ language: langCode, userId: uid || undefined })
          }).catch(function() {});

          if (reload !== false) {
            window.location.reload();
          } else {
            applyTranslation(langCode);
          }
        }
      };

      function applyTranslation(lang) {
        if (lang === 'en' || !MADOX_LANG_DICT[lang]) return;
        const dict = MADOX_LANG_DICT[lang];
        document.documentElement.lang = lang;

        // Sort keys by descending length so phrases match before individual words
        const sortedKeys = Object.keys(dict).sort(function(a, b) {
          return b.length - a.length;
        });

        // 1. Text nodes in DOM
        const walker = document.createTreeWalker(
          document.body || document.documentElement,
          NodeFilter.SHOW_TEXT,
          {
            acceptNode: function(node) {
              const tag = node.parentElement ? node.parentElement.tagName.toLowerCase() : '';
              if (['script', 'style', 'code', 'pre', 'noscript'].indexOf(tag) !== -1) {
                return NodeFilter.FILTER_REJECT;
              }
              const val = node.nodeValue ? node.nodeValue.trim() : '';
              return val.length > 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
            }
          }
        );

        const nodesToTranslate = [];
        let currNode;
        while ((currNode = walker.nextNode())) {
          nodesToTranslate.push(currNode);
        }

        nodesToTranslate.forEach(function(node) {
          let text = node.nodeValue;
          const trimmed = text.trim();
          if (dict[trimmed]) {
            node.nodeValue = text.replace(trimmed, dict[trimmed]);
            return;
          }
          for (let i = 0; i < sortedKeys.length; i++) {
            const key = sortedKeys[i];
            if (key.length >= 4 && text.indexOf(key) !== -1) {
              text = text.split(key).join(dict[key]);
            }
          }
          if (text !== node.nodeValue) {
            node.nodeValue = text;
          }
        });

        // 2. Input placeholders, titles, and button values
        const inputs = document.querySelectorAll('input[placeholder], textarea[placeholder], [title], [aria-label]');
        inputs.forEach(function(el) {
          const ph = el.getAttribute('placeholder');
          if (ph && dict[ph.trim()]) el.setAttribute('placeholder', dict[ph.trim()]);

          const tit = el.getAttribute('title');
          if (tit && dict[tit.trim()]) el.setAttribute('title', dict[tit.trim()]);

          const aria = el.getAttribute('aria-label');
          if (aria && dict[aria.trim()]) el.setAttribute('aria-label', dict[aria.trim()]);
        });

        // 3. Update topbar language indicator if present
        const badge = document.getElementById('madoxLangBadge');
        if (badge) {
          const found = MADOX_LANG_LIST.find(function(l) { return l.code === lang; });
          if (found) badge.textContent = found.name;
        }
      }

      // Run on DOM ready
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
          if (currentLang !== 'en') applyTranslation(currentLang);
        });
      } else {
        if (currentLang !== 'en') applyTranslation(currentLang);
      }

      // Dynamic MutationObserver for asynchronously rendered components
      if (window.MutationObserver && currentLang !== 'en') {
        let timer = null;
        const observer = new MutationObserver(function() {
          clearTimeout(timer);
          timer = setTimeout(function() {
            applyTranslation(currentLang);
          }, 60);
        });
        observer.observe(document.documentElement, { childList: true, subtree: true });
      }
    })();
    </script>
  `;
}
