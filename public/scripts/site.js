/* Central Fleet — public marketing site
   site.js
   Header, mobile nav, language switch, quote flow, VIN decoding, coverage map, portal panes, FAQ, timeline.
   Load order: i18n → data → site.js → login.js → signup.js */

(function(){
var I=window.__ICON__, T=window.__T__, $=function(s){return document.getElementById(s)};
var lang='en', t=T.en;
function fmt(s,o){return String(s).replace(/%(\w+)/g,function(m,k){return o&&o[k]!=null?o[k]:m})}

/* ── header, mobile nav, parallax ─────────── */
var hdr=$('hdr'), mcta=$('mcta'), burger=$('burger'), mnav=$('mnav'), heroph=$('heroph');
var root=document.documentElement;
function fitHeader(){
  if(innerWidth<=940){ root.classList.add('compact'); return; }
  root.classList.remove('compact'); root.classList.remove('tight');
  var hd=hdr.querySelector('.hd');
  var logo=hd.querySelector('.logo'), nav=hd.querySelector('.nav'), act=hd.querySelector('.hact');
  if(!nav||!act) return;
  /* measured, not estimated: with flex:0 0 auto on the three header
     blocks nothing shrinks, so a header that does not fit shows up as
     the action group running past the right edge (or the nav closing
     the gap on the logo). */
  function over(){
    var l=logo.getBoundingClientRect(), n=nav.getBoundingClientRect(), a=act.getBoundingClientRect();
    return a.right > innerWidth-20 || n.left < l.right+28;
  }
  if(!over()) return;
  /* first drop the secondary "Create account" link, only then collapse */
  root.classList.add('tight');
  if(over()) root.classList.add('compact');
}
addEventListener('resize',fitHeader);
function onScroll(){
  hdr.classList.toggle('stuck',scrollY>40);
  mcta.classList.toggle('on',scrollY>600);
  if(heroph&&scrollY<1100&&innerWidth>760) heroph.style.transform='translate3d(0,'+(scrollY*.12)+'px,0) scale(1.06)';
}
addEventListener('scroll',onScroll,{passive:true}); onScroll();
burger.addEventListener('click',function(){
  var on=mnav.classList.toggle('on');
  burger.classList.toggle('on',on); burger.setAttribute('aria-expanded',on);
  hdr.classList.toggle('stuck',on||scrollY>40);
});
mnav.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){
  mnav.classList.remove('on'); burger.classList.remove('on'); burger.setAttribute('aria-expanded','false');
})});

/* ── VIN (ISO 3779) ───────────────────────── */
var TR={A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9};
var WT=[8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];
var YR={A:2010,B:2011,C:2012,D:2013,E:2014,F:2015,G:2016,H:2017,J:2018,K:2019,L:2020,M:2021,N:2022,P:2023,R:2024,S:2025,T:2026,V:2027,W:2028,X:2029,Y:2030,'1':2001,'2':2002,'3':2003,'4':2004,'5':2005,'6':2006,'7':2007,'8':2008,'9':2009};
var WMI={'1FA':'Ford','1FB':'Ford','1FC':'Ford','1FD':'Ford','1FM':'Ford','1FT':'Ford','2FA':'Ford','2FM':'Ford','2FT':'Ford','3FA':'Ford','3FE':'Ford','3FT':'Ford','1LN':'Lincoln','2LM':'Lincoln','5LM':'Lincoln','5LT':'Lincoln',
'1G1':'Chevrolet','1GB':'Chevrolet','1GC':'Chevrolet','1GN':'Chevrolet','2G1':'Chevrolet','2GN':'Chevrolet','3G1':'Chevrolet','3GC':'Chevrolet','3GN':'Chevrolet','KL7':'Chevrolet','1GK':'GMC','1GT':'GMC','2GK':'GMC','2GT':'GMC','3GT':'GMC',
'1G6':'Cadillac','1GY':'Cadillac','1G4':'Buick','2G4':'Buick','3G5':'Buick','KL4':'Buick',
'1C3':'Chrysler','2C3':'Chrysler','2C4':'Chrysler','3C3':'Chrysler','3C4':'Chrysler','1C4':'Jeep','1J4':'Jeep','1J8':'Jeep','1C6':'Ram','3C6':'Ram',
'1HG':'Honda','2HG':'Honda','2HJ':'Honda','2HK':'Honda','5FN':'Honda','5FP':'Honda','JHM':'Honda','SHH':'Honda','19U':'Acura','JH4':'Acura','5J8':'Acura',
'2T1':'Toyota','2T3':'Toyota','4T1':'Toyota','4T3':'Toyota','5TD':'Toyota','5TF':'Toyota','JTD':'Toyota','JTE':'Toyota','JTM':'Toyota','JTH':'Lexus','JTJ':'Lexus','58A':'Lexus',
'1N4':'Nissan','1N6':'Nissan','3N1':'Nissan','5N1':'Nissan','JN1':'Nissan','JN6':'Nissan','JN8':'Nissan','JN3':'Infiniti','5N3':'Infiniti',
'KMH':'Hyundai','KM8':'Hyundai','5NP':'Hyundai','5NM':'Hyundai','KNA':'Kia','KND':'Kia','KNE':'Kia','KNM':'Kia','5XY':'Kia','3KP':'Kia',
'WBA':'BMW','WBS':'BMW','WBY':'BMW','4US':'BMW','5UX':'BMW','WDC':'Mercedes-Benz','WDD':'Mercedes-Benz','WD3':'Mercedes-Benz','W1K':'Mercedes-Benz','W1N':'Mercedes-Benz','4JG':'Mercedes-Benz',
'WVW':'Volkswagen','1VW':'Volkswagen','3VW':'Volkswagen','WV1':'Volkswagen','WV2':'Volkswagen','WAU':'Audi','WA1':'Audi','TRU':'Audi','WP0':'Porsche','WP1':'Porsche',
'JM1':'Mazda','JM3':'Mazda','3MZ':'Mazda','4F2':'Mazda','JF1':'Subaru','JF2':'Subaru','4S3':'Subaru','4S4':'Subaru','JA4':'Mitsubishi','ML3':'Mitsubishi',
'5YJ':'Tesla','7SA':'Tesla','7G2':'Tesla','LRW':'Tesla','SAJ':'Jaguar','SAL':'Land Rover','YV1':'Volvo','YV4':'Volvo','LVY':'Volvo',
'1FU':'Freightliner','3AK':'Freightliner','2NK':'Kenworth','1XK':'Kenworth','1XP':'Peterbilt'};

