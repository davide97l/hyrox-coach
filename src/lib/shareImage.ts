import { APP_NAME } from '@/config/appConfig';
import { Capacitor } from '@capacitor/core';
import { Camera } from '@capacitor/camera';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Media } from '@capacitor-community/media';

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
  paceLabel?: string;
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
 * Format pace label for display
 * Adjusts unit based on language (km vs 公里)
 */
const formatPaceLabel = (pace?: string) => {
  if (!pace) return '';
  const hasChinese = /[\u4e00-\u9fff]/.test(pace);
  const unitAdjusted = hasChinese ? pace.replace(/\/km/gi, '/公里') : pace;
  const prefix = hasChinese ? '配速 ' : 'pace ';
  return `${prefix}${unitAdjusted}`;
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
 * Draw background - custom image or gradient
 * Applies darkening overlay for better text visibility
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
        
        // Calculate dimensions to cover canvas while maintaining aspect ratio
        let drawWidth = width;
        let drawHeight = height;
        let offsetX = 0;
        let offsetY = 0;

        if (imgAspect > canvasAspect) {
          // Image is wider - fit height and center horizontally
          drawWidth = height * imgAspect;
          offsetX = (width - drawWidth) / 2;
        } else {
          // Image is taller - fit width and center vertically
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

/* ============================================================================
 * Helper Functions
 * ========================================================================= */

/**
 * Draw logo with rounded corners and shadow
 * Logo is positioned in the corner opposite to the text placement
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

    // Apply shadow effect
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 10;

    // Create rounded rectangle clip path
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
 * Creates a canvas-based image with workout details overlaid on background
 * Supports 4 layout templates (corners) and customizable text/background
 * 
 * @param config - Configuration object with workout data and styling options
 * @returns Data URL of generated JPEG image
 */
export async function generateWorkoutShareImage(config: ShareImageConfig): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_CONFIG.width;
  canvas.height = CANVAS_CONFIG.height;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to get canvas context');
  }

  // Extract configuration
  const template = config.template || 'topLeft';
  const textColor = config.textColor || 'white';
  const fontSize = config.fontSize || 'medium';
  const fonts = FONTS[fontSize];
  const title = config.workoutTitle && config.workoutTitle.trim().length > 0 ? config.workoutTitle : 'Workout';
  const hasTitle = !!(title && title.trim().length > 0);
  const hasDate = !!(config.dateLabel && config.dateLabel.trim().length > 0);
  
  // Set text colors based on theme
  const mainColor = textColor === 'white' ? '#ffffff' : '#000000';
  const secondaryColor = textColor === 'white' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)';
  const stepColor = textColor === 'white' ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)';
  
  const hasPace = Boolean(config.paceLabel);
  const paceText = config.paceLabel ? `@ ${config.paceLabel}` : '';
  
  // Calculate spacing based on font size
  const dateSpacing = fontSize === 'small' ? 70 : fontSize === 'large' ? 110 : 90;
  const paceSpacing = fontSize === 'small' ? 48 : fontSize === 'large' ? 68 : 56;

  // Draw background
  await drawBackground(ctx, CANVAS_CONFIG.width, CANVAS_CONFIG.height, config.backgroundImage);

  // Calculate layout-specific dimensions
  const bulletSize = fontSize === 'small' ? 10 : fontSize === 'large' ? 14 : 12;
  const bulletMargin = 30;
  const lineHeight = fontSize === 'small' ? 48 : fontSize === 'large' ? 72 : 60;
  const titleLineHeight = fontSize === 'small' ? 64 : fontSize === 'large' ? 96 : 80;
  
  /* ========================================================================
   * Template Rendering
   * Each template positions content in a different corner of the canvas
   * ======================================================================= */
  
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
      yPos += dateSpacing;
    } else {
      // If there's no title, date, or pace, keep a small offset so bullets aren't flush with the edge
      if (!hasTitle && !hasPace) yPos += 8;
    }

    if (hasPace) {
      ctx.font = fonts.date;
      ctx.fillStyle = CANVAS_CONFIG.primaryColor;
      ctx.fillText(paceText, CANVAS_CONFIG.padding, yPos);
      yPos += paceSpacing;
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
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(config.dateLabel, rightX, yPos);
      yPos += dateSpacing;
    } else {
      if (!hasTitle && !hasPace) yPos += 8;
    }

    if (hasPace) {
      ctx.font = fonts.date;
      ctx.textAlign = 'right';
      ctx.fillStyle = CANVAS_CONFIG.primaryColor;
      ctx.fillText(paceText, rightX, yPos);
      yPos += paceSpacing;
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
    const effectiveMetaSpacing = (hasDate ? dateSpacing : 0) + (hasPace ? paceSpacing : 0);
    
    // Start from bottom, work upward: padding -> title -> date (if any) -> spacing -> steps
    let yPos = CANVAS_CONFIG.height - CANVAS_CONFIG.padding - titleHeight;
    const titleStartY = yPos;
    
    // Calculate where steps should start (from bottom up)
    const stepsStartY = titleStartY - effectiveMetaSpacing - stepsHeight;
    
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
    if (hasDate || hasPace) {
      let metaY = titleStartY - effectiveMetaSpacing;
      if (hasDate) {
        ctx.font = fonts.date;
        ctx.fillStyle = secondaryColor;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(config.dateLabel, CANVAS_CONFIG.padding, metaY);
        metaY += dateSpacing;
      }
      if (hasPace) {
        ctx.font = fonts.date;
        ctx.fillStyle = CANVAS_CONFIG.primaryColor;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(paceText, CANVAS_CONFIG.padding, metaY);
      }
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
export async function saveImageToDevice(dataUrl: string, filename: string = 'workout.jpg'): Promise<void> {
  // Web fallback (including desktop browsers): trigger a normal download.
  if (!Capacitor.isNativePlatform()) {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
    return;
  }

  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.*)$/);
  if (!match) {
    throw new Error('Invalid image data URL');
  }

  const base64Data = match[2];
  const safeFilename = filename.trim().length > 0 ? filename.trim() : 'workout.jpg';

  // Ensure we have Photos permission before attempting to write/save.
  // (Camera plugin manages Photos permissions on iOS.)
  try {
    await Camera.requestPermissions({ permissions: ['photos'] });
  } catch {
    // Ignore; we will attempt save and let the OS/plugin handle failures.
  }

  // 1) Write the file locally using Filesystem
  const writeResult = await Filesystem.writeFile({
    path: safeFilename,
    data: base64Data,
    directory: Directory.Cache,
    recursive: true,
  });

  const fileUri = writeResult.uri;

  // 2) Save to iOS Photos / Android gallery (preferred)
  try {
    await Media.savePhoto({
      path: fileUri,
    });
    return;
  } catch (e) {
    console.warn('Media.savePhoto failed; falling back to share sheet', e);
  }

  // 3) Fallback: open native share sheet so user can choose “Save Image”
  try {
    await Share.share({
      title: safeFilename,
      url: fileUri,
    });
    return;
  } catch (e) {
    console.warn('Share.share failed; falling back to file open', e);
  }

  // 4) Last resort: open the file URL in a browser view
  const src = Capacitor.convertFileSrc(fileUri);
  window.open(src, '_blank');
}
