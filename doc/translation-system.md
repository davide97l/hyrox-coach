# Translation System Documentation

## Overview

HyXpert uses a custom internationalization (i18n) system supporting English (`en`) and Chinese (`zh`). The system is built around React Context and provides translation functions for both UI strings and workout-specific content.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    LanguageContext.tsx                       │
│  - translations object (en/zh)                               │
│  - t() function                                              │
│  - language state + localStorage                             │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   translationHelpers.ts                      │
│  - translateStepName()     - translateBlockName()            │
│  - translateNote()         - translateTitle()                │
│  - translateDescription()  - translateDay()                  │
│  - translateIntensity()    - getPaceLabel()                  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   WorkoutDetailView.tsx                      │
│  - Translation maps (stepNameMap, blockNameMap, etc.)        │
│  - Exported for use by helpers and share utilities           │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### LanguageContext.tsx

**Location**: `src/contexts/LanguageContext.tsx`

The main context providing:

```typescript
interface LanguageContextType {
  language: Language;                    // 'en' | 'zh'
  setLanguage: (lang: Language) => void; // Change language
  t: (key: string, params?: Record<string, string | number>) => string;
}
```

#### Usage in Components

```typescript
import { useLanguage } from '@/contexts/LanguageContext';

function MyComponent() {
  const { t, language, setLanguage } = useLanguage();
  
  return (
    <div>
      <h1>{t('workout.title')}</h1>
      <p>{t('workout.durationMinutes', { n: 45 })}</p>
      <button onClick={() => setLanguage('zh')}>
        {t('language.zh')}
      </button>
    </div>
  );
}
```

#### Translation Function Features

1. **Simple strings**: `t('hero.title1')` → "Train"
2. **Parameterized strings**: `t('plans.daysLeft', { n: 5 })` → "5 days left"
3. **Fallback**: Returns key if translation not found

### Translation Maps (WorkoutDetailView.tsx)

Maps English workout content to translation keys. These maps are critical for translating dynamically generated workout content.

#### stepNameMap
Maps step names to translation keys:
```typescript
export const stepNameMap: Record<string, string> = {
  'Easy jog': 'step.easyJog',
  'Ski Erg': 'step.skiErg',
  'Sled Push': 'step.sledPush',
  'Wall Balls': 'step.wallBalls',
  // ... 80+ mappings
};
```

#### blockNameMap
Maps block names to translation keys:
```typescript
export const blockNameMap: Record<string, string> = {
  'Warm-up': 'block.warmup',
  'Main Set': 'block.mainSet',
  'Cool-down': 'block.cooldown',
  'Main Set - Circuit': 'block.circuit',
  // ... etc
};
```

#### noteMap
Maps technique notes to translation keys:
```typescript
export const noteMap: Record<string, string> = {
  'Leg swings, high knees, butt kicks': 'note.legSwings',
  'Hold each stretch 30s': 'note.holdStretch30s',
  // ... etc
};
```

#### descriptionMap & descriptionTextMap
Maps workout descriptions to translation keys:
```typescript
export const descriptionMap: Record<string, string> = {
  'Zone 2 aerobic maintenance': 'desc.zone2',
  'Lactate threshold training': 'desc.lactate',
  // ... etc
};
```

#### titleMap
Maps workout titles to translation keys:
```typescript
export const titleMap: Record<string, string> = {
  'Easy Recovery Run': 'workout.easyRun',
  'Hyrox Circuit Training': 'workout.hyroxCircuit',
  // ... etc
};
```

#### dayMap
Maps day names to translation keys:
```typescript
export const dayMap: Record<string, string> = {
  'Monday': 'day.monday',
  'Tuesday': 'day.tuesday',
  // ... etc
};
```

#### paceMap
Maps pace strings to translation keys:
```typescript
export const paceMap: Record<string, string> = {
  'Steady pace': 'pace.steady',
  'Hard effort': 'pace.hard',
  'Race pace': 'pace.race',
  // ... etc
};
```

---

## Translation Helpers (translationHelpers.ts)

