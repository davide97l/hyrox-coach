import { User, ClipboardList, Dumbbell, BarChart3, Users } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export type TabType = 'profile' | 'plans' | 'workouts' | 'results' | 'partner';

interface BottomNavProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const { t } = useLanguage();

  const tabs: { id: TabType; icon: React.ReactNode; label: string }[] = [
    { id: 'workouts', icon: <Dumbbell className="w-5 h-5" />, label: t('nav.workouts') },
    { id: 'plans', icon: <ClipboardList className="w-5 h-5" />, label: t('nav.plans') },
    { id: 'results', icon: <BarChart3 className="w-5 h-5" />, label: t('nav.results') },
    { id: 'partner', icon: <Users className="w-5 h-5" />, label: t('nav.partner') },
    { id: 'profile', icon: <User className="w-5 h-5" />, label: t('nav.profile') },
  ];

  return (
    <nav className="app-bottom-nav fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-lg border-t border-border/50 safe-area-bottom">
      <div className="container mx-auto px-2">
        <div className="flex justify-around items-center h-16 pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 px-4 py-2 rounded-lg transition-all ${
                activeTab === tab.id
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className={`transition-transform ${activeTab === tab.id ? 'scale-110' : ''}`}>
                {tab.icon}
              </div>
              <span className="text-xs font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
