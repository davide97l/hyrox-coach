import { APP_NAME } from '@/config/appConfig';

/**
 * Share Image Generator
 * Handles canvas-based workout share image creation
 */

export interface ShareImageConfig {
  width: number;
  height: number;
  workoutTitle: string;
  dateLabel: string;
  steps: string[];
  backgroundImage?: string | null;
  logoUrl?: string;
  template?: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
  textColor?: 'white' | 'black';
  fontSize?: 'small' | 'medium' | 'large';
}

const CANVAS_CONFIG = {
  width: 1080,
  height: 1440,
  padding: 80,
  logoSize: 120,
  logoRadius: 20,
  primaryColor: '#ff6b00',
};

const APP_NAME_FONT = '600 26px Inter, sans-serif';
const APP_NAME_SPACING = 12;

const FONTS = {
  small: {
    title: '700 56px Oswald, sans-serif',
    date: '500 32px Inter, sans-serif',
    step: '500 28px Inter, sans-serif',
  },
  medium: {
    title: '700 72px Oswald, sans-serif',
    date: '500 40px Inter, sans-serif',
    step: '500 36px Inter, sans-serif',
  },
  large: {
    title: '700 88px Oswald, sans-serif',
    date: '500 48px Inter, sans-serif',
    step: '500 44px Inter, sans-serif',
  },
};

/**
 * Load an image from URL and return as HTMLImageElement
 */
async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Draw background (custom image or gradient)
 */
function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  backgroundImage?: string | null
): Promise<void> {
  return new Promise(async (resolve) => {
    if (backgroundImage) {
      try {
        const img = await loadImage(backgroundImage);
        const imgAspect = img.width / img.height;
        const canvasAspect = width / height;
        
        let drawWidth = width;
        let drawHeight = height;
        let offsetX = 0;
        let offsetY = 0;

        if (imgAspect > canvasAspect) {
          drawWidth = height * imgAspect;
          offsetX = (width - drawWidth) / 2;
        } else {
          drawHeight = width / imgAspect;
          offsetY = (height - drawHeight) / 2;
        }

        ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
      } catch (error) {
        console.error('Failed to load background image:', error);
        drawGradientBackground(ctx, width, height);
      }
    } else {
      drawGradientBackground(ctx, width, height);
    }

    // Apply gradient overlay for better text visibility
    const overlay = ctx.createLinearGradient(0, 0, 0, height);
    overlay.addColorStop(0, 'rgba(0,0,0,0.7)');
    overlay.addColorStop(0.4, 'rgba(0,0,0,0.2)');
    overlay.addColorStop(0.8, 'rgba(0,0,0,0.4)');
    overlay.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, width, height);

    resolve();
  });
}

/**
 * Draw default gradient background
 */
