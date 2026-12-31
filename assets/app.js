(function(){
const P=window.PORTAL, K=P.k, ROM={7:'VII',8:'VIII',9:'IX'}[K], S=P.stations, NS='rb'+K;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let done=store.get(NS+'.done',{});
const isTes=id=>/^(asts|asas)$/.test(id);
const href=id=>isTes(id)?'materi/'+id+'.html':'baca.html?m='+id;

const stationDone=s=>s.items.every(i=>done[i.id]);
function progress(){
  const ids=S.filter(s=>s.type!=='asesmen').flatMap(s=>s.items).filter(i=>i.code!=='Pameran');
  const n=ids.filter(i=>done[i.id]).length; return {n,t:ids.length,p:Math.round(n/ids.length*100)};
}
/* ---------- Pengelompokan materi ---------- */
const GRUP={
7:[['bk','Berpikir Komputasional','Memecah persoalan, membaca data, dan menyajikannya.',['BK4-TP1','BK4-TP2','BK4-TP3']],
   ['data','Himpunan Data Terstruktur','Menata angka dan teks di lembar kerja.',['BK3-TP1','BK3-TP2','BK3-TP3']],
   ['pro','Dasar Pemrograman','Menyusun perintah sampai komputer mengerti.',['BK5-TP1','BK5-TP2']],
   ['sis','Sistem Komputer dan Jaringan','Apa yang terjadi di balik layar.',['LD6-TP3','LD6-TP4','LD7-TP1']],
   ['lit','Literasi Informasi','Memilah sumber, fakta, opini, dan hoaks.',['LD2-TP2','LD3-TP1','LD4-TP1','LD4-TP2']]],
8:[['data','Himpunan Data Terstruktur','Mencari data dan mengubahnya menjadi grafik.',['BK3-TP5','BK3-TP6']],
   ['konten','Produksi Konten Digital','Merangkum, merancang, dan memadukan karya.',['LD5-TP4','LD9-TP1']],
   ['lit','Literasi Informasi','Membaca peran media dalam opini publik.',['LD3-TP2']],
   ['aman','Keamanan Digital','Menjaga jejak digital dan kata sandi.',['LD10-TP1','LD10-TP2','LD13-TP1']],
   ['sosial','Dampak Sosial','Etika, empati, dan keseimbangan di ruang maya.',['LD8-TP2','LD8-TP3','LD11-TP1','LD12-TP1','LD12-TP2','LD17-TP1']]],
9:[['data','Himpunan Data Terstruktur','Membersihkan, mengolah, dan memverifikasi data.',['BK4-TP4','BK4-TP5','BK4-TP6']],
   ['aman','Keamanan Digital','Data pribadi, akun, dan enkripsi.',['LD15-TP1','LD16-TP1','LD13-TP2','LD16-TP2']],
   ['konten','Produksi Konten Digital','Merancang dan menyebarkan karya dengan bijak.',['LD9-TP2','LD9-TP3']],
   ['sosial','Dampak Sosial','Tanggung jawab dan kesehatan di dunia digital.',['LD17-TP2','LD17-TP3']]]
}[K];
const MATERI=S.filter(s=>s.type==='materi').flatMap(s=>s.items.map((i,j)=>({...i,tp:s.desc[j]||s.desc.join('. ')})));
const PROYEK=S.filter(s=>s.type==='proyek').flatMap(s=>s.items.map(i=>({...i,tp:s.desc})));
const TOPIK=GRUP.map(([id,nama,ket,kode])=>({id,nama,ket,list:kode.map(c=>MATERI.find(m=>m.code===c)).filter(Boolean)}))
  .concat({id:'lintas',nama:'Praktik Lintas Bidang',ket:'Proyek yang membawa Informatika ke masalah nyata.',list:PROYEK});
const sisa=MATERI.filter(m=>!TOPIK.some(t=>t.list.includes(m)));
if(sisa.length) TOPIK.push({id:'lain',nama:'Materi Lain',ket:'',list:sisa});

/* ---------- Animasi pembuka ---------- */
const PEMBUKA={
7:{tagline:'Dari satu perintah kecil, tumbuh cara berpikir yang besar.',judul:'Robot Perintah',materi:'bk5-tp1',
   ajakan:'Antar robot ke bintang. Susun panahnya, lalu jalankan.',
   html:`<div class="arena" id="arena" role="img" aria-label="Papan robot berukuran 5 kali 4"></div>
     <ol class="antre" id="antre" aria-label="Perintah yang sudah disusun"></ol>
     <div class="pad"><button type="button" data-d="L" aria-label="Kiri">←</button><button type="button" data-d="U" aria-label="Atas">↑</button><button type="button" data-d="D" aria-label="Bawah">↓</button><button type="button" data-d="R" aria-label="Kanan">→</button><button type="button" id="jalan" class="go">Jalankan</button><button type="button" id="ulang">Hapus</button></div>
     <p class="hasil" id="kata" aria-live="polite"></p>`,
   mulai(){
     const tembok=['1,2','1,3','3,1','3,0'], tujuan='4,0', arah={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]}, simbol={U:'↑',D:'↓',L:'←',R:'→'};
     const a=$('#arena'); let h='';
     for(let y=0;y<4;y++) for(let x=0;x<5;x++){const p=x+','+y; h+=`<i class="${tembok.includes(p)?'tembok':p===tujuan?'bintang':''}"></i>`;}
     a.innerHTML=h+'<b id="robot"><span></span></b>';
     let q=[], jalan=false, t;
     const robot=$('#robot'), kata=$('#kata'), taruh=(x,y)=>{robot.style.left=x*20+'%';robot.style.top=y*25+'%'};
     const tulis=(aktif=-1)=>{$('#antre').innerHTML=q.map((d,n)=>`<li class="${n===aktif?'aktif':''}">${simbol[d]}</li>`).join('')};
     taruh(0,3);
     $$('.pad [data-d]').forEach(b=>b.onclick=()=>{if(jalan||q.length>=14)return; q.push(b.dataset.d); tulis(); kata.textContent=''; taruh(0,3);});
     $('#ulang').onclick=()=>{clearTimeout(t); jalan=false; q=[]; tulis(); taruh(0,3); kata.textContent='';};
     $('#jalan').onclick=()=>{
       if(jalan) return; if(!q.length){kata.textContent='Susun dulu panahnya.';return}
       jalan=true; let x=0,y=3,n=0; taruh(x,y); kata.textContent='';
       const langkah=()=>{
         if(!robot.isConnected) return;
         if(x+','+y===tujuan){jalan=false; tulis(); kata.textContent='Sampai! Urutan perintahmu tadi disebut algoritma.'; return}
         if(n>=q.length){jalan=false; tulis(); kata.textContent='Belum sampai. Tambahkan perintah, lalu jalankan lagi.'; return}
         const [dx,dy]=arah[q[n]], X=x+dx, Y=y+dy; tulis(n);
         if(X<0||X>4||Y<0||Y>3||tembok.includes(X+','+Y)){jalan=false; kata.textContent='Terhalang di perintah ke-'+(n+1)+'. Hapus, lalu coba urutan lain.'; return}
         x=X;y=Y;n++; taruh(x,y); t=setTimeout(langkah,420);
       };
       t=setTimeout(langkah,250);
     };
   }},
8:{tagline:'Menenun angka menjadi makna, merawat kata di ruang maya.',judul:'Tenunan Biner',materi:'ld9-tp1',
   ajakan:'Setiap huruf disimpan komputer sebagai delapan benang: 0 dan 1.',
   html:`<label for="nama">Ketik namamu, lihat tenunan binernya</label>
     <input id="nama" class="isian" type="text" value="OGAN" maxlength="10" autocomplete="off" spellcheck="false">
     <div class="tenun" id="tenun" aria-live="polite"></div>
     <div class="kain" id="kain" aria-hidden="true"></div>`,
   mulai(){
     let lama=[];
     const gambar=()=>{
       const byte=[...new TextEncoder().encode($('#nama').value)].slice(0,10);
       $('#tenun').innerHTML=byte.length?byte.map((b,n)=>{
         const bit=b.toString(2).padStart(8,'0'), huruf=b<128?String.fromCharCode(b):'•', baru=lama[n]!==b;
         return `<div class="lajur${baru?' baru':''}" aria-label="${esc(huruf)}: ${bit}"><em>${huruf===' '?'␣':esc(huruf)}</em>${[...bit].map((v,j)=>`<span class="b${v}" style="--d:${j*45}ms">${v}</span>`).join('')}</div>`;
       }).join(''):'<p class="hasil">Ketik satu huruf untuk mulai menenun.</p>';
       lama=byte;
       let kain='';
       if(byte.length){
         const motif=byte.concat([...byte].reverse());
         for(let r=0;r<8;r++) for(let c=0;c<32;c++) kain+=`<i class="${(motif[c%motif.length]>>(7-r))&1?'b1':''}"></i>`;
       }
       $('#kain').innerHTML=kain;
     };
     $('#nama').oninput=gambar; gambar();
   }},
9:{tagline:'Yang berharga dijaga dengan ilmu: datamu, jejakmu, dirimu.',judul:'Sandi Rahasia',materi:'ld16-tp2',
   ajakan:'Kunci pesanmu dengan menggeser huruf. Hanya yang tahu kuncinya bisa membukanya.',
   html:`<label for="pesan">Ketik pesan rahasiamu</label>
     <input id="pesan" class="isian" type="text" value="OGAN" maxlength="14" autocomplete="off" spellcheck="false">
     <label for="kunci">Kunci: geser <output id="geser">3</output> huruf</label>
     <input id="kunci" type="range" min="1" max="25" value="3">
     <div class="sandi" id="sandi" aria-hidden="true"></div>
     <p class="hasil" id="kata" aria-live="polite"></p>`,
   mulai(){
     const geser=(s,k)=>s.replace(/[a-z]/gi,c=>{const d=c<='Z'?65:97; return String.fromCharCode((c.charCodeAt(0)-d+k)%26+d)});
     const gambar=()=>{
       const p=$('#pesan').value.toUpperCase(), k=+$('#kunci').value, c=geser(p,k);
       $('#geser').textContent=k;
       $('#sandi').innerHTML=[...p].map((h,n)=>h===' '?'<span class="jeda"></span>':`<span style="--d:${n*45}ms"><small>${esc(h)}</small><b>${esc(c[n])}</b></span>`).join('');
       $('#kata').textContent=p.trim()?'Pesan terkunci: '+c+'. Untuk membukanya, geser balik '+k+' huruf.':'Ketik pesan untuk dikunci.';
     };
     $('#pesan').oninput=gambar; $('#kunci').oninput=gambar; gambar();
   }}
}[K];

/* ---------- Beranda ---------- */
const TAHAP=[
['Memahami','Bangun pengertianmu sendiri.','Baca tujuan pembelajaran, buka materi, simak audionya, lalu ceritakan ulang dengan kata-katamu.','Apa yang sudah aku tahu, dan apa yang baru?'],
['Mengaplikasi','Pakai pada persoalan nyata.','Coba ruang praktik, kerjakan latihan, dan bawa hasilnya ke proyek kelompok di sekolah.','Di mana ini berguna dalam hidupku?'],
['Merefleksi','Lihat kembali cara belajarmu.','Periksa hasilmu, minta pendapat teman, perbaiki, lalu tandai materi yang sudah kamu kuasai.','Apa yang akan aku lakukan berbeda?']];
const hitung=l=>l.filter(i=>done[i.id]).length;
function home(){
  const last=store.get(NS+'.last',null), lanjut=MATERI.concat(PROYEK).find(i=>i.id===last);
  const m=MATERI.find(i=>i.id===PEMBUKA.materi);
  return `<section class="hero">
    <div class="intro">
      <h1>Portal Informatika</h1>
      <p class="sub">Kelas ${ROM} Semester Genap</p>
      <p class="tag">${PEMBUKA.tagline}</p>
      <div class="ajak"><a class="btn utama" href="#/materi">Mulai belajar</a>${lanjut?`<a class="btn hantu" href="${href(lanjut.id)}" title="${esc(lanjut.title)}">Lanjutkan yang terakhir</a>`:''}</div>
    </div>
    <div class="main-kartu" data-k="${K}">
      <h2>${PEMBUKA.judul}</h2><p class="ket">${PEMBUKA.ajakan}</p>
      ${PEMBUKA.html}
      ${m?`<a class="dalami" href="${href(m.id)}">Dalami di materi ${esc(m.title)}</a>`:''}
    </div>
  </section>
  <h2 class="judul">Cara belajar mendalam</h2>
  <p class="lead">Tiga pengalaman belajar, dijalani dengan sadar, bermakna, dan gembira.</p>
  <ol class="tahap">${TAHAP.map(([n,s,a,t])=>`<li><h3>${n}</h3><p class="inti">${s}</p><p>${a}</p><p class="tanya">${t}</p></li>`).join('')}</ol>
  <h2 class="judul">Jelajahi topik</h2>
  <ul class="topik">${TOPIK.map(t=>{const n=hitung(t.list);return `<li><a href="#/materi/${t.id}"><b>${t.nama}</b><span>${t.ket}</span><small>${n} dari ${t.list.length} selesai</small><i class="bar"><i style="width:${n/t.list.length*100}%"></i></i></a></li>`}).join('')}
    <li class="tes"><a href="#/asesmen"><b>Asesmen</b><span>ASTS dan ASAS, dibuka dengan kode dari guru.</span></a></li></ul>
  <h2 class="judul">Cari materi</h2>
  <div class="tools"><input id="q" type="search" placeholder="Ketik topik yang dicari" aria-label="Cari materi"></div>
  <ul class="links" id="hasil" hidden></ul>`;
}
function bindHome(){
  PEMBUKA.mulai();
  const all=TOPIK.flatMap(t=>t.list.map(i=>({t,i})));
  $('#q').oninput=e=>{
    const q=e.target.value.trim().toLowerCase(), box=$('#hasil');
    box.hidden=!q; if(!q) return;
    const r=all.filter(({t,i})=>(i.code+' '+i.title+' '+i.tp+' '+t.nama).toLowerCase().includes(q)).slice(0,12);
    box.innerHTML=r.length?r.map(({t,i})=>`<li><a href="${href(i.id)}"><b>${esc(i.title)}</b><span>${t.nama}</span></a></li>`).join(''):'<li><a><b>Tidak ditemukan</b><span>Coba kata lain yang lebih pendek.</span></a></li>';
  };
}

/* ---------- Materi per topik ---------- */
function kartu(i){
  return `<li class="kartu${done[i.id]?' done':''}"><span class="code">${i.code}</span><h3>${esc(i.title)}</h3><p>${esc(i.tp)}</p>
  <div class="aksi"><a class="btn" href="${href(i.id)}">${i.code==='Proyek'||i.code==='Pameran'?'Buka proyek':'Buka materi'}</a>${i.audio?'<span class="au">ada audio</span>':''}
  <button type="button" class="mark" data-id="${i.id}" aria-pressed="${!!done[i.id]}" aria-label="Tandai selesai: ${esc(i.title)}" title="Tandai selesai">✓</button></div></li>`;
}
function materi(){
  const p=progress(), mb=Math.ceil(P.offline.bytes/1e6);
  return `<h1>Materi kelas ${ROM}</h1>
  <p class="lead">Pilih topik yang ingin kamu pelajari. Tekan tombol bulat setelah selesai; tandanya tersimpan di perangkat ini.</p>
  <div class="bar"><i id="pbar" style="width:${p.p}%"></i></div><p class="when" id="ptext">${p.n} dari ${p.t} selesai</p>
  <div class="tools" role="group" aria-label="Saring menurut topik"><button type="button" class="btn chip" data-f="" aria-pressed="true">Semua topik</button>${TOPIK.map(t=>`<button type="button" class="btn chip" data-f="${t.id}" aria-pressed="false">${t.nama}</button>`).join('')}</div>
  <div class="offline"><button type="button" class="btn" id="off">Simpan untuk tanpa internet</button><span id="offs">Sekitar ${mb} MB. Lakukan saat ada Wi-Fi.</span></div>
  ${TOPIK.map(t=>`<section class="kelompok" id="g-${t.id}" data-g="${t.id}"><h2>${t.nama}</h2><p class="lead">${t.ket}</p><ul class="kartu-kisi">${t.list.map(kartu).join('')}</ul></section>`).join('')}`;
}
function saring(f){
  $$('.chip').forEach(x=>x.setAttribute('aria-pressed',x.dataset.f===f));
  $$('.kelompok').forEach(s=>s.hidden=!!f&&s.dataset.g!==f);
}
function bindMateri(){
  $$('.mark').forEach(b=>b.onclick=()=>{
    const id=b.dataset.id; done=store.get(NS+'.done',{}); done[id]?delete done[id]:done[id]=1; store.set(NS+'.done',done);
    b.setAttribute('aria-pressed',!!done[id]); b.closest('.kartu').classList.toggle('done',!!done[id]);
    const p=progress(); $('#pbar').style.width=p.p+'%'; $('#ptext').textContent=p.n+' dari '+p.t+' selesai';
  });
  $$('.chip').forEach(c=>c.onclick=()=>saring(c.dataset.f));
  const btn=$('#off'), info=$('#offs');
  btn.onclick=async()=>{
    if(!('caches' in window)||!('serviceWorker' in navigator)){info.textContent='Peramban ini belum mendukung. Coba Chrome terbaru.';return}
    btn.disabled=true;
    const shell=['./','index.html','baca.html','assets/app.css','assets/app.js','assets/data.js','assets/logo.png','assets/fonts/jakarta.woff2','assets/fonts/mono.woff2'];
    const files=shell.concat(P.offline.files);
    try{
      const c=await caches.open('rb-isi-'+K); let n=0;
      for(const f of files){ const r=await fetch(f,{cache:'no-cache'}); if(!r.ok) throw new Error(f); await c.put(f,r); info.textContent='Menyimpan '+(++n)+' dari '+files.length+' berkas'; }
      info.textContent='Kelas '+ROM+' sudah bisa dibuka tanpa internet di perangkat ini.';
    }catch(e){ info.textContent='Belum tersimpan semua. Periksa koneksi atau ruang penyimpanan, lalu tekan lagi.'; btn.disabled=false; }
  };
}

/* ---------- Proyek, asesmen, sumber, tentang ---------- */
function proyek(){
  return `<h1>Proyek kokurikuler</h1><p class="lead">Kerjakan bersama kelompok. Setiap proyek menghubungkan materi Informatika dengan masalah nyata di sekolah dan sekitar.</p><ul class="grid">${S.filter(s=>s.type==='proyek').map(s=>`<li><div class="card"><h3>${esc(s.title)}</h3><p class="desc">${esc(s.desc)}</p>${s.dims?`<p class="desc">Dimensi: ${esc(s.dims)}</p>`:''}<a class="btn" href="${href(s.items[0].id)}">Buka proyek</a></div></li>`).join('')}</ul>`;
}
function asesmen(){
  return `<h1>Asesmen sumatif kelas ${ROM}</h1><p class="note">Soal terkunci. Guru memberikan kode akses saat asesmen dimulai. Pastikan baterai dan koneksi cukup sebelum mengerjakan, dan pakai perangkat yang sama sampai selesai.</p><ul class="grid">${S.filter(s=>s.type==='asesmen').map(s=>`<li><div class="card"><h3>${esc(s.title)}</h3><p class="desc">${esc(s.desc)}</p><a class="btn" href="${href(s.items[0].id)}">Masukkan kode ${s.items[0].code}</a></div></li>`).join('')}</ul>`;
}
const BOOK='https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/';
const SISWA={7:[['Buku Siswa Informatika kelas VII',BOOK+'BS_INFORMATIKA_VII.pdf'],['Buku elektronik Informatika kelas VII','https://static-sc.cloudapp.web.id/content/buku_elektronik_kurmer/buku/informatika7-v2/'],['Buku Koding dan Kecerdasan Artifisial kelas VII','https://buku.kemendikdasmen.go.id/katalog/koding-dan-kecerdasan-artifisial-untuk-smpmts-kelas-vii']],
8:[['Buku Siswa Informatika kelas VIII',BOOK+'Informatika_BS_KLS_VIII_Rev.pdf']],9:[['Buku Siswa Informatika kelas IX',BOOK+'Informatika_BS_KLS_IX_Rev.pdf']]}[K];
const GURUBK={7:[['Buku Panduan Guru kelas VII',BOOK+'BG_INFORMATIKA_VII.pdf'],['Panduan Guru Koding dan KA kelas 7',BOOK+'KKA_BG_KLS_7_.pdf']],8:[['Buku Panduan Guru kelas VIII',BOOK+'Informatika_BG_KLS_VIII_Rev.pdf']],9:[['Buku Panduan Guru kelas IX',BOOK+'Informatika_BG_KLS_IX_Rev.pdf']]}[K];
const SUMBER=[
['Buku teks',SISWA.concat([['Portal Buku Kemendikdasmen','https://buku.kemendikdasmen.go.id']])],
['Portal belajar resmi',[['Sumber belajar murid, Kemendikdasmen','https://murid.kemendikdasmen.go.id/sumber-belajar'],['Rumah Pendidikan, Ruang Murid','https://rumah.pendidikan.go.id/ruang/murid'],['Materi etika digital','https://murid.kemendikdasmen.go.id/sumber-belajar/sub-unit/3c695357-22da-42ef-912d-236e5babf1fb/materi/etika-digital-e860079b-d73f-431e-bb7a-7e7798d24b13']]],
['Latihan koding dan berpikir komputasional',[['Scratch','https://scratch.mit.edu'],['Blockly Games','https://blockly.games'],['CS Unplugged','https://www.csunplugged.org'],['Ozobot','https://ozobot.com'],['Sinau Koding','http://s.id/sinaukoding']]],
['Jelajah sains dan teknologi',[['PhET Interactive Simulations','https://phet.colorado.edu/'],['Khan Academy Indonesia','https://id.khanacademy.org/'],['Nova Labs','https://www.pbs.org/show/nova-labs/'],['BBC Technology','https://www.bbc.com/technology'],['Sketchfab, model 3D','https://sketchfab.com'],['Assemblr Edu','https://edu.assemblrworld.com/id']]],
['Kuis dan permainan',[['Wordwall','https://wordwall.net'],['Wayground','https://wayground.com/'],['ZEP Quiz','https://quiz.zep.us/en'],['Interacty','https://interacty.me/id'],['Game edukatif IFP','http://bit.ly/IFPGameEducatifKang_Eko']]],
['Untuk guru',[['Program semester genap kelas '+ROM,'program-semester.html']].concat(GURUBK,[['Naskah Pembelajaran Mendalam','https://drive.google.com/file/d/1uzf5TQGGHPIIbeoAn2SZSSMDpPK94jHf/view']])]];
function sumber(){
  return `<h1>Sumber belajar</h1><p class="lead">Tautan di luar portal dibuka di tab baru dan memerlukan internet.</p>`+SUMBER.map(([g,l])=>`<h2>${g}</h2><ul class="links">${l.map(([t,u])=>`<li><a href="${u}" target="_blank" rel="noopener"><b>${t}</b><span>${u}</span></a></li>`).join('')}</ul>`).join('');
}
function tentang(){
  return `<h1>Tentang portal</h1><p class="lead">Portal ini memuat materi ajar, proyek, dan asesmen mata pelajaran Informatika kelas ${ROM} (Fase D) untuk semester genap tahun pelajaran 2026/2027.</p>
  <h2>Penyusun</h2><p><b>Herman Jaya, S.Pd.</b><br>Guru SMP Negeri 4 Rantau Panjang<br>Desa Ketapang I, Kec. Rantau Panjang, Kab. Ogan Ilir, Sumatera Selatan</p>
  <h2>Cara memakai</h2><ol><li>Buka menu Materi, lalu pilih topik.</li><li>Baca tujuan pembelajaran, buka materi, coba ruang praktik dan latihannya.</li><li>Tandai selesai agar kemajuanmu terlihat.</li><li>Jika internet sering putus, tekan "Simpan untuk tanpa internet" saat ada Wi-Fi.</li></ol>
  <h2>Pasang di HP</h2><p>Buka portal di Chrome, tekan menu tiga titik, lalu pilih "Tambahkan ke layar utama". Di iPhone, pakai tombol Bagikan di Safari.</p>
  <h2>Privasi</h2><p>Portal tidak meminta akun. Tanda selesai dan jawaban latihan hanya tersimpan di perangkatmu sendiri.</p>`;
}

function render(){
  const [,raw='',sub]=location.hash.split('/'), pages={materi,proyek,asesmen,sumber,tentang}, page=pages[raw]?raw:'';
  $('#isi').innerHTML=(pages[page]||home)();
  $$('.tabs a').forEach(a=>{a.getAttribute('href')==='#/'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  const cur=$('.tabs [aria-current]'); if(cur){const n=cur.parentElement; n.scrollLeft=cur.offsetLeft-n.offsetLeft-16;}
  if(page==='materi') bindMateri(); else if(!page) bindHome();
  if(page==='materi'&&sub&&$('#g-'+sub)){saring(sub);}
  scrollTo(0,0);
}

/* ---------- Halaman baca ---------- */
function reader(){
  const id=new URLSearchParams(location.search).get('m');
  const list=TOPIK.flatMap(t=>t.list.map(i=>({...i,g:t.id}))), at=list.findIndex(i=>i.id===id);
  if(at<0){location.replace('index.html');return}
  const i=list[at], prev=list[at-1], next=list[at+1];
  document.title=i.title+' | Informatika kelas '+ROM;
  store.set(NS+'.last',id);
  $('#back').href='index.html#/materi/'+i.g;
  $('#name').textContent=i.title;
  $('#full').href='materi/'+id+'.html';
  const nav=(el,t)=>{t?el.href='baca.html?m='+t.id:el.hidden=true};
  nav($('#prev'),prev); nav($('#next'),next);
  const mk=$('#mk'), paint=()=>{mk.setAttribute('aria-pressed',!!done[id]);mk.textContent=done[id]?'✓ Selesai':'Tandai selesai';mk.classList.toggle('main',!done[id])};
  mk.onclick=()=>{done=store.get(NS+'.done',{});done[id]?delete done[id]:done[id]=1;store.set(NS+'.done',done);paint()}; paint();
  const f=$('#doc'); f.title=i.title; f.src='materi/'+id+'.html';
}

const tb=$('#theme');
if(tb) tb.onclick=()=>{const r=document.documentElement,dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;r.dataset.theme=dark?'light':'dark';try{localStorage.setItem(NS+'.theme',r.dataset.theme)}catch(e){}};
if(document.body.classList.contains('reader')) reader();
else { addEventListener('hashchange',()=>{if(location.hash!=='#isi')render()}); addEventListener('pageshow',e=>{if(e.persisted){done=store.get(NS+'.done',{});render()}}); render(); }
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
