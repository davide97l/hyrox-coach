import * as React from "react"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger, DrawerFooter, DrawerClose } from "@/components/ui/drawer"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useLanguage } from "@/contexts/LanguageContext"
import { cn } from "@/lib/utils"

interface TimePickerProps {
  value: string; // "MM:SS"
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  id?: string;
  minMinutes?: number;
  maxMinutes?: number;
}

export function TimePicker({ value, onChange, label, placeholder, id, minMinutes, maxMinutes }: TimePickerProps) {
  const { t } = useLanguage();
  const [open, setOpen] = React.useState(false);
  
  // Parse initial value
  const parts = value.split(':');
  const initialMins = parts[0] ? parseInt(parts[0], 10) : 0;
  const initialSecs = parts[1] ? parseInt(parts[1], 10) : 0;

  const min = typeof minMinutes === 'number' ? minMinutes : 0;
  const max = typeof maxMinutes === 'number' ? maxMinutes : 180;

  const clamp = (v: number) => Math.min(Math.max(v, min), max);

  const [mins, setMins] = React.useState(clamp(initialMins));
  const [secs, setSecs] = React.useState(initialSecs);

  // Update local state when value prop changes
  React.useEffect(() => {
    if (open) {
      const p = value.split(':');
      const pm = p[0] ? parseInt(p[0], 10) : 0;
      const ps = p[1] ? parseInt(p[1], 10) : 0;
      setMins(clamp(pm));
      setSecs(ps);
    }
  }, [value, open]);

  const handleConfirm = () => {
    const m = clamp(mins);
    onChange(`${m}:${secs.toString().padStart(2, '0')}`);
    setOpen(false);
  };

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button 
          id={id}
          variant="outline" 
          type="button"
          className={cn(
            "w-full h-10 bg-secondary/50 border-border/50 text-sm font-normal justify-start",
            !value && "text-muted-foreground"
          )}
        >
          {value || 'MM:SS'}
        </Button>
      </DrawerTrigger>
      <DrawerContent className="max-h-[80vh]">
        <DrawerHeader>
          <DrawerTitle>{label || t('form.selectTime')}</DrawerTitle>
        </DrawerHeader>
        <div className="flex justify-center items-center gap-8 p-6">
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs text-muted-foreground uppercase tracking-wider">{t('form.minutes')}</span>
            <ScrollArea className="h-64 w-24 rounded-md border border-border/50">
              <div className="flex flex-col p-2">
                {(() => {
                  const items = [] as number[];
                  for (let i = min; i <= max; i++) items.push(i);
                  return items.map((i) => (
                    <Button
                      key={i}
                      variant={mins === i ? "default" : "ghost"}
                      className="h-12 w-full shrink-0 text-lg"
                      onClick={() => setMins(i)}
                    >
                      {i}
                    </Button>
                  ));
                })()}
              </div>
            </ScrollArea>
          </div>
          <div className="text-2xl font-bold mt-6">:</div>
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs text-muted-foreground uppercase tracking-wider">{t('form.seconds')}</span>
            <ScrollArea className="h-64 w-24 rounded-md border border-border/50">
              <div className="flex flex-col p-2">
                {Array.from({ length: 60 }, (_, i) => (
                  <Button
                    key={i}
                    variant={secs === i ? "default" : "ghost"}
                    className="h-12 w-full shrink-0 text-lg"
                    onClick={() => setSecs(i)}
                  >
                    {i.toString().padStart(2, '0')}
                  </Button>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>
        <DrawerFooter className="pt-2 flex-row gap-2">
          <Button variant="outline" className="flex-1" onClick={() => { onChange(''); setOpen(false); }}>
            {t('common.clear')}
          </Button>
          <Button className="flex-1" onClick={handleConfirm}>
            {t('common.confirm')}
          </Button>
        </DrawerFooter>
        <div className="px-4 pb-4">
          <DrawerClose asChild>
            <Button variant="ghost" className="w-full">
              {t('common.cancel')}
            </Button>
          </DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
