import { StorybookExport, DiaryEntry, WellnessInsights } from '../types';
import { renderStorybookPdf, toRoman } from './storybookPdf';

export class ExportService {
 /** Beautiful, photo-illustrated storybook PDF (handles English and Hindi alike). */
 static async exportToPDF(storybook: StorybookExport): Promise<void> {
 // Saved stories may not carry their language: fall back to the script of the text itself
 const text = `${storybook.title || ''} ${storybook.generatedContent || ''} ${(storybook.chapters || []).map((c) => c.content).join(' ')}`;
 const isHindi = storybook.language ? storybook.language === 'hi' : /[\u0900-\u097F]/.test(text);
 await renderStorybookPdf({ ...storybook, language: isHindi ? 'hi' : storybook.language }, isHindi ? 'hi-IN' : 'en-US');
 }

 static exportToText(storybook: StorybookExport): void { 
 let content = '';
 
 
 content += '═'.repeat(80) + '\n';
 content += '║' + ' '.repeat(78) + '║\n';
 
 const titleLine = storybook.title.toUpperCase();
 const titlePadding = Math.max(0, Math.floor((76 - titleLine.length) / 2));
 content += '║' + ' '.repeat(titlePadding) + titleLine + ' '.repeat(76 - titlePadding - titleLine.length) + '║\n';
 
 content += '║' + ' '.repeat(78) + '║\n';
 
 const subtitleLine = `A ${storybook.theme.charAt(0).toUpperCase() + storybook.theme.slice(1)} Story`;
 const subtitlePadding = Math.max(0, Math.floor((76 - subtitleLine.length) / 2));
 content += '║' + ' '.repeat(subtitlePadding) + subtitleLine + ' '.repeat(76 - subtitlePadding - subtitleLine.length) + '║\n';
 
 content += '║' + ' '.repeat(78) + '║\n';
 
 const dateRange = `${storybook.timeframe.start.toLocaleDateString('en-US', { 
 month: 'long', 
 day: 'numeric', 
 year: 'numeric' 
 })} — ${storybook.timeframe.end.toLocaleDateString('en-US', { 
 month: 'long', 
 day: 'numeric', 
 year: 'numeric' 
 })}`;
 const datePadding = Math.max(0, Math.floor((76 - dateRange.length) / 2));
 content += '║' + ' '.repeat(datePadding) + dateRange + ' '.repeat(76 - datePadding - dateRange.length) + '║\n';
 
 content += '║' + ' '.repeat(78) + '║\n';
 content += '═'.repeat(80) + '\n\n\n';
 
 
 const lines = storybook.generatedContent.split('\n');
 let chapterNumber = 0;
 
 for (const line of lines) {
 if (line.trim() === '') {
 content += '\n';
 } else if (line.startsWith('---')) {
 content += '\n\n' + '═'.repeat(80) + '\n\n';
 } else if (line.startsWith('##')) {
 chapterNumber++;
 const chapterTitle = line.replace('##', '').trim();
 content += '\n\n';
 content += '-'.repeat(5) + '\n\n';
 content += `CHAPTER ${toRoman(chapterNumber)}\n\n`;
 content += chapterTitle.toUpperCase() + '\n\n';
 content += '-'.repeat(5) + '\n\n';
 } else { 
 const wrappedText = this.wrapTextProfessionally(line, 75);
 content += wrappedText + '\n\n';
 }
 }
 
 const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = `${storybook.title.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_')}_Storybook.txt`;
 document.body.appendChild(a);
 a.click();
 document.body.removeChild(a);
 URL.revokeObjectURL(url);
 }

 private static wrapTextProfessionally(text: string, maxLength: number): string {
 const words = text.split(' ');
 const lines: string[] = [];
 let currentLine = '';
 
 for (const word of words) {
 if ((currentLine + word).length <= maxLength) {
 currentLine += (currentLine ? ' ' : '') + word;
 } else {
 if (currentLine) {
 lines.push(currentLine);
 }
 currentLine = word;
 }
 }
 
 if (currentLine) {
 lines.push(currentLine);
 }
 
 return lines.map((line, index) => {
 return index === 0 ? ' ' + line : ' ' + line;
 }).join('\n');
 }

