import React from 'react';
import {
  Briefcase,
  ShieldCheck,
  TrendingUp,
  Database,
  Scale,
  DollarSign,
  Bot
} from 'lucide-react';

export const renderEmployeeIcon = (iconName: string, className = "h-5 w-5") => {
  switch (iconName) {
    case 'Briefcase': return <Briefcase className={className} />;
    case 'ShieldCheck': return <ShieldCheck className={className} />;
    case 'TrendingUp': return <TrendingUp className={className} />;
    case 'Database': return <Database className={className} />;
    case 'Scale': return <Scale className={className} />;
    case 'DollarSign': return <DollarSign className={className} />;
    default: return <Bot className={className} />;
  }
};

