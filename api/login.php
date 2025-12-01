<?php
//Inclusion de la configuracion
require_once 'config.php';

// Validacion del metodo HTTP
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Método no permitido');
}
// Lectura de JSON 
$data = json_decode(file_get_contents('php://input'), true);

// Validacion de los campos requerido
if (!validateRequired(['email', 'password'], $data)) {
    sendResponse(false, 'Email y contraseña son obligatorios');
}

// Obtener usuario desde la base de datos
try {
    $pdo = getDBConnection();
    
    $stmt = $pdo->prepare("SELECT u.id, u.email, u.nombre, u.password_hash, 
                          COALESCE(s.saldo, 0) as saldo 
                          FROM usuarios u 
                          LEFT JOIN saldos s ON u.id = s.usuario_id 
                          WHERE u.email = ?");
    $stmt->execute([$data['email']]);
    $usuario = $stmt->fetch();

    // Verificacion de credenciales 
    if (!$usuario || !password_verify($data['password'], $usuario['password_hash'])) {
        sendResponse(false, 'Credenciales incorrectas');
    }

    /// Generar y guarda el token
    // Generar token
    $token = bin2hex(random_bytes(32));
    
    // Guardar token
    $stmt = $pdo->prepare("UPDATE usuarios SET token = ? WHERE id = ?");
    $stmt->execute([$token, $usuario['id']]);
    
    // Respuesta de ingreso correcto
    sendResponse(true, 'Login exitoso', [
        'token' => $token,
        'usuario' => [
            'id' => $usuario['id'],
            'email' => $usuario['email'],
            'nombre' => $usuario['nombre'],
            'saldo' => floatval($usuario['saldo'])
        ]
    ]);

}
// Manejo de errores en el login 
 catch (PDOException $e) {
    error_log("Error en login: " . $e->getMessage());
    sendResponse(false, 'Error al iniciar sesión');
}



