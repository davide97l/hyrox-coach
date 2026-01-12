import * as React from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useLanguage } from "@/contexts/LanguageContext"
import { cn } from "@/lib/utils"
import { FullScreenSheet } from "@/components/ui/fullscreen-sheet"
import { getDaysInMonth, format } from "date-fns"
import { zhCN, enUS } from 'date-fns/locale'

interface BirthDatePickerProps {
  value: Date | undefined;
  onChange: (value: Date | undefined) => void;
  label?: string;
  placeholder?: string;
  minAge?: number;
}

export function BirthDatePicker({ value, onChange, label, placeholder, minAge = 14 }: BirthDatePickerProps) {
  const { t, language } = useLanguage();
  const locale = language === 'zh' ? zhCN : enUS;
  
  const [open, setOpen] = React.useState(false);
  
  // Calculate date limits
  const today = new Date();
  const maxYear = today.getFullYear() - minAge;
  const minYear = 1940; // Reasonable lower bound

  // Initialize state from value or defaults
  const initialDate = value || new Date(maxYear - 16, 0, 1); // Default to ~30 years old
  
  const [year, setYear] = React.useState(initialDate.getFullYear());
  const [month, setMonth] = React.useState(initialDate.getMonth()); // 0-11
  const [day, setDay] = React.useState(initialDate.getDate());

  // Update effect when opening
  React.useEffect(() => {
    if (open && value) {
      setYear(value.getFullYear());
      setMonth(value.getMonth());
      setDay(value.getDate());
    } else if (open && !value) {
      // Reset to defaults if opening empty
      const def = new Date(maxYear - 16, 0, 1);
      setYear(def.getFullYear());
      setMonth(def.getMonth());
      setDay(def.getDate());
    }
  }, [open, value, maxYear]);

  // Adjust day if month changes and day is invalid (e.g. Feb 31)
  React.useEffect(() => {
    const daysInMonth = getDaysInMonth(new Date(year, month));
    if (day > daysInMonth) {
      setDay(daysInMonth);
    }
  }, [year, month, day]);

  const handleConfirm = () => {
    const newDate = new Date(year, month, day);
    onChange(newDate);
    setOpen(false);
  };

  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i); // Descending order
  const months = Array.from({ length: 12 }, (_, i) => i);
  const daysInCurrentMonth = getDaysInMonth(new Date(year, month));
  const days = Array.from({ length: daysInCurrentMonth }, (_, i) => i + 1);

  return (
    <>
      <Button 
        variant="outline" 
        type="button"
        className={cn(
          "w-full h-12 justify-start text-left font-normal bg-secondary/50 border-border/50",
          !value && "text-muted-foreground"
        )}
        onClick={() => setOpen(true)}
      >
        {value ? format(value, "PPP", { locale }) : (placeholder || label)}
      </Button>

      <FullScreenSheet
        open={open}
        onClose={() => setOpen(false)}
        title={label || t('form.birthDate')}
        footer={
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => { onChange(undefined); setOpen(false); }}>
              {t('common.clear')}
            </Button>
            <Button className="flex-1" onClick={handleConfirm}>
              {t('common.confirm')}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col items-center justify-center gap-4 py-8 h-full min-h-[50vh]">
           <div className="grid grid-cols-3 gap-2 w-full max-w-sm px-4">
              {/* Year */}
              <div className="flex flex-col items-center gap-2">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">{t('form.year')}</span>
                <ScrollArea className="h-[250px] w-full rounded-md border border-border/50">
                  <div className="flex flex-col p-1">
                    {years.map((y) => (
                      <Button
                        key={y}
                        variant={year === y ? "default" : "ghost"}
                        className="h-10 w-full shrink-0 mb-1"
                        onClick={() => setYear(y)}
                        id={`year-${y}`}
                      >
                        {y}
                      </Button>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {/* Month */}
              <div className="flex flex-col items-center gap-2">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">{t('form.month')}</span>
                <ScrollArea className="h-[250px] w-full rounded-md border border-border/50">
                  <div className="flex flex-col p-1">
                    {months.map((m) => (
                      <Button
                        key={m}
                        variant={month === m ? "default" : "ghost"}
                        className="h-10 w-full shrink-0 mb-1"
                        onClick={() => setMonth(m)}
                      >
                         {format(new Date(2000, m, 1), 'MMM', { locale })}
                      </Button>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {/* Day */}
              <div className="flex flex-col items-center gap-2">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">{t('form.day')}</span>
                <ScrollArea className="h-[250px] w-full rounded-md border border-border/50">
                  <div className="flex flex-col p-1">
                    {days.map((d) => (
                      <Button
                        key={d}
                        variant={day === d ? "default" : "ghost"}
                        className="h-10 w-full shrink-0 mb-1"
                        onClick={() => setDay(d)}
                      >
                        {d}
                      </Button>
                    ))}
                  </div>
                </ScrollArea>
              </div>
           </div>
        </div>
      </FullScreenSheet>
    </>
  )
}
