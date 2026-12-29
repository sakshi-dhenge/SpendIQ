import type { languageCopy as Copy } from '../language.ts';

export const languageCopy: (typeof Copy)['en-IN'] = {
  title: 'மொழி', all: 'எல்லா மொழிகளும்',
  failed: (name) => `${name} வரவில்லை. இன்டர்நெட்டைப் பார்த்துவிட்டு மீண்டும் தட்டுங்கள்.`,
  typed: 'AI ஆஃபில் இருக்கும்போது, டைப் செய்த கேள்விகளை இங்கிலீஷ், ஹிந்தி, மராத்தியில் மட்டுமே படிக்க முடியும். இதில் ஒன்றைத் தட்டுங்கள்.',
};
