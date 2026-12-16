<?php
ob_start();
session_start();
//==============================Config connexion à la base de données
include('../../includes/config.var.php');
include('../../includes/config.inc.php');
//=============================Tableau json
$json=array();
//===============================Session morte
$erreur=reconnecter();
if($erreur!=''){
	$json['erreur']=$erreur;
	ob_clean(); die(json_encode($json));
}
@ini_set('display_errors','0'); // une alerte PHP ne doit jamais casser le JSON

$idUser=intval($_SESSION[APP_ID.'idJBM']);
$propre=(isset($_SESSION[APP_ID.'propreClients']) && $_SESSION[APP_ID.'propreClients']=='Oui');
$action=isset($_POST['action']) ? $_POST['action'] : 'list';

/* Helpers (préfixe cc_) */
function cc_u8($v){
	$v=(string) $v;
	if($v==='') return $v;
	return mb_check_encoding($v,'UTF-8') ? $v : utf8_encode($v);
}
// Table de cache des positions (créée automatiquement, dans db-board, jamais dans JBM)
function cc_assurerTable(){
	global $con;
	$r=mysqli_query($con,"SHOW TABLES LIKE 'carte_client_geoloc'");
	if($r && mysqli_num_rows($r)>0) return;
	mysqli_query($con,"CREATE TABLE IF NOT EXISTS `carte_client_geoloc` (
		`id` int(11) NOT NULL AUTO_INCREMENT,
		`idPartenaire` int(11) NOT NULL,
		`latitude` decimal(10,7) DEFAULT NULL,
		`longitude` decimal(10,7) DEFAULT NULL,
		`niveau` varchar(12) NOT NULL DEFAULT 'adresse',
		`hash` char(32) DEFAULT NULL,
		`dateMaj` datetime DEFAULT NULL,
		`idUser` int(11) DEFAULT NULL,
		PRIMARY KEY (`id`),
		UNIQUE KEY `uk_partenaire` (`idPartenaire`)
	) ENGINE=InnoDB DEFAULT CHARSET=latin1");
}
function cc_hash($a,$a2,$cp,$v,$pays){
	return md5(mb_strtolower(trim(cc_u8($a)).'|'.trim(cc_u8($a2)).'|'.trim(cc_u8($cp)).'|'.trim(cc_u8($v)).'|'.trim(cc_u8($pays)),'UTF-8'));
}

cc_assurerTable();

// ==================== LISTE DES CLIENTS / PROSPECTS (lecture seule dans JBM) ====================
if($action=='list'){
	$where="LOWER(p.type_societe) IN ('client','prospect')";
	if($propre) $where.=" AND p.commercial='".$idUser."'";
	// Nom du commercial : jbm.users_admins d'abord, sinon vue_clients.commercial_nom (db-board)
	$colsUa=array();
	$rc=mysqli_query($con,"SELECT column_name AS c FROM information_schema.columns WHERE table_schema='jbm' AND table_name='users_admins'");
	if($rc){ while($x=mysqli_fetch_assoc($rc)) $colsUa[]=$x['c']; }
	$nomUa="''";
	if(in_array('firstname',$colsUa,true) && in_array('lastname',$colsUa,true)) $nomUa="CONCAT(ua.firstname,' ',ua.lastname)";
	elseif(in_array('prenom',$colsUa,true) && in_array('nom',$colsUa,true)) $nomUa="CONCAT(ua.prenom,' ',ua.nom)";
	elseif(in_array('fname',$colsUa,true) && in_array('lname',$colsUa,true)) $nomUa="CONCAT(ua.fname,' ',ua.lname)";
	else{ foreach(array('nom_complet','fullname','full_name','name','nom','login','username') as $k){ if(in_array($k,$colsUa,true)){ $nomUa="ua.`".$k."`"; break; } } }
	$sql="SELECT p.id, p.societe, p.type_societe, p.adresse, p.adresse2, p.code_postal, p.ville, p.pays, p.telephone,
			p.commercial, COALESCE(NULLIF(TRIM(".$nomUa."),''), NULLIF(TRIM(vc.commercial_nom),'')) AS commercial_nom,
			g.latitude, g.longitude, g.niveau, g.hash AS ghash
		FROM jbm.partenaires p
		LEFT JOIN jbm.users_admins ua ON ua.id=p.commercial
		LEFT JOIN vue_clients vc ON vc.id=p.id
		LEFT JOIN carte_client_geoloc g ON g.idPartenaire=p.id
		WHERE ".$where."
		ORDER BY p.societe";
	$res=mysqli_query($con,$sql);
	if(!$res){
		$json['erreur']='Erreur SQL : '.mysqli_error($con);
		ob_clean(); die(json_encode($json));
	}
	$rows=array();
	while($p=mysqli_fetch_assoc($res)){
		$com=trim(cc_u8($p['commercial_nom']));
		if($com==='') $com=trim(cc_u8($p['commercial']));
		if(ctype_digit($com)) $com='';
		$rows[]=array(
			'id'=>intval($p['id']),
			's'=>cc_u8($p['societe']),
			't'=>strtolower(trim($p['type_societe'])),
			'a'=>cc_u8($p['adresse']),
			'a2'=>cc_u8($p['adresse2']),
			'cp'=>cc_u8($p['code_postal']),
			'v'=>cc_u8($p['ville']),
			'pays'=>cc_u8($p['pays']),
			'tel'=>cc_u8($p['telephone']),
			'ci'=>$p['commercial'],
			'com'=>$com,
			'lat'=>($p['latitude']!==null && $p['latitude']!=='') ? floatval($p['latitude']) : null,
			'lng'=>($p['longitude']!==null && $p['longitude']!=='') ? floatval($p['longitude']) : null,
			'niv'=>$p['niveau'],
			'h'=>cc_hash($p['adresse'],$p['adresse2'],$p['code_postal'],$p['ville'],$p['pays']),
			'gh'=>$p['ghash'],
		);
	}
	$json['clients']=$rows;
	ob_clean(); die(json_encode($json));
}

