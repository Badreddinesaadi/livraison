<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
require "../config.php";
require "../functions.php";
require "../users/token.php";
// ------------------ Vérification Header ------------------
$headers = checkAppHeader();
if(isset($headers['status']) && !$headers['status']){
    echo json_encode(array(
        "status" => false,
        "message" => "Authentication headers missing"
    ));
    exit;
}
// ------------------ Vérification du token ------------------
$token = $headers['auth_token'];
$tokendata = checkToken($token, $con);
if(!$tokendata['status']){
    send_response(array(
        'status' => false,
        "message" => $tokendata['code'],
    ), 401);
    exit;
}
// ------------------ Récupération de la méthode HTTP ------------------
$method = get_method();
// ------------------ Mode carte : withGeography=true ------------------
// Clients + prospects enrichis de la géolocalisation détenue par le backend
// (table mapp_client_geo, lecture seule ici). Sans ce paramètre, le
// comportement historique ci-dessous est inchangé.
$withGeography = isset($_GET['withGeography'])
    && in_array(strtolower((string) $_GET['withGeography']), array('1', 'true', 'yes', 'on'), true);

// Menu (menus.code) qui porte la permission « géographie client »
$MENU_CODE_GEO = 'GEOGRAPHIE CLIENT';

// Hash d'adresse : DOIT être calculé de la même façon par le traitement qui
// écrit mapp_client_geo.address_hash (sinon tout apparaît « obsolète »).
function addressHash($adresse, $ville){
    $a = mb_strtolower(trim((string) $adresse), 'UTF-8');
    $v = mb_strtolower(trim((string) $ville), 'UTF-8');
    return md5($a . '|' . $v);
}

function geoRow($row, $type){
    $lat = ($row['latitude'] !== null) ? (float) $row['latitude'] : null;
    $lng = ($row['longitude'] !== null) ? (float) $row['longitude'] : null;
    $stale = false;
    if($row['address_hash'] !== null && $row['address_hash'] !== ''){
        $stale = ($row['address_hash'] !== addressHash($row['adresse'], $row['ville']));
    }
    $out = array(
        'id' => (int) $row['id'],
        'type' => $type,
        'societe' => (string) $row['societe'],
        'ville' => (string) $row['ville'],
        'telephone' => (string) $row['telephone'],
        'adresse' => (string) $row['adresse'],
    );
    if(array_key_exists('commercial_nom', $row)){
        $out['commercial_nom'] = (string) $row['commercial_nom'];
        $out['categorie_client'] = (string) $row['categorie_client'];
        $out['activite_nom'] = (string) $row['activite_nom'];
    }
    $out['latitude'] = $lat;
    $out['longitude'] = $lng;
    $out['locationLevel'] = $row['location_level'] !== null ? $row['location_level'] : null;
    $out['coordinatesStale'] = $stale;
    $out['locationUpdatedAt'] = $row['location_updated_at'] !== null ? $row['location_updated_at'] : null;
    return $out;
}

