import React from 'react';
import { 
  Building2, 
  Waves, 
  Home, 
  TrendingUp, 
  GraduationCap, 
  Target, 
  Cpu, 
  Network,
  Sparkles
} from 'lucide-react';

interface ProjectLogoProps {
  id: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showGlow?: boolean;
}

export const ProjectLogo: React.FC<ProjectLogoProps> = ({ 
  id, 
  size = 'md', 
  className = '',
  showGlow = true
}) => {
  const sizeClasses = {
    sm: 'w-10 h-10 rounded-xl p-2',
    md: 'w-14 h-14 sm:w-16 sm:h-16 rounded-2xl p-3',
    lg: 'w-20 h-20 rounded-2xl p-4',
    xl: 'w-24 h-24 rounded-3xl p-5'
  };

  const iconSizes = {
    sm: 'w-5 h-5',
    md: 'w-8 h-8 sm:w-9 sm:h-9',
    lg: 'w-11 h-11',
    xl: 'w-14 h-14'
  };

  switch (id) {
    case 'laundryhub':
      return (
        <div className={`relative flex items-center justify-center bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-600 shadow-lg ${showGlow ? 'shadow-cyan-500/30' : ''} ${sizeClasses[size]} ${className}`}>
          <Waves className={`${iconSizes[size]} text-obsidian-950 stroke-[2.2]`} />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-white animate-pulse"></span>
        </div>
      );

    case 'kostku':
      return (
        <div className={`relative flex items-center justify-center bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-700 shadow-lg ${showGlow ? 'shadow-emerald-500/30' : ''} ${sizeClasses[size]} ${className}`}>
          <Home className={`${iconSizes[size]} text-obsidian-950 stroke-[2.2]`} />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-200"></span>
        </div>
      );

    case 'ares-quant':
      return (
        <div className={`relative flex items-center justify-center bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600 shadow-lg ${showGlow ? 'shadow-amber-500/30' : ''} ${sizeClasses[size]} ${className}`}>
          <TrendingUp className={`${iconSizes[size]} text-obsidian-950 stroke-[2.5]`} />
          <span className="absolute bottom-1 right-1 w-2 h-2 rounded-full bg-white"></span>
        </div>
      );

    case 'dinuslib-ai':
      return (
        <div className={`relative flex items-center justify-center bg-gradient-to-br from-indigo-400 via-violet-600 to-purple-800 shadow-lg ${showGlow ? 'shadow-indigo-500/30' : ''} ${sizeClasses[size]} ${className}`}>
          <GraduationCap className={`${iconSizes[size]} text-white stroke-[2.2]`} />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-cyan-300 animate-pulse"></span>
        </div>
      );

    case 'hrd-ats':
      return (
        <div className={`relative flex items-center justify-center bg-gradient-to-br from-fuchsia-400 via-pink-600 to-rose-600 shadow-lg ${showGlow ? 'shadow-fuchsia-500/30' : ''} ${sizeClasses[size]} ${className}`}>
          <Target className={`${iconSizes[size]} text-white stroke-[2.2]`} />
          <span className="absolute bottom-1 left-1 w-2 h-2 rounded-full bg-white"></span>
        </div>
      );

    case 'cloud-media':
      return (
        <div className={`relative flex items-center justify-center bg-gradient-to-br from-rose-400 via-red-500 to-orange-600 shadow-lg ${showGlow ? 'shadow-rose-500/30' : ''} ${sizeClasses[size]} ${className}`}>
          <Cpu className={`${iconSizes[size]} text-white stroke-[2.2]`} />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-300 animate-pulse"></span>
        </div>
      );

    case 'vault-garden':
      return (
        <div className={`relative flex items-center justify-center bg-gradient-to-br from-teal-300 via-emerald-500 to-cyan-700 shadow-lg ${showGlow ? 'shadow-teal-500/30' : ''} ${sizeClasses[size]} ${className}`}>
          <Network className={`${iconSizes[size]} text-obsidian-950 stroke-[2.2]`} />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-white animate-pulse"></span>
        </div>
      );

    default:
      return (
        <div className={`relative flex items-center justify-center bg-gradient-to-br from-cyan-500 to-indigo-600 shadow-lg ${sizeClasses[size]} ${className}`}>
          <Building2 className={`${iconSizes[size]} text-white`} />
        </div>
      );
  }
};