function decodeVIN(v){
  v=(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(v.length<17) return {st:'short'};
  if(/[IOQ]/.test(v)) return {st:'bad'};
  var sum=0;
  for(var i=0;i<17;i++){var c=v[i];sum+=(/\d/.test(c)?+c:TR[c])*WT[i];}
  var r=sum%11, chk=(r===10?'X':String(r));
  var make=WMI[v.slice(0,3)]||null, year=YR[v[9]]||null;
  return {st:(v[8]===chk?'ok':'check'),vin:v,make:make,year:year};
}
function vlabel(v){var b=[v.year,v.make,v.model].filter(Boolean);return b.length?b.join(' '):t.vehicle}

/* ── quote flow ───────────────────────────── */
var STAGE_OF={1:0,2:1,3:1,4:2,5:3,6:3};
var Q={step:1,dir:1,pick:'',drop:'',veh:[],draft:null,type:'Open',name:'',company:'',email:'',phone:'',notes:''};
var qb=$('qbody'), rail=$('rail');
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function blank(){return {vin:'',year:'',make:'',model:'',running:null,manual:false,state:null}}

function buildRail(){
  rail.innerHTML='<div class="bars">'+t.stages.map(function(){return '<i></i>'}).join('')+
    '</div><div class="labs">'+t.stages.map(function(s){return '<span>'+s+'</span>'}).join('')+'</div>';
}
function paintRail(){
  var cur=STAGE_OF[Q.step];
  var bars=rail.querySelector('.bars').children, labs=rail.querySelector('.labs').children;
  for(var i=0;i<t.stages.length;i++){
    var c=(i<cur?'pass':i===cur?'cur':''); bars[i].className=c; labs[i].className=c;
  }
}
function opt(){return ' <span class="opt">'+t.optional+'</span>'}

/* ── Google Places on quote route fields ── */
var __cfMapsCbs=null;
function loadGooglePlaces(done){
  if(window.google&&google.maps&&google.maps.places){ done(); return; }
  if(__cfMapsCbs){ __cfMapsCbs.push(done); return; }
  __cfMapsCbs=[done];
  fetch('/api/public/maps-key',{credentials:'same-origin'})
    .then(function(r){ return r.json(); })
    .then(function(cfg){
      if(!cfg||!cfg.key){ __cfMapsCbs=null; return; }
      if(window.google&&google.maps&&google.maps.places){
        var ready=__cfMapsCbs||[]; __cfMapsCbs=null;
        ready.forEach(function(fn){ try{fn()}catch(e){} });
        return;
      }
      var existing=document.getElementById('cf-gmaps');
      if(existing){
        existing.addEventListener('load',function(){
          var ready=__cfMapsCbs||[]; __cfMapsCbs=null;
          ready.forEach(function(fn){ try{fn()}catch(e){} });
        });
        return;
      }
      var s=document.createElement('script');
      s.id='cf-gmaps';
      s.async=true;
      s.src='https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(cfg.key)+'&libraries=places&v=weekly';
      s.onload=function(){
        var ready=__cfMapsCbs||[]; __cfMapsCbs=null;
        ready.forEach(function(fn){ try{fn()}catch(e){} });
      };
      s.onerror=function(){ __cfMapsCbs=null; };
      document.head.appendChild(s);
    })
    .catch(function(){ __cfMapsCbs=null; });
}
function attachQuotePlaces(input, key){
  if(!input||input.__cfAc||!(window.google&&google.maps&&google.maps.places)) return;
  try{
    var ac=new google.maps.places.Autocomplete(input,{
      types:['geocode'],
      componentRestrictions:{country:['ca','us']},
      fields:['formatted_address','address_components','geometry','name','place_id']
    });
    input.__cfAc=ac;
    ac.addListener('place_changed',function(){
      var place=ac.getPlace();
      if(!place) return;
      var value=place.formatted_address||place.name||input.value;
      input.value=value;
      Q[key]=value;
      input.classList.remove('bad');
    });
    /* Keep dropdown above the quote card */
    var bump=function(){
      document.querySelectorAll('.pac-container').forEach(function(el){
        el.style.zIndex='99999';
      });
    };
    input.addEventListener('focus',bump);
    input.addEventListener('input',bump);
  }catch(err){
    if(window.console&&console.warn) console.warn('[Central Fleet] Places attach failed', err);
  }
}
function wireQuotePlaces(){
  loadGooglePlaces(function(){
    attachQuotePlaces($('q_pick'),'pick');
    attachQuotePlaces($('q_drop'),'drop');
  });
}

function s1(){return ''+
'<h3>'+t.s1h+'</h3><p class="sub">'+t.s1s+'</p>'+
'<div class="fg"><label for="q_pick">'+t.f_pick+'</label><input id="q_pick" class="inp" placeholder="'+t.ph_pick+'" value="'+esc(Q.pick)+'" autocomplete="off"></div>'+
'<div class="fg"><label for="q_drop">'+t.f_drop+'</label><input id="q_drop" class="inp" placeholder="'+t.ph_drop+'" value="'+esc(Q.drop)+'" autocomplete="off"></div>'+
'<div class="qnav"><button class="btn btn-g btn-lg" id="n1" type="button">'+t.cont+' '+I.arrow+'</button></div>';}

function s2(){
  var d=Q.draft, man=d.manual, found=(d.state==='ok'||d.state==='check');
  return ''+
  '<h3>'+t.s2h+'</h3><p class="sub">'+(Q.veh.length?fmt(t.s2s_n,{n:Q.veh.length+1})+' ':'')+t.s2s+'</p>'+
  (man?'':
   '<div class="fg"><label for="q_vin">'+t.f_vin+'</label><div class="vinwrap">'+
   '<input id="q_vin" class="inp" maxlength="17" placeholder="1GCUYDED9NZ123456" value="'+esc(d.vin)+'" autocomplete="off" spellcheck="false">'+
   '<span class="vinstate" id="q_vs"></span></div>'+
   '<div class="help" id="q_help">'+t.vinhelp+' <a href="#" id="q_man">'+t.vinman+'</a></div></div>'+
   (found?'<div class="vfound" id="q_found"><span class="tk">'+I.tick+'</span><div><div class="lbl">'+esc(vlabel(d))+'</div>'+
     '<div class="sm">'+(d.state==='check'?t.vin_soft:t.vin_ok)+'</div></div>'+
     '<button type="button" id="q_edit">'+t.edit+'</button></div>':'')
  )+
  (man||found?
   '<div class="row2" style="margin-top:'+(man?'0':'16px')+'">'+
     '<div class="fg"><label for="q_year">'+t.f_year+'</label><input id="q_year" class="inp" placeholder="2024" value="'+esc(d.year)+'" inputmode="numeric"></div>'+
     '<div class="fg"><label for="q_make">'+t.f_make+'</label><input id="q_make" class="inp" placeholder="Chevrolet" value="'+esc(d.make)+'"></div>'+
   '</div>'+
   '<div class="fg"><label for="q_model">'+t.f_model+'</label><input id="q_model" class="inp" placeholder="Silverado" value="'+esc(d.model)+'"></div>'
  :'')+
  '<div class="fg"><label>'+t.f_run+'</label><div class="seg" id="q_run">'+
    '<button type="button" data-v="1" class="'+(d.running===true?'on':'')+'">'+t.yes+'</button>'+
    '<button type="button" data-v="0" class="'+(d.running===false?'on':'')+'">'+t.no+'</button></div></div>'+
  '<div class="fg"><label>'+t.f_type+'</label><div class="seg" id="q_type">'+
    '<button type="button" data-v="Open" class="'+(Q.type==='Open'?'on':'')+'">'+t.t_open+'</button>'+
    '<button type="button" data-v="Enclosed" class="'+(Q.type==='Enclosed'?'on':'')+'">'+t.t_enc+'</button></div></div>'+
  '<div class="qnav"><button class="btn btn-line btn-lg back" id="b2" type="button">'+I.back+'</button>'+
  '<button class="btn btn-g btn-lg" id="n2" type="button">'+t.cont+' '+I.arrow+'</button></div>';
}

function s3(){return ''+
'<h3>'+t.s3h+'</h3><p class="sub">'+t.s3s+'</p>'+
'<div class="vlist">'+Q.veh.map(function(v,i){
  return '<div class="vrow"><span class="n">'+(i+1)+'</span><div><div class="tt">'+esc(vlabel(v))+'</div>'+
  (v.vin?'<div class="v">'+esc(v.vin)+'</div>':'')+'</div>'+
  (Q.veh.length>1?'<button class="x" type="button" data-i="'+i+'" aria-label="'+t.rmv+' '+(i+1)+'">'+I.x+'</button>':'')+'</div>';
}).join('')+'</div>'+
'<button class="btn btn-line btn-lg btn-full" id="addv" type="button">'+I.plus+' '+t.addv+'</button>'+
'<div class="qnav"><button class="btn btn-line btn-lg back" id="b3" type="button">'+I.back+'</button>'+
'<button class="btn btn-g btn-lg" id="n3" type="button">'+t.cont+' '+I.arrow+'</button></div>';}

function s4(){return ''+
'<h3>'+t.s4h+'</h3><p class="sub">'+t.s4s+'</p>'+
'<div class="fg"><label for="q_name">'+t.f_name+'</label><input id="q_name" class="inp" value="'+esc(Q.name)+'"></div>'+
'<div class="fg"><label for="q_company">'+t.f_co+opt()+'</label><input id="q_company" class="inp" value="'+esc(Q.company)+'"></div>'+
'<div class="row2"><div class="fg"><label for="q_email">'+t.f_email+'</label><input id="q_email" class="inp" type="email" value="'+esc(Q.email)+'"></div>'+
'<div class="fg"><label for="q_phone">'+t.f_phone+'</label><input id="q_phone" class="inp" type="tel" placeholder="(514) 555-0123" value="'+esc(Q.phone)+'"></div></div>'+
'<div class="fg"><label for="q_notes">'+t.f_notes+opt()+'</label><textarea id="q_notes" class="inp" placeholder="'+t.ph_notes+'">'+esc(Q.notes)+'</textarea></div>'+
'<div class="qnav"><button class="btn btn-line btn-lg back" id="b4" type="button">'+I.back+'</button>'+
'<button class="btn btn-g btn-lg" id="n4" type="button">'+t.review+' '+I.arrow+'</button></div>';}

function s5(){
  function rr(k,v,step){return '<div class="rr"><span class="rk">'+k+'</span><span class="rv">'+v+'</span>'+
    (step?'<button class="edit" type="button" data-go="'+step+'">'+t.edit+'</button>':'')+'</div>';}
  var vl=Q.veh.map(function(v){
    return esc(vlabel(v))+(v.vin?'<br><span class="mono">'+esc(v.vin)+'</span>':'')+
    (v.running===false?'<br><span style="font-weight:400;color:var(--slate)">'+t.nonrun+'</span>':'');
  }).join('<br><br>');
  return ''+
  '<h3>'+t.s5h+'</h3><p class="sub">'+t.s5s+'</p>'+
  '<div class="rev">'+rr(t.r_pick,esc(Q.pick),1)+rr(t.r_drop,esc(Q.drop),1)+
    rr(Q.veh.length>1?t.r_vehs:t.r_veh,vl,2)+
    rr(t.r_type,Q.type==='Open'?t.t_open:t.t_enc,2)+
    rr(t.r_contact,esc(Q.name)+'<br><span style="font-weight:400;color:var(--slate)">'+esc(Q.email)+'</span>',4)+'</div>'+
  '<div class="qnav"><button class="btn btn-line btn-lg back" id="b5" type="button">'+I.back+'</button>'+
  '<button class="btn btn-g btn-lg" id="n5" type="button">'+t.submit+'</button></div>'+
  '<p class="qfoot">'+t.nofine+'</p>';
}
function s6(){return '<div class="qdone"><div class="ck">'+I.big+'</div><h3>'+t.doneh+'</h3>'+
'<p>'+t.donep+'</p><button class="btn btn-line" id="again" type="button" style="margin-top:26px">'+t.again+'</button></div>';}

var TPL={1:s1,2:s2,3:s3,4:s4,5:s5,6:s6};
function go(n){Q.dir=n>Q.step?1:-1;Q.step=n;render()}
function render(){
  paintRail();
  var el=document.createElement('div');
  el.className='qstep '+(Q.dir>0?'slide-in':'slide-back');
  el.innerHTML=TPL[Q.step]();
  qb.innerHTML=''; qb.appendChild(el); bind();
}
function val(id){var e=$(id);return e?e.value.trim():''}
function req(p){var bad=null;p.forEach(function(x){var e=$(x[0]);if(!e)return;
  var ok=x[1](e.value||'');e.classList.toggle('bad',!ok);if(!ok&&!bad)bad=e});
  if(bad)bad.focus(); return !bad}
var ne=function(x){return x.trim().length>0};

function bind(){
  var s=Q.step;
  if(s===1){
    wireQuotePlaces();
    ['pick','drop'].forEach(function(k){var e=$('q_'+k);
      e.addEventListener('input',function(){Q[k]=e.value;e.classList.remove('bad')});
      e.addEventListener('keydown',function(ev){
        if(ev.key!=='Enter') return;
        /* Let Google Places consume Enter when the dropdown is open */
        var pac=document.querySelector('.pac-container');
        if(pac && pac.style.display!=='none' && pac.offsetParent!==null){
          ev.preventDefault();
          return;
        }
        $('n1').click();
      });
    });
    $('n1').addEventListener('click',function(){
      if(!req([['q_pick',ne],['q_drop',ne]]))return;
      Q.pick=val('q_pick');Q.drop=val('q_drop');
      if(!Q.draft)Q.draft=blank(); go(2);
    });
  }
  if(s===2){
    var d=Q.draft, vin=$('q_vin'), vs=$('q_vs'), help=$('q_help'), tm=null;
    function wireMan(){var m=$('q_man'); if(m) m.addEventListener('click',function(e){
      e.preventDefault(); d.manual=true; d.state=null; render();});}
    if(vin){
      vin.addEventListener('input',function(){
        vin.value=vin.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,17);
        d.vin=vin.value; vin.classList.remove('bad'); clearTimeout(tm); vs.innerHTML='';
        if(d.vin.length<17){ d.state=null; help.className='help';
          help.innerHTML=(d.vin?fmt(t.vin_count,{a:d.vin.length}):t.vinhelp)+' <a href="#" id="q_man">'+t.vinman+'</a>';
          wireMan(); return; }
        vs.innerHTML='<span class="spin"></span>';
        tm=setTimeout(function(){
          var r=decodeVIN(d.vin); vs.innerHTML='';
          if(r.st==='bad'){ d.state='bad'; vin.classList.add('bad'); help.className='help err';
            help.innerHTML=t.vin_bad+' <a href="#" id="q_man">'+t.vinman+'</a>'; wireMan(); return; }
          d.state=r.st;
          d.year=d.year||(r.year?String(r.year):''); d.make=d.make||(r.make||''); render();
        },560);
      });
      wireMan();
      if(d.vin.length===17&&!d.state) vin.dispatchEvent(new Event('input'));
    }
    var ed=$('q_edit'); if(ed) ed.addEventListener('click',function(){d.manual=true;render()});
    ['year','make','model'].forEach(function(k){var e=$('q_'+k); if(!e)return;
      e.addEventListener('input',function(){d[k]=e.value;e.classList.remove('bad');
        var l=document.querySelector('.vfound .lbl'); if(l) l.textContent=vlabel(d);})});
    $('q_run').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
      d.running=b.dataset.v==='1';
      [].forEach.call(this.children,function(c){c.classList.toggle('on',c===b)})});
    $('q_type').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
      Q.type=b.dataset.v;
      [].forEach.call(this.children,function(c){c.classList.toggle('on',c===b)})});
    $('b2').addEventListener('click',function(){go(Q.veh.length?3:1)});
    $('n2').addEventListener('click',function(){
      var have=d.state==='ok'||d.state==='check';
      if(!have&&!d.manual){
        if(!req([['q_vin',function(x){return x.length===17}]])){
          $('q_help').className='help err';
          $('q_help').innerHTML=t.vin_need+' <a href="#" id="q_man">'+t.vin_need2+'</a>.'; wireMan(); return;
        }
      }
      if(d.manual||have){
        if(!req([['q_year',ne],['q_make',ne],['q_model',ne]]))return;
        d.year=val('q_year');d.make=val('q_make');d.model=val('q_model');
      }
      if(d.running===null) d.running=true;
      Q.veh.push(d); Q.draft=null; go(3);
    });
  }
  if(s===3){
    qb.querySelectorAll('.vrow .x').forEach(function(b){
      b.addEventListener('click',function(){Q.veh.splice(+b.dataset.i,1);render()})});
    $('addv').addEventListener('click',function(){Q.draft=blank();go(2)});
    $('b3').addEventListener('click',function(){Q.draft=Q.veh.pop()||blank();go(2)});
    $('n3').addEventListener('click',function(){go(4)});
  }
  if(s===4){
    ['name','company','email','phone','notes'].forEach(function(k){var e=$('q_'+k);
      e.addEventListener('input',function(){Q[k]=e.value;e.classList.remove('bad')})});
    $('b4').addEventListener('click',function(){go(3)});
    $('n4').addEventListener('click',function(){
      if(!req([['q_name',function(x){return x.trim().length>1}],
               ['q_email',function(x){return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.trim())}],
               ['q_phone',function(x){return x.replace(/\D/g,'').length>=10}]]))return;
      ['name','company','email','phone','notes'].forEach(function(k){Q[k]=val('q_'+k)});
      go(5);
    });
  }
  if(s===5){
    qb.querySelectorAll('.edit').forEach(function(b){b.addEventListener('click',function(){
      var g=+b.dataset.go; if(g===2)Q.draft=Q.veh.pop()||blank(); go(g);})});
    $('b5').addEventListener('click',function(){go(4)});
    $('n5').addEventListener('click',function(){
      var btn=$('n5'), label=btn.querySelector('span')||btn, was=label.textContent;
      btn.setAttribute('aria-busy','true');
      submitQuote(quotePayload()).then(function(r){
        btn.removeAttribute('aria-busy'); label.textContent=was;
        go(6);              /* confirmation state */
      });
    });
  }
  if(s===6){
    $('again').addEventListener('click',function(){
      Q={step:1,dir:1,pick:'',drop:'',veh:[],draft:null,type:'Open',
         name:Q.name,company:Q.company,email:Q.email,phone:Q.phone,notes:''}; go(1);});
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   QUOTE SUBMISSION — INTEGRATION POINT
   ───────────────────────────────────────────────────────────────────────
   quotePayload() is the exact object the finished form holds. It is built
   from the same state the review step renders, so what the customer
   confirmed is what gets sent.

   submitQuote() IS NOT CONNECTED. It resolves immediately so the
   confirmation state still shows. Replace its body with a call to the
   existing Central Fleet quote-creation endpoint — see INTEGRATION.md §2.
   Do not invent a new quote store; use the one the application already has.
   ═══════════════════════════════════════════════════════════════════════ */
function quotePayload(){
  return {
    pickup_location:   Q.pick,
    delivery_location: Q.drop,
    transport_type:    Q.type,                 /* 'Open' | 'Enclosed' */
    vehicles: Q.veh.map(function(v){
      return {
        vin:            v.vin || null,         /* 17 chars, or null when entered manually */
        year:           v.year || null,
        make:           v.make || null,
        model:          v.model || null,
        running_status: v.running,             /* true | false | null */
        vin_decoded:    v.state === 'ok',      /* check digit valid */
        entered_manually: !!v.manual
      };
    }),
    contact_name: Q.name,
    company:      Q.company,                   /* optional */
    email:        Q.email,
    phone:        Q.phone,
    notes:        Q.notes,                     /* optional */
    language:     document.documentElement.lang.slice(0,2) === 'fr' ? 'fr' : 'en',
    source:       'public-website'
  };
}
function parseLocation(location){
  var parts = String(location || '').split(',').map(function(p){ return p.trim(); }).filter(Boolean);
  var zip = '', state = '', city = '';
  for (var i = parts.length - 1; i >= 0; i--) {
    var part = parts[i];
    var canadianPostalMatch = part.match(/([A-Z]{2})\s+([A-Z]\d[A-Z](?:\s+\d[A-Z]\d)?)/i);
    if (canadianPostalMatch && !state && !zip) {
      state = canadianPostalMatch[1].toUpperCase();
      zip = canadianPostalMatch[2].toUpperCase();
      continue;
    }
    var usZipMatch = part.match(/([A-Z]{2})\s+(\d{5}(?:-\d{4})?)/i);
    if (usZipMatch && !state && !zip) {
      state = usZipMatch[1].toUpperCase();
      zip = usZipMatch[2];
      continue;
    }
    var standalonePostalMatch = part.match(/^([A-Z]\d[A-Z](?:\s+\d[A-Z]\d)?|\d{5}(?:-\d{4})?)$/i);
    if (standalonePostalMatch && !zip) {
      zip = standalonePostalMatch[1].toUpperCase();
      continue;
    }
    if (/^[A-Z]{2}$/i.test(part) && !state) {
      state = part.toUpperCase();
      continue;
    }
    if (!city && i > 0) city = part;
  }
  return {
    address: parts[0] || location || '',
    city: city || parts[1] || '',
    state: state || '',
    zip: zip || ''
  };
}
function submitQuote(payload){
  var nameParts = String(payload.contact_name || '').trim().split(/\s+/).filter(Boolean);
  var firstName = nameParts[0] || '';
  var lastName = nameParts.slice(1).join(' ') || firstName || 'Customer';
  var pickup = parseLocation(payload.pickup_location);
  var delivery = parseLocation(payload.delivery_location);
  var transport = String(payload.transport_type || 'Open').toLowerCase() === 'enclosed' ? 'enclosed' : 'open';
  var body = {
    firstName: firstName,
    lastName: lastName,
    email: payload.email,
    phone: payload.phone || '',
    company: payload.company || 'Individual',
    pickup_address: pickup.address,
    pickup_city: pickup.city,
    pickup_state: pickup.state,
    pickup_zip: pickup.zip,
    delivery_address: delivery.address,
    delivery_city: delivery.city,
    delivery_state: delivery.state,
    delivery_zip: delivery.zip,
    special_instructions: payload.notes || '',
    vehicles: (payload.vehicles || []).map(function(v){
      return {
        vin: v.vin || undefined,
        year: parseInt(v.year, 10) || new Date().getFullYear(),
        make: v.make || 'Unknown',
        model: v.model || 'Unknown',
        type: '',
        condition: v.running_status === false ? 'non-running' : 'running',
        transport_type: transport
      };
    })
  };
  return fetch('/api/quotes/anonymous', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body)
  }).then(function(r){
    return r.json().then(function(data){
      if (r.ok && data.success) return { ok: true };
      return { ok: false, reason: 'server' };
    }).catch(function(){
      return { ok: false, reason: 'server' };
    });
  }).catch(function(){ return { ok: false, reason: 'server' }; });
}

