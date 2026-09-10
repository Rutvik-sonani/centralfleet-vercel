/* Central Fleet — public marketing site
   signup.js
   Customer sign-up view. INTEGRATION POINT: registerInvite() / resendInvite().
   Load order: i18n → data → site.js → login.js → signup.js */

/* ═══════════════════════════════════════════════════════════
   CUSTOMER SIGN-UP
   ───────────────────────────────────────────────────────────
   INTEGRATION POINT — see registerInvite() and resendInvite().
   The form mirrors the EXISTING Central Fleet registration
   contract exactly (POST /api/auth/register-invite), so the
   backend, the invite email, the password-setup step and the
   portal permissions are all untouched. Everything else in
   here is presentation: routing, validation, error states,
   i18n and the Google Places address field.
   ═══════════════════════════════════════════════════════════ */
(function(){
  var T=window.__T__, $=function(s){return document.getElementById(s)};
  var root=document.documentElement, su=$('signup');
  if(!su) return;
  var EMAIL=/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

  /* ---- routing: #signup / #register → real app register page ---- */
  function isSignup(h){ return /^#\/?(signup|sign-up|register)/i.test(h) }
  function route(){
    if(isSignup(location.hash)){
      location.replace('/register'+location.search);
      return;
    }
    root.classList.remove('on-signup');
  }
  addEventListener('hashchange',route);
  route();

  /* "Create account" links → /register (do not open demo overlay) */
  document.addEventListener('click',function(e){
    var a=e.target.closest('a'); if(!a) return;
    var t=(a.dataset&&a.dataset.t)||'';
    var href=(a.getAttribute('href')||'');
    if(t==='su_cta' || href==='#signup' || href==='/register'){
      e.preventDefault(); e.stopPropagation();
      location.href='/register';
      return;
    }
    if(su.contains(a) && a.getAttribute('href')==='#top'){
      e.preventDefault(); e.stopPropagation();
      history.replaceState(null,'',location.pathname+location.search);
      root.classList.remove('on-signup');
      scrollTo(0,0);
    }
  },true);

  /* ---- helpers ---- */
  function tt(k){return (T[document.documentElement.lang.slice(0,2)==='fr'?'fr':'en'][k])||''}
  function setMsg(id,key){
    var el=$(id); if(!el) return;
    if(!key){el.classList.remove('on');el.textContent='';return}
    el.textContent=tt(key); el.classList.add('on');
  }
  function mark(el,bad){ el.classList.toggle('bad',!!bad) }
  function alertOff(){
    $('su_alert').classList.remove('on');
    ['first','last','email','company','addr'].forEach(function(f){
      setMsg('su_'+f+'_msg',null); mark($('su_'+f),false);
    });
  }
  function alertErr(key){
    $('su_alert_t').textContent=tt(key);
    $('su_alert').classList.add('on');
    $('su_alert').scrollIntoView({block:'nearest',behavior:'smooth'});
  }

  /* ---- address: Google Places, when the host page provides it ────
     The live registration page loads the Maps JS API with
     libraries=places. If it is present we attach the SAME
     autocomplete behaviour and capture the structured address
     (street / city / province / postal code) from the selected
     place. If it is NOT present the field degrades to a plain
     text input and the address is sent as typed — exactly what
     the current page already does today. ---------------------- */
  var PLACE=null;                       // last structured selection
  var addr=$('su_addr');
  function parsePlace(p){
    if(!p || !p.address_components) return null;
    var g={}, C=p.address_components;
    C.forEach(function(c){ c.types.forEach(function(t){ g[t]=g[t]||c }) });
    var street=[(g.street_number||{}).long_name,(g.route||{}).long_name].filter(Boolean).join(' ');
    return {
      address: street || (p.name||''),
      city: (g.locality||g.postal_town||g.sublocality||g.administrative_area_level_2||{}).long_name||'',
      province: (g.administrative_area_level_1||{}).short_name||'',
      postalCode: (g.postal_code||{}).long_name||'',
      /* NOTE: country now follows the selected place instead of the
         hard-coded "US" the current page sends. Falls back to CA. */
      country: (g.country||{}).short_name||'CA',
      placeDetails: {
        placeId: p.place_id||null,
        formattedAddress: p.formatted_address||'',
        lat: (p.geometry&&p.geometry.location)?p.geometry.location.lat():null,
        lng: (p.geometry&&p.geometry.location)?p.geometry.location.lng():null
      }
    };
  }
  function initPlaces(){
    if(!(window.google && google.maps && google.maps.places && addr)) return false;
    try{
      var ac=new google.maps.places.Autocomplete(addr,{
        fields:['address_components','formatted_address','geometry','name','place_id'],
        types:['address'],
        componentRestrictions:{country:['ca','us']}   // Canadian carrier, Canada first
      });
      ac.addListener('place_changed',function(){
        PLACE=parsePlace(ac.getPlace());
        if(PLACE && PLACE.placeDetails.formattedAddress) addr.value=PLACE.placeDetails.formattedAddress;
        setMsg('su_addr_msg',null); mark(addr,false);
      });
      addr.addEventListener('input',function(){ PLACE=null });   // typing invalidates the pick
      addr.addEventListener('keydown',function(e){
        if(e.key==='Enter' && document.querySelector('.pac-container:not([style*="display: none"])')) e.preventDefault();
      });
      return true;
    }catch(err){ return false }
  }
  if(!initPlaces()){
    /* the API may still be loading — retry briefly, then give up quietly */
    var tries=0, iv=setInterval(function(){ if(initPlaces()||++tries>40) clearInterval(iv) },250);
  }

  /* ═══ INTEGRATION POINT ════════════════════════════════════
     registerInvite() must call the EXISTING endpoint. Do not
     change the endpoint, the field names or the response
     handling — this is the contract the live app already uses:

       POST /api/auth/register-invite
       { firstName, lastName, email, company,
         billingAddress:{ fullName, address, city, province,
                          postalCode, country, placeDetails } }

     Expected handling:
       2xx      → invite email sent, show the "check your email" pane
       409/422  → email already registered  → reason:'dupe'
       other    → reason:'server'
     ═════════════════════════════════════════════════════════ */
  function payloadFor(d){
    var p = PLACE || {address:d.addr,city:'',province:'',postalCode:'',country:'CA',placeDetails:null};
    return {
      firstName:d.first, lastName:d.last, email:d.email, company:d.company,
      billingAddress:{
        fullName:  d.first+' '+d.last,
        address:   p.address || d.addr,
        city:      p.city||'',
        province:  p.province||'',
        postalCode:p.postalCode||'',
        country:   p.country||'CA',
        placeDetails: p.placeDetails||null
      }
    };
  }
  function registerInvite(d){
    var body=payloadFor(d);
    /* PRODUCTION — swap the stub below for this:
       return fetch('/api/auth/register-invite',{
         method:'POST',
         headers:{'Content-Type':'application/json'},
         credentials:'same-origin',
         body:JSON.stringify(body)
       }).then(function(r){
         if(r.ok) return {ok:true};
         if(r.status===409||r.status===422) return {ok:false,reason:'dupe'};
         return {ok:false,reason:'server'};
       }).catch(function(){ return {ok:false,reason:'server'} });
    */
    return new Promise(function(res){
      setTimeout(function(){
        if(/dupe|exists|taken/i.test(d.email)) res({ok:false,reason:'dupe'});
        else if(/server|fail/i.test(d.email))  res({ok:false,reason:'server'});
        else res({ok:true});
      },900);
    });
  }
  function resendInvite(email){
    /* PRODUCTION — only wire this to a real endpoint if one exists
       and is rate-limited server-side. If the backend has no resend
       route, delete the button rather than faking it. Suggested:
         return fetch('/api/auth/register-invite/resend',{...})
       Always resolve the same way so the page never reveals which
       addresses have accounts. */
    return new Promise(function(res){ setTimeout(function(){res({ok:true})},700) });
  }

  /* ---- submit ---- */
  var form=$('su_form'), submit=$('su_submit'), sentTo='';
  form.addEventListener('submit',function(e){
    e.preventDefault();
    alertOff();
    var d={
      first:  $('su_first').value.trim(),
      last:   $('su_last').value.trim(),
      email:  $('su_email').value.trim(),
      company:$('su_company').value.trim(),
      addr:   addr.value.trim()
    };
    var bad=null;
    function fail(id,key){ setMsg(id+'_msg',key); mark($(id),true); bad=bad||$(id) }
    if(!d.first)   fail('su_first','su_err_first');
    if(!d.last)    fail('su_last','su_err_last');
    if(!d.email)   fail('su_email','su_err_email');
    else if(!EMAIL.test(d.email)) fail('su_email','su_err_email_fmt');
    if(!d.company) fail('su_company','su_err_company');
    if(!d.addr)    fail('su_addr','su_err_addr');
    if(bad){ bad.focus(); return; }

    var label=submit.querySelector('span'), was=label.textContent;
    submit.setAttribute('aria-busy','true'); label.textContent=tt('su_working');
    registerInvite(d).then(function(r){
      submit.removeAttribute('aria-busy'); label.textContent=was;
      if(r.ok){
        sentTo=d.email;
        $('su_pane').hidden=true; $('su_done').hidden=false;
        $('su_resent').classList.remove('on');
        paintEmail(); scrollTo(0,0);
        var h=$('su_done').querySelector('h2'); if(h){h.setAttribute('tabindex','-1');h.focus()}
      } else {
        alertErr(r.reason==='dupe'?'su_err_dupe':'su_err_server');
        if(r.reason==='dupe'){ mark($('su_email'),true); $('su_email').focus() }
      }
    });
  });

  function paintEmail(){
    var b=$('su_ok_p') && $('su_ok_p').querySelector('.em');
    if(b) b.textContent=sentTo;
  }

  /* ---- resend ---- */
  var rs=$('su_resend');
  rs.addEventListener('click',function(){
    rs.setAttribute('aria-busy','true'); rs.disabled=true;
    resendInvite(sentTo).then(function(){
      rs.removeAttribute('aria-busy');
      $('su_resent').classList.add('on');
      setTimeout(function(){ rs.disabled=false },30000);   // client-side courtesy only
    });
  });

  /* ---- language toggles inside the sign-up view ---- */
  document.addEventListener('click',function(e){
    var b=e.target.closest('#sulang button,#sulang2 button'); if(!b) return;
    var host=document.querySelector('#lang button[data-l="'+b.dataset.l+'"]');
    if(host) host.click();
  });
  new MutationObserver(function(){ syncLang(); paintEmail(); })
    .observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  function syncLang(){
    var l=document.documentElement.lang.slice(0,2)==='fr'?'fr':'en';
    document.querySelectorAll('#sulang button,#sulang2 button').forEach(function(b){
      b.classList.toggle('on',b.dataset.l===l);
    });
  }

  syncLang(); route();
})();
