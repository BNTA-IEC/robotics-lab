const language = document.getElementById('language');
const copy = Array.from(document.querySelectorAll('[data-zh]'), node => [node, node.textContent]);
const params = new URLSearchParams(location.search);
const pref = 'bnta-iec:robotics-lab:language';
let current = params.get('lang');
if (!['en', 'zh'].includes(current)) {
  try { current = localStorage.getItem(pref); } catch {}
}
function switchLanguage(next) {
  current = next === 'zh' ? 'zh' : 'en';
  const zh = current === 'zh';
  document.documentElement.lang = zh ? 'zh-Hans' : 'en';
  document.title = zh ? '机器人实验室 · BNTA IEC' : 'Robotics Lab · BNTA IEC';
  for (const [node, en] of copy) node.textContent = zh ? node.dataset.zh : en;
  for (const link of document.querySelectorAll('[data-bilingual]')) link.search = '?lang=' + current;
  language.lang = zh ? 'en' : 'zh-Hans';
  language.textContent = zh ? 'English' : '中文';
  language.hidden = false;
  try { localStorage.setItem(pref, current); } catch {}
}
language.addEventListener('click', () => {
  switchLanguage(current === 'zh' ? 'en' : 'zh');
  const url = new URL(location.href);
  url.searchParams.set('lang', current);
  history.replaceState(null, '', url);
});
switchLanguage(current);