/* ── coverage map: labelled markets only ── */
var PRIMARY=['Vancouver','Calgary','Edmonton','Winnipeg','Toronto','Ottawa','Montréal','Québec','Halifax',"St. John's"];
var SECONDARY=['Saskatoon','Regina','Thunder Bay','London','Windsor','Moncton'];
var CHIPS_ONLY=['Mississauga','Laval','Fredericton','Charlottetown'];
var LANES=[['Vancouver','Calgary'],['Calgary','Edmonton'],['Calgary','Regina'],['Regina','Winnipeg'],
           ['Winnipeg','Thunder Bay'],['Thunder Bay','Toronto'],['Toronto','London'],['London','Windsor'],
           ['Toronto','Ottawa'],['Ottawa','Montréal'],['Montréal','Québec'],['Montréal','Moncton'],['Moncton','Halifax']];
var LPOS={'Vancouver':[-11,4,'end'],'Calgary':[-2,24,'middle'],'Edmonton':[0,-12,'middle'],
  'Saskatoon':[0,-12,'middle'],'Regina':[-2,24,'middle'],'Winnipeg':[-2,24,'middle'],
  'Thunder Bay':[6,24,'middle'],'Toronto':[3,23,'start'],'Mississauga':[-10,-8,'end'],
  'London':[-11,7,'end'],'Windsor':[-11,21,'end'],'Ottawa':[-11,-3,'end'],
  'Montréal':[12,19,'start'],'Laval':[11,-6,'start'],'Québec':[11,-10,'start'],
  'Moncton':[11,-8,'start'],'Fredericton':[-11,2,'end'],'Charlottetown':[12,-10,'start'],
  'Halifax':[12,14,'start'],"St. John's":[12,-8,'start']};
