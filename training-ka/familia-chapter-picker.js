import {assessFamiliaLatin} from './familia-latin-assessment.js?v=99304d0e7aba';
import {installFamiliaRomana} from './familia-romana-runtime.js?v=99304d0e7aba';
export const familiaChapterPickerCSS="/* Chapter picker with the three existing pensum result symbols. */\n.chapter-picker{position:relative;display:inline-flex}.chapter-picker #chapter{position:absolute;inset:0;width:100%;height:100%;max-width:none;opacity:0;pointer-events:none}.chapter-picker #chapter-toggle{display:flex;align-items:center;justify-content:space-between;gap:14px;min-width:145px;background:white;padding:8px 12px;border:1px solid #cfd7df;border-radius:6px}.chapter-options{position:fixed;z-index:1000;overflow-y:auto;overscroll-behavior:contain;background:white;border:1px solid #bbc9d7;border-radius:7px;box-shadow:0 6px 22px #263e5426;padding:5px}.chapter-options[hidden]{display:none!important}.chapter-option{display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%;border:0;border-radius:4px;padding:8px 10px;text-align:left;background:white;min-height:43px;white-space:nowrap}.chapter-option:hover,.chapter-option:focus{background:#eaf3ff}.chapter-option[aria-selected=true]{background:#e0edfc;font-weight:bold}.chapter-option:disabled{opacity:.45;cursor:default}.chapter-pensa{display:inline-flex;gap:6px;flex-shrink:0}.chapter-pensum{display:grid;place-items:center;width:22px;height:22px;box-sizing:border-box;border-radius:50%;font:11px/1 Arial,sans-serif}.chapter-pensum.pending{border:1px solid #cbd1d7;background:#f7f8fa;color:#677584}.chapter-pensum.solved{background:#96ce00}.chapter-pensum.mistakes{background:#ffcc00}.chapter-pensum svg{display:block;width:100%;height:100%;pointer-events:none}";
export function upgradeFamiliaChapterPicker(doc){
 for(const script of doc.scripts){
  const source=script.textContent,start=source.search(/\(function installFamiliaRomana\(\)\s*\{/);
  if(start<0||!source.includes('const exerciseData=')||!source.includes('const exerciseShared=')||!source.includes('function assessFamiliaLatin'))continue;
  if(!/\}\)\(\);\s*$/.test(source))continue;
  const assessmentStart=source.indexOf('function assessFamiliaLatin(');
  script.textContent=source.slice(0,assessmentStart)+assessFamiliaLatin.toString()+'\n('+installFamiliaRomana.toString()+')();';
  const style=doc.createElement('style');style.dataset.familiaChapterPicker='';style.textContent=familiaChapterPickerCSS;doc.head.append(style);
 }
}
