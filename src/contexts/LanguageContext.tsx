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
    
    // Navigation
    'nav.profile': 'Profile',
    'nav.plans': 'Plans',
    'nav.workouts': 'Workouts',
    'nav.calendar': 'Calendar',
    
    // Profile
    'profile.title': 'Your Profile',
    
    // Plans
    'plans.title': 'Training Plans',
    'plans.new': 'New Plan',
    'plans.createNew': 'Create New Plan',
    'plans.empty': 'No training plans yet. Create one to get started!',
    'plans.active': 'Active',
    'plans.weeksLabel': 'weeks',
    
    // Workouts
    'workouts.title': "Today's Workout",
    'workouts.noPlan': 'No active training plan',
    'workouts.createPlanFirst': 'Create a plan in the Plans tab first',
    'workouts.noWorkout': 'No workout scheduled for this day',
    
    // Calendar
    'calendar.noPlan': 'No active training plan',
    'calendar.createPlanFirst': 'Create a plan in the Plans tab first',
    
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
    'form.continue': 'Continue',
    'form.cancel': 'Cancel',
    'form.generatePlan': 'Generate My Plan',
    'form.raceDate': 'Race Date',
    'form.weeksMode': 'Weeks Until Race',
    'form.dateMode': 'Select Date',
    'form.selectWeeks': 'Select weeks',
    'form.selectRaceDate': 'Pick race date',
    'form.weeksRange': 'Between 3 and 16 weeks',
    'form.weekendsOnly': 'Weekends only',
    'form.raceLocation': 'Race Location (Optional)',
    'form.raceLocation.placeholder': 'e.g. Dubai, Hong Kong, London',
    'form.hyroxOpenPB': 'Hyrox Open PB (Optional)',
    'form.hyroxProPB': 'Hyrox Pro PB (Optional)',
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
    
    // Week Focus
    'focus.base': 'Base Building',
    'focus.strength': 'Strength & Endurance',
    'focus.race': 'Race Specific',
    'focus.taper': 'Taper & Peak',
    
    // Week Notes
    'notes.recovery': 'Recovery week - reduce intensity and focus on technique. Listen to your body.',
    'notes.week1': 'Focus on learning the movements and establishing good habits this week.',
    'notes.raceWeek': 'Race week! Stay fresh, trust your training, and execute your race plan.',
    'notes.default': 'Push hard but prioritize recovery. Nutrition and sleep are crucial for adaptation.',
    
    // Days
    'day.monday': 'Monday',
    'day.tuesday': 'Tuesday',
    'day.wednesday': 'Wednesday',
    'day.thursday': 'Thursday',
    'day.friday': 'Friday',
    'day.saturday': 'Saturday',
    'day.sunday': 'Sunday',
    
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
    
    // Run Intensity Labels
    'run.easy': 'Easy (conversational)',
    'run.aerobic': 'Aerobic (slightly breathless)',
    'run.tempo': 'Tempo (comfortably hard)',
    'run.threshold': 'Threshold (race effort)',
    'run.anaerobic': 'Anaerobic (max effort)',
    
    // Workout Titles
    'workout.easyRun': 'Easy Recovery Run',
    'workout.aerobicRun': 'Aerobic Base Run',
    'workout.tempoRun': 'Tempo Run',
    'workout.intervals': 'Track Intervals',
    'workout.longRun': 'Long Run',
    'workout.fartlek': 'Fartlek Run',
    'workout.hyroxSim': 'Hyrox Race Simulation',
    'workout.hyroxStations': 'Station Technique & Pacing',
    'workout.hyroxRacePrep': 'Race Prep Workout',
    'workout.hyroxCircuit': 'Hyrox Circuit Training',
    'workout.hyroxEndurance': 'Hyrox Endurance Mix',
    'workout.upperStrength': 'Upper Body Strength',
    'workout.lowerStrength': 'Lower Body Power',
    'workout.fullStrength': 'Full Body Strength',
    'workout.powerExplosive': 'Power & Explosiveness',
    'workout.hyroxStrength': 'Hyrox Functional Strength',
    'workout.activeRecovery': 'Active Recovery',
    'workout.restDay': 'Rest Day',
    
    // Workout Types
    'workoutType.run': 'Run',
    'workoutType.strength': 'Strength',
    'workoutType.hyrox-specific': 'Hyrox',
    'workoutType.recovery': 'Recovery',
    'workoutType.rest': 'Rest',
    
    // Workout Descriptions
    'desc.zone2': 'Zone 2 aerobic maintenance',
    'desc.aerobicEngine': 'Building aerobic engine',
    'desc.lactate': 'Lactate threshold training',
    'desc.vo2max': 'VO2max development',
    'desc.endurance': 'Aerobic endurance builder',
    'desc.speedPlay': 'Speed play with varied pace',
    'desc.raceSim': 'Full race-style workout with transitions',
    'desc.stationFocus': 'Focus on individual station execution',
    'desc.sharpen': 'Sharpen skills and build confidence',
    'desc.circuitTraining': 'High-intensity circuit for race conditioning',
    'desc.enduranceMix': 'Mixed endurance with running and stations',
    'desc.pushPull': 'Push and pull development',
    'desc.legPower': 'Leg strength and explosiveness',
    'desc.fullBody': 'Complete body conditioning',
    'desc.athleticPower': 'Athletic power development',
    'desc.functionalStrength': 'Race-specific functional movements',
    'desc.restore': 'Restore and regenerate',
    'desc.completeRest': 'Complete rest for optimal recovery',
    
    // Block Names
    'block.warmup': 'Warm-up',
    'block.mainSet': 'Main Set',
    'block.cooldown': 'Cool-down',
    'block.movement': 'Movement',
    'block.mobility': 'Mobility',
    'block.recovery': 'Recovery',
    'block.restRecovery': 'Rest & Recovery',
    'block.raceSim': 'Main Set - Race Simulation',
    'block.stationCircuits': 'Main Set - Station Circuits',
    'block.racePace': 'Main Set - Race Pace Work',
    'block.circuit': 'Main Set - Circuit',
    'block.enduranceMix': 'Main Set - Endurance Mix',
    
    // Common Exercise Terms
    'exercise.easyJog': 'Easy jog',
    'exercise.dynamicStretches': 'Dynamic stretches',
    'exercise.staticStretching': 'Static stretching',
    'exercise.run': 'Run',
    'exercise.skiErg': 'Ski Erg',
    'exercise.row': 'Row',
    'exercise.sledPush': 'Sled Push',
    'exercise.sledPull': 'Sled Pull',
    'exercise.burpeeBroadJump': 'Burpee Broad Jumps',
    'exercise.wallBalls': 'Wall Balls',
    'exercise.farmersCarry': 'Farmers Carry',
    'exercise.lunges': 'Lunges',
    'exercise.rest': 'Rest',
    
    // Erg Paces
    'pace.steady': 'Steady pace',
    'pace.hard': 'Hard effort',
    'pace.race': 'Race pace',
    'pace.easyJog': 'Easy jog',
    'pace.racePace': 'Race pace effort',
    'pace.mixed': 'Mixed paces',
    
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
    
    // Navigation
    'nav.profile': '个人资料',
    'nav.plans': '计划',
    'nav.workouts': '训练',
    'nav.calendar': '日历',
    
    // Profile
    'profile.title': '您的资料',
    
    // Plans
    'plans.title': '训练计划',
    'plans.new': '新计划',
    'plans.createNew': '创建新计划',
    'plans.empty': '还没有训练计划。创建一个开始吧！',
    'plans.active': '当前',
    'plans.weeksLabel': '周',
    
    // Workouts
    'workouts.title': '今日训练',
    'workouts.noPlan': '没有活跃的训练计划',
    'workouts.createPlanFirst': '请先在计划页面创建一个计划',
    'workouts.noWorkout': '今天没有安排训练',
    
    // Calendar
    'calendar.noPlan': '没有活跃的训练计划',
    'calendar.createPlanFirst': '请先在计划页面创建一个计划',
    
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
    'form.continue': '继续',
    'form.cancel': '取消',
    'form.generatePlan': '生成我的计划',
    'form.raceDate': '比赛日期',
    'form.weeksMode': '距离比赛周数',
    'form.dateMode': '选择日期',
    'form.selectWeeks': '选择周数',
    'form.selectRaceDate': '选择比赛日期',
    'form.weeksRange': '3到16周之间',
    'form.weekendsOnly': '仅限周末',
    'form.raceLocation': '比赛地点 (可选)',
    'form.raceLocation.placeholder': '例如：迪拜、香港、伦敦',
    'form.hyroxOpenPB': 'Hyrox Open 个人最佳 (可选)',
    'form.hyroxProPB': 'Hyrox Pro 个人最佳 (可选)',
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
    
    // Week Focus
    'focus.base': '基础建设',
    'focus.strength': '力量与耐力',
    'focus.race': '比赛专项',
    'focus.taper': '减量与巅峰',
    
    // Week Notes
    'notes.recovery': '恢复周 - 降低强度，注重技术。倾听身体的声音。',
    'notes.week1': '本周专注于学习动作并建立良好习惯。',
    'notes.raceWeek': '比赛周！保持状态，相信训练，执行比赛计划。',
    'notes.default': '努力训练但优先恢复。营养和睡眠对适应至关重要。',
    
    // Days
    'day.monday': '周一',
    'day.tuesday': '周二',
    'day.wednesday': '周三',
    'day.thursday': '周四',
    'day.friday': '周五',
    'day.saturday': '周六',
    'day.sunday': '周日',
    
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
    
    // Run Intensity Labels
    'run.easy': '轻松（可对话）',
    'run.aerobic': '有氧（略喘）',
    'run.tempo': '节奏（舒适但吃力）',
    'run.threshold': '阈值（比赛强度）',
    'run.anaerobic': '无氧（最大强度）',
    
    // Workout Titles
    'workout.easyRun': '轻松恢复跑',
    'workout.aerobicRun': '有氧基础跑',
    'workout.tempoRun': '节奏跑',
    'workout.intervals': '间歇训练',
    'workout.longRun': '长距离跑',
    'workout.fartlek': '变速跑',
    'workout.hyroxSim': 'Hyrox 比赛模拟',
    'workout.hyroxStations': '站点技术与配速',
    'workout.hyroxRacePrep': '比赛准备训练',
    'workout.hyroxCircuit': 'Hyrox 循环训练',
    'workout.hyroxEndurance': 'Hyrox 耐力混合',
    'workout.upperStrength': '上肢力量',
    'workout.lowerStrength': '下肢爆发力',
    'workout.fullStrength': '全身力量',
    'workout.powerExplosive': '爆发力训练',
    'workout.hyroxStrength': 'Hyrox 功能性力量',
    'workout.activeRecovery': '积极恢复',
    'workout.restDay': '休息日',
    
    // Workout Types
    'workoutType.run': '跑步',
    'workoutType.strength': '力量',
    'workoutType.hyrox-specific': 'Hyrox',
    'workoutType.recovery': '恢复',
    'workoutType.rest': '休息',
    
    // Workout Descriptions
    'desc.zone2': '区域2有氧维持',
    'desc.aerobicEngine': '构建有氧引擎',
    'desc.lactate': '乳酸阈值训练',
    'desc.vo2max': '最大摄氧量发展',
    'desc.endurance': '有氧耐力建设',
    'desc.speedPlay': '变速配速训练',
    'desc.raceSim': '完整比赛风格训练与转换',
    'desc.stationFocus': '专注单个站点执行',
    'desc.sharpen': '磨练技能，建立信心',
    'desc.circuitTraining': '高强度循环训练',
    'desc.enduranceMix': '跑步与站点混合耐力训练',
    'desc.pushPull': '推拉动作发展',
    'desc.legPower': '腿部力量与爆发力',
    'desc.fullBody': '全身调节',
    'desc.athleticPower': '运动爆发力发展',
    'desc.functionalStrength': '比赛专项功能性动作',
    'desc.restore': '恢复与再生',
    'desc.completeRest': '完全休息以达到最佳恢复',
    
    // Block Names
    'block.warmup': '热身',
    'block.mainSet': '主训练',
    'block.cooldown': '放松',
    'block.movement': '活动',
    'block.mobility': '灵活性',
    'block.recovery': '恢复',
    'block.restRecovery': '休息与恢复',
    'block.raceSim': '主训练 - 比赛模拟',
    'block.stationCircuits': '主训练 - 站点循环',
    'block.racePace': '主训练 - 比赛配速',
    'block.circuit': '主训练 - 循环',
    'block.enduranceMix': '主训练 - 耐力混合',
    
    // Common Exercise Terms
    'exercise.easyJog': '轻松慢跑',
    'exercise.dynamicStretches': '动态拉伸',
    'exercise.staticStretching': '静态拉伸',
    'exercise.run': '跑步',
    'exercise.skiErg': '滑雪机',
    'exercise.row': '划船机',
    'exercise.sledPush': '雪橇推',
    'exercise.sledPull': '雪橇拉',
    'exercise.burpeeBroadJump': '波比跳远',
    'exercise.wallBalls': '药球上墙',
    'exercise.farmersCarry': '农夫走',
    'exercise.lunges': '弓步',
    'exercise.rest': '休息',
    
    // Erg Paces
    'pace.steady': '稳定配速',
    'pace.hard': '高强度',
    'pace.race': '比赛配速',
    'pace.easyJog': '轻松慢跑',
    'pace.racePace': '比赛配速强度',
    'pace.mixed': '混合配速',
    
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

export function getTranslation(language: Language, key: string): string {
  return translations[language][key] || key;
}