var mapDrawn=false, mapObs=null;
function pinPath(x,y){ // teardrop pin, tip at (x,y)
  var r=4.6, h=12.4;
  return 'M'+x+','+y+' c-'+(r*1.1)+',-'+(h*0.42)+' -'+r+',-'+(h*0.5)+' -'+r+',-'+(h*0.62)+
         ' a'+r+','+r+' 0 1,1 '+(r*2)+',0 c0,'+(h*0.12)+' '+(r*0.1)+','+(h*0.2)+' -'+r+','+h+'Z';
}
function buildMap(){
  var M=window.__MAP__, P=M.pts, svg=$('map');
  var h='';
  M.terr.forEach(function(p){h+='<path class="terr" d="'+p.d+'"/>'});
  M.prov.forEach(function(p){h+='<path class="prov" d="'+p.d+'"><title>'+p.n+'</title></path>'});
  var NUDGE={QC:[6,74],ON:[-14,-10],NL:[26,26],BC:[-4,10],AB:[0,0],SK:[0,0],MB:[0,4],NB:[-16,-6],NS:[12,10],PE:[16,-12]};
  var SKIPCODE={NB:1,NS:1,PE:1};
  Object.keys(M.anchors||{}).forEach(function(code){
    if(SKIPCODE[code]) return;
    var p=M.anchors[code], n=NUDGE[code]||[0,0];
    h+='<text class="pcode" x="'+(p[0]+n[0])+'" y="'+(p[1]+n[1])+'" text-anchor="middle">'+code+'</text>';
  });
  var paths=[];
  LANES.forEach(function(l){
    var a=P[l[0]],b=P[l[1]]; if(!a||!b)return;
    var mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2-Math.abs(b[0]-a[0])*.15;
    paths.push('M'+a[0]+','+a[1]+' Q'+mx.toFixed(1)+','+my.toFixed(1)+' '+b[0]+','+b[1]);
  });
  h+=paths.map(function(d,i){return '<path class="route" data-i="'+i+'" d="'+d+'"/>'}).join('');
  var M5={'Vancouver':1,'Calgary':1,'Winnipeg':1,'Toronto':1,'Halifax':1};
  function marker(name,sec){
    var p=P[name], L=LPOS[name]; if(!p||!L) return '';
    return '<g class="mkt'+(sec?' sec':'')+(M5[name]?' m5':'')+'">'+
      '<path class="pin" d="'+pinPath(p[0],p[1])+'"/>'+
      '<circle class="pinhole" cx="'+p[0]+'" cy="'+(p[1]-9.3).toFixed(1)+'" r="1.7"/>'+
      '<text class="clab" x="'+(p[0]+L[0])+'" y="'+(p[1]+L[1])+'" text-anchor="'+L[2]+'">'+name+'</text></g>';
  }
  SECONDARY.forEach(function(n){h+=marker(n,true)});
  PRIMARY.forEach(function(n){h+=marker(n,false)});
  svg.innerHTML='<g id="mg">'+h+'</g>';
  var g=svg.querySelector('#mg'), bb=g.getBBox(), pad=14;
  svg.setAttribute('viewBox',(bb.x-pad)+' '+(bb.y-pad)+' '+(bb.width+pad*2)+' '+(bb.height+pad*2));
  var rs=svg.querySelectorAll('.route');
  rs.forEach(function(p){var L=p.getTotalLength();p.style.strokeDasharray=L;p.style.strokeDashoffset=mapDrawn?0:L});
  if(mapObs) mapObs.disconnect();
  if(!mapDrawn){
    mapObs=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting||mapDrawn)return; mapDrawn=true;
      rs.forEach(function(p,i){p.style.transition='stroke-dashoffset 1.4s cubic-bezier(.4,0,.2,1) '+(i*.09)+'s';
        p.style.strokeDashoffset=0;});
    })},{threshold:.25});
    mapObs.observe(svg);
  }
  $('chips').innerHTML=PRIMARY.concat(SECONDARY).concat(CHIPS_ONLY).map(function(n){return '<span>'+n+'</span>'}).join('');
}

