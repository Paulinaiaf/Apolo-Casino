<?php
//Inclusion de la configuracion
require_once 'config.php';

//Validacion metodo HTTP
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, 'Método no permitido');
}

//Obetener el token desde los headers
$headers = getallheaders();
$token = isset($headers['Authorization']) ? str_replace('Bearer ', '', $headers['Authorization']) : '';

//Validar que los token existan
if (empty($token)) {
    http_response_code(401);
    sendResponse(false, 'Token no proporcionado');
}

//Buscar el usuario por token (con saldo)
try {
    $pdo = getDBConnection();
    
    // Buscar usuario por token con saldo
    $stmt = $pdo->prepare("SELECT u.id, u.email, u.nombre, u.creado_en, 
                          COALESCE(s.saldo, 0) as saldo 
                          FROM usuarios u 
                          LEFT JOIN saldos s ON u.id = s.usuario_id 
                          WHERE u.token = ?");
    $stmt->execute([$token]);
    $usuario = $stmt->fetch();
    
    //Validar si el token es valido
    if (!$usuario) {
        http_response_code(401);
        sendResponse(false, 'Token inválido o expirado');
    }
    
    // Obtener últimas 5 transacciones
    $stmt = $pdo->prepare("SELECT tipo, monto, descripcion, fecha 
                          FROM transacciones 
                          WHERE usuario_id = ? 
                          ORDER BY fecha DESC 
                          LIMIT 5");
    $stmt->execute([$usuario['id']]);
    $transacciones = $stmt->fetchAll();
    
    //Respuesta de exito con perfil con sus transacciones 
    sendResponse(true, 'Perfil obtenido exitosamente', [
        'usuario' => [
            'id' => $usuario['id'],
            'email' => $usuario['email'],
            'nombre' => $usuario['nombre'],
            'saldo' => floatval($usuario['saldo']),
            'miembro_desde' => $usuario['creado_en']
        ],
        'transacciones_recientes' => $transacciones
    ]);
    
} 
// Manejo de errores
catch (PDOException $e) {
    error_log("Error en perfil: " . $e->getMessage());
    sendResponse(false, 'Error al obtener perfil');
}
?>