**Location**: `src/lib/translationHelpers.ts`

Provides utility functions for translating workout content. These handle complex cases like multi-part strings, set labels, and fallback matching.

### translateStepName()

Translates step names with set information:

```typescript
translateStepName(name: string, t: TranslateFn, options?: {
  forVoice?: boolean;   // Format for audio announcement
  setTotal?: number;    // Total sets for "Set X of Y" format
}): string
```

Features:
- Handles `AMRAP X min` format
- Handles `Repeat cycle ×N` format
- Handles set label suffixes (`- SET_LABEL X`)
- Handles fraction suffixes (`1/3`)
- Case-insensitive matching
- Substring matching for variants

### translateNote()

Translates technique notes:

```typescript
translateNote(note: string, t: TranslateFn): string
```

Features:
- Handles multi-part notes (split by ` - `)
- Handles `AMRAP_DESC:{rest}` dynamic format
- Handles "unbroken if possible" inline substitution

### translateDescription()

Translates workout descriptions:

```typescript
translateDescription(desc: string, t: TranslateFn): string
```

Features:
- Direct lookup first
- Multi-part handling (split by ` - `)
- Fallback to partial matching
- Tries multiple maps in order

### translateBlockName()

Translates block names:

```typescript
translateBlockName(name: string | undefined, t: TranslateFn): string
```

### translateTitle()

Translates workout titles:

```typescript
translateTitle(title: string, t: TranslateFn): string
```

### translateDay()

Translates day names:

```typescript
translateDay(day: string, t: TranslateFn): string
```

### translateIntensity()

Translates intensity levels:

```typescript
translateIntensity(intensity: string, t: TranslateFn): string
// Uses key: `intensity.${intensity}`
```

### getPaceLabel()

Gets translated pace label:

```typescript
getPaceLabel(pace: string | undefined, t: TranslateFn): string | null
```

---

## Translation Key Structure

### Naming Convention

Keys follow a dot-notation hierarchy:

```
{category}.{subcategory}.{identifier}
```

### Categories

| Prefix | Purpose | Example |
|--------|---------|---------|
| `app.` | App-level strings | `app.name` |
| `hero.` | Hero section | `hero.title1` |
| `nav.` | Navigation | `nav.workouts` |
| `form.` | Form fields | `form.gender` |
| `workout.` | Workout UI | `workout.start` |
| `plans.` | Plans view | `plans.title` |
| `profile.` | Profile view | `profile.title` |
| `step.` | Step names | `step.easyJog` |
| `block.` | Block names | `block.warmup` |
| `desc.` | Descriptions | `desc.zone2` |
| `note.` | Notes | `note.legSwings` |
| `stepDesc.` | Step descriptions | `stepDesc.lightJogWarmup` |
| `intensity.` | Intensity labels | `intensity.high` |
| `run.` | Run intensities | `run.tempo` |
| `pace.` | Pace labels | `pace.race` |
| `day.` | Day names | `day.monday` |
| `week.` | Week labels | `week.label` |
| `focus.` | Week focus | `focus.base` |
| `faq.` | FAQ content | `faq.q.personalization` |
| `generate.` | Generate modal | `generate.title` |
| `share.` | Share modal | `share.done` |
| `subscription.` | Subscriptions | `subscription.title` |
| `options.` | Options | `options.resetData` |

---

## Adding New Translations

### Step 1: Add to LanguageContext.tsx

Add the key to both `en` and `zh` translations:

```typescript
const translations = {
  en: {
    // ... existing
    'newFeature.title': 'New Feature',
    'newFeature.description': 'This is a new feature with {count} items',
  },
  zh: {
    // ... existing
    'newFeature.title': '新功能',
    'newFeature.description': '这是一个有 {count} 个项目的新功能',
  },
};
```

### Step 2: Add to Translation Maps (if workout content)

If the string appears in generated workouts, add to the appropriate map in `WorkoutDetailView.tsx`:

