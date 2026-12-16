<?php
//==============Permission sur la page
require_once('includes/permission.class.inc.php');
require_once('includes/permission.inc.php');
$ccPropre=(isset($_SESSION[APP_ID.'propreClients']) && $_SESSION[APP_ID.'propreClients']=='Oui');
?>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.min.css">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.Default.min.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/leaflet.markercluster.min.js"></script>
<style>
.cc-page{max-width:100%}
.cc-hero{background:linear-gradient(120deg,#0d47a1 0%,#1976d2 55%,#26c6da 100%);border-radius:12px;padding:22px 28px 60px;color:#fff;position:relative;overflow:hidden}
.cc-hero h2{margin:0;font-size:25px;font-weight:700;color:#fff;letter-spacing:.2px}
.cc-hero p{margin:5px 0 0;opacity:.88;font-size:13px}
.cc-hero .bg{position:absolute;right:28px;top:-14px;font-size:150px;opacity:.13}
.cc-hero .bg2{position:absolute;right:150px;top:34px;font-size:90px;opacity:.08}
.cc-stats{display:flex;flex-wrap:wrap;gap:12px;margin:-40px 18px 16px;position:relative;z-index:2}
.cc-chip .ic{float:right;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;background:#eef3f8;color:#607d8b}
.cc-chip.ok .ic{background:#e8f5e9;color:#2e7d32}.cc-chip.pend .ic{background:#fff3e0;color:#e65100}
.cc-chip.vis .ic{background:#f3e5f5;color:#6a1b9a}.cc-chip.intro .ic{background:#ffebee;color:#c62828}
.cc-chip{box-shadow:0 4px 14px rgba(13,71,161,.15)!important}
.cc-av{display:inline-flex;width:26px;height:26px;border-radius:50%;color:#fff;font-weight:700;font-size:12px;align-items:center;justify-content:center;margin-right:8px;vertical-align:middle}
.cc-side-h{position:sticky;top:0;background:#fff;padding:10px 14px;font-size:11px;font-weight:700;color:#78909c;text-transform:uppercase;letter-spacing:.5px;border-bottom:2px solid #e3f2fd;z-index:2}
.cc-cluster div{border-radius:50%;text-align:center;color:#fff;font-weight:700;font-size:13px;background:linear-gradient(135deg,#1976d2,#26c6da);box-shadow:0 0 0 5px rgba(25,118,210,.25),0 2px 8px rgba(0,0,0,.3)}
.cc-pin svg{transition:transform .15s;transform-origin:50% 100%;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}
.cc-pin:hover svg{transform:scale(1.22)}

.cc-chip{flex:1 1 150px;background:#fff;border:1px solid #e6e9ed;border-left:4px solid #90a4ae;border-radius:10px;padding:10px 14px;font-size:12px;color:#78909c;box-shadow:0 1px 3px rgba(0,0,0,.05)}
.cc-chip b{display:block;font-size:22px;color:#263238;line-height:1.15;font-weight:700}
.cc-chip.ok{border-left-color:#2e7d32}.cc-chip.ok b{color:#2e7d32}
.cc-chip.pend{border-left-color:#e65100}.cc-chip.pend b{color:#e65100}
.cc-chip.vis{border-left-color:#6a1b9a}.cc-chip.vis b{color:#6a1b9a}
.cc-chip.intro{border-left-color:#c62828}.cc-chip.intro b{color:#c62828}
.cc-card{background:#fff;border:1px solid #e6e9ed;border-radius:10px;padding:14px 16px;margin-bottom:14px;box-shadow:0 1px 3px rgba(0,0,0,.05)}
.cc-filtres{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}
.cc-filtres label{display:block;margin:0 0 4px;font-size:11px;font-weight:600;color:#78909c;text-transform:uppercase;letter-spacing:.4px}
.cc-filtres .form-control{height:34px;font-size:13px}
.cc-sep{border-top:1px dashed #e0e4e8;margin:12px 0}
.cc-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.cc-actions .checkbox{margin:0 0 0 8px}
.cc-actions .checkbox label{font-size:13px;color:#455a64}
.cc-bar{margin-top:12px;display:none}
.cc-bar .progress{height:6px;margin:0 0 4px;background:#eceff1;border-radius:6px;box-shadow:none}
.cc-bar .progress-bar{background:#1e88e5;box-shadow:none}
.cc-wrap{display:flex;gap:14px;align-items:stretch}
.cc-map-box{flex:1 1 auto;position:relative;min-width:0}
#ccMap{height:calc(100vh - 360px);min-height:520px;border-radius:10px;border:1px solid #dcdfe3;z-index:1;box-shadow:0 1px 3px rgba(0,0,0,.08)}
.cc-side{flex:0 0 330px;max-width:330px;height:calc(100vh - 360px);min-height:520px;overflow-y:auto;background:#fff;border:1px solid #e6e9ed;border-radius:10px;box-shadow:0 1px 3px rgba(0,0,0,.05)}
.cc-item{padding:10px 14px;border-bottom:1px solid #f0f2f4;cursor:pointer;font-size:12px;transition:background .15s}
.cc-item:hover{background:#f2f8ff}
.cc-item .n{font-weight:600;color:#263238;font-size:13px}
.cc-item .s{color:#78909c;margin-top:2px}
.cc-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:7px;vertical-align:middle}
.cc-badge{display:inline-block;font-size:10px;padding:1px 7px;border-radius:10px;color:#fff;margin-left:6px;vertical-align:middle}
.cc-banner{position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:1000;background:#fff8e1;border:1px solid #ffe082;border-radius:8px;padding:8px 14px;font-size:13px;display:none;box-shadow:0 2px 10px rgba(0,0,0,.2)}
.cc-legend{background:rgba(255,255,255,.95);padding:8px 12px;border-radius:8px;box-shadow:0 1px 6px rgba(0,0,0,.25);font-size:12px;line-height:1.9;color:#455a64}
.cc-pin{background:none;border:0}
.cc-pop b{font-size:14px;color:#263238}.cc-pop .l{color:#78909c}
.cc-pop .btn{margin-top:8px;margin-right:4px}
.leaflet-popup-content-wrapper{border-radius:10px}
/* ---- version compacte ---- */
.cc-hero{padding:12px 22px 40px;border-radius:10px}
.cc-hero h2{font-size:19px}
.cc-hero p{font-size:12px;margin-top:2px}
.cc-hero .bg{font-size:100px;top:-8px}.cc-hero .bg2{font-size:60px;top:22px;right:110px}
.cc-stats{gap:8px;margin:-28px 14px 10px}
.cc-chip{flex:1 1 120px;padding:7px 12px;border-radius:8px;font-size:11px;cursor:pointer;transition:transform .12s,box-shadow .12s;border:2px solid transparent}
.cc-chip:hover{transform:translateY(-2px)}
.cc-chip b{font-size:18px}
.cc-chip .ic{width:30px;height:30px;font-size:14px}
.cc-chip.actif{border-color:#1976d2;box-shadow:0 4px 14px rgba(25,118,210,.35)!important}
.cc-card{padding:10px 12px;margin-bottom:10px;border-radius:8px}
.cc-filtres{grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
.cc-filtres label{font-size:10px;margin-bottom:2px}
.cc-filtres .form-control{height:30px;font-size:12px;padding:3px 8px}
.cc-sep{border:0;margin:6px 0}
.cc-actions{gap:6px}
.cc-actions .btn{padding:4px 10px;font-size:12px}
.cc-bar{margin-top:8px}
#ccMap,.cc-side{height:calc(100vh - 290px);min-height:480px}
@media(max-width:991px){.cc-wrap{flex-direction:column}.cc-side{flex:none;max-width:none;height:300px;min-height:0}#ccMap{height:520px;min-height:0}}
</style>

<div class="cc-page">
<div class="cc-hero">
	<i class="fa fa-map-marker bg"></i><i class="fa fa-globe bg2"></i>
	<h2><i class="fa fa-map-marker"></i> Carte des clients</h2>
	<p>Localisation des clients et prospects, et suivi des visites de tournée</p>
</div>
<div class="cc-stats">
	<div class="cc-chip" data-f="all" title="Tout afficher"><span class="ic"><i class="fa fa-users"></i></span><b id="ccTotal">0</b>Clients affichés</div>
	<div class="cc-chip ok" data-f="ok" title="Filtrer : localisés"><span class="ic"><i class="fa fa-map-marker"></i></span><b id="ccOk">0</b>Localisés</div>
	<div class="cc-chip pend" data-f="pend" title="Filtrer : à localiser"><span class="ic"><i class="fa fa-crosshairs"></i></span><b id="ccPend">0</b>À localiser</div>
	<div class="cc-chip vis" data-f="vis" title="Filtrer : visités sur la période"><span class="ic"><i class="fa fa-flag-checkered"></i></span><b id="ccVisN">0</b>Visités (période)</div>
	<div class="cc-chip intro" data-f="intro" title="Filtrer : introuvables / sans adresse"><span class="ic"><i class="fa fa-exclamation-triangle"></i></span><b id="ccIntro">0</b>Introuvables / sans adresse</div>
</div>

<div class="cc-card">
<form id="ccFiltres" onsubmit="return false;">
	<div class="cc-filtres">
		<div><label>Type</label>
			<select id="ccType" class="form-control"><option value="">Clients et prospects</option><option value="client">Clients</option><option value="prospect">Prospects</option></select></div>
		<?php if(!$ccPropre){ ?>
		<div><label>Commercial</label><select id="ccCom" class="form-control"><option value="">Tous</option></select></div>
		<?php } ?>
		<div><label>Ville</label><select id="ccVille" class="form-control"><option value="">Toutes</option></select></div>
		<div><label>Position</label>
			<select id="ccStatut" class="form-control"><option value="">Toutes</option><option value="ok">Localisés</option><option value="pend">À localiser</option><option value="intro">Introuvables</option></select></div>
		<div><label>Recherche</label><input type="text" id="ccQ" class="form-control" placeholder="Société, ville, adresse, tél."></div>
	</div>
	<div class="cc-sep"></div>
	<div class="cc-filtres">
		<div><label>Visites (tournées)</label>
			<select id="ccVis" class="form-control"><option value="">Sans filtre</option><option value="v">Visités sur la période</option><option value="n">Non visités sur la période</option></select></div>
		<div><label>Du</label><input type="date" id="ccDu" class="form-control"></div>
		<div><label>Au</label><input type="date" id="ccAu" class="form-control"></div>
		<div style="display:flex;align-items:flex-end"><div class="checkbox" style="margin:0 0 6px"><label style="text-transform:none;font-size:13px;color:#455a64;font-weight:400;letter-spacing:0"><input type="checkbox" id="ccGps"> Position GPS réelle des visites</label></div></div>
	</div>
	<div class="cc-sep"></div>
	<div class="cc-actions">
		<button type="button" class="btn btn-success" id="ccBtnRapide" title="Une seule recherche par ville : tous les clients sont placés en quelques secondes (position approximative)"><i class="fa fa-bolt"></i> Localisation rapide (par ville)</button>
		<button type="button" class="btn btn-primary" id="ccBtnGeo"><i class="fa fa-crosshairs"></i> Localiser les clients manquants (<span id="ccNbGeo">0</span>)</button>
		<button type="button" class="btn btn-danger" id="ccBtnStop" style="display:none"><i class="fa fa-stop"></i> Arrêter</button>
		<button type="button" class="btn btn-default" id="ccBtnAffiner" title="Remplace la position approximative (ville) par la position exacte de l'adresse"><i class="fa fa-search-plus"></i> Affiner par adresse</button>
		<button type="button" class="btn btn-default" id="ccBtnRetry" title="Réessayer ceux marqués introuvables"><i class="fa fa-refresh"></i> Réessayer les introuvables</button>
		<button type="button" class="btn btn-default" id="ccBtnFit"><i class="fa fa-arrows-alt"></i> Recentrer</button>
	</div>
	<div class="cc-bar" id="ccBar">
		<div class="progress"><div class="progress-bar" id="ccProg" style="width:0%"></div></div>
		<small id="ccProgTxt" class="text-muted"></small>
	</div>
</form>
</div>

<div class="cc-wrap">
	<div class="cc-map-box">
		<div class="cc-banner" id="ccBanner"></div>
		<div id="ccMap"></div>
	</div>
	<div class="cc-side" id="ccSide"></div>
</div>
</div>

<script type="text/javascript">
(function(){
var AJ="commercial/ajax/carte_clients.ajax.php";
var P=[], byId={}, map=null, cluster=null, markers={}, tmp=null, placerId=0;
var geoRun=false, geoStop=false, lastReq=0, V={}, visitesChargees=false, visitLayer=null;
var COL={client:'#1e88e5',prospect:'#fb8c00'};

function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function toast(type,msg){ if(typeof msgbox==='function') msgbox(type,type=='danger'?'Erreur!':'Info',msg); else alert(msg); }

function statut(c){
	var hasAdr=($.trim(c.a)!=='' || $.trim(c.v)!=='');
	if(c.lat!==null && c.niv!=='introuvable'){
		if(c.niv!=='manuel' && c.gh!==c.h && hasAdr) return 'pend'; // adresse modifiée depuis le calcul
		return 'ok';
	}
	if(!hasAdr) return 'intro';
	if(c.niv==='introuvable' && c.gh===c.h) return 'intro';
	return 'pend';
}
function pointDe(c){
	var la=c.lat, ln=c.lng;
	if(c.niv==='ville'){ // léger décalage pour ne pas empiler les clients d'une même ville
		la+=(((c.id*37)%100)-50)/12000; ln+=(((c.id*61)%100)-50)/12000;
	}
	return [la,ln];
}

// ----------------------------- Carte
function initMap(){
	if(typeof L==='undefined'){ $("#ccMap").html('<div class="alert alert-danger" style="margin:20px">La bibliothèque cartographique n\'a pas pu être chargée (accès Internet requis).</div>'); return false; }
	map=L.map('ccMap',{center:[31.8,-7.0],zoom:6});
	var osm=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'});
	var sat=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Imagerie &copy; Esri'});
	osm.addTo(map);
	L.control.layers({'Plan':osm,'Satellite':sat}).addTo(map);
	cluster=L.markerClusterGroup({maxClusterRadius:45,showCoverageOnHover:false,iconCreateFunction:function(cl){
		var n=cl.getChildCount(), sz=n<10?34:(n<100?42:50);
		return L.divIcon({html:'<div style="width:'+sz+'px;height:'+sz+'px;line-height:'+sz+'px">'+n+'</div>',className:'cc-cluster',iconSize:[sz,sz]});
	}});
	map.addLayer(cluster);
	visitLayer=L.layerGroup().addTo(map);
	var leg=L.control({position:'bottomleft'});
	leg.onAdd=function(){ var d=L.DomUtil.create('div','cc-legend');
		d.innerHTML='<span class="cc-dot" style="background:'+COL.client+'"></span>Client &nbsp; <span class="cc-dot" style="background:'+COL.prospect+'"></span>Prospect<br><span class="cc-dot" style="background:#fff;border:3px solid #2e7d32;width:12px;height:12px"></span>Visité sur la période<br><span class="cc-dot" style="background:#6a1b9a;width:8px;height:8px"></span>GPS d\'une visite<br><span style="opacity:.6">Pin pâle = position approximative (ville)</span>';
		return d; };
	leg.addTo(map);
	map.on('click',function(e){ if(placerId){ enregistrer(byId[placerId],e.latlng.lat,e.latlng.lng,'manuel',function(){ stopPlacer(); }); } });
	return true;
}
function popupHtml(c){
	var adr=[c.a,c.a2,c.cp,c.v].filter(function(x){return $.trim(x)!=='';}).join(', ');
	var h='<div class="cc-pop"><b>'+esc(c.s)+'</b> <span class="cc-badge" style="background:'+(COL[c.t]||'#777')+'">'+esc(c.t)+'</span><br>';
	h+='<span class="l">Adresse :</span> '+(adr?esc(adr):'<i>non renseignée</i>')+'<br>';
	if(c.tel) h+='<span class="l">Tél :</span> <a href="tel:'+esc(c.tel)+'">'+esc(c.tel)+'</a><br>';
	if(c.com) h+='<span class="l">Commercial :</span> '+esc(c.com)+'<br>';
	var niv={adresse:'Adresse géolocalisée',ville:'Position approximative (ville)',manuel:'Position placée manuellement'}[c.niv];
	if(niv) h+='<span class="l">'+niv+'</span><br>';
	if(V[c.id]){ h+='<span class="l">Visites sur la période :</span> <b>'+V[c.id].n+'</b> (dernière : '+esc(V[c.id].last)+(V[c.id].com?', '+esc(V[c.id].com):'')+')<br>'; }
	if(c.lat!==null){
		h+='<a class="btn btn-xs btn-info" target="_blank" href="https://www.google.com/maps/dir/?api=1&destination='+c.lat+','+c.lng+'"><i class="fa fa-road"></i> Itinéraire</a>';
		h+='<button class="btn btn-xs btn-default" onclick="ccCorriger('+c.id+')"><i class="fa fa-arrows"></i> Corriger la position</button>';
	}
	return h+'</div>';
}
function ajouterMarqueur(c){
	if(markers[c.id]){ cluster.removeLayer(markers[c.id]); delete markers[c.id]; }
	if(c.lat===null) return;
	var approx=(c.niv==='ville');
	var vis=!!V[c.id];
	var fill=COL[c.t]||'#777', stroke=vis?'#2e7d32':(approx?'#666666':'#ffffff'), sw=vis?3.2:1.6, op=approx?.55:1;
	var svg='<svg xmlns="http://www.w3.org/2000/svg" width="26" height="36" viewBox="0 0 26 36"><path d="M13 1C6.4 1 1 6.3 1 12.8c0 8.6 12 22 12 22s12-13.4 12-22C25 6.3 19.6 1 13 1z" fill="'+fill+'" fill-opacity="'+op+'" stroke="'+stroke+'" stroke-width="'+sw+'"'+(approx&&!vis?' stroke-dasharray="3 2"':'')+'/><circle cx="13" cy="13" r="4.5" fill="#fff"/></svg>';
	var m=L.marker(pointDe(c),{icon:L.divIcon({className:'cc-pin',html:svg,iconSize:[26,36],iconAnchor:[13,35],popupAnchor:[0,-32]})});
	m.bindPopup(function(){ return popupHtml(c); },{minWidth:230});
	m.bindTooltip(c.s,{direction:'top',offset:[0,-30]});
	markers[c.id]=m; cluster.addLayer(m);
}

// ----------------------------- Filtres / affichage
function filtre(c){
	var t=$("#ccType").val(), com=$("#ccCom").val(), v=$("#ccVille").val(), st=$("#ccStatut").val(), q=$.trim($("#ccQ").val()).toLowerCase();
	if(t && c.t!==t) return false;
	if(com && String(c.com)!==com) return false;
	if(v && c.v!==v) return false;
	if(st && statut(c)!==st) return false;
	var vf=$("#ccVis").val();
	if(vf==='v' && !V[c.id]) return false;
	if(vf==='n' && V[c.id]) return false;
	if(q){ var s=(c.s+' '+c.v+' '+c.a+' '+c.tel+' '+c.com).toLowerCase(); if(s.indexOf(q)<0) return false; }
	return true;
}
function rafraichir(fit){
	cluster.clearLayers(); markers={};
	var nbOk=0,nbP=0,nbI=0,nbV=0,tot=0,liste=[],bounds=[];
	var fa=($("#ccVis").val()==='v')?'vis':($("#ccStatut").val()||'all');
	$(".cc-chip").removeClass('actif').filter('[data-f="'+fa+'"]').addClass('actif');
	visitLayer.clearLayers();
	for(var i=0;i<P.length;i++){
		var c=P[i]; if(!filtre(c)) continue; tot++;
		var st=statut(c);
		if(V[c.id]){ nbV++; if($('#ccGps').is(':checked')) dessinerVisites(c); }
		if(st==='ok'){ nbOk++; ajouterMarqueur(c); bounds.push(pointDe(c)); }
		else if(st==='pend'){ nbP++; if(c.lat!==null){ ajouterMarqueur(c); bounds.push(pointDe(c)); } }
		else nbI++;
		liste.push(c);
	}
	$("#ccVisN").text(nbV); $("#ccTotal").text(tot); $("#ccOk").text(nbOk); $("#ccPend").text(nbP); $("#ccIntro").text(nbI); $("#ccNbGeo").text(nbP);
	$("#ccBtnGeo").prop('disabled',nbP===0 || geoRun);
	liste_cote(liste);
	if(fit && bounds.length){ map.fitBounds(bounds,{padding:[30,30],maxZoom:13}); }
}
function liste_cote(liste){
	var h='<div class="cc-side-h">'+liste.length+' client(s)</div>',max=300;
	for(var i=0;i<liste.length && i<max;i++){
		var c=liste[i], st=statut(c);
		var badge=st==='ok'?'':(st==='pend'?'<span class="cc-badge" style="background:#e65100">à localiser</span>':'<span class="cc-badge" style="background:#c62828">introuvable</span>');
		h+='<div class="cc-item" data-id="'+c.id+'"><div class="n"><span class="cc-av" style="background:'+(COL[c.t]||'#777')+'">'+esc($.trim(c.s).charAt(0).toUpperCase())+'</span>'+esc(c.s)+badge+'</div>'
			+'<div class="s">'+esc([c.a,c.v].filter(function(x){return $.trim(x)!=='';}).join(', '))+(c.com?' &middot; '+esc(c.com):'')+'</div>';
		if(c.lat===null) h+='<button class="btn btn-xs btn-default ccPlacer" data-id="'+c.id+'" style="margin-top:4px"><i class="fa fa-map-pin"></i> Placer sur la carte</button>';
		h+='</div>';
	}
	if(liste.length>max) h+='<div class="cc-item text-muted">+ '+(liste.length-max)+' autres, affinez la recherche.</div>';
	if(!liste.length) h='<div class="cc-item text-muted">Aucun client.</div>';
	$("#ccSide").html(h);
}
function remplirSelects(){
	var coms={},villes={};
	for(var i=0;i<P.length;i++){ if(P[i].com) coms[P[i].com]=1; if($.trim(P[i].v)!=='') villes[P[i].v]=1; }
	var h='<option value="">Tous</option>'; $.each(Object.keys(coms).sort(),function(_,k){ h+='<option value="'+esc(k)+'">'+esc(k)+'</option>'; }); $("#ccCom").html(h);
	h='<option value="">Toutes</option>'; $.each(Object.keys(villes).sort(),function(_,k){ h+='<option value="'+esc(k)+'">'+esc(k)+'</option>'; }); $("#ccVille").html(h);
}

// ----------------------------- Visites (tournées)
function distM(a,b,c,d){ var R=6371000,r=Math.PI/180,x=(c-a)*r,y=(d-b)*r*Math.cos((a+c)/2*r); return Math.sqrt(x*x+y*y)*R; }
function dessinerVisites(c){
	var g=V[c.id].gps||[];
	for(var i=0;i<g.length;i++){
		var v=g[i], dist=(c.lat!==null)?Math.round(distM(c.lat,c.lng,v.lat,v.lng)):null;
		var m=L.circleMarker([v.lat,v.lng],{radius:5,color:'#fff',weight:1,fillColor:'#6a1b9a',fillOpacity:.95});
		m.bindPopup('<div class="cc-pop"><b>'+esc(c.s)+'</b><br><span class="l">Visite du</span> '+esc(v.d)+(v.com?'<br><span class="l">Par</span> '+esc(v.com):'')
			+(dist!==null?'<br><span class="l">Distance au client :</span> '+(dist>=1000?(dist/1000).toFixed(1)+' km':dist+' m'):'')
			+'<br><a target="_blank" href="https://www.google.com/maps?q='+v.lat+','+v.lng+'">Ouvrir dans Google Maps</a></div>');
		visitLayer.addLayer(m);
		if(c.lat!==null && dist>30) visitLayer.addLayer(L.polyline([pointDe(c),[v.lat,v.lng]],{color:'#6a1b9a',weight:1.5,dashArray:'4 4',opacity:.7}));
	}
}
function chargerVisites(cb){
	$.post(AJ,{action:'visites',Du:$("#ccDu").val(),Au:$("#ccAu").val()},function(r){
		if(r.erreur){ toast('danger',r.erreur); return; }
		V={};
		$.each(r.visites||[],function(_,v){
			var e=V[v.c]; if(!e){ e=V[v.c]={n:0,last:v.d,com:v.com,gps:[]}; }
			e.n++; if(v.lat!==null) e.gps.push({lat:v.lat,lng:v.lng,d:v.d,com:v.com});
		});
		visitesChargees=true; if(cb) cb();
	},'json').fail(function(){ toast('danger','Erreur de chargement des visites.'); });
}

// ----------------------------- Enregistrement
function enregistrer(c,lat,lng,niveau,cb){
	$.post(AJ,{action:'save',id:c.id,lat:lat,lng:lng,niveau:niveau},function(r){
		if(r.erreur){ toast('danger',r.erreur); if(cb) cb(false); return; }
		c.lat=(niveau==='introuvable')?null:parseFloat(lat); c.lng=(niveau==='introuvable')?null:parseFloat(lng);
		c.niv=niveau; c.gh=r.h; c.h=r.h;
		if(cb) cb(true);
	},'json').fail(function(){ toast('danger','Erreur réseau.'); if(cb) cb(false); });
}

// ----------------------------- Géocodage (Nominatim, 1 requête / seconde, depuis le navigateur)
function pause(cb){ var w=Math.max(0,1150-(new Date().getTime()-lastReq)); setTimeout(function(){ lastReq=new Date().getTime(); cb(); },w); }
var ccErr='';
function lireNominatim(r,pays){
	if(r && r.length){ var la=parseFloat(r[0].lat), ln=parseFloat(r[0].lon);
		if(pays==='ma' && (la<20.5||la>36.2||ln<-17.5||ln>-0.8)) return null; // hors du Maroc : on ignore ce résultat
		return {lat:la,lng:ln}; }
	return null;
}
// repli : même recherche faite par le serveur (cURL), si le navigateur est bloqué
function viaServeur(q,pays,cb){
	$.post(AJ,{action:'geocode',q:q,pays:pays},function(r){
		if(r.erreur){ ccErr+=' | serveur : '+r.erreur; cb(undefined); return; }
		cb(r.ok ? lireNominatim([{lat:r.lat,lon:r.lng}],pays) : null);
	},'json').fail(function(){ ccErr+=' | serveur injoignable'; cb(undefined); });
}
function nominatim(q,pays,cb){
	var url='https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=fr&q='+encodeURIComponent(q);
	if(pays) url+='&countrycodes='+pays;
	pause(function(){
		$.ajax({url:url,dataType:'json',timeout:15000}).done(function(r){
			cb(lireNominatim(r,pays));
		}).fail(function(xhr){
			ccErr='navigateur : '+(xhr.status ? 'HTTP '+xhr.status : 'réseau/CORS');
			viaServeur(q,pays,cb); // undefined = erreur (on ne marque pas introuvable)
		});
	});
}
function geocoder(c,done,affiner){
	var pays=$.trim(c.pays), ma=(pays===''||/^\d+$/.test(pays)||/maroc|morocco/i.test(pays));
	var cc=ma?'ma':'', nomPays=ma?'Maroc':pays;
	var a=$.trim(c.a).replace(/\s+/g,' '), v=$.trim(c.v), cp=$.trim(c.cp);
	var essais=[];
	if(a!=='') essais.push({q:[a,cp,v,nomPays].filter(function(x){return x!=='';}).join(', '),niv:'adresse'});
	if(a!=='' && cp!=='') essais.push({q:[a,v,nomPays].filter(function(x){return x!=='';}).join(', '),niv:'adresse'});
	if(a!=='') essais.push({q:a+', '+nomPays,niv:'adresse'}); // le champ adresse contient souvent déjà la ville
	if(v!=='' && !affiner) essais.push({q:v+', '+nomPays,niv:'ville'});
	var i=0;
	(function suite(){
		if(i>=essais.length){ if(affiner){ done('intro'); return; } enregistrer(c,'','','introuvable',function(ok){ done(ok?'intro':'err'); }); return; }
		var e=essais[i++];
		nominatim(e.q,cc,function(r){
			if(r===undefined){ done('err'); return; }
			if(r===null){ suite(); return; }
			enregistrer(c,r.lat,r.lng,e.niv,function(ok){ done(ok?'ok':'err'); });
		});
	})();
}
function lancerGeo(retry,affiner){
	if(geoRun) return;
	var file=[];
	for(var i=0;i<P.length;i++){
		var c=P[i]; if(!filtre(c)) continue;
		var st=statut(c);
		if(affiner){ if(c.niv==='ville' && $.trim(c.a)!=='') file.push(c); continue; }
		if(st==='pend' || (retry && st==='intro' && c.niv==='introuvable' && ($.trim(c.a)!==''||$.trim(c.v)!==''))) file.push(c);
	}
	if(!file.length){ toast('info','Rien à localiser avec ce filtre.'); return; }
	geoRun=true; geoStop=false; var n=0, nbOk=0, nbKo=0, erreurs=0;
	$("#ccBtnGeo,#ccBtnRapide,#ccBtnAffiner").prop('disabled',true); $("#ccBtnStop").show(); $("#ccBar").show(); $("#ccProg").css('width','0%');
	(function suivant(){
		if(geoStop || n>=file.length || erreurs>=5){
			geoRun=false; $("#ccBtnStop").hide(); $("#ccBtnRapide,#ccBtnAffiner").prop('disabled',false);
			$("#ccProgTxt").text('Terminé : '+nbOk+' localisé(s), '+nbKo+' introuvable(s)'+(erreurs>=5?' — arrêt, service indisponible ('+ccErr+')':'')+(geoStop?' — arrêté':''));
			rafraichir(false); setTimeout(function(){ if(!geoRun) $("#ccBar").fadeOut(); },6000); return;
		}
		var c=file[n];
		$("#ccProgTxt").text((n+1)+' / '+file.length+' — '+c.s);
		geocoder(c,function(res){
			if(res==='ok'){ nbOk++; ajouterMarqueur(c); erreurs=0; }
			else if(res==='intro'){ nbKo++; erreurs=0; }
			else{
				erreurs++;
				if(erreurs<5 && !geoStop){ // service indisponible (limite de débit ?) : pause puis nouvelle tentative du même client
					$("#ccProgTxt").text('Service de localisation indisponible ('+ccErr+') — nouvel essai dans 20 s ('+erreurs+'/5)');
					setTimeout(suivant,20000); return;
				}
				suivant(); return;
			}
			n++; $("#ccProg").css('width',Math.round(n*100/file.length)+'%');
			if(n%10===0) rafraichir(false);
			suivant();
		},affiner);
	})();
}

// ----------------------------- Localisation rapide : une recherche par VILLE, puis tous les clients de la ville
function lancerRapide(){
	if(geoRun) return;
	var groupes={}, villes=[];
	for(var i=0;i<P.length;i++){
		var c=P[i]; if(!filtre(c) || statut(c)!=='pend' || $.trim(c.v)==='') continue;
		var k=$.trim(c.v).toLowerCase(); if(!groupes[k]){ groupes[k]=[]; villes.push(k); } groupes[k].push(c);
	}
	if(!villes.length){ toast('info','Aucun client à localiser par ville avec ce filtre.'); return; }
	geoRun=true; geoStop=false; var n=0,nbCl=0,erreurs=0;
	$("#ccBtnGeo,#ccBtnRapide,#ccBtnAffiner").prop('disabled',true); $("#ccBtnStop").show(); $("#ccBar").show(); $("#ccProg").css('width','0%');
	function finir(msg){ geoRun=false; $("#ccBtnStop").hide(); $("#ccBtnRapide,#ccBtnAffiner").prop('disabled',false); $("#ccProgTxt").text(msg); rafraichir(false); setTimeout(function(){ if(!geoRun) $("#ccBar").fadeOut(); },8000); }
	(function suivant(){
		if(geoStop || n>=villes.length || erreurs>=5){ finir('Terminé : '+nbCl+' client(s) placé(s) par ville ('+n+'/'+villes.length+' villes)'+(erreurs>=5?' — arrêt, service indisponible ('+ccErr+')':'')+(geoStop?' — arrêté':'')); return; }
		var k=villes[n], g=groupes[k], c0=g[0];
		var pays=$.trim(c0.pays), ma=(pays===''||/^\d+$/.test(pays)||/maroc|morocco/i.test(pays));
		$("#ccProgTxt").text('Ville '+(n+1)+' / '+villes.length+' — '+c0.v+' ('+g.length+' client(s))');
		nominatim($.trim(c0.v)+', '+(ma?'Maroc':pays),ma?'ma':'',function(r){
			if(r===undefined){
				erreurs++;
				if(erreurs<5 && !geoStop){ $("#ccProgTxt").text('Service indisponible ('+ccErr+') — nouvel essai dans 20 s ('+erreurs+'/5)'); setTimeout(suivant,20000); return; }
				suivant(); return;
			}
			erreurs=0;
			var j=0;
			(function client(){
				if(j>=g.length || r===null){ n++; $("#ccProg").css('width',Math.round(n*100/villes.length)+'%'); rafraichir(false); suivant(); return; }
				enregistrer(g[j++],r.lat,r.lng,'ville',function(ok){ if(ok) nbCl++; client(); });
			})();
		});
	})();
}

// ----------------------------- Correction manuelle
function showBanner(t){ $("#ccBanner").html(t).show(); }
function hideBanner(){ $("#ccBanner").hide(); }
function stopPlacer(){ placerId=0; $("#ccMap").css('cursor',''); hideBanner(); rafraichir(false); }
window.ccCorriger=function(id){
	var c=byId[id]; if(!c || c.lat===null) return;
	map.closePopup(); if(tmp){ map.removeLayer(tmp); tmp=null; }
	tmp=L.marker(pointDe(c),{draggable:true}).addTo(map);
	showBanner('Déplace le repère sur la bonne position pour <b>'+esc(c.s)+'</b> <button class="btn btn-xs btn-default" id="ccAnnul">Annuler</button>');
	$("#ccAnnul").on('click',function(){ if(tmp){ map.removeLayer(tmp); tmp=null; } hideBanner(); });
	tmp.on('dragend',function(e){
		var ll=e.target.getLatLng();
		enregistrer(c,ll.lat,ll.lng,'manuel',function(ok){ if(tmp){ map.removeLayer(tmp); tmp=null; } hideBanner(); if(ok){ ajouterMarqueur(c); rafraichir(false); } });
	});
};

// ----------------------------- Init
$(function(){
	if(!initMap()) return;
	setTimeout(function(){ map.invalidateSize(); },300);
	var d2=new Date(), d1=new Date(d2.getTime()-29*86400000);
	function iso(d){ return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
	$("#ccDu").val(iso(d1)); $("#ccAu").val(iso(d2));
	$("#ccVis,#ccGps,#ccDu,#ccAu").on('change',function(){
		chargerVisites(function(){ rafraichir($("#ccVis").val()!==''); });
	});
	$.post(AJ,{action:'list'},function(r){
		if(r.erreur){ toast('danger',r.erreur); return; }
		P=r.clients||[]; byId={}; for(var i=0;i<P.length;i++) byId[P[i].id]=P[i];
		remplirSelects(); chargerVisites(function(){ rafraichir(true); });
	},'json').fail(function(){ toast('danger','Erreur de chargement des clients.'); });

	$("#ccType,#ccCom,#ccVille,#ccStatut").on('change',function(){ rafraichir(true); });
	var t=null; $("#ccQ").on('keyup',function(){ clearTimeout(t); t=setTimeout(function(){ rafraichir(true); },300); });
	$(".cc-chip").on('click',function(){
		var f=$(this).data('f');
		if(f==='all'){ $("#ccStatut").val(''); $("#ccVis").val(''); }
		else if(f==='vis'){ $("#ccStatut").val(''); $("#ccVis").val($("#ccVis").val()==='v' ? '' : 'v'); }
		else{ $("#ccVis").val(''); $("#ccStatut").val($("#ccStatut").val()===f ? '' : f); }
		rafraichir(true);
	});
	$("#ccBtnGeo").on('click',function(){ lancerGeo(false); });
	$("#ccBtnRetry").on('click',function(){ lancerGeo(true); });
	$("#ccBtnRapide").on('click',lancerRapide);
	$("#ccBtnAffiner").on('click',function(){ lancerGeo(false,true); });
	$("#ccBtnStop").on('click',function(){ geoStop=true; });
	$("#ccBtnFit").on('click',function(){ rafraichir(true); });
	$("#ccSide").on('click','.cc-item',function(e){
		if($(e.target).closest('.ccPlacer').length) return;
		var c=byId[$(this).data('id')]; if(!c || c.lat===null || !markers[c.id]) return;
		map.setView(pointDe(c),16); cluster.zoomToShowLayer(markers[c.id],function(){ markers[c.id].openPopup(); });
	});
	$("#ccSide").on('click','.ccPlacer',function(){
		var c=byId[$(this).data('id')]; placerId=c.id; $("#ccMap").css('cursor','crosshair');
		showBanner('Clique sur la carte pour placer <b>'+esc(c.s)+'</b> <button class="btn btn-xs btn-default" id="ccAnnul2">Annuler</button>');
		$("#ccAnnul2").on('click',function(){ stopPlacer(); });
	});
});
})();
</script>