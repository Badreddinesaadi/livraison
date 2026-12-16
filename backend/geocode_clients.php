<?php
/*
 * geocode_clients.php  (api/users/, à côté de clients.php)
 *
 * Convertit l'adresse des clients / prospects en latitude/longitude côté
 * serveur et l'enregistre dans mapp_client_geo (seule table écrite ; JBM reste
 * en lecture seule). Compatible PHP 5.5 (extension curl requise).
 *
 * MODE AUTOMATIQUE (100 % PHP, rien à lancer) : clients.php?withGeography=true
 * appelle runGeocodeBatch() APRÈS avoir envoyé sa réponse à l'application ;
 * quelques clients nouveaux ou à adresse modifiée sont géocodés en arrière-plan
 * à chaque ouverture de la carte (au plus un passage toutes les 2 minutes).
 *
 * MODE MANUEL (facultatif, pour le premier remplissage) : GET
 *   /api/users/geocode_clients.php?limit=50[&retry=1]
 *   avec les mêmes en-têtes que clients.php (login_token, code_token, auth_token)
 *   et la permission « géographie client » (comme clients.php) ; réponse JSON.
 *   (ou en ligne de commande : php geocode_clients.php --limit=200)
 *
 * Traite : clients/prospects sans position, puis ceux dont l'adresse a changé
 * (hash différent). Une position 'manuel' n'est jamais écrasée.
 * Géocodeur : Nominatim (OpenStreetMap), ~1 requête/seconde, Maroc uniquement.
 */

// ------------------ Réglages ------------------
// Nominatim impose un User-Agent qui identifie l'application (avec un contact).
$GEO_USER_AGENT = 'SDKWOOD-SDKBOARD-geocoder/1.0 (contact: informatique@sdkwood.ma)';
$GEO_COUNTRY    = 'ma';        // code pays ISO pour restreindre la recherche
$GEO_PAUSE_US   = 1100000;     // pause entre deux requêtes (µs) : règle Nominatim 1 req/s
$WEB_MAX_LIMIT  = 50;

// Orthographes de villes que OpenStreetMap ne connaît pas -> nom à chercher (en minuscules à gauche).
// Ajoute ici les villes qui ressortent « introuvable ».
$GEO_VILLE_ALIAS = array(
    'khmissat'   => 'Khemisset',
    'khemissat'  => 'Khemisset',
    'khemisset'  => 'Khemisset',
);          // lot maximum en appel HTTP manuel

// Certificats SSL (nécessaires pour joindre Nominatim en HTTPS depuis XAMPP).
// $GEO_CA_FILE : chemin d'un fichier cacert.pem ; laissé vide, le script essaie
// les emplacements habituels de XAMPP puis celui de php.ini (curl.cainfo).
$GEO_CA_FILE    = '';
// Dernier recours UNIQUEMENT si aucun cacert.pem n'est disponible : false désactive
// la vérification du certificat (moins sûr). Laisser true.
$GEO_SSL_VERIFY = true;
// Menu (menus.code) qui porte la permission « géographie client »
$MENU_CODE_GEO  = 'GEOGRAPHIE CLIENT';

// DOIT rester identique à addressHash() de clients.php (supprimée ici si déjà définie)
if (!function_exists('addressHash')) {
    function addressHash($adresse, $ville){
        $a = mb_strtolower(trim((string) $adresse), 'UTF-8');
        $v = mb_strtolower(trim((string) $ville), 'UTF-8');
        return md5($a . '|' . $v);
    }
}