function drawGradientBackground(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#1a1a2e');
  gradient.addColorStop(0.5, '#16213e');
  gradient.addColorStop(1, '#0f1419');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Draw workout title (legacy - kept for reference)
 */
/*
function drawTitle(
  ctx: CanvasRenderingContext2D,
  title: string,
  width: number,
  padding: number,
  yPosition: number
): number {
  ctx.font = FONTS.medium.title;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  
  const maxWidth = width - padding * 2;
  const words = title.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const metrics = ctx.measureText(testLine);
    
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);

  const lineHeight = 105;
  lines.forEach((line, i) => {
    ctx.fillText(line, padding, yPosition + i * lineHeight);
  });

  return yPosition + lines.length * lineHeight;
}
*/

/**
 * Draw date label (legacy - kept for reference)
 */
/*
function drawDate(
  ctx: CanvasRenderingContext2D,
  dateLabel: string,
  padding: number,
  yPosition: number
): number {
  ctx.font = FONTS.medium.date;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(dateLabel, padding, yPosition);
  
  return yPosition + 60;
}
*/

/**
 * Draw workout steps with bullet points (legacy - kept for reference)
 */
/*
function drawSteps(
  ctx: CanvasRenderingContext2D,
  steps: string[],
  width: number,
  padding: number,
  yPosition: number,
  primaryColor: string
): number {
  ctx.font = FONTS.medium.step;
  ctx.textBaseline = 'top';
  
  const bulletSize = 12;
  const bulletMargin = 30;
  const lineHeight = 56;
  const maxWidth = width - padding * 2 - bulletSize - bulletMargin;
  
  let currentY = yPosition;

  for (const step of steps) {
    // Draw bullet
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.arc(padding + bulletSize / 2, currentY + 18, bulletSize / 2, 0, Math.PI * 2);
    ctx.fill();

    // Draw text (with wrapping)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    const words = step.split(' ');
    let line = '';
    const textX = padding + bulletSize + bulletMargin;

    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      const metrics = ctx.measureText(testLine);
      
      if (metrics.width > maxWidth && line) {
        ctx.fillText(line, textX, currentY);
        currentY += lineHeight;
        line = word;
      } else {
        line = testLine;
      }
    }
    
    if (line) {
      ctx.fillText(line, textX, currentY);
      currentY += lineHeight;
    }

    currentY += 20; // Space between steps
  }

  return currentY;
}
*/

/**
 * Draw logo with rounded corners
 */
async function drawLogo(
  ctx: CanvasRenderingContext2D,
  logoUrl: string,
  logoX: number,
  logoY: number,
  logoSize: number,
  logoRadius: number
): Promise<void> {
  try {
    const logo = await loadImage(logoUrl);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 10;

    // Rounded rectangle clip path
    ctx.beginPath();
    ctx.moveTo(logoX + logoRadius, logoY);
    ctx.lineTo(logoX + logoSize - logoRadius, logoY);
    ctx.quadraticCurveTo(logoX + logoSize, logoY, logoX + logoSize, logoY + logoRadius);
    ctx.lineTo(logoX + logoSize, logoY + logoSize - logoRadius);
    ctx.quadraticCurveTo(logoX + logoSize, logoY + logoSize, logoX + logoSize - logoRadius, logoY + logoSize);
    ctx.lineTo(logoX + logoRadius, logoY + logoSize);
    ctx.quadraticCurveTo(logoX, logoY + logoSize, logoX, logoY + logoSize - logoRadius);
    ctx.lineTo(logoX, logoY + logoRadius);
    ctx.quadraticCurveTo(logoX, logoY, logoX + logoRadius, logoY);
    ctx.closePath();
    ctx.clip();

    ctx.drawImage(logo, logoX, logoY, logoSize, logoSize);
    ctx.restore();
  } catch (error) {
    console.error('Failed to load logo:', error);
  }
}

/**
 * Generate workout share image
 */
export async function generateWorkoutShareImage(config: ShareImageConfig): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_CONFIG.width;
  canvas.height = CANVAS_CONFIG.height;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to get canvas context');
  }

  const template = config.template || 'topLeft';
  const textColor = config.textColor || 'white';
  const fontSize = config.fontSize || 'medium';
  const fonts = FONTS[fontSize];
  const title = config.workoutTitle && config.workoutTitle.trim().length > 0 ? config.workoutTitle : 'Workout';
  const hasTitle = !!(title && title.trim().length > 0);
  const hasDate = !!(config.dateLabel && config.dateLabel.trim().length > 0);
  const mainColor = textColor === 'white' ? '#ffffff' : '#000000';
  const secondaryColor = textColor === 'white' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)';
  const stepColor = textColor === 'white' ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)';

  // Draw background
  await drawBackground(ctx, CANVAS_CONFIG.width, CANVAS_CONFIG.height, config.backgroundImage);

  // Template-specific layouts - all show same content in different corners
  const bulletSize = fontSize === 'small' ? 10 : fontSize === 'large' ? 14 : 12;
  const bulletMargin = 30;
  const lineHeight = fontSize === 'small' ? 48 : fontSize === 'large' ? 72 : 60;
  const titleLineHeight = fontSize === 'small' ? 64 : fontSize === 'large' ? 96 : 80;
  
  if (template === 'topLeft') {
    // Top-left corner alignment
    let yPos = CANVAS_CONFIG.padding;

    // Title (only if provided)
    if (hasTitle) {
      ctx.font = fonts.title;
      ctx.fillStyle = mainColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      const words = title.split(' ');
      const lines: string[] = [];
      let currentLine = '';
      const maxWidth = CANVAS_CONFIG.width - CANVAS_CONFIG.padding * 2;

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);

      lines.forEach((line) => {
        ctx.fillText(line, CANVAS_CONFIG.padding, yPos);
        yPos += titleLineHeight;
      });

      yPos += 20;
    }

    // Date (only if provided)
    if (hasDate) {
      ctx.font = fonts.date;
      ctx.fillStyle = secondaryColor;
      ctx.fillText(config.dateLabel, CANVAS_CONFIG.padding, yPos);
      yPos += fontSize === 'small' ? 70 : fontSize === 'large' ? 110 : 90;
    } else {
      // If there's no title nor date, keep a small offset so bullets aren't flush with the edge
      if (!hasTitle) yPos += 8;
    }

    ctx.font = fonts.step;
    
    config.steps.forEach((step) => {
      ctx.fillStyle = CANVAS_CONFIG.primaryColor;
      ctx.beginPath();
      ctx.arc(CANVAS_CONFIG.padding + bulletSize / 2, yPos + 18, bulletSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = stepColor;
      ctx.fillText(step, CANVAS_CONFIG.padding + bulletSize + bulletMargin, yPos);
      yPos += lineHeight;
    });
    
  } else if (template === 'topRight') {
    // Top-right corner alignment
    let yPos = CANVAS_CONFIG.padding;

    const rightX = CANVAS_CONFIG.width - CANVAS_CONFIG.padding;

    // Title (only if provided)
    if (hasTitle) {
      ctx.font = fonts.title;
      ctx.fillStyle = mainColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';

      const words = title.split(' ');
      const lines: string[] = [];
      let currentLine = '';
      const maxWidth = CANVAS_CONFIG.width - CANVAS_CONFIG.padding * 2;

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);

      lines.forEach((line) => {
        ctx.fillText(line, rightX, yPos);
        yPos += titleLineHeight;
      });

      yPos += 20;
    }

    // Date (only if provided)
    if (hasDate) {
      ctx.font = fonts.date;
      ctx.fillStyle = secondaryColor;
      ctx.fillText(config.dateLabel, rightX, yPos);
      yPos += fontSize === 'small' ? 70 : fontSize === 'large' ? 110 : 90;
    } else {
      if (!hasTitle) yPos += 8;
    }

    ctx.font = fonts.step;
    
    config.steps.forEach((step) => {
      const textWidth = ctx.measureText(step).width;
      const bulletX = rightX - textWidth - bulletMargin - bulletSize / 2;
      
      ctx.fillStyle = CANVAS_CONFIG.primaryColor;
      ctx.beginPath();
      ctx.arc(bulletX, yPos + 18, bulletSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = stepColor;
      ctx.fillText(step, rightX, yPos);
      yPos += lineHeight;
    });
    
  } else if (template === 'bottomLeft') {
    // Bottom-left corner alignment - workout details first, then title/date at bottom
    const maxWidth = CANVAS_CONFIG.width - CANVAS_CONFIG.padding * 2;
    
    // Calculate title height (only if title provided)
    ctx.font = fonts.title;
    const titleLines: string[] = [];
    if (hasTitle) {
      const words = title.split(' ');
      let currentLine = '';
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && currentLine) {
          titleLines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) titleLines.push(currentLine);
    }

    const titleHeight = titleLines.length * titleLineHeight;
    const stepsHeight = config.steps.length * lineHeight;
    const dateSpacing = fontSize === 'small' ? 70 : fontSize === 'large' ? 110 : 90;
    const effectiveDateSpacing = hasDate ? dateSpacing : 0;
    
    // Start from bottom, work upward: padding -> title -> date (if any) -> spacing -> steps
    let yPos = CANVAS_CONFIG.height - CANVAS_CONFIG.padding - titleHeight;
    const titleStartY = yPos;
    
    // Calculate where steps should start (from bottom up)
    const stepsStartY = titleStartY - effectiveDateSpacing - stepsHeight;
    
    // Draw workout steps first
    ctx.font = fonts.step;
    let stepY = stepsStartY;
    
    config.steps.forEach((step) => {
      ctx.fillStyle = CANVAS_CONFIG.primaryColor;
      ctx.beginPath();
      ctx.arc(CANVAS_CONFIG.padding + bulletSize / 2, stepY + 18, bulletSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = stepColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(step, CANVAS_CONFIG.padding + bulletSize + bulletMargin, stepY);
      stepY += lineHeight;
    });
    
    // Draw date above title (only if provided)
    if (hasDate) {
      ctx.font = fonts.date;
      ctx.fillStyle = secondaryColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(config.dateLabel, CANVAS_CONFIG.padding, titleStartY - (fontSize === 'small' ? 40 : fontSize === 'large' ? 56 : 48) - 20);
    }

    // Draw title at bottom (only if provided)
    if (hasTitle) {
      ctx.font = fonts.title;
      ctx.fillStyle = mainColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      titleLines.forEach((line, i) => {
        ctx.fillText(line, CANVAS_CONFIG.padding, titleStartY + i * titleLineHeight);
      });
    }
    
  } else if (template === 'bottomRight') {
    // Bottom-right corner alignment - workout details first, then title/date at bottom
    const maxWidth = CANVAS_CONFIG.width - CANVAS_CONFIG.padding * 2;
    const rightX = CANVAS_CONFIG.width - CANVAS_CONFIG.padding;
    
    // Calculate title height (only if title provided)
    ctx.font = fonts.title;
    const titleLines: string[] = [];
    if (hasTitle) {
      const words = title.split(' ');
      let currentLine = '';
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && currentLine) {
          titleLines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) titleLines.push(currentLine);
    }

    const titleHeight = titleLines.length * titleLineHeight;
    const stepsHeight = config.steps.length * lineHeight;
    const dateSpacing = fontSize === 'small' ? 70 : fontSize === 'large' ? 110 : 90;
    const effectiveDateSpacing = hasDate ? dateSpacing : 0;
    
    // Start from bottom, work upward: padding -> title -> date (if any) -> spacing -> steps
    let yPos = CANVAS_CONFIG.height - CANVAS_CONFIG.padding - titleHeight;
    const titleStartY = yPos;
    
    // Calculate where steps should start (from bottom up)
    const stepsStartY = titleStartY - effectiveDateSpacing - stepsHeight;
    
    // Draw workout steps first
    ctx.font = fonts.step;
    let stepY = stepsStartY;
    
    config.steps.forEach((step) => {
      const textWidth = ctx.measureText(step).width;
      const bulletX = rightX - textWidth - bulletMargin - bulletSize / 2;
      
      ctx.fillStyle = CANVAS_CONFIG.primaryColor;
      ctx.beginPath();
      ctx.arc(bulletX, stepY + 18, bulletSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = stepColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(step, rightX, stepY);
      stepY += lineHeight;
    });
    
    // Draw date above title (only if provided)
    if (hasDate) {
      ctx.font = fonts.date;
      ctx.fillStyle = secondaryColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(config.dateLabel, rightX, titleStartY - (fontSize === 'small' ? 40 : fontSize === 'large' ? 56 : 48) - 20);
    }

    // Draw title at bottom (only if provided)
    if (hasTitle) {
      ctx.font = fonts.title;
      ctx.fillStyle = mainColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      titleLines.forEach((line, i) => {
        ctx.fillText(line, rightX, titleStartY + i * titleLineHeight);
      });
    }
  }

  // Draw logo if provided (opposite corner from text)
  if (config.logoUrl) {
    const logoX = template === 'topLeft' || template === 'bottomLeft' 
      ? CANVAS_CONFIG.width - CANVAS_CONFIG.logoSize - CANVAS_CONFIG.padding
      : CANVAS_CONFIG.padding;
    const logoY = template === 'topLeft' || template === 'topRight'
      ? CANVAS_CONFIG.height - CANVAS_CONFIG.logoSize - CANVAS_CONFIG.padding
      : CANVAS_CONFIG.padding;
      
    await drawLogo(
      ctx,
      config.logoUrl,
      logoX,
      logoY,
      CANVAS_CONFIG.logoSize,
      CANVAS_CONFIG.logoRadius,
    );

    ctx.font = APP_NAME_FONT;
    ctx.fillStyle = mainColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const textX = logoX + CANVAS_CONFIG.logoSize / 2;
    const desiredY = logoY + CANVAS_CONFIG.logoSize + APP_NAME_SPACING;
    const maxTextY = CANVAS_CONFIG.height - CANVAS_CONFIG.padding / 2;
    ctx.fillText(APP_NAME, textX, Math.min(desiredY, maxTextY));
  }

  return canvas.toDataURL('image/jpeg', 0.95);
}

/**
 * Save image to device
 */
export function saveImageToDevice(dataUrl: string, filename: string = 'workout.jpg'): void {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}
