(() => {
'use strict';
const input=document.getElementById('fileInput');
const dropzone=document.getElementById('dropzone');
const grid=document.getElementById('videoGrid');
const emptyState=document.getElementById('emptyState');
const countLabel=document.getElementById('countLabel');
const clearButton=document.getElementById('clearButton');
const entries=new Map();
let nextId=1;
const bytes=n=>{
 if(!Number.isFinite(n)||n<0)return 'Không rõ dung lượng';
 if(n<1024)return n+' B';
 const units=['KB','MB','GB','TB'];let value=n/1024,i=0;
 while(value>=1024&&i<units.length-1){value/=1024;i++;}
 return value.toFixed(value>=100?0:1)+' '+units[i];
};
const duration=seconds=>{
 if(!Number.isFinite(seconds)||seconds<0)return 'Thời lượng —';
 const total=Math.floor(seconds),h=Math.floor(total/3600),m=Math.floor((total%3600)/60),s=total%60;
 return h?h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'):m+':'+String(s).padStart(2,'0');
};
const resolutionLabel=(w,h)=>{
 if(!w||!h)return 'Chưa đọc được độ phân giải';
 const longEdge=Math.max(w,h),shortEdge=Math.min(w,h);
 if(longEdge>=7680&&shortEdge>=4320)return w+' × '+h+' · 8K';
 if(longEdge>=3840&&shortEdge>=2160)return w+' × '+h+' · 4K';
 if(longEdge>=2560&&shortEdge>=1440)return w+' × '+h+' · QHD+';
 if(longEdge>=1920&&shortEdge>=1080)return w+' × '+h+' · Full HD';
 return w+' × '+h;
};
function refreshCount(){
 const count=entries.size;
 countLabel.textContent=count?count+' video trong danh sách':'Chưa có video';
 emptyState.hidden=count>0;
 clearButton.disabled=count===0;
}
function makeCard(file){
 const id=String(nextId++),url=URL.createObjectURL(file);
 const card=document.createElement('article');card.className='video-card';
 const preview=document.createElement('div');preview.className='preview-wrap';
 const video=document.createElement('video');video.src=url;video.controls=true;video.preload='metadata';video.playsInline=true;video.setAttribute('aria-label','Xem trước '+file.name);
 const quality=document.createElement('span');quality.className='quality-tag';quality.textContent='ĐANG ĐỌC…';preview.append(video,quality);
 const body=document.createElement('div');body.className='card-body';
 const name=document.createElement('h3');name.className='file-name';name.textContent=file.name;
 const meta=document.createElement('div');meta.className='meta-row';
 const sizeChip=document.createElement('span');sizeChip.className='meta-chip';sizeChip.textContent=bytes(file.size);
 const resolutionChip=document.createElement('span');resolutionChip.className='meta-chip';resolutionChip.textContent='Đang kiểm tra độ phân giải…';
 const durationChip=document.createElement('span');durationChip.className='meta-chip';durationChip.textContent='Thời lượng —';meta.append(sizeChip,resolutionChip,durationChip);
 const actions=document.createElement('div');actions.className='card-actions';
 const download=document.createElement('button');download.className='download-button';download.type='button';download.textContent='Tải lại tệp gốc ↓';
 download.addEventListener('click',()=>{
  const anchor=document.createElement('a');anchor.href=url;anchor.download=file.name;anchor.hidden=true;
  document.body.appendChild(anchor);anchor.click();anchor.remove();
 });
 const remove=document.createElement('button');remove.className='remove-button';remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Xóa '+file.name+' khỏi danh sách');
 remove.addEventListener('click',()=>removeEntry(id));
 actions.append(download,remove);body.append(name,meta,actions);card.append(preview,body);grid.prepend(card);
 entries.set(id,{id,file,url,card,video});
 video.addEventListener('loadedmetadata',()=>{
  const label=resolutionLabel(video.videoWidth,video.videoHeight);resolutionChip.textContent=label;durationChip.textContent=duration(video.duration);
  quality.textContent=label.includes('4K')||label.includes('8K')?label.slice(label.lastIndexOf('·')+1).trim():'TỆP GỐC';
  if(label.includes('4K')||label.includes('8K'))quality.style.color='#b8f4e8';
 },{once:true});
 video.addEventListener('error',()=>{resolutionChip.textContent='Trình duyệt không đọc được metadata';quality.textContent='KHÔNG XEM TRƯỚC ĐƯỢC';},{once:true});
 refreshCount();
}
function removeEntry(id){
 const entry=entries.get(id);if(!entry)return;
 entry.video.pause();URL.revokeObjectURL(entry.url);entry.card.remove();entries.delete(id);refreshCount();
}
function addFiles(fileList){
 const files=Array.from(fileList||[]).filter(file=>file&&(file.type.startsWith('video/')||/\.(mp4|mov|m4v|webm|mkv)$/i.test(file.name)));
 files.forEach(makeCard);input.value='';
}
input.addEventListener('change',event=>addFiles(event.target.files));
clearButton.addEventListener('click',()=>Array.from(entries.keys()).forEach(removeEntry));
['dragenter','dragover'].forEach(type=>dropzone.addEventListener(type,event=>{event.preventDefault();dropzone.classList.add('dragover');}));
['dragleave','drop'].forEach(type=>dropzone.addEventListener(type,event=>{event.preventDefault();dropzone.classList.remove('dragover');}));
dropzone.addEventListener('drop',event=>addFiles(event.dataTransfer.files));
window.addEventListener('beforeunload',()=>entries.forEach(entry=>URL.revokeObjectURL(entry.url)));
refreshCount();
})();