// ==================== ENREGISTRER UNE POSITION ====================
if($action=='save'){
	$id=isset($_POST['id']) ? intval($_POST['id']) : 0;
	$niveau=isset($_POST['niveau']) ? $_POST['niveau'] : '';
	if(!in_array($niveau,array('adresse','ville','manuel','introuvable'),true)){ $json['erreur']='Niveau invalide.'; ob_clean(); die(json_encode($json)); }
	$lat=isset($_POST['lat']) ? str_replace(',','.',trim($_POST['lat'])) : '';
	$lng=isset($_POST['lng']) ? str_replace(',','.',trim($_POST['lng'])) : '';
	if($niveau!=='introuvable'){
		if(!is_numeric($lat) || !is_numeric($lng) || abs($lat)>90 || abs($lng)>180){ $json['erreur']='Coordonnées invalides.'; ob_clean(); die(json_encode($json)); }
	}
	// le client doit exister (et appartenir à l'utilisateur si accès limité) ; on relit son adresse pour calculer le hash
	$q="SELECT adresse, adresse2, code_postal, ville, pays FROM jbm.partenaires WHERE id=".$id." AND LOWER(type_societe) IN ('client','prospect')";
	if($propre) $q.=" AND commercial='".$idUser."'";
	$r=mysqli_query($con,$q);
	$p=$r ? mysqli_fetch_assoc($r) : null;
	if(!$p){ $json['erreur']='Client introuvable.'; ob_clean(); die(json_encode($json)); }
	$hash=cc_hash($p['adresse'],$p['adresse2'],$p['code_postal'],$p['ville'],$p['pays']);
	$latSql=($niveau==='introuvable') ? 'NULL' : "'".number_format(floatval($lat),7,'.','')."'";
	$lngSql=($niveau==='introuvable') ? 'NULL' : "'".number_format(floatval($lng),7,'.','')."'";
	$ok=mysqli_query($con,"INSERT INTO carte_client_geoloc (idPartenaire,latitude,longitude,niveau,hash,dateMaj,idUser)
		VALUES (".$id.",".$latSql.",".$lngSql.",'".$niveau."','".$hash."',NOW(),".$idUser.")
		ON DUPLICATE KEY UPDATE latitude=VALUES(latitude), longitude=VALUES(longitude), niveau=VALUES(niveau), hash=VALUES(hash), dateMaj=VALUES(dateMaj), idUser=VALUES(idUser)");
	if(!$ok){ $json['erreur']='Erreur SQL : '.mysqli_error($con); ob_clean(); die(json_encode($json)); }
	$json['ok']=1; $json['h']=$hash;
	ob_clean(); die(json_encode($json));
}

// ==================== VISITES DE LA PÉRIODE (lecture seule : mapp_visits / mapp_rounds) ====================
if($action=='visites'){
	$du=isset($_POST['Du']) ? $_POST['Du'] : ''; $au=isset($_POST['Au']) ? $_POST['Au'] : '';
	if(!preg_match('/^\d{4}-\d{2}-\d{2}$/',$du)) $du=date('Y-m-d',strtotime('-29 days'));
	if(!preg_match('/^\d{4}-\d{2}-\d{2}$/',$au)) $au=date('Y-m-d');
	if($du>$au){ $t=$du; $du=$au; $au=$t; }
	$where="DATE(COALESCE(v.started_at,v.created_at)) BETWEEN '".$du."' AND '".$au."'";
	if($propre) $where.=" AND v.created_by=".$idUser;
	$sql="SELECT v.id, v.client_id, v.round_id, v.latitude, v.longitude, v.location,
			DATE_FORMAT(COALESCE(v.started_at,v.created_at),'%d/%m/%Y %H:%i') AS dt,
			CONCAT(u.prenom,' ',u.nom) AS com
		FROM mapp_visits v
		LEFT JOIN mapp_rounds r ON r.id=v.round_id
		LEFT JOIN utilisateur u ON u.id=r.commercial_id
		WHERE ".$where."
		ORDER BY COALESCE(v.started_at,v.created_at) DESC";
	$res=mysqli_query($con,$sql);
	if(!$res){ $json['erreur']='Erreur SQL : '.mysqli_error($con); ob_clean(); die(json_encode($json)); }
	$out=array();
	while($v=mysqli_fetch_assoc($res)){
		$lat=str_replace(',','.',trim((string) $v['latitude'])); $lng=str_replace(',','.',trim((string) $v['longitude']));
		if(!is_numeric($lat) || !is_numeric($lng) || (floatval($lat)==0 && floatval($lng)==0)){
			$loc=json_decode((string) $v['location'],true); $lat=$lng='';
			if(is_array($loc)){
				$la=isset($loc['latitude']) ? $loc['latitude'] : (isset($loc['lat']) ? $loc['lat'] : '');
				$lo=isset($loc['longitude']) ? $loc['longitude'] : (isset($loc['lng']) ? $loc['lng'] : (isset($loc['lon']) ? $loc['lon'] : ''));
				if(is_numeric($la) && is_numeric($lo) && (floatval($la)!=0 || floatval($lo)!=0)){ $lat=$la; $lng=$lo; }
			}
		}
		$out[]=array('id'=>intval($v['id']),'c'=>intval($v['client_id']),'r'=>intval($v['round_id']),'d'=>$v['dt'],'com'=>trim(cc_u8($v['com'])),
			'lat'=>($lat!=='' ? floatval($lat) : null),'lng'=>($lat!=='' ? floatval($lng) : null));
	}
	$json['visites']=$out; $json['du']=$du; $json['au']=$au;
	ob_clean(); die(json_encode($json));
}

// ==================== GÉOCODAGE CÔTÉ SERVEUR (repli si le navigateur est bloqué) ====================
if($action=='geocode'){
	$q=isset($_POST['q']) ? trim($_POST['q']) : '';
	$pays=(isset($_POST['pays']) && $_POST['pays']=='ma') ? 'ma' : '';
	if($q===''){ $json['erreur']='Adresse vide.'; ob_clean(); die(json_encode($json)); }
	$url='https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=fr&q='.urlencode($q).($pays ? '&countrycodes='.$pays : '');
	$rep=false; $http=0; $err='';
	if(function_exists('curl_init')){
		$ch=curl_init($url);
		curl_setopt($ch,CURLOPT_RETURNTRANSFER,true);
		curl_setopt($ch,CURLOPT_TIMEOUT,15);
		curl_setopt($ch,CURLOPT_USERAGENT,'SDKBOARD-CarteClients/1.0');
		curl_setopt($ch,CURLOPT_SSL_VERIFYPEER,false); // XAMPP n'a souvent pas de certificats ; données publiques en lecture
		$rep=curl_exec($ch); $http=curl_getinfo($ch,CURLINFO_HTTP_CODE); $err=curl_error($ch); curl_close($ch);
	}else{
		$ctx=stream_context_create(array('http'=>array('timeout'=>15,'header'=>"User-Agent: SDKBOARD-CarteClients/1.0\r\n"),'ssl'=>array('verify_peer'=>false)));
		$rep=@file_get_contents($url,false,$ctx);
		$err=($rep===false) ? 'accès Internet impossible depuis le serveur' : '';
	}
	if($rep===false || $http>=400){ $json['erreur']=($http>=400 ? 'HTTP '.$http : $err); ob_clean(); die(json_encode($json)); }
	$d=json_decode($rep,true);
	if(is_array($d) && count($d)>0 && isset($d[0]['lat'])){ $json['ok']=1; $json['lat']=floatval($d[0]['lat']); $json['lng']=floatval($d[0]['lon']); }
	else $json['ok']=0;
	ob_clean(); die(json_encode($json));
}

$json['erreur']='Action inconnue.';
ob_clean(); die(json_encode($json));