/* ── portal panes ─────────────────────────── */
var PKEYS=['quotes','active','detail','docs'], pcur='quotes';
function paneHTML(k){
  var head,body;
  if(k==='quotes'){
    head=[t.ptabs[0],fmt(t.p_open,{n:3})];
    body=[['CF-Q-2026-118','Mississauga, ON &rarr; Laval, QC','wait',t.st_wait],
          ['CF-Q-2026-117','Guelph, ON &rarr; Oakville, ON','wait',t.st_wait],
          ['CF-Q-2026-115','Hawkesbury, ON &rarr; Terrebonne, QC &middot; '+fmt(t.p_units,{n:4}),'live',t.st_appr],
          ['CF-Q-2026-109','Wawa, ON &rarr; Elmsdale, NS','done',t.st_exp]]
      .map(function(r){return '<div class="orow"><div><div class="id">'+r[0]+'</div><div class="tt">'+r[1]+'</div></div><span class="pill '+r[2]+'">'+r[3]+'</span></div>'}).join('');
  } else if(k==='active'){
    head=[t.ptabs[1],fmt(t.p_transit,{n:2})];
    body=[['CF-2026-206','Mississauga, ON &rarr; Laval, QC','live',t.st_live],
          ['CF-2026-204','La Sarre, QC &rarr; Pincourt, QC &middot; '+fmt(t.p_units,{n:2}),'live',t.st_live],
          ['CF-2026-201','Grand-Sault, NB &rarr; Chicoutimi, QC','wait',t.st_sched],
          ['CF-2026-198','Guelph, ON &rarr; Oakville, ON','done',t.st_done]]
      .map(function(r){return '<div class="orow"><div><div class="id">'+r[0]+'</div><div class="tt">'+r[1]+'</div></div><span class="pill '+r[2]+'">'+r[3]+'</span></div>'}).join('');
  } else if(k==='detail'){
    head=['CF-2026-206','2022 Chevrolet Silverado'];
    body='<div class="tl">'+t.tl.map(function(r,i){
      return '<div class="tli'+(i<4?' ok':'')+'"><span class="mk"><i></i></span><div><div class="tx">'+r[0]+'</div><div class="dt">'+r[1]+'</div></div></div>';
    }).join('')+'</div>';
  } else {
    head=[t.ptabs[3],'CF-2026-198'];
    body=t.docs.map(function(d){
      return '<div class="docr"><span class="ic">'+I[d[0]]+'</span><span>'+d[1]+'</span><span class="sz">'+d[2]+'</span></div>';
    }).join('');
  }
  return '<div class="ppane"><div class="ptitle"><h4>'+head[0]+'</h4><span class="meta">'+head[1]+'</span></div>'+body+'</div>';
}
function buildPortal(){
  var tabs=$('ptabs');
  tabs.innerHTML=PKEYS.map(function(k,i){
    return '<button type="button" role="tab" id="ptab_'+k+'" aria-controls="ppane" aria-selected="'+(k===pcur?'true':'false')+
      '" tabindex="'+(k===pcur?'0':'-1')+'" data-k="'+k+'" class="'+(k===pcur?'on':'')+'">'+t.ptabs[i]+'</button>'}).join('');
  $('ppane').innerHTML=paneHTML(pcur);
}
document.addEventListener('click',function(e){
  var b=e.target.closest('#ptabs button'); if(!b)return;
  pcur=b.dataset.k;
  [].forEach.call(b.parentElement.children,function(c){c.classList.toggle('on',c===b)});
  $('ppane').innerHTML=paneHTML(pcur);
});

