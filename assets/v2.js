/* OEB pilotage v2 : cas d'usage, prospects de l'agent, trésorerie 13 semaines, veille du marché */
(function(){
'use strict';
var V, D, PROG = 'all', CLI = 'all', PRV = 'chaud', TRV = 'solde', ALV = 'all', COV = 'Haute';
var charts = {};
var $ = function(id){ return document.getElementById(id); };
var R = '#E01020', O = '#F0A838', INK = '#1E1E24', G = '#86838C', G2 = '#C9C5BE', G3 = '#F1EEE9', GREEN = '#1F7A4D';
var ZONE = {'Les Résidences Salomon':'Bingerville', 'Élibou':'Élibou', 'Toumodi Gogahi':'Toumodi', 'Jacqueville':'Jacqueville',
  'Mohamé Cité Lys-Marie':'Mohamé', 'Mohamé Les Plaines 1':'Mohamé'};
var MC = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];

function nb(x, d){ return Number(x).toLocaleString('fr-FR', {minimumFractionDigits:d||0, maximumFractionDigits:d||0}).replace(/\u202f|\u00a0/g, '\u00a0'); }
function mfc(x){ return nb(x/1e6, Math.abs(x) < 1e7 ? 1 : 0) + '\u00a0M'; }
function fcfa(x){ return Math.abs(x) >= 1e6 ? mfc(x) + '\u00a0FCFA' : nb(x) + '\u00a0FCFA'; }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function dc(s){ var d = s.split('-'); return (+d[2]) + ' ' + MC[+d[1]-1]; }
function draw(id, cfg){ if (charts[id]) charts[id].destroy(); charts[id] = new Chart($(id), cfg); }
function small(){ return window.innerWidth < 640; }
function opts(money){
  return {responsive:true, maintainAspectRatio:false, animation:false, interaction:{mode:'index', intersect:false},
    plugins:{legend:{display:false}, tooltip:{backgroundColor:INK, padding:10, cornerRadius:6, titleFont:{family:'Inter', weight:'600'}, bodyFont:{family:'Inter'},
      callbacks:{label:function(c){ return ' ' + c.dataset.label + ' : ' + (money ? fcfa(c.raw) : nb(c.raw) + (c.dataset.unit || '')); }}}},
    scales:{x:{grid:{display:false}, border:{color:'#E8E4DE'}, ticks:{font:{family:'Inter', size:11}, color:G, maxRotation:0, autoSkipPadding:8}},
      y:{grid:{color:G3}, border:{display:false}, ticks:{font:{family:'Inter', size:11}, color:G, maxTicksLimit:5,
        callback:function(v){ return money ? nb(v/1e6) + ' M' : nb(v); }}}}};
}
function kpi(l, v, d, gold){ return '<div class="kpi' + (gold ? ' gold' : '') + '"><p class="l">' + l + '</p><p class="v">' + v + '</p><p class="d">' + d + '</p></div>'; }
function chips(id, cb){
  Array.prototype.forEach.call($(id).querySelectorAll('button'), function(b){
    b.addEventListener('click', function(){
      Array.prototype.forEach.call($(id).querySelectorAll('button'), function(x){ x.classList.toggle('on', x === b); });
      cb(b.getAttribute('data-v'));
    });
  });
}

/* ---------- filtres partagés avec le reste de la page ---------- */
function keepP(p){ return (PROG === 'all' || p.p === PROG) && (CLI === 'all' || String(p.d) === CLI); }
function zoneSel(){ return PROG === 'all' ? null : (ZONE[PROG] || null); }

/* ---------- retards de paiement (même règle que le bloc Encaissements) ---------- */
function retards(){
  var out = [];
  D.dossiers.forEach(function(x){
    if ((PROG !== 'all' && x.p !== PROG) || (CLI !== 'all' && String(x.d) !== CLI)) return;
    var m = 0, j = 0;
    x.e.forEach(function(e){ if (e[0] <= D.arrete && e[3] < e[1]) { m += e[1]-e[3]; j = Math.max(j, Math.round((new Date(D.arrete) - new Date(e[0]))/864e5)); } });
    if (m && j >= 3) out.push({x:x, m:m, j:j});
  });
  return out;
}

/* ---------- 0. ce qu'il faut faire cette semaine ---------- */
function renderUC(){
  var P = V.prospects.filter(keepP), hot = P.filter(function(p){ return p.niv === 'Chaud'; });
  var dias = hot.filter(function(p){ return p.d; }).length;
  var rt = retards(), rtM = rt.reduce(function(a,r){ return a + r.m; }, 0), rt30 = rt.filter(function(r){ return r.j >= 30; }).length;
  var T = V.treso, low = T.reduce(function(a,t){ return t.fin < a.fin ? t : a; }, T[0]);
  var z = zoneSel(), al = V.alertes.filter(function(a){ return a.pr === 'Haute' && (!z || a.z === z || a.z === 'Toutes zones'); });
  var cards = [
    ['#b-prospects', 'Rappeler', hot.length + ' prospect' + (hot.length > 1 ? 's' : '') + ' chaud' + (hot.length > 1 ? 's' : ''),
      hot.length ? (dias ? dias + ' de la diaspora, ' : '') + 'à joindre avant ce soir : ' + hot.slice(0,3).map(function(p){ return esc(p.nom); }).join(', ') : 'Aucun prospect chaud sur ce filtre', 'r'],
    ['#t-ret', 'Relancer', rt.length + ' acquéreur' + (rt.length > 1 ? 's' : '') + ' en retard',
      fcfa(rtM) + ' à recouvrer, dont ' + rt30 + ' dossier' + (rt30 > 1 ? 's' : '') + ' à plus de 30 jours', 'r'],
    ['#b-treso', 'Surveiller', 'Point bas ' + mfc(low.fin) + ' FCFA',
      'Semaine du ' + dc(low.s) + (low.fin < V.seuil * 1.05 ? ', au ras du seuil de ' + mfc(V.seuil) + ' : décaler un paiement de chantier ou accélérer les relances' : ''), low.fin < V.seuil * 1.05 ? 'o' : 'g'],
    ['#b-marche', 'Répondre au marché', al.length + ' alerte' + (al.length > 1 ? 's' : '') + ' haute' + (al.length > 1 ? 's' : ''),
      al.length ? esc(al[0].faire) : 'Rien d\'urgent sur cette zone cette semaine', 'o']
  ];
  $('uc').innerHTML = '<p class="uc-t">Cette semaine</p><div class="uc-g">' + cards.map(function(c){
    return '<a class="uc-c ' + c[4] + '" href="' + c[0] + '"><span class="uc-v">' + c[1] + '</span><b>' + c[2] + '</b><span class="uc-d">' + c[3] + '</span><span class="uc-go">Voir \u2192</span></a>';
  }).join('') + '</div>';
}

/* ---------- 1. prospects de l'agent ---------- */
function renderProspects(){
  var P = V.prospects.filter(keepP);
  var hot = P.filter(function(p){ return p.niv === 'Chaud'; }), warm = P.filter(function(p){ return p.niv === 'Tiède'; });
  var rdv = P.filter(function(p){ return /visite|visio|rappel/i.test(p.res); });
  var pipe = hot.concat(warm).reduce(function(a,p){ return a + (p.bud || 0); }, 0);
  $('pr-k').innerHTML =
    kpi('Prospects repérés', nb(P.length), 'sur 4 jours, ' + P.filter(function(p){ return p.d; }).length + ' de la diaspora') +
    kpi('Chauds', nb(hot.length), 'à passer au commercial aujourd\'hui') +
    kpi('Rendez-vous obtenus', nb(rdv.length), 'visites, visios ou rappels fixés', true) +
    kpi('Budget des chauds et tièdes', pipe ? mfc(pipe) + '<small>FCFA</small>' : '\u2014', 'déclaré par les prospects', true);
  var L = PRV === 'chaud' ? hot : P.slice();
  var ord = {'Chaud':0, 'Tiède':1, 'Froid':2, 'Hors cible':3};
  L.sort(function(a,b){ return ord[a.niv] - ord[b.niv] || b.sc - a.sc; });
  $('leads').innerHTML = L.length ? L.map(function(p){
    var cls = p.niv === 'Chaud' ? 'r' : p.niv === 'Tiède' ? 'o' : '';
    return '<div class="lead"><div class="lead-h"><span class="av">' + esc(p.nom.charAt(0)) + '</span><div><b>' + esc(p.nom) + '</b>' +
      (p.d ? ' <span class="pill o">Diaspora</span>' : '') + '<span class="lead-s">' + esc(p.ville) + ' · ' + esc(p.can) + '</span></div>' +
      '<span class="score ' + cls + '">' + nb(p.sc) + '</span></div>' +
      '<p class="lead-sig">\u00ab\u00a0' + esc(p.sig.replace(/^.*?«\s?|\s?».*$/g, '') || p.sig) + '\u00a0\u00bb</p>' +
      '<p class="lead-m"><span>' + esc(p.p) + '</span>' + (p.bud ? '<span>' + mfc(p.bud) + ' FCFA</span>' : '') + '<span>' + esc(p.pay) + '</span></p>' +
      '<p class="lead-n">' + esc(p.res) + '</p></div>';
  }).join('') : '<p class="empty">Aucun prospect sur ce filtre.</p>';
  var can = {};
  P.forEach(function(p){ var k = p.can.replace(/ \(.*\)$/, '').replace('Groupe Facebook de la diaspora', 'Facebook'); can[k] = can[k] || [0,0,0]; can[k][p.niv === 'Chaud' ? 0 : p.niv === 'Tiède' ? 1 : 2]++; });
  var ks = Object.keys(can).sort(function(a,b){ return (can[b][0]+can[b][1]+can[b][2]) - (can[a][0]+can[a][1]+can[a][2]); });
  var o = opts(false); o.indexAxis = 'y'; o.scales.x.stacked = o.scales.y.stacked = true; o.scales.x.grid = {color:G3}; o.scales.y.grid = {display:false};
  o.scales.x.ticks.stepSize = 1; o.scales.y.ticks = {font:{family:'Inter', size:12}, color:INK};
  draw('c-canal', {type:'bar', data:{labels:ks, datasets:[
    {label:'Chaud', data:ks.map(function(k){ return can[k][0]; }), backgroundColor:R, borderRadius:3, barThickness:16},
    {label:'Tiède', data:ks.map(function(k){ return can[k][1]; }), backgroundColor:O, borderRadius:3, barThickness:16},
    {label:'Froid ou hors cible', data:ks.map(function(k){ return can[k][2]; }), backgroundColor:G2, borderRadius:3, barThickness:16}]}, options:o});
}
function renderChat(){
  $('chat').innerHTML = V.conv.map(function(m){
    if (m[3] === 2) return '<p class="bub res">' + esc(m[2].replace(/^Résultat\s*:\s*/, '').replace(/➡️/g, '\u2192')) + '</p>';
    return '<div class="bub ' + (m[3] ? 'ag' : 'cl') + '"><span class="who">' + esc(m[0]) + ' · ' + esc(m[1]) + '</span>' + esc(m[2]) + '</div>';
  }).join('');
}

/* ---------- 2. trésorerie ---------- */
function renderTreso(){
  var T = V.treso, last = T[T.length-1];
  var enc = T.reduce(function(a,t){ return a + t.ech + t.resa + t.loy; }, 0);
  var dec = T.reduce(function(a,t){ return a + t.rev + t.chan + t.terr + t.sal + t.imp + t.aut; }, 0);
  var low = T.reduce(function(a,t){ return t.fin < a.fin ? t : a; }, T[0]);
  var under = T.filter(function(t){ return t.fin < V.seuil * 1.05; }).length;
  $('tr-k').innerHTML =
    kpi('Trésorerie au départ', mfc(T[0].deb) + '<small>FCFA</small>', 'au ' + dc(T[0].s) + ' 2026') +
    kpi('Entrées prévues', mfc(enc) + '<small>FCFA</small>', 'ventes, réservations et loyers, 13 semaines') +
    kpi('Sorties prévues', mfc(dec) + '<small>FCFA</small>', 'chantiers, terriens, salaires, impôts', true) +
    kpi('Solde au bout de 13 semaines', mfc(last.fin) + '<small>FCFA</small>', (under ? '<span class="down">' + under + ' semaine' + (under > 1 ? 's' : '') + ' à moins de 5\u00a0% du seuil</span>' : 'au-dessus du seuil'), true);
  var lab = T.map(function(t){ return dc(t.s); });
  var o = opts(true);
  if (TRV === 'solde') {
    o.scales.y.suggestedMin = 60e6;
    draw('c-treso', {type:'line', data:{labels:lab, datasets:[
      {label:'Solde de fin', data:T.map(function(t){ return t.fin; }), borderColor:R, backgroundColor:'rgba(224,16,32,.08)', fill:true, borderWidth:2.5, tension:.25,
        pointRadius:T.map(function(t){ return t === low ? 5 : 0; }), pointBackgroundColor:R},
      {label:'Seuil d\'alerte', data:T.map(function(){ return V.seuil; }), borderColor:INK, borderDash:[5,4], borderWidth:1.5, pointRadius:0, fill:false}]}, options:o});
    $('tr-leg').innerHTML = '<i class="sw r"></i> Solde de fin de semaine <i class="sw dl"></i> Seuil d\'alerte ' + mfc(V.seuil) + ' FCFA. Le point bas tombe la semaine du ' + dc(low.s) + '.';
  } else {
    o.scales.x.stacked = false;
    o.plugins.tooltip.callbacks.label = function(c){ return ' ' + c.dataset.label + ' : ' + fcfa(Math.abs(c.raw)); };
    o.scales.y.ticks.callback = function(v){ return nb(v/1e6) + ' M'; };
    draw('c-treso', {type:'bar', data:{labels:lab, datasets:[
      {label:'Entrées', data:T.map(function(t){ return t.ech + t.resa + t.loy; }), backgroundColor:GREEN, borderRadius:3, maxBarThickness:18},
      {label:'Sorties', data:T.map(function(t){ return -(t.rev + t.chan + t.terr + t.sal + t.imp + t.aut); }), backgroundColor:R, borderRadius:3, maxBarThickness:18}]}, options:o});
    $('tr-leg').innerHTML = '<i class="sw gr"></i> Entrées <i class="sw r"></i> Sorties. Les grosses sorties sont les paiements de chantier des Résidences Salomon.';
  }
  function bars(id, items, cls){
    var mx = Math.max.apply(null, items.map(function(x){ return x[1]; }));
    $(id).innerHTML = items.sort(function(a,b){ return b[1]-a[1]; }).map(function(x){
      return '<div class="row"><span class="nm">' + x[0] + '</span><span class="tr"><i class="' + cls + '" style="width:' + (x[1]/mx*100).toFixed(1) + '%"></i></span><span class="vv">' + mfc(x[1]) + '</span></div>';
    }).join('');
  }
  function sum(k){ return T.reduce(function(a,t){ return a + t[k]; }, 0); }
  bars('tr-dec', [['Chantiers', sum('chan')], ['Salaires', sum('sal')], ['Propriétaires terriens', sum('terr')], ['Autres', sum('aut')], ['Impôts et cotisations', sum('imp')], ['Reversements aux bailleurs', sum('rev')]], '');
  bars('tr-enc', [['Échéances des acquéreurs', sum('ech')], ['Nouvelles réservations', sum('resa')], ['Loyers et charges', sum('loy')]], 'gr');
}

/* ---------- 3. veille du marché ---------- */
function renderMarche(){
  var z = zoneSel(), Z = V.zones;
  var ann = V.n_annonces, flou = V.secu.filter(function(s){ return s[1] === 'Flou'; }).reduce(function(a,s){ return a + s[2]; }, 0);
  var cmp = Z.filter(function(x){ return x.oeb; });
  var hi = V.conc.filter(function(c){ return c.menace === 'Haute'; }).length;
  var zf = z ? Z.filter(function(x){ return x.z === z; })[0] : null;
  $('mk-k').innerHTML =
    kpi('Annonces relevées', nb(ann), '8 zones, sites d\'annonces et de promoteurs') +
    (zf ? kpi('Prix médian à ' + esc(zf.z), nb(zf.med) + '<small>FCFA/m²</small>', nb(zf.n) + ' annonces, fourchette ' + nb(zf.min) + ' à ' + nb(zf.max))
        : kpi('Prix médian le plus bas', nb(Math.min.apply(null, Z.map(function(x){ return x.med; }))) + '<small>FCFA/m²</small>', 'Élibou, là où OEB a le plus de lots')) +
    kpi('Annonces au statut flou', nb(flou), 'arrêté non publié ou pièces absentes : argument pour OEB', true) +
    kpi('Concurrents à menace haute', nb(hi), 'sur ' + V.conc.length + ' suivis', true);
  var S = Z.slice().sort(function(a,b){ return a.med - b.med; });
  var o = opts(false); o.indexAxis = 'y';
  o.scales.x.grid = {color:G3}; o.scales.y.grid = {display:false};
  o.scales.x.type = 'logarithmic'; o.scales.x.ticks = {font:{family:'Inter', size:11}, color:G, maxRotation:0, autoSkip:false, callback:function(v){ return [1000,3000,10000,30000,100000].indexOf(v) >= 0 ? nb(v) : ''; }};
  o.scales.y.ticks = {font:{family:'Inter', size:12}, color:INK};
  o.plugins.tooltip.callbacks.label = function(c){ return c.raw == null ? null : ' ' + c.dataset.label + ' : ' + nb(c.raw) + ' FCFA/m²'; };
  draw('c-m2', {type:'bar', data:{labels:S.map(function(x){ return x.z; }), datasets:[
    {label:'Médiane du marché', data:S.map(function(x){ return x.med; }), backgroundColor:S.map(function(x){ return !z || x.z === z ? INK : G2; }), borderRadius:3, barThickness:12},
    {label:'Prix OEB d\'exemple', data:S.map(function(x){ return x.oeb; }), backgroundColor:O, borderRadius:3, barThickness:12}]}, options:o});
  $('m2-note').innerHTML = cmp.map(function(x){ var d = (x.oeb / x.med - 1) * 100;
    return '<b>' + esc(x.z) + '</b> : OEB ' + nb(x.oeb) + ' contre ' + nb(x.med) + ' FCFA/m² annoncés (' + (d >= 0 ? '+' : '\u2212') + nb(Math.abs(d)) + '\u00a0%)'; }).join(' · ') +
    '. Échelle logarithmique : Bingerville et Grand-Bassam valent dix fois Élibou.';
  var zs = []; V.secu.forEach(function(s){ if (zs.indexOf(s[0]) < 0) zs.push(s[0]); });
  function g(zn, ks){ return V.secu.filter(function(s){ return s[0] === zn && ks.indexOf(s[1]) >= 0; }).reduce(function(a,s){ return a + s[2]; }, 0); }
  zs.sort(function(a,b){ return g(b,['Sécurisé','Approuvé','En cours','Flou']) - g(a,['Sécurisé','Approuvé','En cours','Flou']); });
  var o2 = opts(false); o2.scales.x.stacked = o2.scales.y.stacked = true; o2.scales.y.ticks.stepSize = 5; o2.scales.x.ticks.autoSkip = false; o2.scales.x.ticks.font = {family:'Inter', size:small() ? 10 : 11}; if (small()) o2.scales.x.ticks.maxRotation = 60;
  var hl = function(c){ return function(ctx){ return !z || zs[ctx.dataIndex] === z ? c : c + '55'; }; };
  draw('c-secu', {type:'bar', data:{labels:zs, datasets:[
    {label:'Sécurisé ou approuvé', data:zs.map(function(x){ return g(x, ['Sécurisé','Approuvé']); }), backgroundColor:hl('#1F7A4D'), maxBarThickness:28},
    {label:'En cours', data:zs.map(function(x){ return g(x, ['En cours']); }), backgroundColor:hl('#F0A838'), maxBarThickness:28},
    {label:'Flou', data:zs.map(function(x){ return g(x, ['Flou']); }), backgroundColor:hl('#E01020'), borderRadius:{topLeft:3, topRight:3}, maxBarThickness:28}]}, options:o2});
  renderAlerts(); renderComp();
}
function renderAlerts(){
  var z = zoneSel();
  var A = V.alertes.filter(function(a){
    var t = ALV === 'all' || (ALV === 'autre' ? (a.t !== 'Prix' && a.t !== 'Arnaque possible') : a.t === ALV);
    return t && (!z || a.z === z || a.z === 'Toutes zones');
  });
  $('alerts').innerHTML = A.length ? A.map(function(a){
    var c = a.pr === 'Haute' ? 'r' : a.pr === 'Moyenne' ? 'o' : '';
    return '<div class="al ' + c + '"><p class="al-h"><span class="pill ' + c + '">' + esc(a.pr) + '</span><span class="al-t">' + esc(a.t) + ' · ' + esc(a.z) + '</span></p>' +
      '<p class="al-v">' + esc(a.vu) + '</p><p class="al-f"><b>À faire\u00a0:</b> ' + esc(a.faire) + '</p></div>';
  }).join('') : '<p class="empty">Aucune alerte sur cette zone et ce thème.</p>';
}
function renderComp(){
  var z = zoneSel();
  var C = V.conc.filter(function(c){ return (COV === 'all' || c.menace === COV) && (!z || c.zones.indexOf(z) >= 0); });
  $('comp').innerHTML = C.length ? C.map(function(c){
    var cl = c.menace === 'Haute' ? 'r' : c.menace === 'Moyenne' ? 'o' : '';
    return '<div class="co"><p class="co-h"><b>' + esc(c.n) + '</b><span class="pill ' + cl + '">' + esc(c.menace) + '</span></p>' +
      '<p class="co-z">' + esc(c.type) + ' · ' + esc(c.zones) + '</p>' +
      '<p class="co-o">' + esc(c.offre) + '</p>' +
      '<p class="co-m"><span>' + esc(c.prix) + '</span><span>' + esc(c.pay) + '</span></p></div>';
  }).join('') : '<p class="empty">Aucun concurrent suivi sur cette zone' + (COV === 'Haute' ? ' avec une menace haute' : '') + '.</p>';
}

function renderAll(){ renderUC(); renderProspects(); renderTreso(); renderMarche(); }
function init(){
  PROG = $('f-prog').value; CLI = $('f-cli').value;
  $('f-prog').addEventListener('change', function(){ PROG = this.value; renderAll(); });
  $('f-cli').addEventListener('change', function(){ CLI = this.value; renderAll(); });
  $('f-per').addEventListener('change', renderUC);
  chips('pr-chips', function(v){ PRV = v; renderProspects(); });
  chips('tr-chips', function(v){ TRV = v; renderTreso(); });
  chips('al-chips', function(v){ ALV = v; renderAlerts(); });
  chips('co-chips', function(v){ COV = v; renderComp(); });
  renderChat(); renderAll();
}
Promise.all([fetch('data/v2.json?v=20261130a').then(function(r){ return r.json(); }), fetch('data/donnees.json?v=20261130a').then(function(r){ return r.json(); })])
  .then(function(x){ V = x[0]; D = x[1]; init(); });
})();
