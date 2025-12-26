import { createContext, useContext, useState, ReactNode } from 'react';

export type Language = 'en' | 'zh';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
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
    'plans.progress': 'Progress',
    'plans.daysLeft': '{n} days left',
    'plans.completed': 'Completed',
    'plans.raceDay': 'Race Day!',
    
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
    'week.unit': 'Week',
    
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
    'day.mon': 'Mon',
    'day.tue': 'Tue',
    'day.wed': 'Wed',
    'day.thu': 'Thu',
    'day.fri': 'Fri',
    'day.sat': 'Sat',
    'day.sun': 'Sun',
    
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
    'intensity.easy': 'Easy',
    'intensity.hard': 'Hard',
    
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
    'workout.run': 'Run',
    'workout.strengthTraining': 'Strength Training',
    'workout.hyroxTraining': 'Hyrox Training',
    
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
    'desc.running': 'Running workout',
    'desc.generalStrength': 'General strength work',
    'desc.mixedHyrox': 'Mixed Hyrox workout',
    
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
    
    // Exercise/Step Names
    'step.easyJog': 'Easy jog',
    'step.dynamicStretches': 'Dynamic stretches',
    'step.staticStretching': 'Static stretching',
    'step.run': 'Run',
    'step.skiErg': 'Ski Erg',
    'step.skiErgIntervals': 'Ski Erg intervals',
    'step.row': 'Row',
    'step.rowIntervals': 'Row intervals',
    'step.sledPush': 'Sled Push',
    'step.sledPull': 'Sled Pull',
    'step.sledPushTechnique': 'Sled Push technique',
    'step.burpeeBroadJump': 'Burpee Broad Jumps',
    'step.burpeeBroadJumpPractice': 'Burpee Broad Jump practice',
    'step.wallBalls': 'Wall Balls',
    'step.farmersCarry': 'Farmers Carry',
    'step.lunges': 'Lunges',
    'step.weightedLunges': 'Weighted Lunges',
    'step.rest': 'Rest',
    'step.activeRecovery': 'Active recovery',
    'step.transitionPractice': 'Transition practice',
    'step.steadyEasyRun': 'Steady easy run',
    'step.aerobicPaceRun': 'Aerobic pace run',
    'step.buildToTempo': 'Build to tempo',
    'step.tempoEffort': 'Tempo effort',
    'step.easyFinish': 'Easy finish',
    'step.repeats400m': '400m repeats',
    'step.recoveryJog': 'Recovery jog between sets',
    'step.finishers200m': '200m finishers',
    'step.easyStart': 'Easy start',
    'step.aerobicCruise': 'Aerobic cruise',
    'step.progressiveFinish': 'Progressive finish',
    'step.easyRunning': 'Easy running',
    'step.hardSurge': 'Hard surge',
    'step.recovery': 'Recovery',
    'step.sprint': 'Sprint',
    'step.repeatCycle': 'Repeat cycle',
    'step.dynamicMobility': 'Dynamic mobility',
    'step.movementPrep': 'Movement prep',
    'step.easyWalkJog': 'Easy walk/jog',
    'step.foamRolling': 'Foam rolling',
    'step.amrap': 'AMRAP {n} min',
    'step.restBetweenRounds': 'Rest between rounds',
    'step.cardio': 'Cardio',
    'step.dynamicStretching': 'Dynamic stretching',
    'step.activation': 'Activation',
    'step.lightCardio': 'Light cardio',
    'step.pullUps': 'Pull-ups or Lat Pulldown',
    'step.dumbbellBenchPress': 'Dumbbell Bench Press',
    'step.bentOverRows': 'Bent Over Rows',
    'step.overheadPress': 'Overhead Press',
    'step.facePulls': 'Face Pulls',
    'step.tricepDips': 'Tricep Dips',
    'step.backSquats': 'Back Squats',
    'step.romanianDeadlifts': 'Romanian Deadlifts',
    'step.walkingLunges': 'Walking Lunges',
    'step.boxJumps': 'Box Jumps',
    'step.calfRaises': 'Calf Raises',
    'step.corePlank': 'Core - Plank',
    'step.deadlifts': 'Deadlifts',
    'step.pushUpsBenchPress': 'Push-ups or Bench Press',
    'step.gobletSquats': 'Goblet Squats',
    'step.kettlebellSwings': 'Kettlebell Swings',
    'step.powerCleans': 'Power Cleans',
    'step.medicineBallSlams': 'Medicine Ball Slams',
    'step.broadJumps': 'Broad Jumps',
    'step.plyoPushups': 'Plyo Push-ups',
    'step.coreCircuit': 'Core circuit',
    'step.easyWalkBike': 'Easy walk or bike',
    'step.hipOpeners': 'Hip openers',
    'step.thoracicSpine': 'Thoracic spine mobility',
    'step.shoulderMobility': 'Shoulder mobility',
    
    // Step Notes
    'note.legSwings': 'Leg swings, high knees, butt kicks',
    'note.holdStretch30s': 'Hold each stretch 30s',
    'note.zone2Conversation': 'Keep heart rate in Zone 2, should be able to hold a conversation',
    'note.slightlyFaster': 'Slightly faster than easy, controlled breathing',
    'note.sustainableChallenging': 'Comfortably hard - sustainable but challenging',
    'note.hardButControlled': 'Each rep should feel hard but controlled',
    'note.startConservatively': 'Start conservatively',
    'note.optionalBuildTempo': 'Optional: build to tempo if feeling good',
    'note.continueAlternating': 'Continue alternating until time complete',
    'note.hipCircles': 'Hip circles, arm circles, leg swings, torso twists',
    'note.movementPrepExercises': '10 air squats, 10 lunges, 10 push-ups, 10 burpees (easy)',
    'note.focusConsistentPulls': 'Focus on consistent pulls',
    'note.paceYourself': 'Pace yourself, maintain rhythm',
    'note.restRecover': 'Rest and recover, practice quick transitions',
    'note.shakeOutArms': 'Shake out arms',
    'note.racePace': 'Race pace',
    'note.racePaceEffort': 'Race pace effort',
    'note.unbrokenIfPossible': 'unbroken if possible',
    'note.completeRounds': 'Complete as many rounds as possible',
    'note.catchBreath': 'Catch breath, stay focused',
    'note.steadyAerobic': 'Steady aerobic effort',
    'note.targetMuscles': "Target muscles for today's session",
    'note.lightSets': 'Light sets of main movements',
    'note.holdStretch60s': 'Hold each stretch 30-60s',
    'note.fullRangeMotion': 'Full range of motion',
    'note.shoulderHealth': 'Shoulder health',
    'note.heavyControlled': 'Heavy, controlled descent',
    'note.feelHamstring': 'Feel the hamstring stretch',
    'note.addWeight': 'Add weight as able',
    'note.stepDownExplodeUp': 'Step down, explode up',
    'note.maintainSpine': 'Maintain neutral spine',
    'note.hipDrive': 'Hip drive',
    'note.explosiveHipExtension': 'Explosive hip extension',
    'note.maxHeight': 'Maximum height, step down',
    'note.focusFormDrive': 'Focus on form and drive',
    'note.maintainRhythm': 'Maintain rhythm',
    'note.coreCircuitDetails': '30s plank, 30s side plank each side, 20 hollow rocks',
    'note.keepHeartRateLow': 'Keep heart rate very low',
    'note.hipOpenerDetails': '90/90 stretch, pigeon pose',
    'note.thoracicDetails': 'Cat-cow, thread the needle',
    'note.shoulderDetails': 'Wall slides, band pull-aparts',
    'note.targetTightAreas': 'Target tight areas: quads, IT band, back',
    'note.holdBreatheDeeply': 'Hold each stretch 60s, breathe deeply',
    'note.rowBikeJumpRope': 'Row, bike, or jump rope',
    'note.quadsHamsCalvesBack': 'Quads, hamstrings, calves, back',
    'note.focusHipsShoulder': 'Focus on hips and shoulders',
    
    // Erg Paces
    'pace.steady': 'Steady pace',
    'pace.hard': 'Hard effort',
    'pace.race': 'Race pace',
    'pace.easyJog': 'Easy jog',
    'pace.racePace': 'Race pace effort',
    'pace.mixed': 'Mixed paces',
    'pace.max': 'Max effort',
    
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
    'plans.progress': '进度',
    'plans.daysLeft': '还剩 {n} 天',
    'plans.completed': '已完成',
    'plans.raceDay': '比赛日!',
    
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
    'week.unit': '周',
    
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
    'day.mon': '周一',
    'day.tue': '周二',
    'day.wed': '周三',
    'day.thu': '周四',
    'day.fri': '周五',
    'day.sat': '周六',
    'day.sun': '周日',
    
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
    'intensity.easy': '轻松',
    'intensity.hard': '高强度',
    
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
    'workout.run': '跑步',
    'workout.strengthTraining': '力量训练',
    'workout.hyroxTraining': 'Hyrox 训练',
    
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
    'desc.running': '跑步训练',
    'desc.generalStrength': '一般力量训练',
    'desc.mixedHyrox': '混合Hyrox训练',
    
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
    
    // Exercise/Step Names
    'step.easyJog': '轻松慢跑',
    'step.dynamicStretches': '动态拉伸',
    'step.staticStretching': '静态拉伸',
    'step.run': '跑步',
    'step.skiErg': '滑雪机',
    'step.skiErgIntervals': '滑雪机间歇',
    'step.row': '划船机',
    'step.rowIntervals': '划船机间歇',
    'step.sledPush': '雪橇推',
    'step.sledPull': '雪橇拉',
    'step.sledPushTechnique': '雪橇推技术',
    'step.burpeeBroadJump': '波比跳远',
    'step.burpeeBroadJumpPractice': '波比跳远练习',
    'step.wallBalls': '药球上墙',
    'step.farmersCarry': '农夫走',
    'step.lunges': '弓步',
    'step.weightedLunges': '负重弓步',
    'step.rest': '休息',
    'step.activeRecovery': '积极恢复',
    'step.transitionPractice': '转换练习',
    'step.steadyEasyRun': '稳定轻松跑',
    'step.aerobicPaceRun': '有氧配速跑',
    'step.buildToTempo': '渐进到节奏',
    'step.tempoEffort': '节奏强度',
    'step.easyFinish': '轻松收尾',
    'step.repeats400m': '400米重复跑',
    'step.recoveryJog': '组间恢复慢跑',
    'step.finishers200m': '200米冲刺',
    'step.easyStart': '轻松开始',
    'step.aerobicCruise': '有氧巡航',
    'step.progressiveFinish': '渐进式收尾',
    'step.easyRunning': '轻松跑',
    'step.hardSurge': '高强度冲刺',
    'step.recovery': '恢复',
    'step.sprint': '冲刺',
    'step.repeatCycle': '重复循环',
    'step.dynamicMobility': '动态活动',
    'step.movementPrep': '动作准备',
    'step.easyWalkJog': '轻松走/慢跑',
    'step.foamRolling': '泡沫轴放松',
    'step.amrap': '{n}分钟尽可能多轮',
    'step.restBetweenRounds': '组间休息',
    'step.cardio': '有氧运动',
    'step.dynamicStretching': '动态拉伸',
    'step.activation': '激活',
    'step.lightCardio': '轻度有氧',
    'step.pullUps': '引体向上或下拉',
    'step.dumbbellBenchPress': '哑铃卧推',
    'step.bentOverRows': '俯身划船',
    'step.overheadPress': '过头推举',
    'step.facePulls': '面拉',
    'step.tricepDips': '臂屈伸',
    'step.backSquats': '深蹲',
    'step.romanianDeadlifts': '罗马尼亚硬拉',
    'step.walkingLunges': '行走弓步',
    'step.boxJumps': '箱跳',
    'step.calfRaises': '提踵',
    'step.corePlank': '核心平板支撑',
    'step.deadlifts': '硬拉',
    'step.pushUpsBenchPress': '俯卧撑或卧推',
    'step.gobletSquats': '高脚杯深蹲',
    'step.kettlebellSwings': '壶铃摇摆',
    'step.powerCleans': '翻铃',
    'step.medicineBallSlams': '药球砸地',
    'step.broadJumps': '立定跳远',
    'step.plyoPushups': '爆发式俯卧撑',
    'step.coreCircuit': '核心循环',
    'step.easyWalkBike': '轻松走路或骑车',
    'step.hipOpeners': '髋部伸展',
    'step.thoracicSpine': '胸椎活动',
    'step.shoulderMobility': '肩部活动',
    
    // Step Notes
    'note.legSwings': '腿部摆动、高抬腿、踢臀跑',
    'note.holdStretch30s': '每个拉伸保持30秒',
    'note.zone2Conversation': '保持心率在2区，应该能够正常交谈',
    'note.slightlyFaster': '比轻松稍快，控制呼吸',
    'note.sustainableChallenging': '舒适但有挑战 - 可持续但具有挑战性',
    'note.hardButControlled': '每次应感觉很难但可控',
    'note.startConservatively': '保守开始',
    'note.optionalBuildTempo': '可选：如果感觉好可以加速到节奏配速',
    'note.continueAlternating': '继续交替直到时间结束',
    'note.hipCircles': '髋部绕环、手臂绕环、腿部摆动、躯干扭转',
    'note.movementPrepExercises': '10个徒手深蹲、10个弓步、10个俯卧撑、10个波比（轻松）',
    'note.focusConsistentPulls': '专注于稳定的拉动',
    'note.paceYourself': '控制节奏，保持韵律',
    'note.restRecover': '休息恢复，练习快速转换',
    'note.shakeOutArms': '甩动手臂放松',
    'note.racePace': '比赛配速',
    'note.racePaceEffort': '比赛配速强度',
    'note.unbrokenIfPossible': '尽可能不间断',
    'note.completeRounds': '尽可能完成更多轮',
    'note.catchBreath': '调整呼吸，保持专注',
    'note.steadyAerobic': '稳定有氧强度',
    'note.targetMuscles': '针对今天训练的肌肉群',
    'note.lightSets': '主要动作的轻量组',
    'note.holdStretch60s': '每个拉伸保持30-60秒',
    'note.fullRangeMotion': '全程动作范围',
    'note.shoulderHealth': '肩部健康',
    'note.heavyControlled': '大重量，控制下降',
    'note.feelHamstring': '感受腘绳肌拉伸',
    'note.addWeight': '可以的话增加重量',
    'note.stepDownExplodeUp': '踏下，爆发向上',
    'note.maintainSpine': '保持脊柱中立',
    'note.hipDrive': '髋部发力',
    'note.explosiveHipExtension': '爆发性髋部伸展',
    'note.maxHeight': '最大高度，踏下',
    'note.focusFormDrive': '专注于形式和驱动',
    'note.maintainRhythm': '保持节奏',
    'note.coreCircuitDetails': '30秒平板支撑，每侧30秒侧平板，20个空心摇摆',
    'note.keepHeartRateLow': '保持心率很低',
    'note.hipOpenerDetails': '90/90伸展，鸽子式',
    'note.thoracicDetails': '猫牛式，穿针引线',
    'note.shoulderDetails': '墙壁滑动，弹力带拉伸',
    'note.targetTightAreas': '针对紧张区域：股四头肌、髂胫束、背部',
    'note.holdBreatheDeeply': '每个拉伸保持60秒，深呼吸',
    'note.rowBikeJumpRope': '划船机、自行车或跳绳',
    'note.quadsHamsCalvesBack': '股四头肌、腘绳肌、小腿、背部',
    'note.focusHipsShoulder': '专注于髋部和肩部',
    
    // Erg Paces
    'pace.steady': '稳定配速',
    'pace.hard': '高强度',
    'pace.race': '比赛配速',
    'pace.easyJog': '轻松慢跑',
    'pace.racePace': '比赛配速强度',
    'pace.mixed': '混合配速',
    'pace.max': '最大强度',
    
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

  const t = (key: string, params?: Record<string, string | number>): string => {
    let text = translations[language][key] || key;
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        text = text.replace(`{${k}}`, String(v));
      });
    }
    return text;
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

export function getTranslation(language: Language, key: string, params?: Record<string, string | number>): string {
  let text = translations[language][key] || key;
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      text = text.replace(`{${k}}`, String(v));
    });
  }
  return text;
}
