'use strict';
// /admin/vietne: the sections Lapas (list view), Mediji and Piedāvājumi. Views: editor.js, offers.js. Menu and publishing: shell.js.
// Sections that are planned but not built are listed in docs/ADMIN.md, not here.
(()=>{
const $=s=>document.querySelector(s),TITLE={lapas:'Lapas',mediji:'Mediji',piedavajumi:'Piedāvājumi'};
const rev=$('#rev');rev.onclick=SHELL.review;
let dirty=false,last=location.hash,cur='';
function button(){const c=SHELL.pend?.commits.length;rev.hidden=cur!=='mediji'||!c;rev.toggleAttribute('data-main',cur!=='lapas')}
function render(){
  cur=TITLE[location.hash.slice(1)]?location.hash.slice(1):'lapas';
  $('#title').textContent=TITLE[cur];document.title=TITLE[cur]+' · SPARK';SHELL.nav(cur);button();
  window.SPARK_VIEWS[cur]($('#main'));scrollTo(0,0);
}
// Unsaved edits: warn before leaving the section or the page.
window.SPARK_ADMIN={dirty:d=>{dirty=d},saved:()=>{dirty=false;SHELL.refresh()}};
addEventListener('spark:drafts',button);
addEventListener('spark:reload',()=>{dirty=false;render()});
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
addEventListener('hashchange',()=>{if(dirty&&!confirm('Nesaglabātās izmaiņas pazudīs. Turpināt?')){history.replaceState(null,'',last);return}dirty=false;last=location.hash;render()});
render();
})();
