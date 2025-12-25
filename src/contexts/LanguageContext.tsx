import { createContext, useContext, useState, ReactNode } from 'react';

export type Language = 'en' | 'zh';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Header
    'app.name': 'HyroxPlan',
    
    // Hero
    'hero.badge': 'Hyrox Training',
    'hero.title1': 'Train',
    'hero.title2': 'Like a Pro',
    'hero.description': 'Generate personalized training plans tailored to your fitness level, available time, and race goals. Prepare to crush your next Hyrox.',
    'hero.feature1': 'Race-Specific Training',
    'hero.feature2': 'Personalized Intensity',
    'hero.feature3': 'Goal-Oriented Plans',
    
    // Form
    'form.title': 'Tell Us About You',
    'form.gender': 'Gender',
    'form.gender.male': 'Male',
    'form.gender.female': 'Female',
    'form.category': 'Category',
    'form.category.open': 'Open',
    'form.category.pro': 'Pro / Elite',
    'form.trainingDays': 'Training Days / Week',
    'form.trainingDays.option': '{n} days',
    'form.weeksUntilRace': 'Weeks Until Race',
    'form.hyroxPB': 'Hyrox PB (Optional)',
    'form.hyroxPB.placeholder': 'e.g. 75:30 (mm:ss)',
    'form.hyroxPB.help': 'Your best Hyrox race time helps personalize workout intensity',
    'form.runningPBs': 'Running PBs (Optional)',
    'form.runningPBs.help': 'Add your running PBs to get personalized pace targets. If not provided, workouts will show intensity levels instead.',
    'form.runningPBs.1km': '1km PB',
    'form.runningPBs.5km': '5km PB',
    'form.runningPBs.10km': '10km PB',
    'form.stationTimes': 'Hyrox Station Times (Optional)',
    'form.stationTimes.help': 'Add your best station times to get targeted workout intensities for each exercise.',
    'form.station.skiErg': 'Ski Erg',
    'form.station.sledPush': 'Sled Push',
    'form.station.sledPull': 'Sled Pull',
    'form.station.burpeeBroadJump': 'Burpee Broad Jump',
    'form.station.rowing': 'Rowing',
    'form.station.farmersCarry': 'Farmers Carry',
    'form.station.lunges': 'Lunges',
    'form.station.wallBalls': 'Wall Balls',
    'form.submit': 'Generate My Plan',
    
    // Plan View
    'plan.title': 'Your Training Plan',
    'plan.personalized': 'Personalized program for Hyrox success',
    'plan.duration': 'Duration',
    'plan.totalVolume': 'Total Volume',
    'plan.workouts': 'Workouts',
    'plan.goal': 'Goal',
    'plan.weeks': '{n} Weeks',
    'plan.back': 'Back',
    
    // Week
    'week.label': 'Week',
    'week.total': 'min total',
    'week.workoutsCount': 'workouts',
    
    // Workout Card
    'workout.sections': '{n} sections',
    'workout.tapForDetails': 'Tap for full workout',
    'workout.rest': 'Rest Day',
    'workout.restDescription': 'Complete rest for optimal recovery',
    
    // Workout Detail
    'workout.back': 'Back to Week Plan',
    'workout.intensity': 'Intensity',
    'workout.min': 'min',
    'workout.exercises': 'Exercises',
    'workout.restDayMessage': 'Enjoy your rest day! Focus on recovery, hydration, and sleep.',
    
    // Intensity
    'intensity.low': 'Low',
    'intensity.moderate': 'Moderate',
    'intensity.high': 'High',
    'intensity.max': 'Max',
    
    // Footer
    'footer.message': 'Built for Hyrox athletes who train with purpose.',
    
    // Language
    'language': 'Language',
    'language.en': 'English',
    'language.zh': '中文',
  },
  zh: {
    // Header
    'app.name': 'HyroxPlan',
    
    // Hero
    'hero.badge': 'Hyrox 训练',
    'hero.title1': '像专业',
    'hero.title2': '选手一样训练',
    'hero.description': '生成个性化训练计划，根据您的体能水平、可用时间和比赛目标量身定制。为您的下一场 Hyrox 做好准备。',
    'hero.feature1': '比赛专项训练',
    'hero.feature2': '个性化强度',
    'hero.feature3': '目标导向计划',
    
    // Form
    'form.title': '告诉我们您的情况',
    'form.gender': '性别',
    'form.gender.male': '男',
    'form.gender.female': '女',
    'form.category': '组别',
    'form.category.open': '公开组',
    'form.category.pro': '专业/精英组',
    'form.trainingDays': '每周训练天数',
    'form.trainingDays.option': '{n} 天',
    'form.weeksUntilRace': '距离比赛周数',
    'form.hyroxPB': 'Hyrox 个人最佳成绩 (可选)',
    'form.hyroxPB.placeholder': '例如 75:30 (分:秒)',
    'form.hyroxPB.help': '您的 Hyrox 最佳成绩有助于个性化训练强度',
    'form.runningPBs': '跑步个人最佳成绩 (可选)',
    'form.runningPBs.help': '添加您的跑步 PB 以获得个性化配速目标。如果未提供，训练将显示强度等级。',
    'form.runningPBs.1km': '1公里 PB',
    'form.runningPBs.5km': '5公里 PB',
    'form.runningPBs.10km': '10公里 PB',
    'form.stationTimes': 'Hyrox 站点时间 (可选)',
    'form.stationTimes.help': '添加您每个站点的最佳时间，以获得针对性的训练强度。',
    'form.station.skiErg': '滑雪机',
    'form.station.sledPush': '雪橇推',
    'form.station.sledPull': '雪橇拉',
    'form.station.burpeeBroadJump': '波比跳远',
    'form.station.rowing': '划船机',
    'form.station.farmersCarry': '农夫走',
    'form.station.lunges': '弓步',
    'form.station.wallBalls': '药球上墙',
    'form.submit': '生成我的计划',
    
    // Plan View
    'plan.title': '您的训练计划',
    'plan.personalized': '为 Hyrox 成功量身定制的个性化计划',
    'plan.duration': '时长',
    'plan.totalVolume': '总量',
    'plan.workouts': '训练',
    'plan.goal': '目标',
    'plan.weeks': '{n} 周',
    'plan.back': '返回',
    
    // Week
    'week.label': '第',
    'week.total': '分钟 总计',
    'week.workoutsCount': '次训练',
    
    // Workout Card
    'workout.sections': '{n} 个部分',
    'workout.tapForDetails': '点击查看完整训练',
    'workout.rest': '休息日',
    'workout.restDescription': '完全休息以达到最佳恢复',
    
    // Workout Detail
    'workout.back': '返回周计划',
    'workout.intensity': '强度',
    'workout.min': '分钟',
    'workout.exercises': '练习',
    'workout.restDayMessage': '享受您的休息日！注重恢复、补水和睡眠。',
    
    // Intensity
    'intensity.low': '低',
    'intensity.moderate': '中等',
    'intensity.high': '高',
    'intensity.max': '最大',
    
    // Footer
    'footer.message': '专为有目标的 Hyrox 运动员打造。',
    
    // Language
    'language': '语言',
    'language.en': 'English',
    'language.zh': '中文',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
