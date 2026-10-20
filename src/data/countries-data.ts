/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Global Countries, Dial Codes, States & Cities Dataset (130+ Countries)
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

export interface CountryInfo {
  name: string;
  code: string;
  dialCode: string;
  placeholder: string;
  states: string[];
  cities: string[];
}

export const COUNTRIES_DATA: Record<string, CountryInfo> = {
  // ==========================================
  // AFRICA
  // ==========================================
  'Nigeria': {
    name: 'Nigeria',
    code: 'NG',
    dialCode: '+234',
    placeholder: '8012345678',
    states: [
      'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
      'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT (Abuja)', 'Gombe',
      'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
      'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
      'Taraba', 'Yobe', 'Zamfara'
    ],
    cities: [
      'Lagos', 'Abuja', 'Kano', 'Ibadan', 'Kaduna', 'Port Harcourt', 'Benin City', 'Maiduguri',
      'Zaria', 'Aba', 'Jos', 'Ilorin', 'Enugu', 'Warri', 'Sokoto', 'Calabar', 'Onitsha',
      'Akure', 'Abeokuta', 'Bauchi', 'Katsina', 'Minna', 'Owerri', 'Makurdi', 'Asaba'
    ]
  },
  'Ghana': {
    name: 'Ghana',
    code: 'GH',
    dialCode: '+233',
    placeholder: '241234567',
    states: [
      'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern', 'Greater Accra', 'North East',
      'Northern', 'Oti', 'Savannah', 'Upper East', 'Upper West', 'Volta', 'Western', 'Western North'
    ],
    cities: [
      'Accra', 'Kumasi', 'Tamale', 'Sekondi-Takoradi', 'Sunyani', 'Cape Coast', 'Obuasi',
      'Koforidua', 'Techiman', 'Tema', 'Ho', 'Bolgatanga', 'Wa', 'Nkawkaw', 'Bawku'
    ]
  },
  'Kenya': {
    name: 'Kenya',
    code: 'KE',
    dialCode: '+254',
    placeholder: '712345678',
    states: [
      'Baringo', 'Bomet', 'Bungoma', 'Busia', 'Elgeyo Marakwet', 'Embu', 'Garissa', 'Homa Bay',
      'Isiolo', 'Kajiado', 'Kakamega', 'Kericho', 'Kiambu', 'Kilifi', 'Kirinyaga', 'Kisii',
      'Kisumu', 'Kitui', 'Kwale', 'Laikipia', 'Lamu', 'Machakos', 'Makueni', 'Mandera',
      'Marsabit', 'Meru', 'Migori', 'Mombasa', 'Murang\'a', 'Nairobi', 'Nakuru', 'Nandi',
      'Narok', 'Nyamira', 'Nyandarua', 'Nyeri', 'Samburu', 'Siaya', 'Taita Taveta', 'Tana River',
      'Tharaka Nithi', 'Trans Nzoia', 'Turkana', 'Uasin Gishu', 'Vihiga', 'Wajir', 'West Pokot'
    ],
    cities: [
      'Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Eldoret', 'Thika', 'Malindi', 'Kitale',
      'Garissa', 'Kakamega', 'Nyeri', 'Machakos', 'Kericho', 'Meru', 'Naivasha'
    ]
  },
  'South Africa': {
    name: 'South Africa',
    code: 'ZA',
    dialCode: '+27',
    placeholder: '821234567',
    states: [
      'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo',
      'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape'
    ],
    cities: [
      'Johannesburg', 'Cape Town', 'Durban', 'Pretoria', 'Port Elizabeth', 'Bloemfontein',
      'East London', 'Nelspruit', 'Polokwane', 'Kimberley', 'Pietermaritzburg', 'Soweto'
    ]
  },
  'Egypt': {
    name: 'Egypt',
    code: 'EG',
    dialCode: '+20',
    placeholder: '1012345678',
    states: [
      'Cairo', 'Alexandria', 'Giza', 'Qalyubia', 'Dakahlia', 'Sharqia', 'Monufia',
      'Gharbia', 'Kafr El Sheikh', 'Beheira', 'Faiyum', 'Beni Suef', 'Minya', 'Asyut', 'Sohag', 'Qena', 'Aswan'
    ],
    cities: [
      'Cairo', 'Alexandria', 'Giza', 'Shubra El Kheima', 'Port Said', 'Suez', 'Mansoura',
      'Tanta', 'Asyut', 'Fayoum', 'Zagazig', 'Ismailia', 'Aswan', 'Damanhur', 'Luxor'
    ]
  },
  'Ethiopia': {
    name: 'Ethiopia',
    code: 'ET',
    dialCode: '+251',
    placeholder: '911234567',
    states: [
      'Addis Ababa', 'Afar', 'Amhara', 'Benishangul-Gumuz', 'Dire Dawa', 'Gambela',
      'Harari', 'Oromia', 'Sidama', 'Somali', 'South West Ethiopia', 'Southern Nations', 'Tigray'
    ],
    cities: [
      'Addis Ababa', 'Dire Dawa', 'Mekelle', 'Gondar', 'Bahir Dar', 'Hawassa',
      'Jimma', 'Dessie', 'Jijiga', 'Shashamane', 'Bishoftu', 'Arba Minch'
    ]
  },
  'Tanzania': {
    name: 'Tanzania',
    code: 'TZ',
    dialCode: '+255',
    placeholder: '712345678',
    states: [
      'Arusha', 'Dar es Salaam', 'Dodoma', 'Geita', 'Iringa', 'Kagera', 'Katavi',
      'Kigoma', 'Kilimanjaro', 'Lindi', 'Manyara', 'Mara', 'Mbeya', 'Morogoro', 'Mtwara',
      'Mwanza', 'Pwani', 'Rukwa', 'Ruvuma', 'Shinyanga', 'Simiyu', 'Singida', 'Tabora', 'Tanga', 'Zanzibar'
    ],
    cities: [
      'Dar es Salaam', 'Mwanza', 'Arusha', 'Dodoma', 'Mbeya', 'Morogoro', 'Tanga',
      'Kahama', 'Tabora', 'Zanzibar City', 'Kigoma', 'Sumbawanga', 'Kasulu', 'Songea'
    ]
  },
  'Uganda': {
    name: 'Uganda',
    code: 'UG',
    dialCode: '+256',
    placeholder: '771234567',
    states: ['Central', 'Eastern', 'Northern', 'Western', 'Kampala Region'],
    cities: [
      'Kampala', 'Gulu', 'Lira', 'Mbarara', 'Jinja', 'Bwizibwera', 'Mbale',
      'Mukono', 'Kasese', 'Masaka', 'Entebbe', 'Njeru', 'Kitgum', 'Arua'
    ]
  },
  'Algeria': {
    name: 'Algeria',
    code: 'DZ',
    dialCode: '+213',
    placeholder: '551234567',
    states: ['Algiers', 'Oran', 'Constantine', 'Annaba', 'Blida', 'Batna', 'Djelfa', 'Setif', 'Sidi Bel Abbes', 'Biskra'],
    cities: ['Algiers', 'Oran', 'Constantine', 'Annaba', 'Blida', 'Batna', 'Djelfa', 'Setif', 'Sidi Bel Abbes', 'Biskra']
  },
  'Morocco': {
    name: 'Morocco',
    code: 'MA',
    dialCode: '+212',
    placeholder: '612345678',
    states: ['Casablanca-Settat', 'Rabat-Salé-Kénitra', 'Marrakesh-Safi', 'Fès-Meknès', 'Tangier-Tetouan-Al Hoceima', 'Souss-Massa', 'Oriental', 'Béni Mellal-Khénifra'],
    cities: ['Casablanca', 'Rabat', 'Fes', 'Tangier', 'Marrakesh', 'Salé', 'Meknes', 'Agadir', 'Oujda', 'Kenitra', 'Tetouan']
  },
  'Angola': {
    name: 'Angola',
    code: 'AO',
    dialCode: '+244',
    placeholder: '923456789',
    states: ['Luanda', 'Benguela', 'Huambo', 'Huíla', 'Cuanza Sul', 'Uíge', 'Malanje', 'Cabinda'],
    cities: ['Luanda', 'N\'dalatando', 'Huambo', 'Lobito', 'Benguela', 'Cuito', 'Lubango', 'Malanje', 'Namibe', 'Soyo']
  },
  'Côte d\'Ivoire': {
    name: 'Côte d\'Ivoire',
    code: 'CI',
    dialCode: '+225',
    placeholder: '0712345678',
    states: ['Abidjan', 'Yamoussoukro', 'Bas-Sassandra', 'Comoé', 'Denguélé', 'Gôh-Djiboua', 'Lacs', 'Lagunes', 'Montagnes', 'Sassandra-Marahoué', 'Savanes', 'Vallée du Bandama', 'Woroba', 'Zanzan'],
    cities: ['Abidjan', 'Bouaké', 'Daloa', 'Yamoussoukro', 'San-Pédro', 'Divo', 'Korhogo', 'Anyama', 'Abengourou', 'Man', 'Gagnoa']
  },
  'Cameroon': {
    name: 'Cameroon',
    code: 'CM',
    dialCode: '+237',
    placeholder: '671234567',
    states: ['Centre', 'Littoral', 'Far North', 'North', 'North-West', 'West', 'South-West', 'Adamawa', 'East', 'South'],
    cities: ['Douala', 'Yaoundé', 'Garoua', 'Kousséri', 'Bamenda', 'Maroua', 'Bafoussam', 'Mokolo', 'Ngaoundéré', 'Bertoua', 'Buea']
  },
  'Niger': {
    name: 'Niger',
    code: 'NE',
    dialCode: '+227',
    placeholder: '90123456',
    states: ['Niamey', 'Agadez', 'Diffa', 'Dosso', 'Maradi', 'Tahoua', 'Tillabéri', 'Zinder'],
    cities: ['Niamey', 'Maradi', 'Zinder', 'Tahoua', 'Agadez', 'Arlit', 'Birni N\'Konni', 'Dosso', 'Gaya', 'Tessaoua']
  },
  'Mali': {
    name: 'Mali',
    code: 'ML',
    dialCode: '+223',
    placeholder: '65123456',
    states: ['Bamako', 'Kayes', 'Koulikoro', 'Sikasso', 'Ségou', 'Mopti', 'Tombouctou', 'Gao', 'Kidal'],
    cities: ['Bamako', 'Sikasso', 'Mopti', 'Koutiala', 'Ségou', 'Kayes', 'Kati', 'Markala', 'Kolokani', 'Timbuktu', 'Gao']
  },
  'Burkina Faso': {
    name: 'Burkina Faso',
    code: 'BF',
    dialCode: '+226',
    placeholder: '70123456',
    states: ['Centre', 'Hauts-Bassins', 'Boucle du Mouhoun', 'Centre-Nord', 'Centre-Ouest', 'Centre-Sud', 'Est', 'Nord', 'Plateau-Central', 'Sahel', 'Sud-Ouest'],
    cities: ['Ouagadougou', 'Bobo-Dioulasso', 'Koudougou', 'Ouahigouya', 'Banfora', 'Dédougou', 'Kaya', 'Dori', 'Tenkodogo', 'Fada N\'gourma']
  },
  'Malawi': {
    name: 'Malawi',
    code: 'MW',
    dialCode: '+265',
    placeholder: '991234567',
    states: ['Central Region', 'Northern Region', 'Southern Region'],
    cities: ['Lilongwe', 'Blantyre', 'Mzuzu', 'Zomba', 'Kasungu', 'Mangochi', 'Karonga', 'Salima', 'Liwonde', 'Balaka']
  },
  'Zambia': {
    name: 'Zambia',
    code: 'ZM',
    dialCode: '+260',
    placeholder: '971234567',
    states: ['Central', 'Copperbelt', 'Eastern', 'Luapula', 'Lusaka', 'Muchinga', 'Northern', 'North-Western', 'Southern', 'Western'],
    cities: ['Lusaka', 'Kitwe', 'Ndola', 'Kabwe', 'Chingola', 'Mufulira', 'Livingstone', 'Luanshya', 'Kasama', 'Chipata']
  },
  'Senegal': {
    name: 'Senegal',
    code: 'SN',
    dialCode: '+221',
    placeholder: '771234567',
    states: ['Dakar', 'Diourbel', 'Fatick', 'Kaffrine', 'Kaolack', 'Kédougou', 'Kolda', 'Louga', 'Matam', 'Saint-Louis', 'Sédhiou', 'Tambacounda', 'Thiès', 'Ziguinchor'],
    cities: ['Dakar', 'Touba', 'Thiès', 'Kaolack', 'M\'Bour', 'Saint-Louis', 'Ziguinchor', 'Diourbel', 'Louga', 'Tambacounda', 'Kolda']
  },
  'Chad': {
    name: 'Chad',
    code: 'TD',
    dialCode: '+235',
    placeholder: '66123456',
    states: ['N\'Djamena', 'Batha', 'Chari-Baguirmi', 'Guéra', 'Hadjer-Lamis', 'Kanem', 'Lac', 'Logone Occidental', 'Logone Oriental', 'Mandoul', 'Mayo-Kebbi', 'Moyen-Chari', 'Ouaddaï'],
    cities: ['N\'Djamena', 'Moundou', 'Sarh', 'Abéché', 'Kélo', 'Koumra', 'Pala', 'Am Timan', 'Bongor', 'Mongo']
  },
  'Somalia': {
    name: 'Somalia',
    code: 'SO',
    dialCode: '+252',
    placeholder: '611234567',
    states: ['Banaadir', 'Galmudug', 'Hirshabelle', 'Jubaland', 'Puntland', 'South West', 'Somaliland'],
    cities: ['Mogadishu', 'Hargeisa', 'Kismayo', 'Berbera', 'Merca', 'Baidoa', 'Burao', 'Bosaso', 'Galkayo', 'Beledweyne']
  },
  'Zimbabwe': {
    name: 'Zimbabwe',
    code: 'ZW',
    dialCode: '+263',
    placeholder: '771234567',
    states: ['Harare', 'Bulawayo', 'Manicaland', 'Mashonaland Central', 'Mashonaland East', 'Mashonaland West', 'Masvingo', 'Matabeleland North', 'Matabeleland South', 'Midlands'],
    cities: ['Harare', 'Bulawayo', 'Chitungwiza', 'Mutare', 'Epworth', 'Gweru', 'Kwekwe', 'Kadoma', 'Masvingo', 'Chinhoyi']
  },
  'Guinea': {
    name: 'Guinea',
    code: 'GN',
    dialCode: '+224',
    placeholder: '621234567',
    states: ['Conakry', 'Boké', 'Faranah', 'Kankan', 'Kindia', 'Labé', 'Mamou', 'Nzérékoré'],
    cities: ['Conakry', 'Nzérékoré', 'Kankan', 'Manéah', 'Dubréka', 'Kindia', 'Siguiri', 'Kissidougou', 'Labé', 'Kamsar']
  },
  'Rwanda': {
    name: 'Rwanda',
    code: 'RW',
    dialCode: '+250',
    placeholder: '781234567',
    states: ['Kigali City', 'Eastern Province', 'Northern Province', 'Southern Province', 'Western Province'],
    cities: ['Kigali', 'Butare (Huye)', 'Gitarama (Muhanga)', 'Ruhengeri (Musanze)', 'Gisenyi (Rubavu)', 'Byumba (Gicumbi)', 'Cyangugu (Rusizi)', 'Kibuye (Karongi)']
  },
  'Benin': {
    name: 'Benin',
    code: 'BJ',
    dialCode: '+229',
    placeholder: '97123456',
    states: ['Alibori', 'Atakora', 'Atlantique', 'Borgou', 'Collines', 'Couffo', 'Donga', 'Littoral', 'Mono', 'Ouémé', 'Plateau', 'Zou'],
    cities: ['Cotonou', 'Abomey-Calavi', 'Porto-Novo', 'Parakou', 'Djougou', 'Bohicon', 'Kandi', 'Lokossa', 'Ouidah', 'Abomey']
  },
  'Burundi': {
    name: 'Burundi',
    code: 'BI',
    dialCode: '+257',
    placeholder: '79123456',
    states: ['Bujumbura Mairie', 'Bujumbura Rural', 'Gitega', 'Ngozi', 'Muyinga', 'Ruyigi', 'Kayanza', 'Bururi'],
    cities: ['Bujumbura', 'Gitega', 'Ngozi', 'Ruyigi', 'Muyinga', 'Kayanza', 'Bururi', 'Rutana', 'Makamba']
  },
  'Tunisia': {
    name: 'Tunisia',
    code: 'TN',
    dialCode: '+216',
    placeholder: '98123456',
    states: ['Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul', 'Sousse', 'Monastir', 'Sfax', 'Bizerte', 'Kairouan', 'Gabès'],
    cities: ['Tunis', 'Sfax', 'Sousse', 'Ettadhamen', 'Kairouan', 'Bizerte', 'Gabès', 'La Soukra', 'Aryanah', 'Gafsa']
  },
  'South Sudan': {
    name: 'South Sudan',
    code: 'SS',
    dialCode: '+211',
    placeholder: '921234567',
    states: ['Central Equatoria', 'Eastern Equatoria', 'Western Equatoria', 'Jonglei', 'Unity', 'Upper Nile', 'Lakes', 'Warrap', 'Western Bahr el Ghazal', 'Northern Bahr el Ghazal'],
    cities: ['Juba', 'Wau', 'Malakal', 'Yei', 'Yambio', 'Bor', 'Rumbek', 'Aweil', 'Bentiu', 'Torit']
  },
  'Togo': {
    name: 'Togo',
    code: 'TG',
    dialCode: '+228',
    placeholder: '90123456',
    states: ['Maritime', 'Plateaux', 'Centrale', 'Kara', 'Savanes'],
    cities: ['Lomé', 'Sokodé', 'Kara', 'Kpalimé', 'Atakpamé', 'Bassar', 'Tsévié', 'Aného', 'Mango', 'Dapaong']
  },
  'Sierra Leone': {
    name: 'Sierra Leone',
    code: 'SL',
    dialCode: '+232',
    placeholder: '76123456',
    states: ['Western Area', 'Eastern Province', 'Northern Province', 'North West Province', 'Southern Province'],
    cities: ['Freetown', 'Bo', 'Kenema', 'Makeni', 'Koidu', 'Lunsar', 'Port Loko', 'Waterloo', 'Kabala', 'Pandebu-Tokpombu']
  },
  'Libya': {
    name: 'Libya',
    code: 'LY',
    dialCode: '+218',
    placeholder: '911234567',
    states: ['Tripoli', 'Benghazi', 'Misrata', 'Zawiya', 'Al Bayda', 'Tobruk', 'Sabha', 'Sirte'],
    cities: ['Tripoli', 'Benghazi', 'Misrata', 'Zawiya', 'Bayda', 'Gharyan', 'Tobruk', 'Ajdabiya', 'Zliten', 'Sabha']
  },
  'Congo': {
    name: 'Congo',
    code: 'CG',
    dialCode: '+242',
    placeholder: '061234567',
    states: ['Brazzaville', 'Pointe-Noire', 'Bouenza', 'Cuvette', 'Kouilou', 'Niari', 'Plateaux', 'Pool', 'Sangha'],
    cities: ['Brazzaville', 'Pointe-Noire', 'Dolisie', 'Nkayi', 'Kindamba', 'Impfondo', 'Ouésso', 'Madingou', 'Owando']
  },
  'DR Congo': {
    name: 'DR Congo',
    code: 'CD',
    dialCode: '+243',
    placeholder: '811234567',
    states: ['Kinshasa', 'Kongo Central', 'Kwango', 'Kwilu', 'Mai-Ndombe', 'Kasaï', 'Haut-Katanga', 'North Kivu', 'South Kivu', 'Ituri', 'Tshopo'],
    cities: ['Kinshasa', 'Lubumbashi', 'Mbuji-Mayi', 'Kananga', 'Kisangani', 'Bukavu', 'Goma', 'Tshikapa', 'Kolwezi', 'Likasi', 'Kikwit']
  },
  'Liberia': {
    name: 'Liberia',
    code: 'LR',
    dialCode: '+231',
    placeholder: '771234567',
    states: ['Montserrado', 'Nimba', 'Bong', 'Grand Bassa', 'Margibi', 'Lofa', 'Maryland', 'Grand Gedeh'],
    cities: ['Monrovia', 'Gbarnga', 'Kakata', 'Bensonville', 'Harper', 'Voinjama', 'Buchanan', 'Zwedru', 'New Yekepa']
  },
  'Mauritania': {
    name: 'Mauritania',
    code: 'MR',
    dialCode: '+222',
    placeholder: '45123456',
    states: ['Nouakchott', 'Hodh Ech Chargui', 'Hodh El Gharbi', 'Assaba', 'Gorgol', 'Brakna', 'Trarza', 'Adrar', 'Dakhlet Nouadhibou'],
    cities: ['Nouakchott', 'Nouadhibou', 'Kiffa', 'Atar', 'Kaédi', 'Rosso', 'Zouérat', 'Sélibaby', 'Néma', 'Ayoûn el Atroûs']
  },
  'Namibia': {
    name: 'Namibia',
    code: 'NA',
    dialCode: '+264',
    placeholder: '811234567',
    states: ['Khomas', 'Erongo', 'Otjozondjupa', 'Oshana', 'Omusati', 'Oshikoto', 'Karas', 'Hardap', 'Zambezi', 'Kavango East'],
    cities: ['Windhoek', 'Rundu', 'Walvis Bay', 'Swakopmund', 'Oshakati', 'Rehoboth', 'Katima Mulilo', 'Otjiwarongo', 'Okahandja']
  },
  'Botswana': {
    name: 'Botswana',
    code: 'BW',
    dialCode: '+267',
    placeholder: '71123456',
    states: ['Central', 'Ghanzi', 'Kgalagadi', 'Kgatleng', 'Kweneng', 'North-East', 'North-West', 'South-East', 'Southern'],
    cities: ['Gaborone', 'Francistown', 'Molepolole', 'Maun', 'Serowe', 'Kanye', 'Mochudi', 'Mahalapye', 'Palapye', 'Lobatse']
  },
  'Gambia': {
    name: 'Gambia',
    code: 'GM',
    dialCode: '+220',
    placeholder: '7123456',
    states: ['Banjul', 'Kanifing', 'Brikama', 'Kerewan', 'Mansa Konko', 'Janjanbureh', 'Basse'],
    cities: ['Banjul', 'Serekunda', 'Brikama', 'Bakau', 'Farafenni', 'Lamin', 'Sukuta', 'Gunjur', 'Basse Santa Su']
  },
  'Gabon': {
    name: 'Gabon',
    code: 'GA',
    dialCode: '+241',
    placeholder: '07123456',
    states: ['Estuaire', 'Haut-Ogooué', 'Moyen-Ogooué', 'Ngounié', 'Nyanga', 'Ogooué-Ivindo', 'Ogooué-Lolo', 'Ogooué-Maritime', 'Woleu-Ntem'],
    cities: ['Libreville', 'Port-Gentil', 'Franceville', 'Oyem', 'Moanda', 'Mouila', 'Lambaréné', 'Tchibanga', 'Koulamoutou', 'Makokou']
  },
  'Mauritius': {
    name: 'Mauritius',
    code: 'MU',
    dialCode: '+230',
    placeholder: '52123456',
    states: ['Port Louis', 'Plaines Wilhems', 'Flacq', 'Grand Port', 'Pamplemousses', 'Rivière du Rempart', 'Savanne', 'Black River', 'Moka'],
    cities: ['Port Louis', 'Vacoas-Phoenix', 'Beau Bassin-Rose Hill', 'Curepipe', 'Quatre Bornes', 'Triolet', 'Goodlands', 'Centre de Flacq']
  },
  'Madagascar': {
    name: 'Madagascar',
    code: 'MG',
    dialCode: '+261',
    placeholder: '321234567',
    states: ['Analamanga', 'Vakinankaratra', 'Atsinanana', 'Boeny', 'Haute Matsiatra', 'Diana', 'Sava', 'Atsimo-Andrefana'],
    cities: ['Antananarivo', 'Toamasina', 'Antsirabe', 'Mahajanga', 'Fianarantsoa', 'Toliara', 'Antsiranana', 'Ambovombe', 'Morondava']
  },
  'Mozambique': {
    name: 'Mozambique',
    code: 'MZ',
    dialCode: '+258',
    placeholder: '841234567',
    states: ['Maputo City', 'Maputo', 'Gaza', 'Inhambane', 'Sofala', 'Manica', 'Tete', 'Zambezia', 'Nampula', 'Cabo Delgado', 'Niassa'],
    cities: ['Maputo', 'Matola', 'Nampula', 'Beira', 'Chimoio', 'Nacala', 'Quelimane', 'Tete', 'Lichinga', 'Pemba', 'Inhambane']
  },
  'Sudan': {
    name: 'Sudan',
    code: 'SD',
    dialCode: '+249',
    placeholder: '911234567',
    states: ['Khartoum', 'Gezira', 'Red Sea', 'Kassala', 'North Darfur', 'South Darfur', 'North Kordofan', 'River Nile', 'White Nile'],
    cities: ['Khartoum', 'Omdurman', 'Khartoum North', 'Nyala', 'Port Sudan', 'Kassala', 'El Obeid', 'Kosti', 'Wad Madani', 'El Fasher']
  },

  // ==========================================
  // EUROPE
  // ==========================================
  'United Kingdom': {
    name: 'United Kingdom',
    code: 'GB',
    dialCode: '+44',
    placeholder: '7911123456',
    states: ['England', 'Scotland', 'Wales', 'Northern Ireland', 'Greater London', 'West Midlands', 'Greater Manchester', 'Yorkshire'],
    cities: ['London', 'Birmingham', 'Manchester', 'Glasgow', 'Leeds', 'Edinburgh', 'Liverpool', 'Bristol', 'Belfast', 'Cardiff', 'Sheffield', 'Newcastle', 'Nottingham']
  },
  'Germany': {
    name: 'Germany',
    code: 'DE',
    dialCode: '+49',
    placeholder: '15112345678',
    states: ['Bavaria', 'North Rhine-Westphalia', 'Baden-Württemberg', 'Lower Saxony', 'Hesse', 'Saxony', 'Rhineland-Palatinate', 'Berlin', 'Hamburg', 'Schleswig-Holstein'],
    cities: ['Berlin', 'Hamburg', 'Munich', 'Cologne', 'Frankfurt', 'Stuttgart', 'Düsseldorf', 'Leipzig', 'Dortmund', 'Essen', 'Bremen', 'Dresden', 'Hanover', 'Nuremberg']
  },
  'France': {
    name: 'France',
    code: 'FR',
    dialCode: '+33',
    placeholder: '612345678',
    states: ['Île-de-France', 'Auvergne-Rhône-Alpes', 'Nouvelle-Aquitaine', 'Occitanie', 'Hauts-de-France', 'Provence-Alpes-Côte d\'Azur', 'Grand Est', 'Brittany', 'Normandy'],
    cities: ['Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice', 'Nantes', 'Montpellier', 'Strasbourg', 'Bordeaux', 'Lille', 'Rennes', 'Reims', 'Saint-Étienne', 'Toulon']
  },
  'Italy': {
    name: 'Italy',
    code: 'IT',
    dialCode: '+39',
    placeholder: '3201234567',
    states: ['Lombardy', 'Lazio', 'Campania', 'Veneto', 'Sicily', 'Piedmont', 'Emilia-Romagna', 'Tuscany', 'Apulia', 'Calabria', 'Sardinia', 'Liguria'],
    cities: ['Rome', 'Milan', 'Naples', 'Turin', 'Palermo', 'Genoa', 'Bologna', 'Florence', 'Bari', 'Catania', 'Venice', 'Verona', 'Messina', 'Padua', 'Trieste']
  },
  'Spain': {
    name: 'Spain',
    code: 'ES',
    dialCode: '+34',
    placeholder: '612345678',
    states: ['Andalusia', 'Catalonia', 'Community of Madrid', 'Valencian Community', 'Galicia', 'Castile and León', 'Basque Country', 'Canary Islands', 'Castilla-La Mancha'],
    cities: ['Madrid', 'Barcelona', 'Valencia', 'Seville', 'Zaragoza', 'Málaga', 'Murcia', 'Palma', 'Las Palmas', 'Bilbao', 'Alicante', 'Córdoba', 'Valladolid', 'Vigo']
  },
  'Netherlands': {
    name: 'Netherlands',
    code: 'NL',
    dialCode: '+31',
    placeholder: '612345678',
    states: ['North Holland', 'South Holland', 'North Brabant', 'Gelderland', 'Utrecht', 'Overijssel', 'Limburg', 'Friesland', 'Groningen', 'Drenthe', 'Zeeland', 'Flevoland'],
    cities: ['Amsterdam', 'Rotterdam', 'The Hague', 'Utrecht', 'Eindhoven', 'Groningen', 'Tilburg', 'Almere', 'Breda', 'Nijmegen', 'Apeldoorn', 'Haarlem', 'Arnhem']
  },
  'Switzerland': {
    name: 'Switzerland',
    code: 'CH',
    dialCode: '+41',
    placeholder: '791234567',
    states: ['Zurich', 'Bern', 'Vaud', 'Aargau', 'St. Gallen', 'Geneva', 'Lucerne', 'Ticino', 'Valais', 'Basel-Stadt'],
    cities: ['Zurich', 'Geneva', 'Basel', 'Lausanne', 'Bern', 'Winterthur', 'Lucerne', 'St. Gallen', 'Lugano', 'Biel/Bienne', 'Thun']
  },
  'Sweden': {
    name: 'Sweden',
    code: 'SE',
    dialCode: '+46',
    placeholder: '701234567',
    states: ['Stockholm', 'Västra Götaland', 'Skåne', 'Östergötland', 'Uppsala', 'Jönköping', 'Halland', 'Örebro', 'Värmland'],
    cities: ['Stockholm', 'Gothenburg', 'Malmö', 'Uppsala', 'Västerås', 'Örebro', 'Linköping', 'Helsingborg', 'Jönköping', 'Norrköping', 'Lund']
  },
  'Poland': {
    name: 'Poland',
    code: 'PL',
    dialCode: '+48',
    placeholder: '512345678',
    states: ['Masovian', 'Silesian', 'Greater Poland', 'Lower Silesian', 'Lesser Poland', 'Łódź', 'Pomeranian', 'Lublin', 'Subcarpathian'],
    cities: ['Warsaw', 'Kraków', 'Łódź', 'Wrocław', 'Poznań', 'Gdańsk', 'Szczecin', 'Bydgoszcz', 'Lublin', 'Białystok', 'Katowice', 'Gdynia']
  },
  'Belgium': {
    name: 'Belgium',
    code: 'BE',
    dialCode: '+32',
    placeholder: '470123456',
    states: ['Flanders', 'Wallonia', 'Brussels-Capital', 'Antwerp', 'East Flanders', 'Flemish Brabant', 'Liège', 'Hainaut'],
    cities: ['Brussels', 'Antwerp', 'Ghent', 'Charleroi', 'Liège', 'Bruges', 'Namur', 'Leuven', 'Mons', 'Aalst', 'Mechelen']
  },
  'Norway': {
    name: 'Norway',
    code: 'NO',
    dialCode: '+47',
    placeholder: '41234567',
    states: ['Oslo', 'Viken', 'Vestland', 'Rogaland', 'Trøndelag', 'Innlandet', 'Agder', 'Møre og Romsdal', 'Nordland', 'Troms og Finnmark'],
    cities: ['Oslo', 'Bergen', 'Trondheim', 'Stavanger', 'Bærum', 'Kristiansand', 'Drammen', 'Asker', 'Lillestrøm', 'Fredrikstad', 'Tromsø']
  },
  'Austria': {
    name: 'Austria',
    code: 'AT',
    dialCode: '+43',
    placeholder: '6641234567',
    states: ['Vienna', 'Lower Austria', 'Upper Austria', 'Styria', 'Tyrol', 'Carinthia', 'Salzburg', 'Vorarlberg', 'Burgenland'],
    cities: ['Vienna', 'Graz', 'Linz', 'Salzburg', 'Innsbruck', 'Klagenfurt', 'Villach', 'Wels', 'Sankt Pölten', 'Dornbirn']
  },
  'Ireland': {
    name: 'Ireland',
    code: 'IE',
    dialCode: '+353',
    placeholder: '871234567',
    states: ['Leinster', 'Munster', 'Connacht', 'Ulster (Republic)', 'Dublin County', 'Cork County', 'Galway County'],
    cities: ['Dublin', 'Cork', 'Limerick', 'Galway', 'Waterford', 'Drogheda', 'Dundalk', 'Swords', 'Bray', 'Navan', 'Kilkenny']
  },
  'Denmark': {
    name: 'Denmark',
    code: 'DK',
    dialCode: '+45',
    placeholder: '20123456',
    states: ['Capital Region', 'Central Denmark', 'North Denmark', 'Region Zealand', 'Region of Southern Denmark'],
    cities: ['Copenhagen', 'Aarhus', 'Odense', 'Aalborg', 'Frederiksberg', 'Esbjerg', 'Randers', 'Kolding', 'Horsens', 'Vejle']
  },
  'Finland': {
    name: 'Finland',
    code: 'FI',
    dialCode: '+358',
    placeholder: '401234567',
    states: ['Uusimaa', 'Pirkanmaa', 'Southwest Finland', 'North Ostrobothnia', 'Central Finland', 'Lapland', 'Northern Savonia'],
    cities: ['Helsinki', 'Espoo', 'Tampere', 'Vantaa', 'Oulu', 'Turku', 'Jyväskylä', 'Lahti', 'Kuopio', 'Pori', 'Kouvola']
  },
  'Portugal': {
    name: 'Portugal',
    code: 'PT',
    dialCode: '+351',
    placeholder: '912345678',
    states: ['Lisbon', 'Porto', 'Braga', 'Setúbal', 'Aveiro', 'Faro (Algarve)', 'Coimbra', 'Leiria', 'Santarém', 'Madeira', 'Azores'],
    cities: ['Lisbon', 'Porto', 'Vila Nova de Gaia', 'Amadora', 'Braga', 'Funchal', 'Coimbra', 'Setúbal', 'Almada', 'Agualva-Cacém']
  },
  'Greece': {
    name: 'Greece',
    code: 'GR',
    dialCode: '+30',
    placeholder: '6912345678',
    states: ['Attica', 'Central Macedonia', 'Thessaly', 'Western Greece', 'Crete', 'Peloponnese', 'Central Greece', 'Epirus'],
    cities: ['Athens', 'Thessaloniki', 'Patras', 'Heraklion', 'Larissa', 'Volos', 'Ioannina', 'Trikala', 'Chalcis', 'Serres', 'Alexandroupoli']
  },
  'Czech Republic': {
    name: 'Czech Republic',
    code: 'CZ',
    dialCode: '+420',
    placeholder: '601123456',
    states: ['Prague', 'Central Bohemia', 'South Moravia', 'Moravia-Silesia', 'Ústí nad Labem', 'Olomouc', 'Plzeň'],
    cities: ['Prague', 'Brno', 'Ostrava', 'Plzeň', 'Liberec', 'Olomouc', 'České Budějovice', 'Hradec Králové', 'Ústí nad Labem', 'Pardubice']
  },
  'Romania': {
    name: 'Romania',
    code: 'RO',
    dialCode: '+40',
    placeholder: '712345678',
    states: ['Bucharest', 'Cluj', 'Timiș', 'Iași', 'Constanța', 'Brașov', 'Prahova', 'Dolj', 'Bihor', 'Argeș'],
    cities: ['Bucharest', 'Cluj-Napoca', 'Timișoara', 'Iași', 'Constanța', 'Craiova', 'Brașov', 'Galați', 'Ploiești', 'Oradea', 'Brăila']
  },
  'Hungary': {
    name: 'Hungary',
    code: 'HU',
    dialCode: '+36',
    placeholder: '201234567',
    states: ['Budapest', 'Pest', 'Borsod-Abaúj-Zemplén', 'Szabolcs-Szatmár-Bereg', 'Hajdú-Bihar', 'Bács-Kiskun', 'Győr-Moson-Sopron'],
    cities: ['Budapest', 'Debrecen', 'Szeged', 'Miskolc', 'Pécs', 'Győr', 'Nyíregyháza', 'Kecskemét', 'Székesfehérvár', 'Szombathely']
  },
  'Ukraine': {
    name: 'Ukraine',
    code: 'UA',
    dialCode: '+380',
    placeholder: '501234567',
    states: ['Kyiv', 'Kharkiv', 'Odesa', 'Dnipropetrovsk', 'Lviv', 'Zaporizhzhia', 'Vinnytsia', 'Poltava', 'Cherkasy'],
    cities: ['Kyiv', 'Kharkiv', 'Odesa', 'Dnipro', 'Donetsk', 'Zaporizhzhia', 'Lviv', 'Kryvyi Rih', 'Mykolaiv', 'Vinnytsia', 'Poltava']
  },
  'Turkey': {
    name: 'Turkey',
    code: 'TR',
    dialCode: '+90',
    placeholder: '5011234567',
    states: ['Istanbul', 'Ankara', 'Izmir', 'Bursa', 'Antalya', 'Adana', 'Konya', 'Gaziantep', 'Şanlıurfa', 'Kocaeli', 'Mersin', 'Diyarbakır'],
    cities: ['Istanbul', 'Ankara', 'Izmir', 'Bursa', 'Antalya', 'Adana', 'Konya', 'Gaziantep', 'Şanlıurfa', 'Kocaeli', 'Mersin', 'Diyarbakır', 'Kayseri']
  },

  // ==========================================
  // ASIA & MIDDLE EAST
  // ==========================================
  'India': {
    name: 'India',
    code: 'IN',
    dialCode: '+91',
    placeholder: '9812345678',
    states: [
      'Maharashtra', 'Uttar Pradesh', 'Karnataka', 'Tamil Nadu', 'Gujarat', 'West Bengal',
      'Rajasthan', 'Madhya Pradesh', 'Andhra Pradesh', 'Punjab', 'Haryana', 'Bihar', 'Kerala', 'Telangana'
    ],
    cities: [
      'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Ahmedabad', 'Chennai', 'Kolkata',
      'Surat', 'Pune', 'Jaipur', 'Lucknow', 'Kanpur', 'Nagpur', 'Indore', 'Bhopal', 'Ludhiana', 'Chandigarh'
    ]
  },
  'China': {
    name: 'China',
    code: 'CN',
    dialCode: '+86',
    placeholder: '13812345678',
    states: ['Guangdong', 'Shandong', 'Henan', 'Sichuan', 'Jiangsu', 'Hebei', 'Hunan', 'Zhejiang', 'Hubei', 'Beijing', 'Shanghai'],
    cities: ['Beijing', 'Shanghai', 'Guangzhou', 'Shenzhen', 'Chengdu', 'Wuhan', 'Tianjin', 'Hangzhou', 'Chongqing', 'Nanjing', 'Xi\'an']
  },
  'Indonesia': {
    name: 'Indonesia',
    code: 'ID',
    dialCode: '+62',
    placeholder: '8123456789',
    states: ['West Java', 'East Java', 'Central Java', 'North Sumatra', 'Banten', 'Jakarta', 'South Sulawesi', 'Riau', 'Lampung', 'Bali'],
    cities: ['Jakarta', 'Surabaya', 'Bandung', 'Medan', 'Bekasi', 'Semarang', 'Tangerang', 'Palembang', 'Makassar', 'South Tangerang', 'Batam']
  },
  'Pakistan': {
    name: 'Pakistan',
    code: 'PK',
    dialCode: '+92',
    placeholder: '3001234567',
    states: ['Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad Capital Territory', 'Azad Kashmir', 'Gilgit-Baltistan'],
    cities: ['Karachi', 'Lahore', 'Faisalabad', 'Rawalpindi', 'Gujranwala', 'Peshawar', 'Multan', 'Islamabad', 'Quetta', 'Bahawalpur', 'Sialkot']
  },
  'Bangladesh': {
    name: 'Bangladesh',
    code: 'BD',
    dialCode: '+880',
    placeholder: '1712345678',
    states: ['Dhaka', 'Chittagong', 'Rajshahi', 'Khulna', 'Barisal', 'Sylhet', 'Rangpur', 'Mymensingh'],
    cities: ['Dhaka', 'Chittagong', 'Khulna', 'Rajshahi', 'Sylhet', 'Bogura', 'Mymensingh', 'Barisal', 'Rangpur', 'Cumilla', 'Narayanganj']
  },
  'Japan': {
    name: 'Japan',
    code: 'JP',
    dialCode: '+81',
    placeholder: '9012345678',
    states: ['Tokyo', 'Kanagawa', 'Osaka', 'Aichi', 'Saitama', 'Chiba', 'Hyogo', 'Hokkaido', 'Fukuoka', 'Shizuoka', 'Kyoto'],
    cities: ['Tokyo', 'Yokohama', 'Osaka', 'Nagoya', 'Sapporo', 'Kobe', 'Kyoto', 'Fukuoka', 'Kawasaki', 'Saitama', 'Hiroshima', 'Sendai']
  },
  'Philippines': {
    name: 'Philippines',
    code: 'PH',
    dialCode: '+63',
    placeholder: '9171234567',
    states: ['Metro Manila', 'Calabarzon', 'Central Luzon', 'Central Visayas', 'Western Visayas', 'Davao Region', 'Northern Mindanao', 'Ilocos Region'],
    cities: ['Manila', 'Quezon City', 'Davao City', 'Caloocan', 'Cebu City', 'Zamboanga City', 'Taguig', 'Pasig', 'Antipolo', 'Cagayan de Oro']
  },
  'Vietnam': {
    name: 'Vietnam',
    code: 'VN',
    dialCode: '+84',
    placeholder: '912345678',
    states: ['Hanoi', 'Ho Chi Minh City', 'Da Nang', 'Hai Phong', 'Can Tho', 'Dong Nai', 'Binh Duong', 'Nghe An', 'Thanh Hoa'],
    cities: ['Ho Chi Minh City', 'Hanoi', 'Da Nang', 'Hai Phong', 'Can Tho', 'Bien Hoa', 'Nha Trang', 'Hue', 'Buon Ma Thuot', 'Vung Tau']
  },
  'Thailand': {
    name: 'Thailand',
    code: 'TH',
    dialCode: '+66',
    placeholder: '812345678',
    states: ['Bangkok', 'Chiang Mai', 'Nakhon Ratchasima', 'Chonburi', 'Khon Kaen', 'Udon Thani', 'Songkhla', 'Surat Thani', 'Phuket'],
    cities: ['Bangkok', 'Nonthaburi', 'Nakhon Ratchasima', 'Chiang Mai', 'Hat Yai', 'Udon Thani', 'Pak Kret', 'Khon Kaen', 'Chon Buri', 'Pattaya', 'Phuket']
  },
  'South Korea': {
    name: 'South Korea',
    code: 'KR',
    dialCode: '+82',
    placeholder: '1012345678',
    states: ['Seoul', 'Gyeonggi', 'Busan', 'Incheon', 'Daegu', 'Daejeon', 'Gwangju', 'Ulsan', 'Gyeongsangnam-do', 'Chungcheongnam-do'],
    cities: ['Seoul', 'Busan', 'Incheon', 'Daegu', 'Daejeon', 'Gwangju', 'Suwon', 'Ulsan', 'Changwon', 'Goyang', 'Yongin', 'Seongnam']
  },
  'Saudi Arabia': {
    name: 'Saudi Arabia',
    code: 'SA',
    dialCode: '+966',
    placeholder: '501234567',
    states: ['Riyadh', 'Makkah', 'Eastern Province', 'Madinah', 'Asir', 'Al-Qassim', 'Tabuk', 'Hail', 'Jazan', 'Najran'],
    cities: ['Riyadh', 'Jeddah', 'Mecca', 'Medina', 'Dammam', 'Taif', 'Tabuk', 'Buraidah', 'Khamis Mushait', 'Abha', 'Al Khobar']
  },
  'United Arab Emirates': {
    name: 'United Arab Emirates',
    code: 'AE',
    dialCode: '+971',
    placeholder: '501234567',
    states: ['Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah'],
    cities: ['Dubai', 'Abu Dhabi', 'Sharjah', 'Al Ain', 'Ajman', 'Ras Al Khaimah', 'Fujairah', 'Umm Al Quwain', 'Khor Fakkan']
  },
  'Malaysia': {
    name: 'Malaysia',
    code: 'MY',
    dialCode: '+60',
    placeholder: '121234567',
    states: ['Selangor', 'Johor', 'Sabah', 'Sarawak', 'Perak', 'Kedah', 'Penang', 'Kelantan', 'Pahang', 'Kuala Lumpur'],
    cities: ['Kuala Lumpur', 'George Town', 'Johor Bahru', 'Ipoh', 'Shah Alam', 'Petaling Jaya', 'Kuching', 'Kota Kinabalu', 'Malacca City', 'Alor Setar']
  },
  'Singapore': {
    name: 'Singapore',
    code: 'SG',
    dialCode: '+65',
    placeholder: '81234567',
    states: ['Central Region', 'East Region', 'North Region', 'North-East Region', 'West Region'],
    cities: ['Singapore', 'Jurong West', 'Tampines', 'Woodlands', 'Bedok', 'Sengkang', 'Yishun', 'Hougang']
  },
  'Israel': {
    name: 'Israel',
    code: 'IL',
    dialCode: '+972',
    placeholder: '501234567',
    states: ['Central', 'Tel Aviv', 'North', 'Haifa', 'South', 'Jerusalem'],
    cities: ['Jerusalem', 'Tel Aviv', 'Haifa', 'Rishon LeZion', 'Petah Tikva', 'Ashdod', 'Netanya', 'Beersheba', 'Holon', 'Bnei Brak']
  },
  'Jordan': {
    name: 'Jordan',
    code: 'JO',
    dialCode: '+962',
    placeholder: '791234567',
    states: ['Amman', 'Irbid', 'Zarqa', 'Balqa', 'Mafraq', 'Karak', 'Jerash', 'Madaba', 'Aqaba'],
    cities: ['Amman', 'Zarqa', 'Irbid', 'Russeifa', 'Al-Quwaysimah', 'Tila al-Ali', 'Wadi as-Ser', 'Aqaba', 'Madaba', 'Salt']
  },
  'Iraq': {
    name: 'Iraq',
    code: 'IQ',
    dialCode: '+964',
    placeholder: '7901234567',
    states: ['Baghdad', 'Basra', 'Nineveh', 'Erbil', 'Sulaymaniyah', 'Kirkuk', 'Babylon', 'Anbar', 'Dhi Qar', 'Najaf', 'Karbala'],
    cities: ['Baghdad', 'Basra', 'Mosul', 'Erbil', 'Sulaymaniyah', 'Kirkuk', 'Najaf', 'Karbala', 'Nasiriyah', 'Amarah', 'Hillah']
  },
  'Qatar': {
    name: 'Qatar',
    code: 'QA',
    dialCode: '+974',
    placeholder: '33123456',
    states: ['Doha', 'Al Rayyan', 'Al Wakrah', 'Umm Salal', 'Al Khor', 'Al Shamal', 'Al Daayen'],
    cities: ['Doha', 'Al Rayyan', 'Al Wakrah', 'Al Khor', 'Umm Salal Muhammad', 'Al Shamal', 'Mesaieed', 'Lusail']
  },
  'Kuwait': {
    name: 'Kuwait',
    code: 'KW',
    dialCode: '+965',
    placeholder: '90123456',
    states: ['Al Asimah', 'Hawalli', 'Al Farwaniyah', 'Al Ahmadi', 'Al Jahra', 'Mubarak Al-Kabeer'],
    cities: ['Kuwait City', 'Hawalli', 'Salmiya', 'Al Ahmadi', 'Sabah Al Salem', 'Al Farwaniyah', 'Al Jahra']
  },
  'Oman': {
    name: 'Oman',
    code: 'OM',
    dialCode: '+968',
    placeholder: '91234567',
    states: ['Muscat', 'Dhofar', 'Musandam', 'Al Buraimi', 'Al Dakhiliyah', 'Al Batinah North', 'Al Batinah South', 'Al Sharqiyah North'],
    cities: ['Muscat', 'Seeb', 'Salalah', 'Bawshar', 'Sohar', 'Suwayq', 'Ibri', 'Saham', 'Rustaq', 'Nizwa', 'Sur']
  },
  'Bahrain': {
    name: 'Bahrain',
    code: 'BH',
    dialCode: '+973',
    placeholder: '39123456',
    states: ['Capital', 'Muharraq', 'Northern', 'Southern'],
    cities: ['Manama', 'Riffa', 'Muharraq', 'Hamad Town', 'A\'ali', 'Isa Town', 'Sitra', 'Budaiya', 'Jidhafs']
  },
  'Sri Lanka': {
    name: 'Sri Lanka',
    code: 'LK',
    dialCode: '+94',
    placeholder: '711234567',
    states: ['Western', 'Central', 'Southern', 'Northern', 'Eastern', 'North Western', 'North Central', 'Uva', 'Sabaragamuwa'],
    cities: ['Colombo', 'Dehiwala-Mount Lavinia', 'Moratuwa', 'Kandy', 'Negombo', 'Sri Jayawardenepura Kotte', 'Galle', 'Jaffna', 'Batticaloa']
  },
  'Nepal': {
    name: 'Nepal',
    code: 'NP',
    dialCode: '+977',
    placeholder: '9812345678',
    states: ['Bagmati', 'Koshi', 'Madhesh', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'],
    cities: ['Kathmandu', 'Pokhara', 'Lalitpur', 'Bharatpur', 'Biratnagar', 'Birgunj', 'Dharan', 'Dhangadhi', 'Hetauda', 'Janakpur']
  },
  'Kazakhstan': {
    name: 'Kazakhstan',
    code: 'KZ',
    dialCode: '+7',
    placeholder: '7011234567',
    states: ['Almaty', 'Astana', 'Shymkent', 'Karaganda', 'Aktobe', 'Kostanay', 'Pavlodar', 'Atyrau', 'Mangystau', 'East Kazakhstan'],
    cities: ['Almaty', 'Astana', 'Shymkent', 'Karaganda', 'Aktobe', 'Taraz', 'Pavlodar', 'Ust-Kamenogorsk', 'Semey', 'Atyrau', 'Kostanay']
  },

  // ==========================================
  // AMERICAS
  // ==========================================
  'United States': {
    name: 'United States',
    code: 'US',
    dialCode: '+1',
    placeholder: '2025550123',
    states: [
      'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
      'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
      'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
      'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
      'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
      'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
      'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
      'Wisconsin', 'Wyoming', 'District of Columbia'
    ],
    cities: [
      'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio',
      'San Diego', 'Dallas', 'Austin', 'San Jose', 'Jacksonville', 'Columbus', 'Indianapolis',
      'Charlotte', 'San Francisco', 'Seattle', 'Denver', 'Des Moines', 'Omaha', 'Fresno', 'Sacramento'
    ]
  },
  'Canada': {
    name: 'Canada',
    code: 'CA',
    dialCode: '+1',
    placeholder: '4165550123',
    states: [
      'Ontario', 'Quebec', 'British Columbia', 'Alberta', 'Manitoba', 'Saskatchewan',
      'Nova Scotia', 'New Brunswick', 'Newfoundland and Labrador', 'Prince Edward Island', 'Northwest Territories', 'Yukon', 'Nunavut'
    ],
    cities: [
      'Toronto', 'Montreal', 'Vancouver', 'Calgary', 'Edmonton', 'Ottawa', 'Winnipeg',
      'Quebec City', 'Hamilton', 'Kitchener', 'London', 'Victoria', 'Halifax', 'Regina', 'Saskatoon'
    ]
  },
  'Brazil': {
    name: 'Brazil',
    code: 'BR',
    dialCode: '+55',
    placeholder: '11981234567',
    states: [
      'São Paulo', 'Minas Gerais', 'Rio de Janeiro', 'Bahia', 'Paraná', 'Rio Grande do Sul',
      'Pernambuco', 'Ceará', 'Pará', 'Santa Catarina', 'Goiás', 'Mato Grosso', 'Mato Grosso do Sul'
    ],
    cities: [
      'São Paulo', 'Rio de Janeiro', 'Brasília', 'Salvador', 'Fortaleza', 'Belo Horizonte',
      'Manaus', 'Curitiba', 'Recife', 'Goiânia', 'Belém', 'Porto Alegre', 'Campinas', 'Cuiabá'
    ]
  },
  'Mexico': {
    name: 'Mexico',
    code: 'MX',
    dialCode: '+52',
    placeholder: '5512345678',
    states: [
      'Mexico City', 'Jalisco', 'Nuevo León', 'Puebla', 'Guanajuato', 'Veracruz',
      'State of Mexico', 'Chihuahua', 'Michoacán', 'Oaxaca', 'Sonora', 'Sinaloa', 'Tamaulipas'
    ],
    cities: [
      'Mexico City', 'Guadalajara', 'Monterrey', 'Puebla', 'Toluca', 'Tijuana', 'León',
      'Juárez', 'Torreón', 'Querétaro', 'Mérida', 'San Luis Potosí', 'Aguascalientes', 'Hermosillo'
    ]
  },
  'Colombia': {
    name: 'Colombia',
    code: 'CO',
    dialCode: '+57',
    placeholder: '3001234567',
    states: [
      'Bogotá D.C.', 'Antioquia', 'Valle del Cauca', 'Cundinamarca', 'Santander', 'Atlántico',
      'Bolívar', 'Boyacá', 'Tolima', 'Nariño', 'Caldas', 'Risaralda', 'Huila', 'Meta'
    ],
    cities: [
      'Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena', 'Cúcuta', 'Bucaramanga',
      'Pereira', 'Santa Marta', 'Ibagué', 'Bello', 'Pastó', 'Manizales', 'Neiva', 'Villavicencio'
    ]
  },
  'Argentina': {
    name: 'Argentina',
    code: 'AR',
    dialCode: '+54',
    placeholder: '1112345678',
    states: [
      'Buenos Aires City', 'Buenos Aires Province', 'Córdoba', 'Santa Fe', 'Mendoza',
      'Tucumán', 'Entre Ríos', 'Salta', 'Misiones', 'Chaco', 'Corrientes', 'San Juan'
    ],
    cities: [
      'Buenos Aires', 'Córdoba', 'Rosario', 'Mendoza', 'La Plata', 'San Miguel de Tucumán',
      'Mar del Plata', 'Salta', 'Santa Fe', 'San Juan', 'Resistencia', 'Neuquén', 'Bahía Blanca'
    ]
  },
  'Peru': {
    name: 'Peru',
    code: 'PE',
    dialCode: '+51',
    placeholder: '912345678',
    states: [
      'Lima', 'Arequipa', 'La Libertad', 'Piura', 'Cusco', 'Junín', 'Lambayeque',
      'Puno', 'Ancash', 'Ica', 'San Martín', 'Loreto', 'Cajamarca'
    ],
    cities: [
      'Lima', 'Arequipa', 'Trujillo', 'Chiclayo', 'Piura', 'Iquitos', 'Cusco',
      'Chimbote', 'Huancayo', 'Tacna', 'Ica', 'Juliaca', 'Pucallpa', 'Sullana'
    ]
  },
  'Chile': {
    name: 'Chile',
    code: 'CL',
    dialCode: '+56',
    placeholder: '912345678',
    states: [
      'Santiago Metropolitan', 'Valparaíso', 'Biobío', 'Maule', 'Araucanía',
      'O\'Higgins', 'Los Lagos', 'Coquimbo', 'Antofagasta', 'Los Ríos', 'Tarapacá'
    ],
    cities: [
      'Santiago', 'Puente Alto', 'Maipú', 'La Florida', 'Antofagasta', 'Viña del Mar',
      'Valparaíso', 'Talcahuano', 'San Bernardo', 'Temuco', 'Iquique', 'Concepción', 'Rancagua'
    ]
  },
  'Ecuador': {
    name: 'Ecuador',
    code: 'EC',
    dialCode: '+593',
    placeholder: '991234567',
    states: ['Guayas', 'Pichincha', 'Manabí', 'Azuay', 'El Oro', 'Los Ríos', 'Tungurahua', 'Chimborazo', 'Loja', 'Esmeraldas'],
    cities: ['Guayaquil', 'Quito', 'Cuenca', 'Santo Domingo', 'Machala', 'Manta', 'Portoviejo', 'Ambato', 'Riobamba', 'Esmeraldas']
  },
  'Guatemala': {
    name: 'Guatemala',
    code: 'GT',
    dialCode: '+502',
    placeholder: '51234567',
    states: ['Guatemala Department', 'Alta Verapaz', 'Huehuetenango', 'San Marcos', 'Quetzaltenango', 'Escuintla', 'Chimaltenango'],
    cities: ['Guatemala City', 'Mixco', 'Villa Nueva', 'Quetzaltenango', 'San Miguel Petapa', 'Escuintla', 'San Juan Sacatepéquez', 'Villa Canales']
  },
  'Dominican Republic': {
    name: 'Dominican Republic',
    code: 'DO',
    dialCode: '+1809',
    placeholder: '8091234567',
    states: ['Distrito Nacional', 'Santo Domingo', 'Santiago', 'San Cristóbal', 'La Vega', 'Puerto Plata', 'San Pedro de Macorís', 'Duarte'],
    cities: ['Santo Domingo', 'Santiago de los Caballeros', 'Santo Domingo Este', 'Santo Domingo Norte', 'Santo Domingo Oeste', 'La Romana', 'San Pedro de Macorís']
  },
  'Costa Rica': {
    name: 'Costa Rica',
    code: 'CR',
    dialCode: '+506',
    placeholder: '81234567',
    states: ['San José', 'Alajuela', 'Cartago', 'Heredia', 'Guanacaste', 'Puntarenas', 'Limón'],
    cities: ['San José', 'Alajuela', 'Cartago', 'Heredia', 'Liberia', 'Puntarenas', 'Limón', 'San Isidro de El General', 'Desamparados']
  },
  'Panama': {
    name: 'Panama',
    code: 'PA',
    dialCode: '+507',
    placeholder: '61234567',
    states: ['Panamá', 'Panamá Oeste', 'Chiriquí', 'Colón', 'Coclé', 'Veraguas', 'Herrera', 'Los Santos', 'Bocas del Toro'],
    cities: ['Panama City', 'San Miguelito', 'Las Cumbres', 'La Chorrera', 'Tocumen', 'David', 'Arraiján', 'Colón', 'Penonomé', 'Santiago']
  },
  'Uruguay': {
    name: 'Uruguay',
    code: 'UY',
    dialCode: '+598',
    placeholder: '99123456',
    states: ['Montevideo', 'Canelones', 'Maldonado', 'Salto', 'Colonia', 'Paysandú', 'San José', 'Rivera', 'Tacuarembó'],
    cities: ['Montevideo', 'Ciudad de la Costa', 'Salto', 'Paysandú', 'Maldonado', 'Rivera', 'Las Piedras', 'Tacuarembó', 'Melo', 'Mercedes']
  },
  'Jamaica': {
    name: 'Jamaica',
    code: 'JM',
    dialCode: '+1876',
    placeholder: '8761234567',
    states: ['Kingston', 'Saint Andrew', 'Saint Catherine', 'Clarendon', 'Manchester', 'Saint Ann', 'Saint James', 'Westmoreland'],
    cities: ['Kingston', 'Spanish Town', 'Portmore', 'Montego Bay', 'Mandeville', 'May Pen', 'Old Harbour', 'Savanna-la-Mar', 'Ocho Rios']
  },

  // ==========================================
  // OCEANIA
  // ==========================================
  'Australia': {
    name: 'Australia',
    code: 'AU',
    dialCode: '+61',
    placeholder: '412345678',
    states: ['New South Wales', 'Victoria', 'Queensland', 'Western Australia', 'South Australia', 'Tasmania', 'Australian Capital Territory', 'Northern Territory'],
    cities: ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide', 'Gold Coast', 'Canberra', 'Newcastle', 'Wollongong', 'Logan City', 'Geelong', 'Hobart']
  },
  'New Zealand': {
    name: 'New Zealand',
    code: 'NZ',
    dialCode: '+64',
    placeholder: '211234567',
    states: ['Auckland Region', 'Canterbury', 'Wellington Region', 'Waikato', 'Bay of Plenty', 'Manawatū-Whanganui', 'Otago', 'Hawke\'s Bay'],
    cities: ['Auckland', 'Wellington', 'Christchurch', 'Hamilton', 'Tauranga', 'Napier-Hastings', 'Dunedin', 'Palmerston North', 'Nelson', 'Rotorua']
  },
  'Papua New Guinea': {
    name: 'Papua New Guinea',
    code: 'PG',
    dialCode: '+675',
    placeholder: '71234567',
    states: ['National Capital District', 'Morobe', 'Eastern Highlands', 'Western Highlands', 'Madang', 'East New Britain', 'Enga'],
    cities: ['Port Moresby', 'Lae', 'Arawa', 'Mount Hagen', 'Madang', 'Wewak', 'Goroka', 'Kokopo', 'Kimbe', 'Kavieng']
  },
  'Fiji': {
    name: 'Fiji',
    code: 'FJ',
    dialCode: '+679',
    placeholder: '7012345',
    states: ['Central Division', 'Western Division', 'Northern Division', 'Eastern Division'],
    cities: ['Suva', 'Lautoka', 'Nadi', 'Labasa', 'Ba', 'Lami', 'Nausori', 'Savusavu', 'Sigatoka', 'Tavua']
  },

  // ==========================================
  // ADDITIONAL GLOBAL COUNTRIES
  // ==========================================
  'Bolivia': {
    name: 'Bolivia',
    code: 'BO',
    dialCode: '+591',
    placeholder: '71234567',
    states: ['Santa Cruz', 'La Paz', 'Cochabamba', 'Potosí', 'Chuquisaca', 'Oruro', 'Tarija', 'Beni', 'Pando'],
    cities: ['Santa Cruz de la Sierra', 'El Alto', 'La Paz', 'Cochabamba', 'Oruro', 'Sucre', 'Tarija', 'Potosí', 'Sacaba', 'Montero']
  },
  'Paraguay': {
    name: 'Paraguay',
    code: 'PY',
    dialCode: '+595',
    placeholder: '981234567',
    states: ['Asunción', 'Central', 'Alto Paraná', 'Itapúa', 'Caaguazú', 'San Pedro', 'Cordillera', 'Concepción'],
    cities: ['Asunción', 'Ciudad del Este', 'San Lorenzo', 'Luque', 'Capiatá', 'Lambaré', 'Fernando de la Mora', 'Encarnación', 'Caaguazú']
  },
  'Honduras': {
    name: 'Honduras',
    code: 'HN',
    dialCode: '+504',
    placeholder: '91234567',
    states: ['Francisco Morazán', 'Cortés', 'Yoro', 'Olancho', 'Choluteca', 'Atlántida', 'Comayagua', 'El Paraíso'],
    cities: ['Tegucigalpa', 'San Pedro Sula', 'Choloma', 'La Ceiba', 'El Progreso', 'Villanueva', 'Choluteca', 'Comayagua', 'Danlí']
  },
  'El Salvador': {
    name: 'El Salvador',
    code: 'SV',
    dialCode: '+503',
    placeholder: '71234567',
    states: ['San Salvador', 'La Libertad', 'Santa Ana', 'San Miguel', 'Sonsonate', 'Usulután', 'Ahuachapán', 'La Paz'],
    cities: ['San Salvador', 'Soyapango', 'Santa Ana', 'San Miguel', 'Mejicanos', 'Apopa', 'Delgado', 'Santa Tecla', 'Ilopango', 'Colón']
  },
  'Venezuela': {
    name: 'Venezuela',
    code: 'VE',
    dialCode: '+58',
    placeholder: '4121234567',
    states: ['Capital District', 'Zulia', 'Miranda', 'Carabobo', 'Lara', 'Aragua', 'Bolívar', 'Anzoátegui', 'Táchira'],
    cities: ['Caracas', 'Maracaibo', 'Valencia', 'Barquisimeto', 'Maracay', 'Ciudad Guayana', 'Barcelona', 'Maturín', 'Petare', 'San Cristóbal']
  },
  'Trinidad and Tobago': {
    name: 'Trinidad and Tobago',
    code: 'TT',
    dialCode: '+1868',
    placeholder: '8681234567',
    states: ['Port of Spain', 'San Fernando', 'Chaguanas', 'Arima', 'Tunapuna-Piarco', 'Couva-Tabaquite-Talparo', 'Tobago'],
    cities: ['Port of Spain', 'Chaguanas', 'San Fernando', 'Arima', 'Point Fortin', 'Scarborough', 'Tunapuna', 'Morvant']
  },
  'Guyana': {
    name: 'Guyana',
    code: 'GY',
    dialCode: '+592',
    placeholder: '6123456',
    states: ['Demerara-Mahaica', 'East Berbice-Corentyne', 'Essequibo Islands-West Demerara', 'Mahaica-Berbice', 'Pomeroon-Supenaam'],
    cities: ['Georgetown', 'Linden', 'New Amsterdam', 'Anna Regina', 'Bartica', 'Corriverton', 'Rose Hall', 'Skeldon']
  },
  'Slovakia': {
    name: 'Slovakia',
    code: 'SK',
    dialCode: '+421',
    placeholder: '901123456',
    states: ['Bratislava', 'Košice', 'Prešov', 'Žilina', 'Banská Bystrica', 'Nitra', 'Trnava', 'Trenčín'],
    cities: ['Bratislava', 'Košice', 'Prešov', 'Žilina', 'Banská Bystrica', 'Nitra', 'Trnava', 'Trenčín', 'Martin', 'Poprad']
  },
  'Bulgaria': {
    name: 'Bulgaria',
    code: 'BG',
    dialCode: '+359',
    placeholder: '881234567',
    states: ['Sofia City', 'Plovdiv', 'Varna', 'Burgas', 'Ruse', 'Stara Zagora', 'Pleven', 'Sliven'],
    cities: ['Sofia', 'Plovdiv', 'Varna', 'Burgas', 'Ruse', 'Stara Zagora', 'Pleven', 'Sliven', 'Dobrich', 'Shumen']
  },
  'Croatia': {
    name: 'Croatia',
    code: 'HR',
    dialCode: '+385',
    placeholder: '911234567',
    states: ['Zagreb', 'Split-Dalmatia', 'Primorje-Gorski Kotar', 'Osijek-Baranja', 'Istria', 'Zadar', 'Vukovar-Srijem'],
    cities: ['Zagreb', 'Split', 'Rijeka', 'Osijek', 'Zadar', 'Pula', 'Slavonski Brod', 'Karlovac', 'Varaždin', 'Šibenik']
  },
  'Serbia': {
    name: 'Serbia',
    code: 'RS',
    dialCode: '+381',
    placeholder: '601234567',
    states: ['Belgrade', 'Vojvodina', 'South and East Serbia', 'Šumadija and Western Serbia'],
    cities: ['Belgrade', 'Novi Sad', 'Niš', 'Kragujevac', 'Subotica', 'Zrenjanin', 'Pančevo', 'Čačak', 'Kruševac', 'Kraljevo']
  },
  'Lithuania': {
    name: 'Lithuania',
    code: 'LT',
    dialCode: '+370',
    placeholder: '61234567',
    states: ['Vilnius County', 'Kaunas County', 'Klaipėda County', 'Šiauliai County', 'Panevėžys County', 'Alytus County'],
    cities: ['Vilnius', 'Kaunas', 'Klaipėda', 'Šiauliai', 'Panevėžys', 'Alytus', 'Marijampolė', 'Mažeikiai', 'Jonava', 'Utena']
  },
  'Slovenia': {
    name: 'Slovenia',
    code: 'SI',
    dialCode: '+386',
    placeholder: '41123456',
    states: ['Central Slovenia', 'Drava', 'Savinja', 'Littoral-Inner Carniola', 'Gorenjska', 'Southeast Slovenia'],
    cities: ['Ljubljana', 'Maribor', 'Kranj', 'Celje', 'Koper', 'Novo Mesto', 'Velenje', 'Nova Gorica', 'Krško', 'Ptuj']
  },
  'Latvia': {
    name: 'Latvia',
    code: 'LV',
    dialCode: '+371',
    placeholder: '21234567',
    states: ['Riga', 'Daugavpils', 'Liepāja', 'Jelgava', 'Jūrmala', 'Ventspils', 'Rēzekne', 'Valmiera'],
    cities: ['Riga', 'Daugavpils', 'Liepāja', 'Jelgava', 'Jūrmala', 'Ventspils', 'Rēzekne', 'Valmiera', 'Ogre', 'Jēkabpils']
  },
  'Estonia': {
    name: 'Estonia',
    code: 'EE',
    dialCode: '+372',
    placeholder: '5123456',
    states: ['Harju', 'Tartu', 'Ida-Viru', 'Pärnu', 'Lääne-Viru', 'Viljandi', 'Rapla', 'Võru'],
    cities: ['Tallinn', 'Tartu', 'Narva', 'Pärnu', 'Kohtla-Järve', 'Viljandi', 'Rakvere', 'Maardu', 'Kuressaare', 'Sillamäe']
  },
  'Cyprus': {
    name: 'Cyprus',
    code: 'CY',
    dialCode: '+357',
    placeholder: '96123456',
    states: ['Nicosia', 'Limassol', 'Larnaca', 'Paphos', 'Famagusta', 'Kyrenia'],
    cities: ['Nicosia', 'Limassol', 'Larnaca', 'Paphos', 'Strovolos', 'Kyrenia', 'Famagusta', 'Lakatamia']
  },
  'Luxembourg': {
    name: 'Luxembourg',
    code: 'LU',
    dialCode: '+352',
    placeholder: '621123456',
    states: ['Luxembourg Canton', 'Esch-sur-Alzette', 'Diekirch', 'Mersch', 'Grevenmacher'],
    cities: ['Luxembourg City', 'Esch-sur-Alzette', 'Differdange', 'Dudelange', 'Ettelbruck', 'Diekirch', 'Wiltz']
  },
  'Iceland': {
    name: 'Iceland',
    code: 'IS',
    dialCode: '+354',
    placeholder: '6123456',
    states: ['Capital Region', 'Southern Peninsula', 'South', 'East', 'Northeast', 'Northwest', 'Westfjords', 'West'],
    cities: ['Reykjavík', 'Kópavogur', 'Hafnarfjörður', 'Akureyri', 'Reykjanesbær', 'Garðabær', 'Mosfellsbær', 'Selfoss']
  },
  'Malta': {
    name: 'Malta',
    code: 'MT',
    dialCode: '+356',
    placeholder: '79123456',
    states: ['Northern Harbour', 'Southern Harbour', 'South Eastern', 'Western', 'Northern', 'Gozo'],
    cities: ['Valletta', 'Birkirkara', 'Mosta', 'Qormi', 'Żabbar', 'St. Paul\'s Bay', 'Sliema', 'San Ġwann', 'Naxxar']
  },
  'Albania': {
    name: 'Albania',
    code: 'AL',
    dialCode: '+355',
    placeholder: '691234567',
    states: ['Tirana', 'Durrës', 'Fier', 'Elbasan', 'Shkodër', 'Korçë', 'Vlorë', 'Berat', 'Lezhë'],
    cities: ['Tirana', 'Durrës', 'Vlorë', 'Shkodër', 'Fier', 'Korçë', 'Elbasan', 'Berat', 'Lushnjë', 'Pogradec']
  },
  'Uzbekistan': {
    name: 'Uzbekistan',
    code: 'UZ',
    dialCode: '+998',
    placeholder: '901234567',
    states: ['Tashkent City', 'Samarkand', 'Fergana', 'Andijan', 'Namangan', 'Bukhara', 'Kashkadarya', 'Karakalpakstan'],
    cities: ['Tashkent', 'Samarkand', 'Namangan', 'Andijan', 'Bukhara', 'Nukus', 'Qarshi', 'Kokand', 'Fergana', 'Margilan']
  },
  'Azerbaijan': {
    name: 'Azerbaijan',
    code: 'AZ',
    dialCode: '+994',
    placeholder: '501234567',
    states: ['Baku', 'Absheron', 'Ganja-Dashkasan', 'Sheki-Zaqatala', 'Lankaran-Astara', 'Guba-Khachmaz', 'Nakhchivan'],
    cities: ['Baku', 'Sumqayit', 'Ganja', 'Mingachevir', 'Lankaran', 'Shirvan', 'Nakhchivan', 'Shaki', 'Yevlakh', 'Khachmaz']
  },
  'Georgia': {
    name: 'Georgia',
    code: 'GE',
    dialCode: '+995',
    placeholder: '591234567',
    states: ['Tbilisi', 'Adjara', 'Imereti', 'Kvemo Kartli', 'Samegrelo-Zemo Svaneti', 'Kakheti', 'Shida Kartli'],
    cities: ['Tbilisi', 'Batumi', 'Kutaisi', 'Rustavi', 'Gori', 'Zugdidi', 'Poti', 'Khashuri', 'Samtredia', 'Telavi']
  },
  'Cambodia': {
    name: 'Cambodia',
    code: 'KH',
    dialCode: '+855',
    placeholder: '12123456',
    states: ['Phnom Penh', 'Kandal', 'Siem Reap', 'Battambang', 'Kampong Cham', 'Preah Sihanouk', 'Takeo', 'Prey Veng'],
    cities: ['Phnom Penh', 'Siem Reap', 'Battambang', 'Sihanoukville', 'Poipet', 'Ta Khmau', 'Sisophon', 'Kampong Cham']
  },
  'Lebanon': {
    name: 'Lebanon',
    code: 'LB',
    dialCode: '+961',
    placeholder: '70123456',
    states: ['Beirut', 'Mount Lebanon', 'North', 'South', 'Beqaa', 'Nabatieh', 'Akkar', 'Baalbek-Hermel'],
    cities: ['Beirut', 'Tripoli', 'Sidon', 'Tyre', 'Nabatieh', 'Jounieh', 'Zahlé', 'Baalbek', 'Byblos', 'Aley']
  },
  'Armenia': {
    name: 'Armenia',
    code: 'AM',
    dialCode: '+374',
    placeholder: '77123456',
    states: ['Yerevan', 'Kotayk', 'Shirak', 'Lori', 'Ararat', 'Armavir', 'Syunik', 'Gegharkunik'],
    cities: ['Yerevan', 'Gyumri', 'Vanadzor', 'Vagharshapat (Etchmiadzin)', 'Hrazdan', 'Abovyan', 'Kapan', 'Armavir', 'Gavar']
  },
  'Lesotho': {
    name: 'Lesotho',
    code: 'LS',
    dialCode: '+266',
    placeholder: '58123456',
    states: ['Maseru', 'Berea', 'Leribe', 'Mafeteng', 'Mohale\'s Hoek', 'Quthing', 'Qacha\'s Nek', 'Mokhotlong', 'Thaba-Tseka', 'Butha-Buthe'],
    cities: ['Maseru', 'Teyateyaneng', 'Maputsoe', 'Hlotse (Leribe)', 'Mafeteng', 'Mohale\'s Hoek', 'Quthing', 'Mokhotlong']
  },
  'Eswatini': {
    name: 'Eswatini',
    code: 'SZ',
    dialCode: '+268',
    placeholder: '76123456',
    states: ['Hhohho', 'Manzini', 'Lubombo', 'Shiselweni'],
    cities: ['Mbabane', 'Manzini', 'Big Bend', 'Mhlume', 'Nhlangano', 'Siteki', 'Piggs Peak', 'Simunye']
  },
  'Cape Verde': {
    name: 'Cape Verde',
    code: 'CV',
    dialCode: '+238',
    placeholder: '9912345',
    states: ['Santiago', 'São Vicente', 'Sal', 'Boa Vista', 'Santo Antão', 'Fogo', 'São Nicolau', 'Maio', 'Brava'],
    cities: ['Praia', 'Mindelo', 'Espargos', 'Assomada', 'Pedra Badejo', 'Porto Novo', 'Santa Maria', 'São Filipe']
  }
};

/**
 * Helper to get list of countries for dropdowns
 */
export function getSupportedCountries(): Array<{ name: string; code: string; dialCode: string }> {
  return Object.values(COUNTRIES_DATA).map(c => ({
    name: c.name,
    code: c.code,
    dialCode: c.dialCode
  }));
}