// Retourne array(lat, lng) | null (introuvable) | false (erreur technique : arrêter le passage)
function geocodeQuery($query, $country, $userAgent, $verbose){
    $url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=0'
         . '&countrycodes=' . urlencode($country)
         . '&q=' . urlencode($query);

    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_USERAGENT, $userAgent);
    curl_setopt($ch, CURLOPT_TIMEOUT, 20);
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);

    global $GEO_CA_FILE, $GEO_SSL_VERIFY;
    $ca = '';
    if (!$GEO_SSL_VERIFY) {
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 0);
    } else {
        $ca = $GEO_CA_FILE;
        if ($ca === '' || !is_file($ca)) {
            $ca = '';
            // cacert.pem récent d'abord (le curl-ca-bundle.crt de XAMPP est trop ancien)
            $candidates = array(
                dirname(__FILE__) . DIRECTORY_SEPARATOR . 'cacert.pem',
                'C:\\xampp\\php\\extras\\ssl\\cacert.pem',
                'C:\\xampp\\apache\\bin\\curl-ca-bundle.crt',
                'C:\\xampp\\perl\\vendor\\lib\\Mozilla\\CA\\cacert.pem',
            );
            foreach ($candidates as $c) {
                if (is_file($c)) { $ca = $c; break; }
            }
        }
        if ($ca !== '') curl_setopt($ch, CURLOPT_CAINFO, $ca);
    }

    $body = curl_exec($ch);
    $http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err  = curl_error($ch);
    curl_close($ch);

    if ($body === false || $http != 200) {
        if ($verbose) echo "   ! Erreur géocodeur (HTTP $http) $err | certificat utilisé : "
            . ($GEO_SSL_VERIFY ? ($ca !== '' ? $ca : 'AUCUN (cacert.pem introuvable)') : 'vérification désactivée')
            . " | curl " . (function_exists('curl_version') ? (($cv = curl_version()) ? $cv['version'] . ' / ' . $cv['ssl_version'] : '') : '') . "\n";
        return false;
    }
    $json = json_decode($body, true);
    if (!is_array($json) || count($json) == 0) {
        return null;
    }
    $lat = (float) $json[0]['lat'];
    $lng = (float) $json[0]['lon'];
    // Garde-fou : le résultat doit tomber approximativement au Maroc
    if ($lat < 20 || $lat > 36.5 || $lng < -18 || $lng > -0.5) {
        return null;
    }
    return array($lat, $lng);
}

// Nettoie une adresse saisie librement (N°, lot, BP, "Maroc" en double...)
function cleanAddress($adresse){
    $a = trim((string) $adresse);
    $a = preg_replace('/[\r\n]+/u', ' ', $a);
    $a = preg_replace('/,?\s*(maroc|morocco)\s*$/iu', '', $a);
    $a = preg_replace('/\b(lots?|lotissement)\s*(n°|no|num)?\s*°?\s*\d+[a-z]?\b/iu', ' ', $a);
    $a = preg_replace('/\b(n°|no|num)\s*°?\s*\d+[a-z]?\b/iu', ' ', $a);
    $a = preg_replace('/\b(bp|b\.p\.)\s*\d+\b/iu', ' ', $a);
    $a = preg_replace('/\b(appt?|apt|app|etage|étage|imm|immeuble|bloc)\.?\s*\d*\b/iu', ' ', $a);
    $a = str_replace(' - ', ', ', $a);
    $a = preg_replace('/\s+/u', ' ', $a);
    return trim($a, " ,.-");
}

// Extrait la partie « voie / zone » de l'adresse (rue, bd, avenue, route, ZI...)
function streetPart($cleaned){
    if (preg_match('/\b(rue|bd|boulevard|avenue|av|route|rte|zone industrielle|zi|quartier|lotissement|derb|hay|cite|cité)\b[^,]*/iu', $cleaned, $m)) {
        return trim($m[0], " ,.-");
    }
    return '';
}

// Variantes de recherche d'un nom de ville saisi librement
// (ex. « MARRAKECH - FKHARA » -> « MARRAKECH », « KHMISSAT » -> « Khemisset »)
function villeVariants($ville){
    global $GEO_VILLE_ALIAS;
    $v = trim((string) $ville);
    $out = array();
    if ($v === '') return $out;

    $parts = preg_split('/\s+[-\/–]\s+|\s*[\/,]\s*/u', $v, 2);
    $base = ($parts && isset($parts[0]) && trim($parts[0]) !== '') ? trim($parts[0]) : $v;
    foreach (array($v, $base) as $cand) {
        $k = mb_strtolower($cand, 'UTF-8');
        if (isset($GEO_VILLE_ALIAS[$k])) $out[] = $GEO_VILLE_ALIAS[$k];
        $out[] = $cand;
    }
    return array_values(array_unique($out));
}

