/* Central Fleet — i18n assembly.
   en.js and fr.js each define one plain object. This file joins them into the
   single dictionary the site reads (window.__T__) and fails loudly in the
   console if the two languages ever drift apart. */
(function(){
  var en = window.CF_I18N_EN, fr = window.CF_I18N_FR;
  if(!en || !fr){ throw new Error('Central Fleet i18n: en.js and fr.js must load before index.js'); }
  var missing = Object.keys(en).filter(function(k){ return !(k in fr); })
      .concat(Object.keys(fr).filter(function(k){ return !(k in en); }));
  if(missing.length) console.error('Central Fleet i18n: keys missing a translation ->', missing);
  Object.keys(en).forEach(function(k){
    if(Array.isArray(en[k]) && Array.isArray(fr[k]) && en[k].length !== fr[k].length)
      console.error('Central Fleet i18n: list length mismatch for "'+k+'"');
  });
  window.__T__ = { en: en, fr: fr };
})();