```typescript
export const stepNameMap: Record<string, string> = {
  // ... existing
  'New Exercise': 'step.newExercise',
};
```

### Step 3: Use in Components

```typescript
const { t } = useLanguage();

// Simple
<h1>{t('newFeature.title')}</h1>

// With params
<p>{t('newFeature.description', { count: 5 })}</p>
```

---

## Special Translation Patterns

### Dynamic Values in AMRAP

AMRAP workouts store rest time dynamically:

```typescript
// In workout generator
step.description = `AMRAP_DESC:${restSeconds}`;

// In translationHelpers.ts
if (desc.startsWith('AMRAP_DESC:')) {
  const restSeconds = desc.split(':')[1];
  return t('step.amrapDescription', { rest: restSeconds });
}

// In LanguageContext.tsx
'step.amrapDescription': 'Complete as many rounds as possible. Rest {rest}s between rounds as needed.'
```

### Weight Strings

Weights are embedded in descriptions and not translated:

```typescript
// Generated as: "152kg - Drive through legs, keep arms straight..."
// Weight stays as-is, technique translates

description: `${weights.sledPush} - Drive through legs...`
```

### Set Suffixes

The player appends set information that gets translated:

```typescript
// Step name: "Pull-ups"
// Expanded: "Pull-ups - SET_LABEL 2"
// Translated: "引体向上 - 第 2 组（共 4 组）"
```

---

## Language Toggle Component

**Location**: `src/components/LanguageToggle.tsx`

Simple toggle button used in ProfileView:

```typescript
const LanguageToggle = () => {
  const { language, setLanguage } = useLanguage();
  
  return (
    <Button
      onClick={() => setLanguage(language === 'en' ? 'zh' : 'en')}
    >
      {language === 'en' ? '中文' : 'English'}
    </Button>
  );
};
```

---

## Share Functionality

Share utilities (`lib/shareWorkout.ts`, `lib/shareImage.ts`) use the same translation system:

```typescript
import { translateStepName, translateBlockName } from '@/lib/translationHelpers';

// In shareWorkout.ts
const translatedSteps = steps.map(step => ({
  ...step,
  name: translateStepName(step.name, t),
  description: translateDescription(step.description, t),
}));
```

---

## Voice Announcements

`WorkoutPlayer` uses translations for text-to-speech:

```typescript
// Voice-friendly format
const voiceName = translateStepName(step.name, t, { 
  forVoice: true, 
  setTotal: step.sets 
});

// Announces: "Easy jog, Set 2 of 4" instead of "Easy jog - Set 2/4"
```

---

## Debugging Translation Issues

### Missing Translation

If a key is missing, `t()` returns the key itself:

```typescript
t('missing.key') // Returns: "missing.key"
```

Check:
1. Key exists in both `en` and `zh` in `LanguageContext.tsx`
2. For workout content, mapping exists in `WorkoutDetailView.tsx`

### Incorrect Translation

1. Check if correct map is being used
2. Verify case sensitivity
3. Check for trailing/leading whitespace
4. Look for special characters that might differ

### Console Logging

Add temporary logging to `translationHelpers.ts`:

```typescript
export function translateStepName(name: string, t: TranslateFn): string {
  console.log('Translating step:', name);
  // ... rest of function
}
```

---

## File Summary

| File | Purpose |
|------|---------|
| [LanguageContext.tsx](../src/contexts/LanguageContext.tsx) | Main i18n context with all strings |
| [translationHelpers.ts](../src/lib/translationHelpers.ts) | Translation utility functions |
| [WorkoutDetailView.tsx](../src/components/WorkoutDetailView.tsx) | Translation maps |
| [LanguageToggle.tsx](../src/components/LanguageToggle.tsx) | Language switch UI |
| [shareWorkout.ts](../src/lib/shareWorkout.ts) | Share with translations |
| [shareImage.ts](../src/lib/shareImage.ts) | Image generation with translations |

---

**Last Updated**: January 6, 2026  
**Languages**: English (en), Chinese (zh)  
**Related**: [App Logic](./app-logic.md)
