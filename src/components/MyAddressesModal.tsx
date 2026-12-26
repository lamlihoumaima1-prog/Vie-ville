import { useMemo, useState } from 'react';
import {
  BookmarkCheck,
  Building2,
  Check,
  ExternalLink,
  Flame,
  Fuel,
  Globe,
  HeartHandshake,
  Home,
  Landmark,
  Phone,
  Plus,
  Search,
  ShieldPlus,
  Stethoscope,
  Trash2,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import type { Language, LocationSelection } from '../types';
import type { SavedProvidersMap } from './UtilityRatesModal';
import { STORAGE_SAVED_PROVIDERS_KEY, loadSavedProviders } from './UtilityRatesModal';

export type AddressCategoryKey =
  | 'sante'
  | 'logement'
  | 'electricity'
  | 'gas'
  | 'internet'
  | 'fuel'
  | 'mutuelle'
  | 'caf'
  | 'mairie'
  | 'social';

export interface SavedAddressEntry {
  category: AddressCategoryKey;
  companyName: string;
  url: string;
}

export interface CustomAddressEntry {
  id: string;
  categoryLabel: string;
  companyName: string;
  url?: string;
  phone?: string;
  note?: string;
}

export const STORAGE_MY_ADDRESSES_KEY = 'vieville_my_addresses_v1';
export const STORAGE_CUSTOM_ADDRESSES_KEY = 'vieville_my_addresses_custom_v1';

interface CompanyPreset {
  id: string;
  name: string;
  url: string;
  countries: 'FR' | 'MA' | 'ALL';
}

interface AddressCategoryMeta {
  key: AddressCategoryKey;
  icon: React.ComponentType<{ className?: string }>;
  badgeClass: string;
  iconClass: string;
  borderClass: string;
  label: Record<Language, string>;
  presets: (city: string) => CompanyPreset[];
}

function normalizeSafeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (!parsed.hostname.includes('.')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function loadSavedAddresses(): Partial<Record<AddressCategoryKey, SavedAddressEntry>> {
  try {
    const raw = localStorage.getItem(STORAGE_MY_ADDRESSES_KEY);
    const result: Partial<Record<AddressCategoryKey, SavedAddressEntry>> = {};
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const obj = parsed as Record<string, unknown>;
        for (const key of [
          'sante',
          'logement',
          'electricity',
          'gas',
          'internet',
          'fuel',
          'mutuelle',
          'caf',
          'mairie',
          'social',
        ] as AddressCategoryKey[]) {
          const item = obj[key];
          if (
            item &&
            typeof item === 'object' &&
            typeof (item as SavedAddressEntry).companyName === 'string' &&
            typeof (item as SavedAddressEntry).url === 'string'
          ) {
            const safeUrl = normalizeSafeUrl((item as SavedAddressEntry).url);
            if (safeUrl) {
              result[key] = {
                category: key,
                companyName: (item as SavedAddressEntry).companyName.slice(0, 80),
                url: safeUrl,
              };
            }
          }
        }
      }
    }
    // Seed missing utility shortcuts from existing UtilityRatesModal storage
    const existingUtility = loadSavedProviders();
    if (!result.electricity && existingUtility.energy) {
      const safeUrl = normalizeSafeUrl(existingUtility.energy.url);
      if (safeUrl) {
        result.electricity = {
          category: 'electricity',
          companyName: existingUtility.energy.name,
          url: safeUrl,
        };
      }
    }
    if (!result.internet && existingUtility.internet) {
      const safeUrl = normalizeSafeUrl(existingUtility.internet.url);
      if (safeUrl) {
        result.internet = {
          category: 'internet',
          companyName: existingUtility.internet.name,
          url: safeUrl,
        };
      }
    }
    if (!result.fuel && existingUtility.fuel) {
      const safeUrl = normalizeSafeUrl(existingUtility.fuel.url);
      if (safeUrl) {
        result.fuel = {
          category: 'fuel',
          companyName: existingUtility.fuel.name,
          url: safeUrl,
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function loadCustomAddresses(): CustomAddressEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_ADDRESSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: CustomAddressEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<CustomAddressEntry>;
      if (typeof obj.id !== 'string' || typeof obj.companyName !== 'string') continue;
      const cleanName = obj.companyName.trim().slice(0, 80);
      if (!cleanName) continue;
      const safeUrl = typeof obj.url === 'string' ? normalizeSafeUrl(obj.url) ?? undefined : undefined;
      const cleanPhone =
        typeof obj.phone === 'string'
          ? obj.phone.replace(/[^\d+\s().-]/g, '').trim().slice(0, 30) || undefined
          : undefined;
      out.push({
        id: obj.id,
        categoryLabel:
          typeof obj.categoryLabel === 'string' && obj.categoryLabel.trim()
            ? obj.categoryLabel.trim().slice(0, 40)
            : 'Autre',
        companyName: cleanName,
        ...(safeUrl ? { url: safeUrl } : {}),
        ...(cleanPhone ? { phone: cleanPhone } : {}),
        ...(typeof obj.note === 'string' && obj.note.trim()
          ? { note: obj.note.trim().slice(0, 120) }
          : {}),
      });
    }
    return out;
  } catch {
    return [];
  }
}

interface CitizenQuickLink {
  id: string;
  name: string;
  url: string;
  subtitle: Record<Language, string>;
  keywords: string;
  countries: 'FR' | 'MA' | 'ALL';
  badgeClass: string;
  textClass: string;
}

export const CITIZEN_ESSENTIAL_LINKS: CitizenQuickLink[] = [
  {
    id: 'doctolib',
    name: 'Doctolib',
    url: 'https://www.doctolib.fr/',
    subtitle: {
      fr: 'Prendre rendez-vous médecin',
      ar: 'حجز موعد طبيب (دوك ليبر)',
      en: 'Book a doctor appointment',
    },
    keywords: 'doctolib دوك ليبر دوكتوليب طبيب موعد medecin rdv sante',
    countries: 'FR',
    badgeClass: 'bg-sky-50 border-sky-200 hover:border-sky-400',
    textClass: 'text-sky-800',
  },
  {
    id: 'mon_compte_ameli',
    name: 'Mon compte Ameli',
    url: 'https://assure.ameli.fr/',
    subtitle: {
      fr: 'Assurance Maladie & remboursements',
      ar: 'التأمين الصحي والتعويضات (مو كونت املي)',
      en: 'Health insurance account',
    },
    keywords: 'ameli mon compte assure املي مو كونت اميلي سيكيوريتي carte vitale cpam',
    countries: 'FR',
    badgeClass: 'bg-blue-50 border-blue-200 hover:border-blue-400',
    textClass: 'text-blue-800',
  },
  {
    id: 'mon_espace_sante',
    name: 'Mon espace santé',
    url: 'https://www.monespacesante.fr/',
    subtitle: {
      fr: 'Carnet médical & ordonnances',
      ar: 'الملف الطبي والوصفات (اصباص صونتي)',
      en: 'Digital health record',
    },
    keywords: 'mon espace sante اصباص صوناي اصباص صونتي ملف طبي ordonnance dossier medical',
    countries: 'FR',
    badgeClass: 'bg-cyan-50 border-cyan-200 hover:border-cyan-400',
    textClass: 'text-cyan-800',
  },
  {
    id: 'demande_logement',
    name: 'Demande de logement social',
    url: 'https://www.demande-logement-social.gouv.fr/',
    subtitle: {
      fr: 'Dossier HLM & suivi demande',
      ar: 'طلب السكن الاجتماعي (دودومند لوجمو)',
      en: 'Social housing application',
    },
    keywords: 'demande logement social hlm دودومند لوجمو سكن اجتماعي كراء habitation',
    countries: 'FR',
    badgeClass: 'bg-emerald-50 border-emerald-200 hover:border-emerald-400',
    textClass: 'text-emerald-800',
  },
  {
    id: 'action_logement',
    name: 'Action Logement (Visale)',
    url: 'https://www.actionlogement.fr/',
    subtitle: {
      fr: 'Garantie Visale & aides logement',
      ar: 'ضمان الكراء ومساعدات السكن',
      en: 'Rent guarantee & housing aid',
    },
    keywords: 'action logement visale al-in فيزال سكن ضمان',
    countries: 'FR',
    badgeClass: 'bg-teal-50 border-teal-200 hover:border-teal-400',
    textClass: 'text-teal-800',
  },
  {
    id: 'dossier_facile',
    name: 'DossierFacile.gouv.fr',
    url: 'https://www.dossierfacile.logement.gouv.fr/',
    subtitle: {
      fr: 'Dossier location officiel',
      ar: 'ملف الكراء الرسمي المعتمد',
      en: 'Official rental file',
    },
    keywords: 'dossier facile logement location كراء ملف',
    countries: 'FR',
    badgeClass: 'bg-emerald-50 border-emerald-200 hover:border-emerald-400',
    textClass: 'text-emerald-800',
  },
  {
    id: 'caf_compte',
    name: 'CAF — Mon Compte',
    url: 'https://www.caf.fr/allocataires/mon-compte-caf',
    subtitle: {
      fr: 'APL, RSA, Prime d’activité, aides',
      ar: 'المساعدات العائلية والسكن (لا كاف)',
      en: 'Family & housing benefits',
    },
    keywords: 'caf لا كاف كاف apl rsa prime activite مساعدات',
    countries: 'FR',
    badgeClass: 'bg-sky-50 border-sky-200 hover:border-sky-400',
    textClass: 'text-sky-800',
  },
  {
    id: 'impots_gouv',
    name: 'Impôts.gouv.fr',
    url: 'https://www.impots.gouv.fr/',
    subtitle: {
      fr: 'Espace particulier & avis d’impôt',
      ar: 'الضرائب والتصريح بالدخل',
      en: 'Taxes & income portal',
    },
    keywords: 'impots gouv ضرائب تصريح avis imposition',
    countries: 'FR',
    badgeClass: 'bg-indigo-50 border-indigo-200 hover:border-indigo-400',
    textClass: 'text-indigo-800',
  },
  {
    id: 'france_travail',
    name: 'France Travail',
    url: 'https://www.francetravail.fr/',
    subtitle: {
      fr: 'Emploi, actualisation & indemnités',
      ar: 'الشغل والتسجيل والمنح (بول امبلوا)',
      en: 'Jobs & unemployment portal',
    },
    keywords: 'france travail pole emploi بول امبلوا شغل عمل actualisation',
    countries: 'FR',
    badgeClass: 'bg-blue-50 border-blue-200 hover:border-blue-400',
    textClass: 'text-blue-800',
  },
  {
    id: 'service_public',
    name: 'Service-Public.fr',
    url: 'https://www.service-public.fr/',
    subtitle: {
      fr: 'Toutes les démarches officielles',
      ar: 'جميع الإجراءات والوثائق الإدارية',
      en: 'Official public procedures',
    },
    keywords: 'service public démarches اوراق ادارة وثائق',
    countries: 'FR',
    badgeClass: 'bg-indigo-50 border-indigo-200 hover:border-indigo-400',
    textClass: 'text-indigo-800',
  },
  {
    id: 'franceconnect',
    name: 'FranceConnect',
    url: 'https://franceconnect.gouv.fr/',
    subtitle: {
      fr: 'Connexion sécurisée services publics',
      ar: 'الدخول الموحد للخدمات العمومية',
      en: 'Unified public login',
    },
    keywords: 'franceconnect france connect دخول موحد',
    countries: 'FR',
    badgeClass: 'bg-slate-50 border-slate-200 hover:border-slate-400',
    textClass: 'text-slate-800',
  },
  {
    id: 'ants_gouv',
    name: 'ANTS (Passeport / CNI / Permis)',
    url: 'https://ants.gouv.fr/',
    subtitle: {
      fr: 'CNI, passeport, permis, carte grise',
      ar: 'البطاقة، جواز السفر، رخصة السياقة',
      en: 'ID card, passport, driving license',
    },
    keywords: 'ants passeport cni carte identite permis carte grise جواز بطاقة رخصة',
    countries: 'FR',
    badgeClass: 'bg-indigo-50 border-indigo-200 hover:border-indigo-400',
    textClass: 'text-indigo-800',
  },
  {
    id: 'anef_prefecture',
    name: 'ANEF — Titre de séjour',
    url: 'https://administration-etrangers-en-france.interieur.gouv.fr/',
    subtitle: {
      fr: 'Préfecture, renouvellement séjour',
      ar: 'الولاية وتجديد بطاقة الإقامة',
      en: 'Prefecture residence permits',
    },
    keywords: 'anef prefecture titre sejour naturalisation اقامة ولاية بريفكتور',
    countries: 'FR',
    badgeClass: 'bg-rose-50 border-rose-200 hover:border-rose-400',
    textClass: 'text-rose-800',
  },
  {
    id: 'mes_droits_sociaux',
    name: 'MesDroitsSociaux.gouv.fr',
    url: 'https://www.mesdroitssociaux.gouv.fr/',
    subtitle: {
      fr: 'Simulateur & suivi droits sociaux',
      ar: 'حساب وتتبع جميع الحقوق الاجتماعية',
      en: 'Social benefits simulator',
    },
    keywords: 'mes droits sociaux حقوق مساعدات simulateur',
    countries: 'FR',
    badgeClass: 'bg-teal-50 border-teal-200 hover:border-teal-400',
    textClass: 'text-teal-800',
  },
  {
    id: 'assurance_retraite',
    name: 'L’Assurance Retraite',
    url: 'https://www.lassuranceretraite.fr/',
    subtitle: {
      fr: 'Relevé de carrière & pension',
      ar: 'التقاعد وسجل سنوات العمل',
      en: 'Retirement & pension portal',
    },
    keywords: 'retraite carsat lassuranceretraite تقاعد',
    countries: 'FR',
    badgeClass: 'bg-amber-50 border-amber-200 hover:border-amber-400',
    textClass: 'text-amber-900',
  },
  {
    id: 'mon_compte_formation',
    name: 'Mon Compte Formation (CPF)',
    url: 'https://www.moncompteformation.gouv.fr/',
    subtitle: {
      fr: 'Droits à la formation professionnelle',
      ar: 'رصيد التكوين المهني والدروس',
      en: 'Professional training credits',
    },
    keywords: 'cpf mon compte formation تكوين مهني',
    countries: 'FR',
    badgeClass: 'bg-violet-50 border-violet-200 hover:border-violet-400',
    textClass: 'text-violet-800',
  },
  {
    id: 'laposte',
    name: 'La Poste',
    url: 'https://www.laposte.fr/',
    subtitle: {
      fr: 'Suivi colis, courrier & réexpédition',
      ar: 'البريد وتتبع الطرود والرسائل',
      en: 'Mail & parcel tracking',
    },
    keywords: 'la poste colissimo courrier بريد طرود',
    countries: 'FR',
    badgeClass: 'bg-yellow-50 border-yellow-200 hover:border-yellow-400',
    textClass: 'text-yellow-900',
  },
  {
    id: 'sncf_connect',
    name: 'SNCF Connect',
    url: 'https://www.sncf-connect.com/',
    subtitle: {
      fr: 'Horaires & billets de train',
      ar: 'القطارات والتذاكر والمواعيد',
      en: 'Trains & tickets',
    },
    keywords: 'sncf train ter tgv قطار تذاكر',
    countries: 'FR',
    badgeClass: 'bg-slate-50 border-slate-200 hover:border-slate-400',
    textClass: 'text-slate-800',
  },
  {
    id: 'amendes_gouv',
    name: 'Amendes.gouv.fr',
    url: 'https://www.amendes.gouv.fr/',
    subtitle: {
      fr: 'Payer une amende en ligne',
      ar: 'أداء المخالفات والغرامات',
      en: 'Pay traffic fines online',
    },
    keywords: 'amendes contravention مخالفة غرامة',
    countries: 'FR',
    badgeClass: 'bg-slate-50 border-slate-200 hover:border-slate-400',
    textClass: 'text-slate-800',
  },
  {
    id: 'idarati_ma',
    name: 'Idarati.ma (الخدمات الإدارية)',
    url: 'https://www.idarati.ma/',
    subtitle: {
      fr: 'Démarches administratives (Maroc)',
      ar: 'بوابة المساطر والإجراءات الإدارية',
      en: 'Administrative portal (Morocco)',
    },
    keywords: 'idarati chikaya maroc المغرب مساطر وثائق',
    countries: 'MA',
    badgeClass: 'bg-emerald-50 border-emerald-200 hover:border-emerald-400',
    textClass: 'text-emerald-800',
  },
  {
    id: 'cnss_ma',
    name: 'CNSS / AMO (Ma CNSS)',
    url: 'https://www.cnss.ma/',
    subtitle: {
      fr: 'Sécurité sociale & AMO (Maroc)',
      ar: 'الضمان الاجتماعي والتغطية الصحية',
      en: 'Social security & health (Morocco)',
    },
    keywords: 'cnss amo tadamon المغرب ضمان اجتماعي تغطية صحية',
    countries: 'MA',
    badgeClass: 'bg-sky-50 border-sky-200 hover:border-sky-400',
    textClass: 'text-sky-800',
  },
];

export const ADDRESS_CATEGORIES: AddressCategoryMeta[] = [
  {
    key: 'sante',
    icon: Stethoscope,
    badgeClass: 'bg-sky-100',
    iconClass: 'text-sky-700',
    borderClass: 'border-sky-200',
    label: { fr: 'Santé & Médecins', ar: 'الصحة والأطباء (دوك ليبر / املي)', en: 'Health & Doctors' },
    presets: () => [
      { id: 'doctolib', name: 'Doctolib', url: 'https://www.doctolib.fr/', countries: 'FR' },
      { id: 'mon_compte_ameli', name: 'Mon compte Ameli', url: 'https://assure.ameli.fr/', countries: 'FR' },
      { id: 'mon_espace_sante', name: 'Mon espace santé', url: 'https://www.monespacesante.fr/', countries: 'FR' },
      { id: 'ameli_info', name: 'Ameli.fr (Infos)', url: 'https://www.ameli.fr/', countries: 'FR' },
      { id: 'sante_fr', name: 'Santé.fr', url: 'https://www.sante.fr/', countries: 'FR' },
      { id: 'dabadoc', name: 'DabaDoc (MA)', url: 'https://www.dabadoc.com/', countries: 'MA' },
    ],
  },
  {
    key: 'logement',
    icon: Home,
    badgeClass: 'bg-emerald-100',
    iconClass: 'text-emerald-700',
    borderClass: 'border-emerald-200',
    label: { fr: 'Logement & Demandes', ar: 'السكن وطلب السكن', en: 'Housing & Applications' },
    presets: () => [
      {
        id: 'demande_logement',
        name: 'Demande de logement social',
        url: 'https://www.demande-logement-social.gouv.fr/',
        countries: 'FR',
      },
      { id: 'action_logement_h', name: 'Action Logement (Visale)', url: 'https://www.actionlogement.fr/', countries: 'FR' },
      { id: 'al_in', name: "AL'in (Action Logement)", url: 'https://al-in.fr/', countries: 'FR' },
      { id: 'dossier_facile', name: 'DossierFacile.gouv.fr', url: 'https://www.dossierfacile.logement.gouv.fr/', countries: 'FR' },
      { id: 'caf_apl', name: 'CAF — Aide au logement (APL)', url: 'https://www.caf.fr/allocataires/aides-et-demarches/droits-et-prestations/logement', countries: 'FR' },
      { id: 'anil', name: 'ANIL / ADIL (Conseil Logement)', url: 'https://www.anil.org/', countries: 'FR' },
      { id: 'daam_sakane', name: 'Daam Sakane (MA)', url: 'https://www.daamsakane.ma/', countries: 'MA' },
    ],
  },
  {
    key: 'electricity',
    icon: Zap,
    badgeClass: 'bg-amber-100',
    iconClass: 'text-amber-700',
    borderClass: 'border-amber-200',
    label: { fr: 'Électricité', ar: 'الكهرباء', en: 'Electricity' },
    presets: () => [
      { id: 'edf', name: 'EDF & Moi', url: 'https://particulier.edf.fr/fr/accueil/espace-client/tableau-de-bord.html', countries: 'FR' },
      { id: 'engie_e', name: 'Engie Particuliers', url: 'https://particuliers.engie.fr/', countries: 'FR' },
      { id: 'total_e', name: 'TotalEnergies', url: 'https://www.totalenergies.fr/clients/connexion', countries: 'FR' },
      { id: 'enedis', name: 'Enedis (Compteur)', url: 'https://mon-compte-particulier.enedis.fr/', countries: 'FR' },
      { id: 'octopus', name: 'Octopus Energy', url: 'https://octopusenergy.fr/', countries: 'FR' },
      { id: 'vattenfall', name: 'Vattenfall', url: 'https://www.vattenfall.fr/', countries: 'FR' },
      { id: 'onee', name: 'ONEE Électricité', url: 'https://www.one.org.ma/', countries: 'MA' },
      { id: 'lydec', name: 'Lydec / SRM', url: 'https://www.lydec.ma/', countries: 'MA' },
      { id: 'redal', name: 'Redal E-Services', url: 'https://www.redal.ma/', countries: 'MA' },
    ],
  },
  {
    key: 'gas',
    icon: Flame,
    badgeClass: 'bg-orange-100',
    iconClass: 'text-orange-700',
    borderClass: 'border-orange-200',
    label: { fr: 'Gaz', ar: 'الغاز', en: 'Gas' },
    presets: () => [
      { id: 'engie_g', name: 'Engie Gaz', url: 'https://particuliers.engie.fr/', countries: 'FR' },
      { id: 'edf_g', name: 'EDF Gaz', url: 'https://particulier.edf.fr/', countries: 'FR' },
      { id: 'total_g', name: 'TotalEnergies Gaz', url: 'https://www.totalenergies.fr/clients/connexion', countries: 'FR' },
      { id: 'eni', name: 'Eni Plenitude', url: 'https://fr.eniplenitude.com/', countries: 'FR' },
      { id: 'grdf', name: 'GRDF (Mon Compteur)', url: 'https://monespace.grdf.fr/', countries: 'FR' },
      { id: 'butagaz', name: 'Butagaz', url: 'https://www.butagaz.fr/', countries: 'FR' },
      { id: 'antargaz', name: 'Antargaz', url: 'https://www.antargaz.fr/', countries: 'FR' },
      { id: 'afriquia_g', name: 'Afriquia Gaz', url: 'https://www.afriquiagaz.com/', countries: 'MA' },
    ],
  },
  {
    key: 'internet',
    icon: Wifi,
    badgeClass: 'bg-blue-100',
    iconClass: 'text-blue-700',
    borderClass: 'border-blue-200',
    label: { fr: 'Internet & Mobile', ar: 'الإنترنت والهاتف', en: 'Internet & Mobile' },
    presets: () => [
      { id: 'orange', name: 'Orange & Moi', url: 'https://espace-client.orange.fr/', countries: 'FR' },
      { id: 'free', name: 'Free / Freebox', url: 'https://subscribe.free.fr/login/', countries: 'FR' },
      { id: 'sfr', name: 'SFR & Moi', url: 'https://espace-client.sfr.fr/', countries: 'FR' },
      { id: 'bouygues', name: 'Bouygues Telecom', url: 'https://www.bouyguestelecom.fr/mon-compte', countries: 'FR' },
      { id: 'sosh', name: 'Sosh', url: 'https://www.sosh.fr/', countries: 'FR' },
      { id: 'red_sfr', name: 'RED by SFR', url: 'https://www.red-by-sfr.fr/', countries: 'FR' },
      { id: 'iam', name: 'Maroc Telecom (MT)', url: 'https://www.iam.ma/', countries: 'MA' },
      { id: 'inwi', name: 'My inwi', url: 'https://www.inwi.ma/', countries: 'MA' },
      { id: 'orange_ma', name: 'Orange et Moi (MA)', url: 'https://www.orange.ma/', countries: 'MA' },
    ],
  },
  {
    key: 'fuel',
    icon: Fuel,
    badgeClass: 'bg-emerald-100',
    iconClass: 'text-emerald-700',
    borderClass: 'border-emerald-200',
    label: { fr: 'Carburant', ar: 'الوقود', en: 'Fuel' },
    presets: () => [
      { id: 'prix_gouv', name: 'Prix-Carburants.gouv.fr', url: 'https://www.prix-carburants.gouv.fr/', countries: 'FR' },
      { id: 'gasoil_now', name: 'Gasoil Now (App)', url: 'https://www.gasoilnow.com/', countries: 'ALL' },
      { id: 'total_f', name: 'TotalEnergies Stations', url: 'https://services.totalenergies.fr/', countries: 'FR' },
      { id: 'shell', name: 'Shell', url: 'https://www.shell.fr/', countries: 'ALL' },
      { id: 'esso', name: 'Esso', url: 'https://www.esso.fr/', countries: 'FR' },
      { id: 'afriquia_f', name: 'Afriquia / Winxo', url: 'https://www.afriquiasmdc.com/', countries: 'MA' },
    ],
  },
  {
    key: 'mutuelle',
    icon: ShieldPlus,
    badgeClass: 'bg-rose-100',
    iconClass: 'text-rose-700',
    borderClass: 'border-rose-200',
    label: { fr: 'Mutuelle & Santé', ar: 'لا ميتويل (التأمين الصحي)', en: 'Health & Mutuelle' },
    presets: () => [
      { id: 'ameli', name: 'Ameli (Assurance Maladie)', url: 'https://assure.ameli.fr/', countries: 'FR' },
      { id: 'harmonie', name: 'Harmonie Mutuelle', url: 'https://www.harmonie-mutuelle.fr/', countries: 'FR' },
      { id: 'mgen', name: 'MGEN', url: 'https://www.mgen.fr/', countries: 'FR' },
      { id: 'alan', name: 'Alan Santé', url: 'https://alan.com/', countries: 'FR' },
      { id: 'axa_sante', name: 'AXA Santé', url: 'https://www.axa.fr/', countries: 'FR' },
      { id: 'macif', name: 'Macif', url: 'https://www.macif.fr/', countries: 'FR' },
      { id: 'matmut', name: 'Matmut', url: 'https://www.matmut.fr/', countries: 'FR' },
      { id: 'allianz', name: 'Allianz Santé', url: 'https://www.allianz.fr/', countries: 'FR' },
      { id: 'groupama', name: 'Groupama', url: 'https://www.groupama.fr/', countries: 'FR' },
      { id: 'cnops', name: 'CNOPS (MA)', url: 'https://www.cnops.org.ma/', countries: 'MA' },
      { id: 'cnss', name: 'CNSS / AMO (MA)', url: 'https://www.cnss.ma/', countries: 'MA' },
    ],
  },
  {
    key: 'caf',
    icon: Building2,
    badgeClass: 'bg-sky-100',
    iconClass: 'text-sky-700',
    borderClass: 'border-sky-200',
    label: { fr: 'La CAF & Aides', ar: 'لا كاف (المساعدات)', en: 'CAF & Benefits' },
    presets: () => [
        { id: 'caf', name: 'CAF — Mon Compte', url: 'https://www.caf.fr/allocataires/mon-compte-caf', countries: 'FR' },
        { id: 'msa', name: 'MSA (Agricole)', url: 'https://www.msa.fr/', countries: 'FR' },
        { id: 'france_travail', name: 'France Travail', url: 'https://www.francetravail.fr/', countries: 'FR' },
        { id: 'impots', name: 'Impôts.gouv.fr', url: 'https://www.impots.gouv.fr/', countries: 'FR' },
        { id: 'action_logement', name: 'Action Logement', url: 'https://www.actionlogement.fr/', countries: 'FR' },
        { id: 'mes_droits', name: 'MesDroitsSociaux.gouv.fr', url: 'https://www.mesdroitssociaux.gouv.fr/', countries: 'FR' },
        { id: 'retraite', name: 'L’Assurance Retraite', url: 'https://www.lassuranceretraite.fr/', countries: 'FR' },
        { id: 'cpf', name: 'Mon Compte Formation', url: 'https://www.moncompteformation.gouv.fr/', countries: 'FR' },
      ],
    },
    {
      key: 'mairie',
      icon: Landmark,
      badgeClass: 'bg-indigo-100',
      iconClass: 'text-indigo-700',
      borderClass: 'border-indigo-200',
      label: { fr: 'La Mairie & Papiers', ar: 'لا ميري والوثائق الإدارية', en: 'City Hall & Docs' },
      presets: (city) => {
        const cleanCity = city && city !== '__ALL_CITIES__' ? city : '';
        return [
          ...(cleanCity
            ? [
                {
                  id: 'mairie_city',
                  name: `Mairie de ${cleanCity}`,
                  url: `https://www.google.com/search?q=${encodeURIComponent(`Mairie ${cleanCity} site officiel`)}`,
                  countries: 'ALL' as const,
                },
              ]
            : []),
          { id: 'service_public', name: 'Service-Public.fr', url: 'https://www.service-public.fr/', countries: 'FR' },
          { id: 'franceconnect', name: 'FranceConnect', url: 'https://franceconnect.gouv.fr/', countries: 'FR' },
          { id: 'ants', name: 'ANTS (Passeport / CNI / Permis)', url: 'https://ants.gouv.fr/', countries: 'FR' },
          { id: 'anef', name: 'ANEF (Titre de séjour)', url: 'https://administration-etrangers-en-france.interieur.gouv.fr/', countries: 'FR' },
          { id: 'annuaire_sp', name: 'Annuaire Mairies (FR)', url: 'https://lannuaire.service-public.fr/', countries: 'FR' },
          { id: 'laposte', name: 'La Poste', url: 'https://www.laposte.fr/', countries: 'FR' },
          { id: 'amendes', name: 'Amendes.gouv.fr', url: 'https://www.amendes.gouv.fr/', countries: 'FR' },
          { id: 'chikaya', name: 'Chikaya / Idarati (MA)', url: 'https://www.idarati.ma/', countries: 'MA' },
        ];
      },
    },
  {
    key: 'social',
    icon: HeartHandshake,
    badgeClass: 'bg-teal-100',
    iconClass: 'text-teal-700',
    borderClass: 'border-teal-200',
    label: { fr: 'Services Sociaux', ar: 'سيرفيس صوصيال (الخدمات الاجتماعية)', en: 'Social Services' },
    presets: (city) => {
      const cleanCity = city && city !== '__ALL_CITIES__' ? city : '';
      return [
        ...(cleanCity
          ? [
              {
                id: 'ccas_city',
                name: `CCAS / Social (${cleanCity})`,
                url: `https://www.google.com/search?q=${encodeURIComponent(`CCAS centre action sociale ${cleanCity}`)}`,
                countries: 'ALL' as const,
              },
            ]
          : []),
        { id: 'mes_droits_s', name: 'Mes Droits Sociaux', url: 'https://www.mesdroitssociaux.gouv.fr/', countries: 'FR' },
        { id: 'solidarite', name: 'Solidarités.gouv.fr', url: 'https://solidarites.gouv.fr/', countries: 'FR' },
        { id: 'croix_rouge', name: 'Croix-Rouge Française', url: 'https://www.croix-rouge.fr/', countries: 'FR' },
        { id: 'restos', name: 'Restos du Cœur', url: 'https://www.restosducoeur.org/', countries: 'FR' },
        { id: 'secours_pop', name: 'Secours Populaire', url: 'https://www.secourspopulaire.fr/', countries: 'FR' },
        { id: 'entraide_ma', name: 'Entraide Nationale (MA)', url: 'https://www.entraide.ma/', countries: 'MA' },
      ];
    },
  },
];

interface MyAddressesModalProps {
  lang: Language;
  location: LocationSelection;
  onProvidersChanged?: (next: SavedProvidersMap) => void;
  onCustomAddressesChanged?: (next: CustomAddressEntry[]) => void;
  onClose: () => void;
}

export function MyAddressesModal({
  lang,
  location,
  onProvidersChanged,
  onCustomAddressesChanged,
  onClose,
}: MyAddressesModalProps) {
  const isArabic = lang === 'ar';
  const dir = isArabic ? 'rtl' : 'ltr';
  const countryLower = location.country.trim().toLowerCase();
  const isFrance = countryLower === 'france';
  const isMorocco = countryLower.includes('maroc') || countryLower.includes('morocco');

  const [saved, setSaved] = useState<Partial<Record<AddressCategoryKey, SavedAddressEntry>>>(
    loadSavedAddresses
  );
  const [customEntries, setCustomEntries] = useState<CustomAddressEntry[]>(loadCustomAddresses);
  const [activeTab, setActiveTab] = useState<'all' | 'citizen' | 'custom' | AddressCategoryKey>('all');
  const [search, setSearch] = useState('');
  const [customOpenKey, setCustomOpenKey] = useState<AddressCategoryKey | null>(null);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customError, setCustomError] = useState('');

  const [addFormOpen, setAddFormOpen] = useState(false);
  const [newCategoryLabel, setNewCategoryLabel] = useState('');
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyUrl, setNewCompanyUrl] = useState('');
  const [newCompanyPhone, setNewCompanyPhone] = useState('');
  const [newCompanyNote, setNewCompanyNote] = useState('');
  const [newEntryError, setNewEntryError] = useState('');

  const persistAll = (next: Partial<Record<AddressCategoryKey, SavedAddressEntry>>) => {
    setSaved(next);
    try {
      localStorage.setItem(STORAGE_MY_ADDRESSES_KEY, JSON.stringify(next));
      // Sync utility shortcut keys back into STORAGE_SAVED_PROVIDERS_KEY for ServicesDrawer
      const util = loadSavedProviders();
      const updatedUtil: SavedProvidersMap = { ...util };
      if (next.electricity) {
        updatedUtil.energy = { name: next.electricity.companyName, url: next.electricity.url };
      } else {
        delete updatedUtil.energy;
      }
      if (next.internet) {
        updatedUtil.internet = { name: next.internet.companyName, url: next.internet.url };
      } else {
        delete updatedUtil.internet;
      }
      if (next.fuel) {
        updatedUtil.fuel = { name: next.fuel.companyName, url: next.fuel.url };
      } else {
        delete updatedUtil.fuel;
      }
      localStorage.setItem(STORAGE_SAVED_PROVIDERS_KEY, JSON.stringify(updatedUtil));
      onProvidersChanged?.(updatedUtil);
    } catch {
      // Ignore storage errors
    }
  };

  const handleSelectCompany = (category: AddressCategoryKey, companyName: string, url: string) => {
    const safeUrl = normalizeSafeUrl(url);
    if (!safeUrl) return;
    persistAll({
      ...saved,
      [category]: { category, companyName: companyName.trim().slice(0, 80), url: safeUrl },
    });
  };

  const handleRemove = (category: AddressCategoryKey) => {
    const next = { ...saved };
    delete next[category];
    persistAll(next);
  };

  const handleSaveCustom = (e: React.FormEvent, category: AddressCategoryKey) => {
    e.preventDefault();
    const name = customName.trim();
    const safeUrl = normalizeSafeUrl(customUrl);
    if (!name) {
      setCustomError(
        lang === 'ar' ? 'أدخل اسم الشركة' : lang === 'en' ? 'Enter company name' : 'Entrez le nom'
      );
      return;
    }
    if (!safeUrl) {
      setCustomError(
        lang === 'ar'
          ? 'أدخل رابط موقع صالح (مثال: edf.fr)'
          : lang === 'en'
            ? 'Enter a valid URL (e.g. edf.fr)'
            : 'Entrez une URL valide (ex: edf.fr)'
      );
      return;
    }
    handleSelectCompany(category, name, safeUrl);
    setCustomName('');
    setCustomUrl('');
    setCustomError('');
    setCustomOpenKey(null);
  };

  const persistCustomEntries = (next: CustomAddressEntry[]) => {
    setCustomEntries(next);
    try {
      localStorage.setItem(STORAGE_CUSTOM_ADDRESSES_KEY, JSON.stringify(next));
      onCustomAddressesChanged?.(next);
    } catch {
      // Ignore storage errors
    }
  };

  const handleAddCustomEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCompanyName.trim();
    if (!name) {
      setNewEntryError(
        lang === 'ar'
          ? 'أدخل اسم الشركة أو الجهة'
          : lang === 'en'
            ? 'Enter company or service name'
            : 'Entrez le nom de l’entreprise ou du service'
      );
      return;
    }
    const rawUrl = newCompanyUrl.trim();
    let safeUrl: string | undefined;
    if (rawUrl) {
      const normalized = normalizeSafeUrl(rawUrl);
      if (!normalized) {
        setNewEntryError(
          lang === 'ar'
            ? 'أدخل رابط موقع صالح (مثال: labanquepostale.fr)'
            : lang === 'en'
              ? 'Enter a valid URL (e.g. example.com)'
              : 'Entrez une URL valide (ex: exemple.fr)'
        );
        return;
      }
      safeUrl = normalized;
    }
    const cleanPhone = newCompanyPhone.replace(/[^\d+\s().-]/g, '').trim().slice(0, 30);
    if (!safeUrl && !cleanPhone) {
      setNewEntryError(
        lang === 'ar'
          ? 'أضف رابط موقع أو رقم هاتف على الأقل'
          : lang === 'en'
            ? 'Add at least a website URL or phone number'
            : 'Ajoutez au moins un lien web ou un numéro de téléphone'
      );
      return;
    }
    const label =
      newCategoryLabel.trim().slice(0, 40) ||
      (lang === 'ar' ? 'عنوان مخصص' : lang === 'en' ? 'Custom' : 'Perso');
    const entry: CustomAddressEntry = {
      id: `addr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      categoryLabel: label,
      companyName: name.slice(0, 80),
      ...(safeUrl ? { url: safeUrl } : {}),
      ...(cleanPhone ? { phone: cleanPhone } : {}),
      ...(newCompanyNote.trim() ? { note: newCompanyNote.trim().slice(0, 120) } : {}),
    };
    persistCustomEntries([entry, ...customEntries]);
    setNewCategoryLabel('');
    setNewCompanyName('');
    setNewCompanyUrl('');
    setNewCompanyPhone('');
    setNewCompanyNote('');
    setNewEntryError('');
    setAddFormOpen(false);
  };

  const handleRemoveCustomEntry = (id: string) => {
    persistCustomEntries(customEntries.filter((x) => x.id !== id));
  };

  const savedList = useMemo(() => {
    return ADDRESS_CATEGORIES.map((meta) => ({
      meta,
      entry: saved[meta.key],
    })).filter((x): x is { meta: AddressCategoryMeta; entry: SavedAddressEntry } => Boolean(x.entry));
  }, [saved]);

  const filteredCustomEntries = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return customEntries;
    return customEntries.filter(
      (item) =>
        item.companyName.toLowerCase().includes(needle) ||
        item.categoryLabel.toLowerCase().includes(needle) ||
        (item.note ?? '').toLowerCase().includes(needle) ||
        (item.phone ?? '').toLowerCase().includes(needle)
    );
  }, [customEntries, search]);

  const visibleCitizenLinks = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const sorted = [...CITIZEN_ESSENTIAL_LINKS].sort((a, b) => {
      const aMatch =
        a.countries === 'ALL' ||
        (isFrance && a.countries === 'FR') ||
        (isMorocco && a.countries === 'MA');
      const bMatch =
        b.countries === 'ALL' ||
        (isFrance && b.countries === 'FR') ||
        (isMorocco && b.countries === 'MA');
      if (aMatch === bMatch) return 0;
      return aMatch ? -1 : 1;
    });
    if (!needle) return sorted;
    return sorted.filter(
      (link) =>
        link.name.toLowerCase().includes(needle) ||
        link.subtitle[lang].toLowerCase().includes(needle) ||
        link.keywords.toLowerCase().includes(needle)
    );
  }, [search, lang, isFrance, isMorocco]);

  const visibleCategories = useMemo(() => {
    if (activeTab === 'custom' || activeTab === 'citizen') return [];
    const needle = search.trim().toLowerCase();
    return ADDRESS_CATEGORIES.filter((cat) => {
      if (activeTab !== 'all' && cat.key !== activeTab) return false;
      if (!needle) return true;
      if (cat.label[lang].toLowerCase().includes(needle)) return true;
      return cat
        .presets(location.city)
        .some((p) => p.name.toLowerCase().includes(needle));
    });
  }, [activeTab, search, lang, location.city]);

  const modalTitle =
    lang === 'ar' ? 'Mes Choix — روابط المواطن وشركاتي' : 'Mes Choix';
  const modalSubtitle =
    lang === 'ar'
      ? 'Doctolib، Ameli، Mon espace santé، طلب السكن، CAF، الضرائب وكل الروابط الضرورية بضغطة واحدة'
      : lang === 'en'
        ? 'Doctolib, Ameli, Mon espace santé, housing, CAF, taxes & all essential citizen links in one click'
        : 'Doctolib, Ameli, Mon espace santé, demande de logement, CAF, impôts et liens essentiels en un clic';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
    >
      <div
        dir={dir}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-indigo-700 to-blue-700 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <BookmarkCheck className="w-5 h-5 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold leading-tight truncate">{modalTitle}</h2>
              <p className="text-[11px] text-indigo-100 leading-tight truncate mt-0.5">
                {modalSubtitle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setNewEntryError('');
                setAddFormOpen((prev) => !prev);
              }}
              className="h-8 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'إضافة' : lang === 'en' ? 'Add' : 'Ajouter'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'ar' ? 'إغلاق' : lang === 'en' ? 'Close' : 'Fermer'}
              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Add New Custom Address Form */}
        {addFormOpen && (
          <form
            onSubmit={handleAddCustomEntry}
            className="p-3 bg-amber-50/90 border-b border-amber-200 space-y-2 shrink-0"
          >
            <p className="text-[11.5px] font-bold text-amber-950 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-amber-700" />
              {lang === 'ar'
                ? 'إضافة شركة أو عنوان جديد في Mes Choix'
                : lang === 'en'
                  ? 'Add a new company or address to Mes Choix'
                  : 'Ajouter une entreprise ou adresse dans Mes Choix'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <input
                type="text"
                value={newCompanyName}
                onChange={(e) => setNewCompanyName(e.target.value)}
                maxLength={80}
                placeholder={
                  lang === 'ar'
                    ? 'اسم الشركة / الجهة * (مثال: البنك، المدرسة...)'
                    : lang === 'en'
                      ? 'Company / service name *'
                      : 'Nom de l’entreprise / service *'
                }
                className="h-8 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-slate-900 outline-none focus:border-indigo-500"
              />
              <input
                type="text"
                value={newCategoryLabel}
                onChange={(e) => setNewCategoryLabel(e.target.value)}
                maxLength={40}
                placeholder={
                  lang === 'ar'
                    ? 'النوع / التصنيف (مثال: بنك، تأمين، طبيب)'
                    : lang === 'en'
                      ? 'Category (e.g. Bank, Insurance, School)'
                      : 'Catégorie (ex: Banque, Assurance, École)'
                }
                className="h-8 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-slate-900 outline-none focus:border-indigo-500"
              />
              <input
                type="text"
                value={newCompanyUrl}
                onChange={(e) => setNewCompanyUrl(e.target.value)}
                maxLength={240}
                dir="ltr"
                placeholder={
                  lang === 'ar' ? 'رابط الموقع أو التطبيق (https://...)' : 'https://...'
                }
                className="h-8 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-slate-900 outline-none focus:border-indigo-500"
              />
              <input
                type="tel"
                value={newCompanyPhone}
                onChange={(e) => setNewCompanyPhone(e.target.value)}
                maxLength={30}
                dir="ltr"
                placeholder={
                  lang === 'ar'
                    ? 'رقم الهاتف (اختياري)'
                    : lang === 'en'
                      ? 'Phone number (optional)'
                      : 'Téléphone (optionnel)'
                }
                className="h-8 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>
            <input
              type="text"
              value={newCompanyNote}
              onChange={(e) => setNewCompanyNote(e.target.value)}
              maxLength={120}
              placeholder={
                lang === 'ar'
                  ? 'ملاحظة قصيرة أو رقم العقد (اختياري)'
                  : lang === 'en'
                    ? 'Short note (optional)'
                    : 'Note courte (optionnel)'
              }
              className="w-full h-8 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-slate-900 outline-none focus:border-indigo-500"
            />
            {newEntryError && (
              <p className="text-[11px] font-semibold text-rose-600">{newEntryError}</p>
            )}
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAddFormOpen(false);
                  setNewEntryError('');
                }}
                className="h-7 px-2.5 rounded-md text-[11px] font-semibold text-slate-700 hover:bg-amber-200/60 cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : lang === 'en' ? 'Cancel' : 'Annuler'}
              </button>
              <button
                type="submit"
                className="h-7 px-3 rounded-md bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-bold cursor-pointer"
              >
                {lang === 'ar' ? 'حفظ العنوان' : lang === 'en' ? 'Save address' : 'Enregistrer'}
              </button>
            </div>
          </form>
        )}

        {/* Saved Shortcuts Strip */}
        {(savedList.length > 0 || customEntries.length > 0) && (
          <div className="p-3 bg-indigo-50/70 border-b border-indigo-100 shrink-0 space-y-2">
            <p className="text-[11px] font-bold text-indigo-950">
              {lang === 'ar'
                ? `عناويني المحفوظة (${savedList.length + customEntries.length})`
                : lang === 'en'
                  ? `Saved shortcuts (${savedList.length + customEntries.length})`
                  : `Mes raccourcis enregistrés (${savedList.length + customEntries.length})`}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
              {savedList.map(({ meta, entry }) => {
                const Icon = meta.icon;
                return (
                  <div
                    key={meta.key}
                    className="flex items-center gap-2 p-1.5 rounded-lg bg-white border border-indigo-200/80 shadow-2xs"
                  >
                    <span
                      className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${meta.badgeClass} ${meta.iconClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] font-semibold text-slate-500 leading-none truncate">
                        {meta.label[lang]}
                      </span>
                      <span className="block text-xs font-bold text-slate-900 truncate mt-0.5">
                        {entry.companyName}
                      </span>
                    </div>
                    <a
                      href={entry.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-7 px-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <span>{lang === 'ar' ? 'فتح' : lang === 'en' ? 'Open' : 'Ouvrir'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleRemove(meta.key)}
                      aria-label={lang === 'ar' ? 'حذف' : lang === 'en' ? 'Remove' : 'Supprimer'}
                      className="w-7 h-7 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
              {customEntries.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 p-1.5 rounded-lg bg-white border border-amber-200/90 shadow-2xs"
                >
                  <span className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 bg-amber-100 text-amber-700">
                    <BookmarkCheck className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold text-amber-700 leading-none truncate">
                      {item.categoryLabel}
                    </span>
                    <span className="block text-xs font-bold text-slate-900 truncate mt-0.5">
                      {item.companyName}
                    </span>
                  </div>
                  {item.phone && (
                    <a
                      href={`tel:${item.phone}`}
                      title={item.phone}
                      className="w-7 h-7 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-7 px-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <span>{lang === 'ar' ? 'فتح' : lang === 'en' ? 'Open' : 'Ouvrir'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomEntry(item.id)}
                    aria-label={lang === 'ar' ? 'حذف' : lang === 'en' ? 'Remove' : 'Supprimer'}
                    className="w-7 h-7 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search + Category Tabs */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2 shrink-0">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'ابحث عن رابط أو شركة (Doctolib, Ameli, Mon espace santé, Logement, CAF, EDF...)'
                  : lang === 'en'
                    ? 'Search link or provider (Doctolib, Ameli, Housing, CAF, EDF...)'
                    : 'Rechercher un lien ou service (Doctolib, Ameli, Logement, CAF, EDF...)'
              }
              className="w-full h-8.5 ps-9 pe-8 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute end-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {lang === 'ar' ? 'الكل' : lang === 'en' ? 'All' : 'Tout'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('citizen')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer transition-colors ${
                activeTab === 'citizen'
                  ? 'bg-sky-600 text-white'
                  : 'bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100'
              }`}
            >
              <Globe className="w-3 h-3 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'روابط المواطن'
                  : lang === 'en'
                    ? 'Citizen Links'
                    : 'Liens Citoyens'}
              </span>
            </button>
            {ADDRESS_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = activeTab === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setActiveTab(cat.key)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{cat.label[lang]}</span>
                  {saved[cat.key] && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-amber-300' : 'bg-emerald-500'
                      }`}
                    />
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setActiveTab('custom')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer transition-colors ${
                activeTab === 'custom'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Plus className="w-3 h-3 shrink-0" />
              <span>
                {lang === 'ar'
                  ? `المضافة (${customEntries.length})`
                  : lang === 'en'
                    ? `Custom (${customEntries.length})`
                    : `Ajoutés (${customEntries.length})`}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Category Cards */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {/* Direct 1-click Citizen Essential Links */}
          {(activeTab === 'all' || activeTab === 'citizen') && visibleCitizenLinks.length > 0 && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/45 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs sm:text-sm font-bold text-sky-950 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-sky-700 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'الروابط الأساسية للمواطن (فتح مباشر)'
                      : lang === 'en'
                        ? 'Essential Citizen Links (1-click open)'
                        : 'Liens essentiels du citoyen (accès direct)'}
                  </span>
                </h3>
                <span className="text-[10px] font-bold text-sky-800 bg-sky-100 px-2 py-0.5 rounded-full shrink-0">
                  {visibleCitizenLinks.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {visibleCitizenLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group flex items-center justify-between gap-2 p-2 rounded-lg border bg-white transition-all shadow-2xs hover:shadow-xs ${link.badgeClass}`}
                  >
                    <div className="min-w-0 flex-1">
                      <span className={`block text-xs font-extrabold truncate ${link.textClass}`}>
                        {link.name}
                      </span>
                      <span className="block text-[10.5px] text-slate-600 truncate mt-0.5">
                        {link.subtitle[lang]}
                      </span>
                    </div>
                    <span className="w-7 h-7 rounded-md bg-white/80 border border-slate-200/80 text-slate-600 group-hover:text-indigo-700 group-hover:border-indigo-300 flex items-center justify-center shrink-0 transition-colors">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {(activeTab === 'all' || activeTab === 'custom') && filteredCustomEntries.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs sm:text-sm font-bold text-amber-950 flex items-center gap-1.5">
                  <BookmarkCheck className="w-4 h-4 text-amber-700" />
                  <span>
                    {lang === 'ar'
                      ? 'عناويني وشركاتي المضافة'
                      : lang === 'en'
                        ? 'My custom addresses'
                        : 'Mes adresses ajoutées'}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setAddFormOpen(true)}
                  className="text-[11px] font-bold text-indigo-700 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{lang === 'ar' ? 'إضافة أخرى' : lang === 'en' ? 'Add more' : 'Ajouter'}</span>
                </button>
              </div>
              <div className="space-y-1.5">
                {filteredCustomEntries.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-amber-200/80"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                          {item.categoryLabel}
                        </span>
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {item.companyName}
                        </span>
                      </div>
                      {item.note && (
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.note}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.phone && (
                        <a
                          href={`tel:${item.phone}`}
                          className="h-7 px-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold inline-flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" />
                          <span className="hidden sm:inline">{item.phone}</span>
                        </a>
                      )}
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-7 px-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-bold inline-flex items-center gap-1"
                        >
                          <span>{lang === 'ar' ? 'فتح' : lang === 'en' ? 'Open' : 'Ouvrir'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomEntry(item.id)}
                        aria-label={lang === 'ar' ? 'حذف' : lang === 'en' ? 'Remove' : 'Supprimer'}
                        className="w-7 h-7 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'custom' && filteredCustomEntries.length === 0 && (
            <div className="text-center py-8 space-y-2.5">
              <p className="text-xs text-slate-500">
                {lang === 'ar'
                  ? 'لا توجد عناوين مضافة بعد. اضغط على زر «إضافة» لإضافة أي شركة أو بنك أو مدرسة أو رقم.'
                  : lang === 'en'
                    ? 'No custom addresses yet. Click "Add" to save any company, bank, school, or phone.'
                    : 'Aucune adresse ajoutée pour le moment. Cliquez sur « Ajouter » pour enregistrer une entreprise, banque, école ou numéro.'}
              </p>
              <button
                type="button"
                onClick={() => setAddFormOpen(true)}
                className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'إضافة عنوان جديد' : lang === 'en' ? 'Add new address' : 'Ajouter une adresse'}</span>
              </button>
            </div>
          )}
          {visibleCategories.map((cat) => {
            const Icon = cat.icon;
            const currentEntry = saved[cat.key];
            const allPresets = cat.presets(location.city);
            const orderedPresets = [...allPresets].sort((a, b) => {
              const aMatch =
                a.countries === 'ALL' ||
                (isFrance && a.countries === 'FR') ||
                (isMorocco && a.countries === 'MA');
              const bMatch =
                b.countries === 'ALL' ||
                (isFrance && b.countries === 'FR') ||
                (isMorocco && b.countries === 'MA');
              if (aMatch === bMatch) return 0;
              return aMatch ? -1 : 1;
            });

            return (
              <div
                key={cat.key}
                className={`rounded-xl border ${cat.borderClass} bg-white p-3 space-y-2.5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cat.badgeClass} ${cat.iconClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {cat.label[lang]}
                    </h3>
                  </div>

                  {currentEntry && (
                    <a
                      href={currentEntry.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-7 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <Check className="w-3 h-3" />
                      <span className="truncate max-w-[120px]">{currentEntry.companyName}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  )}
                </div>

                {/* Preset company picker buttons */}
                <div className="flex flex-wrap gap-1.5">
                  {orderedPresets.map((preset) => {
                    const isPicked =
                      currentEntry?.companyName.toLowerCase() === preset.name.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectCompany(cat.key, preset.name, preset.url)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all inline-flex items-center gap-1 cursor-pointer ${
                          isPicked
                            ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                            : 'bg-slate-50 hover:bg-indigo-50 text-slate-800 hover:text-indigo-800 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        {isPicked && <Check className="w-3 h-3 shrink-0" />}
                        <span>{preset.name}</span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setCustomError('');
                      setCustomName('');
                      setCustomUrl('');
                      setCustomOpenKey((prev) => (prev === cat.key ? null : cat.key));
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-dashed border-slate-300 hover:border-indigo-400 text-slate-600 hover:text-indigo-700 bg-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>
                      {lang === 'ar' ? 'شركة أخرى' : lang === 'en' ? 'Other' : 'Autre entreprise'}
                    </span>
                  </button>
                </div>

                {/* Custom company form */}
                {customOpenKey === cat.key && (
                  <form
                    onSubmit={(e) => handleSaveCustom(e, cat.key)}
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        maxLength={80}
                        placeholder={
                          lang === 'ar'
                            ? 'اسم الشركة (مثال: Mutuelle X)'
                            : lang === 'en'
                              ? 'Company name'
                              : 'Nom de l’entreprise'
                        }
                        className="h-8 px-2.5 rounded-md border border-slate-200 bg-white text-xs text-slate-900 outline-none focus:border-indigo-500"
                      />
                      <input
                        type="text"
                        value={customUrl}
                        onChange={(e) => setCustomUrl(e.target.value)}
                        maxLength={240}
                        placeholder="https://..."
                        dir="ltr"
                        className="h-8 px-2.5 rounded-md border border-slate-200 bg-white text-xs text-slate-900 outline-none focus:border-indigo-500"
                      />
                    </div>
                    {customError && <p className="text-[11px] text-rose-600 font-semibold">{customError}</p>}
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCustomOpenKey(null);
                          setCustomError('');
                        }}
                        className="h-7 px-2.5 rounded-md text-[11px] font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                      >
                        {lang === 'ar' ? 'إلغاء' : lang === 'en' ? 'Cancel' : 'Annuler'}
                      </button>
                      <button
                        type="submit"
                        className="h-7 px-3 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                      >
                        {lang === 'ar' ? 'حفظ' : lang === 'en' ? 'Save' : 'Enregistrer'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
