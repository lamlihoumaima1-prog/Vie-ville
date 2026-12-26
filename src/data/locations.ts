import { ALL_NEIGHBORHOODS_VALUE, type Language, type LocationSelection } from '../types';

export interface CityEntry {
  name: string;
  neighborhoods: string[];
}

export interface RegionEntry {
  name: string;
  cities: CityEntry[];
}

export interface EmergencyNumber {
  code: string;
  label: Record<Language, string>;
}

export interface CountryEntry {
  name: string;
  emergency: EmergencyNumber[];
  regions: RegionEntry[];
}

export const WORLD_LOCATIONS: CountryEntry[] = [
  {
    name: 'France',
    emergency: [
      { code: '15', label: { fr: 'SAMU', ar: 'الإسعاف الطبي', en: 'Medical Emergency' } },
      { code: '18', label: { fr: 'Pompiers', ar: 'الحماية المدنية', en: 'Fire Department' } },
      { code: '17', label: { fr: 'Police', ar: 'الشرطة', en: 'Police' } },
      { code: '112', label: { fr: 'Urgences UE', ar: 'الطوارئ الأوروبية', en: 'EU Emergency' } },
    ],
    regions: [
      {
        name: '78 - Yvelines',
        cities: [
          {
            name: 'Les Mureaux',
            neighborhoods: [
              'Centre-ville',
              'Les Musiciens',
              'Bècheville',
              'La Vigne Blanche',
              'Bougimonts',
              'Grand Ouest',
            ],
          },
          {
            name: 'Mantes-la-Jolie',
            neighborhoods: ['Centre-ville', 'Val Fourré', 'Gassicourt', 'Les Martraits'],
          },
          {
            name: 'Poissy',
            neighborhoods: ['Centre-ville', 'Beauregard', 'Saint-Exupéry', 'La Coudraie'],
          },
          {
            name: 'Versailles',
            neighborhoods: ['Notre-Dame', 'Saint-Louis', 'Porchefontaine', 'Chantiers'],
          },
          {
            name: 'Sartrouville',
            neighborhoods: ['Centre', 'Le Plateau', 'La Vaudoire', 'Les Indes'],
          },
        ],
      },
      {
        name: '75 - Paris',
        cities: [
          {
            name: 'Paris',
            neighborhoods: ['1er - Louvre', '11e - Bastille', '13e - Italie', '18e - Montmartre', '20e - Belleville'],
          },
        ],
      },
      {
        name: '92 - Hauts-de-Seine',
        cities: [
          {
            name: 'Nanterre',
            neighborhoods: ['Centre', 'Université', 'Parc Nord', 'Chemin de l’Île'],
          },
          {
            name: 'Boulogne-Billancourt',
            neighborhoods: ['Centre-ville', 'Point du Jour', 'Trapèze', 'Silly-Gallieni'],
          },
        ],
      },
      {
        name: '95 - Val-d’Oise',
        cities: [
          {
            name: 'Cergy',
            neighborhoods: ['Préfecture', 'Cergy-le-Haut', 'Saint-Christophe', 'Port'],
          },
          {
            name: 'Argenteuil',
            neighborhoods: ['Centre-ville', 'Val-d’Argent', 'Orgemont', 'Coteaux'],
          },
        ],
      },
      {
        name: '69 - Rhône',
        cities: [
          {
            name: 'Lyon',
            neighborhoods: ['Presqu’île', 'Part-Dieu', 'Croix-Rousse', 'Villeurbanne', 'Gerland'],
          },
        ],
      },
      {
        name: '13 - Bouches-du-Rhône',
        cities: [
          {
            name: 'Marseille',
            neighborhoods: ['Vieux-Port', 'Castellane', 'Noailles', 'La Valentine', 'Belsunce'],
          },
        ],
      },
      {
        name: '31 - Haute-Garonne',
        cities: [
          {
            name: 'Toulouse',
            neighborhoods: ['Capitole', 'Saint-Cyprien', 'Mirail', 'Compans-Caffarelli'],
          },
        ],
      },
    ],
  },
  {
    name: 'Maroc',
    emergency: [
      { code: '15', label: { fr: 'Protection Civile', ar: 'الوقاية المدنية', en: 'Ambulance / Fire' } },
      { code: '19', label: { fr: 'Police', ar: 'الشرطة', en: 'Police' } },
      { code: '177', label: { fr: 'Gendarmerie', ar: 'الدرك الملكي', en: 'Royal Gendarmerie' } },
    ],
    regions: [
      {
        name: 'Casablanca-Settat',
        cities: [
          {
            name: 'Casablanca',
            neighborhoods: ['Maârif', 'Anfa', 'Hay Hassani', 'Sidi Bernoussi', 'Ain Sebaâ'],
          },
          {
            name: 'Mohammédia',
            neighborhoods: ['Centre-ville', 'Al Alia', 'Rachidia', 'Parc'],
          },
        ],
      },
      {
        name: 'Rabat-Salé-Kénitra',
        cities: [
          {
            name: 'Rabat',
            neighborhoods: ['Agdal', 'Hassan', 'Hay Riad', 'Océan', 'Yacoub El Mansour'],
          },
          {
            name: 'Kénitra',
            neighborhoods: ['Centre-ville', 'Mimosa', 'Saknia', 'Val Fleuri'],
          },
        ],
      },
      {
        name: 'Marrakech-Safi',
        cities: [
          {
            name: 'Marrakech',
            neighborhoods: ['Guéliz', 'Médina', 'Hivernage', 'Daoudiate', 'Targa'],
          },
        ],
      },
      {
        name: 'Tanger-Tétouan-Al Hoceïma',
        cities: [
          {
            name: 'Tanger',
            neighborhoods: ['Centre-ville', 'Malabata', 'Beni Makada', 'Iberia'],
          },
        ],
      },
    ],
  },
  {
    name: 'Belgique',
    emergency: [
      { code: '112', label: { fr: 'Urgences / Ambulance', ar: 'الطوارئ والإسعاف', en: 'Emergency / Fire' } },
      { code: '101', label: { fr: 'Police', ar: 'الشرطة', en: 'Police' } },
    ],
    regions: [
      {
        name: 'Bruxelles-Capitale',
        cities: [
          {
            name: 'Bruxelles',
            neighborhoods: ['Centre', 'Ixelles', 'Schaerbeek', 'Molenbeek', 'Anderlecht'],
          },
        ],
      },
      {
        name: 'Wallonie',
        cities: [
          {
            name: 'Liège',
            neighborhoods: ['Centre', 'Outremeuse', 'Guillemins', 'Sainte-Marguerite'],
          },
        ],
      },
    ],
  },
  {
    name: 'Canada',
    emergency: [
      { code: '911', label: { fr: 'Urgences', ar: 'الطوارئ', en: 'Emergency' } },
      { code: '811', label: { fr: 'Info-Santé', ar: 'المعلومات الصحية', en: 'Health Info' } },
    ],
    regions: [
      {
        name: 'Québec',
        cities: [
          {
            name: 'Montréal',
            neighborhoods: ['Plateau-Mont-Royal', 'Rosemont', 'NDG', 'Ville-Marie', 'Saint-Laurent'],
          },
          {
            name: 'Québec',
            neighborhoods: ['Vieux-Québec', 'Sainte-Foy', 'Limoilou', 'Saint-Roch'],
          },
        ],
      },
      {
        name: 'Ontario',
        cities: [
          {
            name: 'Toronto',
            neighborhoods: ['Downtown', 'North York', 'Scarborough', 'Etobicoke'],
          },
        ],
      },
    ],
  },
  {
    name: 'Suisse',
    emergency: [
      { code: '144', label: { fr: 'Ambulance', ar: 'الإسعاف', en: 'Ambulance' } },
      { code: '117', label: { fr: 'Police', ar: 'الشرطة', en: 'Police' } },
      { code: '118', label: { fr: 'Pompiers', ar: 'الإطفاء', en: 'Fire' } },
    ],
    regions: [
      {
        name: 'Genève',
        cities: [
          {
            name: 'Genève',
            neighborhoods: ['Centre', 'Carouge', 'Eaux-Vives', 'Pâquis'],
          },
        ],
      },
      {
        name: 'Vaud',
        cities: [
          {
            name: 'Lausanne',
            neighborhoods: ['Flon', 'Ouchy', 'Sous-Gare', 'Maupas'],
          },
        ],
      },
    ],
  },
  {
    name: 'Algérie',
    emergency: [
      { code: '14', label: { fr: 'Protection Civile', ar: 'الحماية المدنية', en: 'Civil Protection' } },
      { code: '1548', label: { fr: 'Police', ar: 'الشرطة', en: 'Police' } },
    ],
    regions: [
      {
        name: 'Alger',
        cities: [
          {
            name: 'Alger',
            neighborhoods: ['Alger-Centre', 'Bab El Oued', 'Hydra', 'Kouba', 'El Harrach'],
          },
        ],
      },
      {
        name: 'Oran',
        cities: [
          {
            name: 'Oran',
            neighborhoods: ['Centre-ville', 'Es-Sénia', 'Canastel', 'Sidi El Houari'],
          },
        ],
      },
      {
        name: 'Constantine',
        cities: [
          {
            name: 'Constantine',
            neighborhoods: ['Belouizdad', 'Cité Zouaghi', 'Sidi Mabrouk', 'Centre'],
          },
        ],
      },
      {
        name: 'Annaba',
        cities: [
          {
            name: 'Annaba',
            neighborhoods: ['Centre-ville', 'Sidi Amar', 'El Bouni', 'Plage'],
          },
        ],
      },
    ],
  },
  {
    name: 'Tunisie',
    emergency: [
      { code: '190', label: { fr: 'SAMU', ar: 'الإسعاف الطبي', en: 'SAMU' } },
      { code: '197', label: { fr: 'Police', ar: 'الشرطة', en: 'Police' } },
      { code: '198', label: { fr: 'Protection Civile', ar: 'الحماية المدنية', en: 'Fire / Rescue' } },
    ],
    regions: [
      {
        name: 'Tunis',
        cities: [
          {
            name: 'Tunis',
            neighborhoods: ['Centre-ville', 'La Marsa', 'El Menzah', 'Le Bardo'],
          },
        ],
      },
    ],
  },
  {
    name: 'Sénégal',
    emergency: [
      { code: '18', label: { fr: 'Pompiers', ar: 'المطافئ', en: 'Fire Dept' } },
      { code: '17', label: { fr: 'Police', ar: 'الشرطة', en: 'Police' } },
      { code: '15', label: { fr: 'SAMU', ar: 'الإسعاف', en: 'Ambulance' } },
    ],
    regions: [
      {
        name: 'Dakar',
        cities: [
          {
            name: 'Dakar',
            neighborhoods: ['Plateau', 'Médina', 'Almadies', 'Parcelles Assainies'],
          },
        ],
      },
    ],
  },
  {
    name: 'Espagne',
    emergency: [
      { code: '112', label: { fr: 'Urgences', ar: 'الطوارئ', en: 'Emergency' } },
      { code: '091', label: { fr: 'Police Nationale', ar: 'الشرطة الوطنية', en: 'National Police' } },
      { code: '061', label: { fr: 'Urgences Santé', ar: 'الإسعاف الصحي', en: 'Health Emergency' } },
    ],
    regions: [
      {
        name: 'Madrid',
        cities: [
          {
            name: 'Madrid',
            neighborhoods: ['Centro', 'Salamanca', 'Chamberí', 'Vallecas', 'Retiro'],
          },
        ],
      },
      {
        name: 'Catalogne',
        cities: [
          {
            name: 'Barcelone',
            neighborhoods: ['Eixample', 'Ciutat Vella', 'Gràcia', 'Sants', 'Poblenou'],
          },
        ],
      },
      {
        name: 'Andalousie',
        cities: [
          {
            name: 'Séville',
            neighborhoods: ['Santa Cruz', 'Triana', 'Nervión', 'Los Remedios'],
          },
          {
            name: 'Malaga',
            neighborhoods: ['Centro Histórico', 'Malagueta', 'Teatinos'],
          },
        ],
      },
      {
        name: 'Communauté valencienne',
        cities: [
          {
            name: 'Valence',
            neighborhoods: ['Ciutat Vella', 'Ruzafa', 'El Carmen', 'Benimaclet'],
          },
        ],
      },
    ],
  },
  {
    name: 'Italie',
    emergency: [
      { code: '112', label: { fr: 'Urgences UE', ar: 'الطوارئ الأوروبية', en: 'EU Emergency' } },
      { code: '118', label: { fr: 'Urgences Médicales', ar: 'الإسعاف الطبي', en: 'Medical Emergency' } },
      { code: '115', label: { fr: 'Pompiers', ar: 'المطافئ', en: 'Firefighters' } },
      { code: '113', label: { fr: 'Police', ar: 'الشرطة', en: 'Police' } },
    ],
    regions: [
      {
        name: 'Latium',
        cities: [
          {
            name: 'Rome',
            neighborhoods: ['Centro Storico', 'Trastevere', 'Prati', 'Monti', 'Testaccio'],
          },
        ],
      },
      {
        name: 'Lombardie',
        cities: [
          {
            name: 'Milan',
            neighborhoods: ['Duomo', 'Navigli', 'Brera', 'Isola', 'Porta Romana'],
          },
        ],
      },
      {
        name: 'Campanie',
        cities: [
          {
            name: 'Naples',
            neighborhoods: ['Chiaia', 'Vomero', 'Spaccanapoli', 'Posillipo'],
          },
        ],
      },
      {
        name: 'Piémont',
        cities: [
          {
            name: 'Turin',
            neighborhoods: ['Centro', 'San Salvario', 'Crocetta', 'Vanchiglia'],
          },
        ],
      },
    ],
  },
  {
    name: 'Royaume-Uni',
    emergency: [
      { code: '999', label: { fr: 'Urgences', ar: 'الطوارئ', en: 'Emergency' } },
      { code: '111', label: { fr: 'NHS Santé', ar: 'الخدمات الصحية', en: 'NHS Non-Emergency' } },
    ],
    regions: [
      {
        name: 'Grand Londres',
        cities: [
          {
            name: 'London',
            neighborhoods: ['Westminster', 'Camden', 'Greenwich', 'Hackney', 'Kensington'],
          },
        ],
      },
    ],
  },
  {
    name: 'États-Unis',
    emergency: [
      { code: '911', label: { fr: 'Urgences', ar: 'الطوارئ', en: 'Emergency' } },
    ],
    regions: [
      {
        name: 'New York',
        cities: [
          {
            name: 'New York City',
            neighborhoods: ['Manhattan', 'Brooklyn', 'Queens', 'Bronx'],
          },
        ],
      },
      {
        name: 'Californie',
        cities: [
          {
            name: 'Los Angeles',
            neighborhoods: ['Downtown', 'Santa Monica', 'Hollywood', 'Pasadena'],
          },
        ],
      },
    ],
  },
];

export const DEFAULT_LOCATION: LocationSelection = {
  country: 'France',
  region: '78 - Yvelines',
  city: 'Les Mureaux',
  neighborhood: ALL_NEIGHBORHOODS_VALUE,
};

export function getCountryEntry(countryName: string): CountryEntry | undefined {
  return WORLD_LOCATIONS.find((c) => c.name === countryName);
}

export function getRegionsForCountry(countryName: string): RegionEntry[] {
  return getCountryEntry(countryName)?.regions ?? [];
}

export function getCitiesForRegion(countryName: string, regionName: string): CityEntry[] {
  const region = getRegionsForCountry(countryName).find((r) => r.name === regionName);
  return region?.cities ?? [];
}

export function getNeighborhoodsForCity(
  countryName: string,
  regionName: string,
  cityName: string
): string[] {
  const city = getCitiesForRegion(countryName, regionName).find((c) => c.name === cityName);
  return city?.neighborhoods ?? [];
}

export function getEmergencyNumbers(countryName: string): EmergencyNumber[] {
  return (
    getCountryEntry(countryName)?.emergency ?? [
      { code: '112', label: { fr: 'Urgences internationales', ar: 'الطوارئ الدولية', en: 'International Emergency' } },
    ]
  );
}