if($method === 'GET' && $withGeography){
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    try {
        $userId = (int) $tokendata['idUser'];

        $stmtRole = $con->prepare("SELECT role FROM utilisateur WHERE id=?");
        $stmtRole->bind_param("i", $userId);
        $stmtRole->execute();
        $resRole = $stmtRole->get_result()->fetch_assoc();
        if(!$resRole){
            send_response(array('status' => false, 'code' => 'UNAUTHORIZED', 'message' => 'Utilisateur introuvable'), 401);
        }
        $userRole = $resRole['role'];

        $menuCode = strtoupper($MENU_CODE_GEO);
        $stmtPerm = $con->prepare("SELECT p.can_view
            FROM mapp_permissions p
            JOIN menus m ON m.id = p.menu_id
            WHERE p.user_id = ? AND UPPER(m.code) = ?
            LIMIT 1");
        $stmtPerm->bind_param("is", $userId, $menuCode);
        $stmtPerm->execute();
        $perm = $stmtPerm->get_result()->fetch_assoc();
        if(!$perm || $perm['can_view'] != 1){
            send_response(array(
                'status' => false,
                'code' => 'FORBIDDEN',
                'message' => 'Permission « géographie client » (LIST) requise'
            ), 403);
        }

        $list = array();

        // --- Clients (vue_clients), filtrés par commercial si l'utilisateur est restreint ---
        $sqlClients = "
            SELECT c.id, c.societe, c.ville, c.telephone, c.adresse,
                   c.commercial_nom, c.categorie_client, c.activite_nom,
                   g.latitude, g.longitude, g.location_level, g.address_hash,
                   g.location_updated_at
            FROM vue_clients c
            LEFT JOIN mapp_client_geo g ON g.partenaire_id = c.id"
            . ($userRole == "commercial" ? " WHERE c.commercial = ?" : "") . "
            ORDER BY c.societe ASC";
        $stmtC = $con->prepare($sqlClients);
        if($userRole == "commercial"){
            $stmtC->bind_param("i", $userId);
        }
        $stmtC->execute();
        $resC = $stmtC->get_result();
        while($row = $resC->fetch_assoc()){
            $list[] = geoRow($row, 'client');
        }

        // --- Prospects (jbm.partenaires, lecture seule) ---
        $stmtP = $con->prepare("
            SELECT p.id, p.societe, p.ville, p.telephone, p.adresse,
                   g.latitude, g.longitude, g.location_level, g.address_hash,
                   g.location_updated_at
            FROM jbm.partenaires p
            LEFT JOIN mapp_client_geo g ON g.partenaire_id = p.id
            WHERE p.type_societe = 'prospect'
            ORDER BY p.societe ASC");
        $stmtP->execute();
        $resP = $stmtP->get_result();
        while($row = $resP->fetch_assoc()){
            $list[] = geoRow($row, 'prospect');
        }

        echo json_encode(array('status' => true, 'data' => $list), JSON_UNESCAPED_UNICODE);
        exit;

    } catch (Exception $e) {
        send_response(array(
            'status' => false,
            'code' => 'SERVER_ERROR',
            'message' => 'Erreur serveur : ' . $e->getMessage()
        ), 500);
    }
}

// ------------------ Fonction GET ------------------
if($method === 'GET'){

    $stmt = $con->prepare("
        SELECT id, societe, ville, telephone, adresse,
               commercial_nom, categorie_client, activite_nom
        FROM vue_clients
        ORDER BY societe ASC
    ");
    if(!$stmt){
        echo json_encode(array(
            "status" => false,
            "message" => "Erreur SQL : " . $con->error
        ));
        exit;
    }
    $stmt->execute();
    $result = $stmt->get_result();
    $clients = array();
    while($row = $result->fetch_assoc()){

        $clients[] = $row;
    }

    // ⚠️ ATTENTION : utf8_encode() suppose que l'entrée est en Latin-1 (ISO-8859-1).
    // Si la connexion MySQL est déjà en utf8/utf8mb4 (voir $con->set_charset dans
    // config.php ou ailleurs), les données arrivent déjà en UTF-8 et ce double
    // encodage CASSE les accents (mojibake) au lieu de les corriger.
    // Ne garder ce bloc que si tu confirmes que la connexion est en Latin-1 ;
    // sinon le supprimer et s'assurer que $con->set_charset("utf8mb4") est appelé.
    $clients_utf8 = array_map(function($client){
        return array_map(function($value){
            return is_string($value) ? utf8_encode($value) : $value;
        }, $client);
    }, $clients);

    echo json_encode(array(
        'status' => true,
        'data' => $clients_utf8
    ), JSON_UNESCAPED_UNICODE);
    exit;

} else {
    // méthode non supportée
    send_response(array(
        'status' => false,
        'message' => 'Méthode HTTP non autorisée'
    ), 405);
}