/* ── faq ──────────────────────────────────── */
function buildFaq(){
  $('faqs').innerHTML=t.faq.map(function(q,i){
    var bid='faq_q'+i, pid='faq_a'+i;
    return '<div class="acc">'+
      '<button type="button" id="'+bid+'" aria-expanded="false" aria-controls="'+pid+'">'+q[0]+'<span class="pm" aria-hidden="true"></span></button>'+
      '<div class="accb" id="'+pid+'" role="region" aria-labelledby="'+bid+'"><p>'+q[1]+'</p></div></div>';
  }).join('');
}
document.addEventListener('click',function(e){
  var b=e.target.closest('.acc>button'); if(!b)return;
  var a=b.parentElement, body=a.querySelector('.accb'), open=a.classList.contains('open');
  document.querySelectorAll('.acc.open').forEach(function(o){
    o.classList.remove('open'); o.querySelector('.accb').style.maxHeight=0;
    o.querySelector('button').setAttribute('aria-expanded','false');});
  if(!open){a.classList.add('open');body.style.maxHeight=body.scrollHeight+'px';b.setAttribute('aria-expanded','true');}
});

/* ── timeline ─────────────────────────── */
function buildTimeline(){
  var d=$('tld'), m=$('tlm');
  var n=t.proc.length;
  d.innerHTML='<div class="tl-track">'+t.proc.map(function(s,i){
      return '<div class="tl-node"><span class="dot">'+('0'+(i+1))+'</span><span class="seg"><i></i></span></div>';
    }).join('')+'</div>'+
    '<div class="tl-text">'+t.proc.map(function(s){
      return '<div class="tl-step"><h3>'+s[0]+'</h3><p>'+s[1]+'</p></div>';
    }).join('')+'</div>';
  m.innerHTML=t.proc.map(function(s,i){
    return '<div class="tl-mi"><span class="dot">'+('0'+(i+1))+'</span><div class="bd"><h3>'+s[0]+'</h3><p>'+s[1]+'</p></div></div>';
  }).join('');
  // hover pairing between the node row and the text row
  var nodes=d.querySelectorAll('.tl-node'), steps=d.querySelectorAll('.tl-step');
  function link(i,on){
    if(nodes[i]) nodes[i].parentElement.parentElement.classList.toggle('hovering',on);
    for(var k=0;k<n;k++){
      var isOn=on&&k===i;
      if(nodes[k]) nodes[k].classList.toggle('on',isOn);
      if(steps[k]) steps[k].classList.toggle('on',isOn);
    }
  }
  for(var i=0;i<n;i++){(function(i){
    [nodes[i],steps[i]].forEach(function(el){ if(!el)return;
      el.addEventListener('mouseenter',function(){link(i,true)});
      el.addEventListener('mouseleave',function(){link(i,false)});
    });
  })(i)}
  if(d.dataset.gone==='1'){ d.classList.add('go'); litAll(d); return; }
  new IntersectionObserver(function(es){es.forEach(function(e){ if(!e.isIntersecting)return;
    d.dataset.gone='1'; d.classList.add('go');
    d.querySelectorAll('.tl-node').forEach(function(nd,i){
      setTimeout(function(){nd.classList.add('lit')}, 140+i*380);
    });
  })},{threshold:.35}).observe(d);
}
function litAll(d){d.querySelectorAll('.tl-node').forEach(function(nd){nd.classList.add('lit')})}

