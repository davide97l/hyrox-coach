import * as React from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useLanguage } from "@/contexts/LanguageContext"
import { cn } from "@/lib/utils"
import { FullScreenSheet } from "@/components/ui/fullscreen-sheet"

interface NumberPickerProps {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  label: string;
  min: number;
  max: number;
  unit: string;
  placeholder?: string;
}

export function NumberPicker({ value, onChange, label, min, max, unit, placeholder }: NumberPickerProps) {
  const { t } = useLanguage();
  const [open, setOpen] = React.useState(false);
  const [currentValue, setCurrentValue] = React.useState(value || Math.floor((max + min) / 2));

  // Update local state when prop changes
  React.useEffect(() => {
    if (open) {
      setCurrentValue(value || Math.floor((max + min) / 2));
    }
  }, [value, open, min, max]);

  const handleConfirm = () => {
    onChange(currentValue);
    setOpen(false);
  };

  const handleClear = () => {
    onChange(undefined);
    setOpen(false);
  };

  // Generate numbers
  const numbers = React.useMemo(() => 
    Array.from({ length: max - min + 1 }, (_, i) => min + i),
    [min, max]
  );
  
  // Find index of current value to scroll into view (optional enhancement, but keeping simple for now)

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
        {value ? `${value} ${unit}` : (placeholder || label)}
      </Button>

      <FullScreenSheet
        open={open}
        onClose={() => setOpen(false)}
        title={label}
        footer={
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={handleClear}>
              {t('common.clear')}
            </Button>
            <Button className="flex-1" onClick={handleConfirm}>
              {t('common.confirm')}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col items-center justify-center gap-4 py-8 h-full min-h-[50vh]">
           <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{unit}</div>
           <ScrollArea className="h-[300px] w-full max-w-[120px] rounded-md border border-border/50">
              <div className="flex flex-col p-2 items-center">
                {numbers.map((num) => (
                  <Button
                    key={num}
                    variant={currentValue === num ? "default" : "ghost"}
                    className="h-12 w-full shrink-0 text-lg mb-1"
                    onClick={() => setCurrentValue(num)}
                  >
                    {num}
                  </Button>
                ))}
            </div>
           </ScrollArea>
        </div>
      </FullScreenSheet>
    </>
  )
}
