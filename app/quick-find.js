window.PoniiFind=(()=>{
 const box=document.querySelector('#quick-find'),input=document.querySelector('#quick-find-input'),results=document.querySelector('#quick-find-results');let source=()=>[],select=()=>{},matches=[];
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function paint(){const query=input.value.trim().toLocaleLowerCase();matches=source().filter(item=>!query?item.kind==='tool':item.label.toLocaleLowerCase().includes(query)).slice(0,9);results.innerHTML=matches.length?matches.map((item,i)=>'<button data-find-index="'+i+'"><span>'+escape(item.label)+'</span><small>'+({tool:'Tool',note:'Note',task:'Task'}[item.kind])+'</small></button>').join(''):'<p>No matches. Try another word.</p>';}
 function close(){box.hidden=true;input.value='';results.replaceChildren();matches=[];}
 function toggle(){if(!box.hidden){close();return;}box.hidden=false;paint();input.focus();}
 input.addEventListener('input',paint);
 input.addEventListener('keydown',event=>{if(event.key==='ArrowDown'){event.preventDefault();results.querySelector('button')?.focus();}else if(event.key==='Enter'&&matches[0]){event.preventDefault();const item=matches[0];close();select(item);}});
 results.addEventListener('click',event=>{const button=event.target.closest('[data-find-index]'),item=button&&matches[Number(button.dataset.findIndex)];if(!item)return;close();select(item);});
 results.addEventListener('keydown',event=>{if(!['ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();const buttons=[...results.querySelectorAll('button')],i=buttons.indexOf(document.activeElement),next=i+(event.key==='ArrowDown'?1:-1);if(next<0)input.focus();else buttons[Math.min(next,buttons.length-1)]?.focus();});
 return {toggle,close,configure:options=>{source=options.items;select=options.select;}};
})();
