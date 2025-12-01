<?php
// Inclusion de la configuracion 
require_once 'config.php';

//Validacion de metodo HTTP
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Método no permitido');
}

//Lee JSON del body
$data = json_decode(file_get_contents('php://input'), true);

//Valida campos obligatorios
if (!validateRequired(['email', 'nombre', 'password', 'fechaNacimiento'], $data)) {
    sendResponse(false, 'Todos los campos son obligatorios');
}

// Validar formato de email
if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
    sendResponse(false, 'Email inválido');
}

// Validar edad (+18)
$fechaNac = new DateTime($data['fechaNacimiento']);
$hoy = new DateTime();
$edad = $hoy->diff($fechaNac)->y;

if ($edad < 18) {
    sendResponse(false, 'Debes ser mayor de 18 años para registrarte');
}

// Validar longitud minima de la contraseña
if (strlen($data['password']) < 6) {
    sendResponse(false, 'La contraseña debe tener al menos 6 caracteres');
}

//Iniciar conexion y verificar si el email ya existe
try {
    $pdo = getDBConnection();
    
    // Verificar si el email ya existe
    $stmt = $pdo->prepare("SELECT id FROM usuarios WHERE email = ?");
    $stmt->execute([$data['email']]);
    
    if ($stmt->fetch()) {
        sendResponse(false, 'El email ya está registrado');
    }
    
    // Hash de la contraseña
    $passwordHash = password_hash($data['password'], PASSWORD_DEFAULT);
    

    // Transaccion - inserta usuario y saldo inicial
    $pdo->beginTransaction();
    
    // Insertar usuario
    $stmt = $pdo->prepare("INSERT INTO usuarios (email, nombre, password_hash, creado_en) VALUES (?, ?, ?, NOW())");
    $stmt->execute([$data['email'], $data['nombre'], $passwordHash]);
    
    $userId = $pdo->lastInsertId();
    
    // Crear registro de saldo inicial (0)
    $stmt = $pdo->prepare("INSERT INTO saldos (usuario_id, saldo) VALUES (?, 0.00)");
    $stmt->execute([$userId]);
    
    $pdo->commit();
    
    // Respuesta de exito
    sendResponse(true, 'Usuario registrado exitosamente', [
        'userId' => $userId,
        'email' => $data['email'],
        'nombre' => $data['nombre']
    ]);
    
} 
// Manejo de errores y rollback
catch (PDOException $e) {
    if (isset($pdo)) {
        $pdo->rollBack();
    }
    error_log("Error en registro: " . $e->getMessage());
    sendResponse(false, 'Error al registrar usuario');
}
?>
