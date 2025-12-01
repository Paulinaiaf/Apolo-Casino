<?php
// Incluye la configuracion
require_once 'config.php';

//Validar metodo HTTP
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, 'Método no permitido');
}

//Lee los token desde el header
$headers = getallheaders();
$token = isset($headers['Authorization']) ? str_replace('Bearer ', '', $headers['Authorization']) : '';

if (empty($token)) {
    http_response_code(401);
    sendResponse(false, 'Token no proporcionado');
}

//Verificaion de usuario y obtiene el saldo
try {
    $pdo = getDBConnection();
    
    // Verificar usuario y obtener saldo actualizado
    $stmt = $pdo->prepare("SELECT u.id, COALESCE(s.saldo, 0) as saldo 
                          FROM usuarios u 
                          LEFT JOIN saldos s ON u.id = s.usuario_id 
                          WHERE u.token = ?");
    $stmt->execute([$token]);
    $usuario = $stmt->fetch();
    
    if (!$usuario) {
        http_response_code(401);
        sendResponse(false, 'Token inválido o expirado');
    }
     //Responde con el saldo
    sendResponse(true, 'Saldo obtenido', [
        'saldo' => floatval($usuario['saldo'])
    ]);
    
} 
//Manejo de errores
catch (PDOException $e) {
    error_log("Error al obtener saldo: " . $e->getMessage());
    sendResponse(false, 'Error al obtener saldo');
}
?>