/* ── static sections ──────────────────────── */
var CARDPOS=window.__IMG_POS__;
/* three-up at desktop, one-up on phones — see styles/sections.css */
var CARD_SIZES='(max-width:760px) 92vw, (max-width:1080px) 46vw, 30vw';
function buildStatic(){
  $('bens').innerHTML=t.bens.map(function(b){
    return '<div class="bn"><span class="ic">'+I[b[0]]+'</span><h3>'+b[1]+'</h3><p>'+b[2]+'</p></div>'}).join('');
  $('ucs').innerHTML=t.ucs.map(function(c){
    var im=window.__IMG__[c[0]];
    return '<article class="ucard"><div class="im"><picture>'+
      '<source type="image/avif" srcset="'+im.avif+'" sizes="'+CARD_SIZES+'">'+
      '<source type="image/webp" srcset="'+im.webp+'" sizes="'+CARD_SIZES+'">'+
      '<img src="'+im.src+'" srcset="'+im.jpg+'" sizes="'+CARD_SIZES+'" alt="'+c[1]+'"'+
      ' loading="lazy" decoding="async" style="object-position:'+CARDPOS[c[0]]+'">'+
      '</picture></div>'+
    '<div class="bd"><h3>'+c[1]+'</h3><p>'+c[2]+'</p></div></article>'}).join('');
  $('cfacts').innerHTML=t.cfacts.map(function(f){
    return '<div><span class="ic">'+I[f[0]]+'</span><span>'+f[1]+'</span></div>'}).join('');
  $('mlegend').innerHTML='<span><svg width="11" height="15" viewBox="0 0 11 15" aria-hidden="true"><path fill="#25C673" d="M5.5 15C1.9 9.8 0 7.7 0 5.5a5.5 5.5 0 1 1 11 0C11 7.7 9.1 9.8 5.5 15Z"/><circle cx="5.5" cy="5.4" r="1.9" fill="#0F1412"/></svg>'+t.leg1+'</span><span><i class="ln"></i>'+t.leg2+'</span>';
  $('pbens').innerHTML=t.pbens.map(function(b){
    return '<div class="pb"><span class="ic">'+I[b[0]]+'</span><div><b>'+b[1]+'</b><span>'+b[2]+'</span></div></div>'}).join('');
}

