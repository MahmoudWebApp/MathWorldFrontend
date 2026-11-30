import type { SVGProps } from 'react';
const glyphs = [["calculus","calculus|derivative|integral|differential|limit|تفاضل|تكامل|اشتقاق|نهايات",["5,27 27,27","8,30 8,5","8,25 13,24 17,20 21,13 25,3","11,28 26,9"]],["statistics","statistics|probability|data analysis|إحصاء|احصاء|احتمال|بيانات",["4,28 29,28","7,28 7,21 11,21 11,28","14,28 14,14 18,14 18,28","21,28 21,6 25,6 25,28"]],["trigonometry","trigonometry|مثلثات|مثلثية",["3,16 29,16","16,3 16,29","3,16 6,9 9,6 12,9 16,16 20,23 23,26 26,23 29,16"]],["geometry","geometry|geometric|triangle|circle|area|perimeter|هندسة|هندسي|مثلث|دائرة|مساحة|محيط",["16,4 29,27 3,27 16,4","16,4 16,27","16,24 19,24 19,27"]],["algebra","algebra|equation|function|polynomial|inequalit|جبر|معادل|دوال|متباين|حدوديات",["4,25 28,25","16,4 16,29","5,5 8,14 12,21 16,23 20,21 24,14 27,5"]],["arithmetic","arithmetic|addition|subtraction|multiplication|division|fraction|number|جمع|طرح|ضرب|قسمة|كسور|أعداد|اعداد|حساب",["5,8 13,8","9,4 9,12","20,8 28,8","4,20 12,28","12,20 4,28","20,24 28,24","24,19 24.1,19","24,29 24.1,29"]]] as const;
export function topicGeometryKind(name:string) { return glyphs.find(([,pattern])=>new RegExp(pattern,'i').test(name)); }
export function TopicGeometry({name,...props}:SVGProps<SVGSVGElement>&{name:string}){
 const glyph=topicGeometryKind(name);
 if(!glyph)return null;
 return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" data-topic-geometry={glyph[0]} {...props}>
 {glyph[2].map((points,i)=><polyline key={i} points={points}/>)}
 </svg>;
}