 static exportRawEntries(entries: DiaryEntry[]): void {
 const content = JSON.stringify(entries, null, 2);
 
 const blob = new Blob([content], { type: 'application/json' });
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = 'diary_entries_backup.json';
 document.body.appendChild(a);
 a.click();
 document.body.removeChild(a);
 URL.revokeObjectURL(url);
 }

 static async exportWellnessReport(insights: WellnessInsights, isCounselorSummary: boolean = true): Promise<void> {
 const { default: jsPDF } = await import('jspdf');
 const pdf = new jsPDF();
 const pageWidth = pdf.internal.pageSize.width;
 const pageHeight = pdf.internal.pageSize.height;
 const margin = 20;
 const contentWidth = pageWidth - margin * 2;
 let y = margin;

 // Header banner
 pdf.setFillColor(243, 246, 244);
 pdf.roundedRect(margin, y, contentWidth, 32, 3, 3, 'F');

 pdf.setFont('helvetica', 'bold');
 pdf.setFontSize(16);
 pdf.setTextColor(45, 55, 72);
 pdf.text(isCounselorSummary ? 'Wellness Summary (Counselor / Clinical Edition)' : 'Personal Wellness Trends Report', margin + 8, y + 12);

 pdf.setFont('helvetica', 'normal');
 pdf.setFontSize(9);
 pdf.setTextColor(100, 116, 139);
 const dateStr = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
 pdf.text(`Generated: ${dateStr} • Zero diary entry text is included for privacy`, margin + 8, y + 20);
 pdf.text(`Scope: ${insights.dataPointsCount} logged checkpoints analyzed`, margin + 8, y + 26);
 y += 40;

 const printSectionHeading = (title: string) => {
 if (y > pageHeight - 35) {
 pdf.addPage();
 y = margin;
 }
 pdf.setFont('helvetica', 'bold');
 pdf.setFontSize(12);
 pdf.setTextColor(30, 41, 59);
 pdf.text(title, margin, y);
 y += 2;
 pdf.setDrawColor(226, 232, 240);
 pdf.line(margin, y, margin + contentWidth, y);
 y += 6;
 };

 // 1. Overview metrics
 printSectionHeading('1. Overview & Consistency');
 pdf.setFont('helvetica', 'normal');
 pdf.setFontSize(10);
 pdf.setTextColor(51, 65, 85);

 const avgMoodStr = insights.averageMood !== null ? `${insights.averageMood.toFixed(1)} / 10` : 'Not enough data';
 pdf.text(`Average Mood Rating: ${avgMoodStr}`, margin, y);
 y += 6;
 pdf.text(`Recent Activity (Last 7 Days): ${insights.streak.last7DaysRatio} days logged`, margin, y);
 y += 6;
 pdf.setFont('helvetica', 'italic');
 pdf.setTextColor(100, 116, 139);
 pdf.text(`Reflection: "${insights.streak.kindMessage}"`, margin, y);
 pdf.setFont('helvetica', 'normal');
 pdf.setTextColor(51, 65, 85);
 y += 10;

 // 2. Highs & Lows
 printSectionHeading('2. Notable Days');
 const bestStr = insights.bestDay
 ? `${new Date(insights.bestDay.date).toLocaleDateString()} (Score: ${insights.bestDay.moodScore}/10) - Emotions: ${insights.bestDay.emotions.join(', ') || 'None noted'}`
 : 'None recorded in this period';
 const hardestStr = insights.hardestDay
 ? `${new Date(insights.hardestDay.date).toLocaleDateString()} (Score: ${insights.hardestDay.moodScore}/10) - Emotions: ${insights.hardestDay.emotions.join(', ') || 'None noted'}`
 : 'None recorded in this period';

 pdf.text(`Best Day: ${bestStr}`, margin, y);
 y += 6;
 pdf.text(`Hardest Day: ${hardestStr}`, margin, y);
 y += 10;

 // 3. Observed Trends & Correlations (>= 7 points)
 printSectionHeading('3. Observed Correlations & Trends');
 if (insights.findings && insights.findings.length > 0) {
 insights.findings.forEach(finding => {
 if (y > pageHeight - 20) {
 pdf.addPage();
 y = margin;
 }
 pdf.text(`* ${finding}`, margin + 2, y);
 y += 6;
 });
 } else {
 pdf.setTextColor(148, 163, 184);
 pdf.text('Fewer than 7 days of combined data available. Correlation trends emerge over time.', margin, y);
 pdf.setTextColor(51, 65, 85);
 y += 6;
 }
 y += 6;

 // 4. Frequent Emotions
 printSectionHeading('4. Most Frequent Emotions');
 if (insights.mostFrequentEmotions && insights.mostFrequentEmotions.length > 0) {
 const emoList = insights.mostFrequentEmotions.map(e => `${e.emotion} (${e.count}x)`).join(', ');
 const splitEmo = pdf.splitTextToSize(emoList, contentWidth);
 pdf.text(splitEmo, margin, y);
 y += splitEmo.length * 6 + 4;
 } else {
 pdf.text('No specific emotions logged during this range.', margin, y);
 y += 8;
 }

 // 5. Weekday Averages
 if (y > pageHeight - 35) {
 pdf.addPage();
 y = margin;
 }
 printSectionHeading('5. Weekday Pattern');
 const weekdayStr = insights.weekdayPattern
 .map(w => `${w.day}: ${w.averageMood !== null ? w.averageMood.toFixed(1) + '/10' : '-'}`)
 .join(' | ');
 pdf.text(weekdayStr, margin, y);
 y += 12;

 // 6. Day-by-Day Metric Table (No diary text)
 if (y > pageHeight - 50) {
 pdf.addPage();
 y = margin;
 }
 printSectionHeading('6. Daily Metrics Breakdown (Numbers Only)');
 pdf.setFontSize(8);
 pdf.setTextColor(100, 116, 139);
 pdf.text('Date Mood Sleep Energy Stress Anxiety Water Exercise', margin, y);
 y += 3;
 pdf.line(margin, y, margin + contentWidth, y);
 y += 5;

 pdf.setFont('helvetica', 'normal');
 pdf.setTextColor(51, 65, 85);
 insights.moodPerDay.forEach(day => {
 if (y > pageHeight - 20) {
 pdf.addPage();
 y = margin;
 pdf.setFontSize(8);
 pdf.setTextColor(100, 116, 139);
 pdf.text('Date Mood Sleep Energy Stress Anxiety Water Exercise', margin, y);
 y += 3;
 pdf.line(margin, y, margin + contentWidth, y);
 y += 5;
 pdf.setFont('helvetica', 'normal');
 pdf.setTextColor(51, 65, 85);
 }
 const d = new Date(day.date).toISOString().slice(0, 10);
 const m = day.moodScore !== null ? `${day.moodScore}/10`.padEnd(6) : '- ';
 const sl = day.sleepHours != null ? `${day.sleepHours}h`.padEnd(7) : '- ';
 const en = day.energy != null ? `${day.energy}/5`.padEnd(8) : '- ';
 const st = day.stress != null ? `${day.stress}/5`.padEnd(8) : '- ';
 const ax = day.anxiety != null ? `${day.anxiety}/5`.padEnd(9) : '- ';
 const wt = day.waterGlasses != null ? `${day.waterGlasses}gl`.padEnd(7) : '- ';
 const ex = day.exerciseMinutes != null ? `${day.exerciseMinutes}m` : '-';

 pdf.text(`${d} ${m} ${sl} ${en} ${st} ${ax} ${wt} ${ex}`, margin, y);
 y += 5;
 });

 const totalPages = pdf.getNumberOfPages();
 for (let p = 1; p <= totalPages; p++) {
 pdf.setPage(p);
 pdf.setFontSize(8);
 pdf.setTextColor(148, 163, 184);
 pdf.text(
 `Confidential Wellness Report * My AI Diary * Page ${p} of ${totalPages}`,
 margin,
 pageHeight - 10
 );
 }

 const filename = isCounselorSummary ? 'wellness_counselor_summary.pdf' : 'wellness_report.pdf';
 pdf.save(filename);
 }
}