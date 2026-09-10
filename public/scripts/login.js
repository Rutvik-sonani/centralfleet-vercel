/* Central Fleet — public marketing site
   login.js
   Customer login view. INTEGRATION POINT: authenticate() / requestReset().
   Load order: i18n → data → site.js → login.js → signup.js */

/* ═══════════════════════════════════════════════════════════
   CUSTOMER LOGIN
   ───────────────────────────────────────────────────────────
   INTEGRATION POINT — see authenticate() and requestReset().
   Everything else here is presentation: routing, validation,
   error states, i18n, show/hide password.
   ═══════════════════════════════════════════════════════════ */
(function(){
  var T=window.__T__, I=window.__ICON__, $=function(s){return document.getElementById(s)};
  var root=document.documentElement, login=$('login');
  if(!login) return;

  /* ---- routing: #login and #reset ---- */
  function paneFor(hash){
    if(/^#\/?login/i.test(hash)) return 'signin';
    if(/^#\/?reset/i.test(hash)) return 'reset';
    return null;
  }
  function route(){
    var pane=paneFor(location.hash);
    root.classList.toggle('on-login', !!pane);
    if(!pane) return;
    $('lg_signin').hidden = pane!=='signin';
    $('lg_reset').hidden  = pane!=='reset';
    clearAlerts();
    var f=(pane==='signin'?$('lg_email'):$('lg_remail'));
    if(f && innerWidth>1000) setTimeout(function(){f.focus()},60);
    scrollTo(0,0);
  }
  addEventListener('hashchange',route);

  /* any "Customer Login" link goes to the login route */
  document.addEventListener('click',function(e){
    var a=e.target.closest('a'); if(!a) return;
    var t=(a.dataset&&a.dataset.t)||'';
    if(t==='login'){ e.preventDefault(); e.stopPropagation(); location.hash='#login'; return; }
    /* leaving the login view returns to the marketing site */
    if(login.contains(a) && a.getAttribute('href')==='#top'){
      e.preventDefault(); e.stopPropagation();
      history.replaceState(null,'',location.pathname+location.search);
      route(); scrollTo(0,0);
    }
  },true);

  /* ---- helpers ---- */
  function tt(k){return (T[document.documentElement.lang.slice(0,2)==='fr'?'fr':'en'][k])||''}
  function setMsg(id,key){
    var el=$(id); if(!el) return;
    if(!key){el.classList.remove('on');el.textContent='';return}
    el.textContent=tt(key); el.classList.add('on');
  }
  function mark(input,bad){ input.classList.toggle('bad',!!bad); input.setAttribute('aria-invalid',bad?'true':'false'); }
  function clearAlerts(){
    ['lg_alert','lg_ok','lg_rdone'].forEach(function(id){var e=$(id); if(e) e.classList.remove('on')});
    ['lg_email_msg','lg_pass_msg','lg_remail_msg'].forEach(function(id){setMsg(id,null)});
    ['lg_email','lg_pass','lg_remail'].forEach(function(id){var e=$(id); if(e) mark(e,false)});
  }
  function alertErr(key){ $('lg_alert_t').textContent=tt(key); $('lg_alert').classList.add('on'); $('lg_ok').classList.remove('on'); }
  function alertOk(key){ $('lg_ok_t').textContent=tt(key); $('lg_ok').classList.add('on'); $('lg_alert').classList.remove('on'); }
  var EMAIL=/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

  /* ---- show / hide password ---- */
  var peek=$('lg_peek'), pass=$('lg_pass');
  function paintPeek(){
    var shown=pass.type==='text';
    peek.innerHTML = shown?I.eyeoff:I.eye;
    peek.setAttribute('aria-pressed',shown?'true':'false');
    peek.setAttribute('aria-label',tt(shown?'lg_hide':'lg_show'));
  }
  peek.addEventListener('click',function(){
    pass.type = pass.type==='password'?'text':'password';
    paintPeek(); pass.focus();
  });

  /* ═══ INTEGRATION POINT ════════════════════════════════════
     Replace the body of authenticate() with a call to the real
     Central Fleet auth endpoint. Keep the returned shape:
       {ok:true,  redirect:'/portal'}                → signed in
       {ok:false, reason:'creds'|'disabled'|'server'} → show state
     The <form> already posts to /login with name="email",
     name="password", name="remember", so a classic server-side
     form POST also works if JS is disabled — just delete the
     preventDefault() in the submit handler below.
     ═════════════════════════════════════════════════════════ */
  function authenticate(email,password,remember){
    /* DEMO ONLY — NOT CONNECTED TO THE CENTRAL FLEET BACKEND.
       See INTEGRATION.md. swap for the real call, e.g.
       return fetch('/api/auth/login',{
         method:'POST',
         headers:{'Content-Type':'application/json','X-CSRF-Token':window.CSRF},
         credentials:'same-origin',
         body:JSON.stringify({email:email,password:password,remember:remember})
       }).then(function(r){
         if(r.status===401) return {ok:false,reason:'creds'};
         if(r.status===403) return {ok:false,reason:'disabled'};
         if(!r.ok)          return {ok:false,reason:'server'};
         return r.json().then(function(d){return {ok:true,redirect:d.redirect||'/portal'}});
       }).catch(function(){ return {ok:false,reason:'server'} });
    */
    return new Promise(function(res){
      setTimeout(function(){
        if(/^demo@centralfleet\.ca$/i.test(email) && password==='demo')
          res({ok:true,redirect:'/portal'});
        else if(/disabled/i.test(email)) res({ok:false,reason:'disabled'});
        else if(/server/i.test(email))   res({ok:false,reason:'server'});
        else res({ok:false,reason:'creds'});
      },850);
    });
  }
  function requestReset(email){
    /* DEMO ONLY — NOT CONNECTED TO THE CENTRAL FLEET BACKEND.
       See INTEGRATION.md. swap for POST /login/reset.
       Always resolve the same way regardless of whether the
       address exists, so the page never reveals which emails
       have accounts. */
    return new Promise(function(res){ setTimeout(function(){res({ok:true})},700) });
  }

  /* ---- sign in ---- */
  var form=$('lg_form'), submit=$('lg_submit');
  form.addEventListener('submit',function(e){
    e.preventDefault();                    // remove for a plain server-side POST
    clearAlerts();
    var email=$('lg_email'), pw=$('lg_pass'), bad=null;
    var ev=email.value.trim(), pv=pw.value;
    if(!ev){ setMsg('lg_email_msg','lg_err_email'); mark(email,true); bad=bad||email; }
    else if(!EMAIL.test(ev)){ setMsg('lg_email_msg','lg_err_email_fmt'); mark(email,true); bad=bad||email; }
    if(!pv){ setMsg('lg_pass_msg','lg_err_pass'); mark(pw,true); bad=bad||pw; }
    if(bad){ bad.focus(); return; }

    var label=submit.querySelector('span'), was=label.textContent;
    submit.setAttribute('aria-busy','true'); label.textContent=tt('lg_working');
    authenticate(ev,pv,$('lg_remember').checked).then(function(r){
      submit.removeAttribute('aria-busy'); label.textContent=was;
      if(r.ok){
        alertOk('lg_ok');
        /* preserve any intended destination the app remembered */
        var next=new URLSearchParams(location.search).get('next');
        setTimeout(function(){ location.href = next || r.redirect || '/portal'; },700);
      } else {
        alertErr(r.reason==='disabled'?'lg_err_disabled':r.reason==='server'?'lg_err_server':'lg_err_creds');
        mark(email,true); mark(pw,true); pw.value=''; pw.focus();
      }
    });
  });

  /* ---- reset ---- */
  var rform=$('lg_rform'), rsubmit=$('lg_rsubmit');
  rform.addEventListener('submit',function(e){
    e.preventDefault();
    setMsg('lg_remail_msg',null);
    var em=$('lg_remail'), v=em.value.trim();
    if(!v){ setMsg('lg_remail_msg','lg_err_email'); mark(em,true); em.focus(); return; }
    if(!EMAIL.test(v)){ setMsg('lg_remail_msg','lg_err_email_fmt'); mark(em,true); em.focus(); return; }
    mark(em,false);
    var label=rsubmit.querySelector('span'), was=label.textContent;
    rsubmit.setAttribute('aria-busy','true'); label.textContent=tt('lg_working');
    requestReset(v).then(function(){
      rsubmit.removeAttribute('aria-busy'); label.textContent=was;
      $('lg_rdone').classList.add('on');
      rform.hidden=true;
    });
  });

  /* ---- language toggles inside the login view ---- */
  document.addEventListener('click',function(e){
    var b=e.target.closest('#lglang button,#lglang2 button'); if(!b) return;
    var host=document.querySelector('#lang button[data-l="'+b.dataset.l+'"]');
    if(host) host.click();
  });
  /* keep the login copy in sync when the language changes */
  new MutationObserver(function(){ paintPeek(); syncLang(); })
    .observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  function syncLang(){
    var l=document.documentElement.lang.slice(0,2)==='fr'?'fr':'en';
    document.querySelectorAll('#lglang button,#lglang2 button').forEach(function(b){
      b.classList.toggle('on',b.dataset.l===l);
    });
  }

  paintPeek(); syncLang(); route();
})();