// Recherche avec cache (même requête = une seule fois par passage). $requested : une vraie requête a-t-elle été faite ?
function geoLookup($query, $verbose, &$requested){
    global $GEO_COUNTRY, $GEO_USER_AGENT, $GEO_PAUSE_US;
    static $cache = array();
    $key = mb_strtolower($query, 'UTF-8');
    if (array_key_exists($key, $cache)) { $requested = false; return $cache[$key]; }
    $requested = true;
    $r = geocodeQuery($query, $GEO_COUNTRY, $GEO_USER_AGENT, $verbose);
    usleep($GEO_PAUSE_US);
    if ($r !== false) $cache[$key] = $r;
    return $r;
}

/*
 * Géocode au plus $limit clients/prospects (sans position, puis adresse modifiée).
 * $verbose = true : affiche la progression (mode manuel). Retourne le nombre restant.
 */
function runGeocodeBatch($con, $limit, $retryIntrouvable, $verbose){
    // Verrou : un seul passage à la fois
    $lock = fopen(sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'sdkboard_geocode.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
        if ($verbose) echo "Un autre passage est déjà en cours.\n";
        return 0;
    }

    $candidates = array();

    $res = $con->query("SELECT c.id, c.adresse, c.ville, g.address_hash, g.location_level
                        FROM vue_clients c
                        LEFT JOIN mapp_client_geo g ON g.partenaire_id = c.id");
    while ($row = $res->fetch_assoc()) $candidates[] = $row;

    $res = $con->query("SELECT p.id, p.adresse, p.ville, g.address_hash, g.location_level
                        FROM jbm.partenaires p
                        LEFT JOIN mapp_client_geo g ON g.partenaire_id = p.id
                        WHERE p.type_societe = 'prospect'");
    while ($row = $res->fetch_assoc()) $candidates[] = $row;

    $missing = array();
    $stale = array();
    foreach ($candidates as $row) {
        if ($row['location_level'] === 'manuel') continue; // position manuelle : jamais écrasée

        $row['_hash'] = addressHash($row['adresse'], $row['ville']);

        if ($row['address_hash'] === null) {
            $missing[] = $row;                                   // jamais calculé
        } elseif ($row['address_hash'] !== $row['_hash']) {
            $stale[] = $row;                                     // adresse modifiée
        } elseif ($retryIntrouvable && $row['location_level'] === 'introuvable') {
            $stale[] = $row;
        }
    }
    $todo = array_merge($missing, $stale);
    $total = count($todo);
    $todo = array_slice($todo, 0, $limit);

    if ($verbose) echo "À traiter : $total (ce passage : " . count($todo) . ")\n";

    if (count($todo) > 0) {
        $stmtSave = $con->prepare("
            INSERT INTO mapp_client_geo
                (partenaire_id, latitude, longitude, location_level, address_hash, location_updated_at)
            VALUES (?, ?, ?, ?, ?, NOW())
            ON DUPLICATE KEY UPDATE
                latitude = VALUES(latitude), longitude = VALUES(longitude),
                location_level = VALUES(location_level), address_hash = VALUES(address_hash),
                location_updated_at = NOW()");

        $ok = 0; $villeCount = 0; $introuvable = 0;
        foreach ($todo as $row) {
            $id = (int) $row['id'];
            $adresse = trim((string) $row['adresse']);
            $villeNom = trim((string) $row['ville']);

            $lat = null; $lng = null; $level = 'introuvable';

            // 1) adresse nettoyée, puis 2) voie seule, avec la ville
            if ($adresse !== '') {
                $cleaned = cleanAddress($adresse);
                $variants = array();
                $vv = villeVariants($villeNom);
                $villeBase = count($vv) ? $vv[0] : $villeNom;
                if ($cleaned !== '') $variants[] = $cleaned . ', ' . $villeBase . ', Maroc';
                $street = streetPart($cleaned);
                if ($street !== '' && $street !== $cleaned) $variants[] = $street . ', ' . $villeBase . ', Maroc';

                foreach ($variants as $q) {
                    $req = false;
                    $r = geoLookup($q, $verbose, $req);
                    if ($r === false) { $fatal = true; break; }
                    if ($r !== null) { $lat = $r[0]; $lng = $r[1]; $level = 'adresse'; break; }
                }
                if (!empty($fatal)) { if ($verbose) echo "Arrêt du passage (erreur technique).\n"; break; }
            }
            // 3) repli sur la ville (mis en cache : une ville n'est cherchée qu'une fois)
            if ($level === 'introuvable' && $villeNom !== '') {
                $stop = false;
                foreach (villeVariants($villeNom) as $vq) {
                    $req = false;
                    $r = geoLookup($vq . ', Maroc', $verbose, $req);
                    if ($r === false) { $stop = true; break; }
                    if ($r !== null) { $lat = $r[0]; $lng = $r[1]; $level = 'ville'; break; }
                }
                if ($stop) { if ($verbose) echo "Arrêt du passage (erreur technique).\n"; break; }
            }

            $hash = $row['_hash'];
            $stmtSave->bind_param("iddss", $id, $lat, $lng, $level, $hash);
            $stmtSave->execute();

            if ($level === 'adresse') $ok++;
            elseif ($level === 'ville') $villeCount++;
            else $introuvable++;
            if ($verbose) echo "#$id : $level\n";
        }
        if ($verbose) echo "Terminé. adresse=$ok, ville=$villeCount, introuvable=$introuvable\n";
    }

    flock($lock, LOCK_UN);
    fclose($lock);
    return $total;
}

// ============================================================
// Appel direct du fichier (mode manuel). Inclus par clients.php : on s'arrête ici.
// ============================================================
if (defined('GEO_AS_LIBRARY')) {
    return;
}

$isCli = (php_sapi_name() === 'cli');

// Les chemins relatifs de functions.php (../../includes/...) supposent ce dossier
chdir(__DIR__);
require __DIR__ . "/../config.php";
require __DIR__ . "/../functions.php";

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$con->set_charset("utf8mb4");

// ------------------ Ligne de commande ------------------
if ($isCli) {
    try {
        $limit = 100;
        $retryIntrouvable = false;
        foreach ($argv as $arg) {
            if (preg_match('/^--limit=(\d+)$/', $arg, $m)) $limit = max(1, (int) $m[1]);
            if ($arg === '--retry-introuvable') $retryIntrouvable = true;
        }
        runGeocodeBatch($con, $limit, $retryIntrouvable, true);
    } catch (Exception $e) {
        echo "Erreur : " . $e->getMessage() . "\n";
        exit(1);
    }
    exit(0);
}

// ------------------ Appel HTTP : même protection que clients.php ------------------
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
require __DIR__ . "/../users/token.php";

// Vérification des en-têtes applicatifs
$headers = checkAppHeader();
if(isset($headers['status']) && !$headers['status']){
    echo json_encode(array(
        "status" => false,
        "message" => "Authentication headers missing"
    ));
    exit;
}
// Vérification du token
$token = isset($headers['auth_token']) ? $headers['auth_token'] : null;
if(empty($token)){
    send_response(array('status' => false, 'code' => 'UNAUTHORIZED', 'message' => 'Token manquant'), 401);
    exit;
}
$tokendata = checkToken($token, $con);
if(!$tokendata['status']){
    send_response(array(
        'status' => false,
        "message" => $tokendata['code'],
    ), 401);
    exit;
}

if(get_method() !== 'GET'){
    send_response(array('status' => false, 'message' => 'Méthode HTTP non autorisée'), 405);
    exit;
}

try {
    // Permission « géographie client »
    $userId = (int) $tokendata['idUser'];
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
        exit;
    }

    @set_time_limit(0);
    $limit = 20;
    if (isset($_GET['limit'])) $limit = max(1, min($WEB_MAX_LIMIT, (int) $_GET['limit']));
    $retryIntrouvable = (isset($_GET['retry']) && $_GET['retry'] == '1');

    ob_start();
    $total = runGeocodeBatch($con, $limit, $retryIntrouvable, true);
    $log = ob_get_clean();

    send_response(array(
        'status' => true,
        'data' => array(
            'totalATraiter' => (int) $total,
            'limit' => $limit,
            'log' => $log,
        )
    ), 200);
    exit;

} catch (Exception $e) {
    send_response(array(
        'status' => false,
        'code' => 'SERVER_ERROR',
        'message' => 'Erreur serveur : ' . $e->getMessage()
    ), 500);
}