/* ── language ─────────────────────────────── */
function applyLang(l){
  lang=l; t=T[l];
  document.documentElement.lang=(l==='fr'?'fr-CA':'en-CA');
  document.querySelectorAll('[data-t]').forEach(function(e){
    var v=t[e.dataset.t]; if(v!=null) e.innerHTML=v;});
  document.querySelectorAll('[data-t-alt]').forEach(function(e){
    var v=t[e.dataset.tAlt]; if(v!=null) e.setAttribute('aria-label',v);});
  document.querySelectorAll('#lang button,#mlang button').forEach(function(b){
    b.classList.toggle('on',b.dataset.l===l); b.setAttribute('aria-pressed',b.dataset.l===l);});
  buildRail(); buildStatic(); buildTimeline(); buildPortal(); buildFaq(); buildMap();
  Q.dir=1; render();
  fitHeader();
  try{localStorage.setItem('cf_lang',l)}catch(e){}
  try{document.cookie='cf_lang='+l+';path=/;max-age=31536000;samesite=lax'}catch(e){}
  try{document.documentElement.dataset.cfLang=l}catch(e){}
  try{window.dispatchEvent(new CustomEvent('cf-lang-change',{detail:l}))}catch(e){}
}
document.addEventListener('click',function(e){
  var b=e.target.closest('#lang button,#mlang button'); if(!b)return;
  if(b.dataset.l===lang)return;
  var y=scrollY; applyLang(b.dataset.l); scrollTo(0,y);
  mnav.classList.remove('on'); burger.classList.remove('on');
});
var start='en';
try{var sv=localStorage.getItem('cf_lang'); if(sv==='fr'||sv==='en') start=sv;}catch(e){}
if(start==='en'){
  try{var cm=document.cookie.match(/(?:^|; )cf_lang=(fr|en)/); if(cm) start=cm[1];}catch(e){}
}
if(start==='en'&&/^fr\b/i.test(navigator.language||'')) start='fr';
if(/^#?fr$/i.test(location.hash)) start='fr';
applyLang(start);

/* Prefetch Maps so quote location suggestions appear on first keystroke */
loadGooglePlaces(function(){});

/* ── reveal ───────────────────────────────── */
var vh=innerHeight;
var tg=[].slice.call(document.querySelectorAll('.rv')).filter(function(e){return e.getBoundingClientRect().top>vh-60});
tg.forEach(function(e){e.classList.add('pre')});
var io=new IntersectionObserver(function(es){es.forEach(function(e){
  if(e.isIntersecting){e.target.classList.remove('pre');io.unobserve(e.target)}})},
  {threshold:.08,rootMargin:'0px 0px -6% 0px'});
tg.forEach(function(e){io.observe(e)});

/* ── anchors ──────────────────────────────── */
/* view routes (#login / #reset / #signup) are owned by the routers
   below — never smooth-scroll to them, and never smooth-scroll from
   inside a full-screen view. */
var ROUTE_HASH=/^#\/?(login|reset|signup|sign-up|register)$/i;
document.addEventListener('click',function(e){
  var a=e.target.closest('a[href^="#"]'); if(!a)return;
  var id=a.getAttribute('href'); if(id.length<2)return;
  if(ROUTE_HASH.test(id))return;
  if(a.closest('#login,#signup'))return;
  var el=document.querySelector(id); if(!el)return;
  e.preventDefault();
  scrollTo({top:el.getBoundingClientRect().top+scrollY-92,behavior:'smooth'});
});
})();
