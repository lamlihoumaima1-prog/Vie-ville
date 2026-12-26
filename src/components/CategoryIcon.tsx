import {
  AlertTriangle,
  BedDouble,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Calendar,
  Car,
  Film,
  GraduationCap,
  Hammer,
  HandHeart,
  Heart,
  HeartPulse,
  Home,
  Landmark,
  LayoutGrid,
  MapPin,
  Megaphone,
  Newspaper,
  Plane,
  Scissors,
  Shield,
  ShoppingBag,
  Star,
  Stethoscope,
  Store,
  Tag,
  Users,
  Utensils,
  Wrench,
} from 'lucide-react';
import type { CategoryIconName } from '../types';

interface CategoryIconProps {
  name: CategoryIconName | string;
  className?: string;
}

export function CategoryIcon({ name, className = 'w-4 h-4' }: CategoryIconProps) {
  switch (name) {
    case 'LayoutGrid':
      return <LayoutGrid className={className} />;
    case 'Newspaper':
      return <Newspaper className={className} />;
    case 'Landmark':
      return <Landmark className={className} />;
    case 'Stethoscope':
      return <Stethoscope className={className} />;
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'Users':
      return <Users className={className} />;
    case 'HandHeart':
      return <HandHeart className={className} />;
    case 'AlertTriangle':
      return <AlertTriangle className={className} />;
    case 'Wrench':
      return <Wrench className={className} />;
    case 'Tag':
      return <Tag className={className} />;
    case 'Store':
      return <Store className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'Megaphone':
      return <Megaphone className={className} />;
    case 'Heart':
      return <Heart className={className} />;
    case 'Car':
      return <Car className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Utensils':
      return <Utensils className={className} />;
    case 'Scissors':
      return <Scissors className={className} />;
    case 'Calendar':
      return <Calendar className={className} />;
    case 'Star':
      return <Star className={className} />;
    case 'Shield':
      return <Shield className={className} />;
    case 'MapPin':
      return <MapPin className={className} />;
    case 'BookOpen':
      return <BookOpen className={className} />;
    case 'ShoppingBag':
      return <ShoppingBag className={className} />;
    case 'Hammer':
      return <Hammer className={className} />;
    case 'Building2':
      return <Building2 className={className} />;
    case 'HeartPulse':
      return <HeartPulse className={className} />;
    case 'BedDouble':
      return <BedDouble className={className} />;
    case 'Plane':
      return <Plane className={className} />;
    case 'Bus':
      return <Bus className={className} />;
    case 'Film':
      return <Film className={className} />;
    default:
      return <LayoutGrid className={className} />;
  }
}
